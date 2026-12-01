"use client";

import { formatOrList } from "@/i18n/locales";
import { useEffect, useState } from "react";
import { Link, Plus, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import type { SourceStage } from "@/constants/chatbot";
import {
  ACCEPTED_FILE_TYPES,
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_MB,
  MAX_IMPORT_URLS,
  MIN_IMPORT_URLS,
} from "@/constants/knowledge-base";
import { ACCEPT_ATTR, fileProblem } from "@/features/knowledge-base/accept";
import { formatFileSize } from "@/features/knowledge-base/format";
import { useDocuments } from "@/features/knowledge-base/hooks";
import { useLocale, useTranslations } from "@/i18n/client";
import type { KnowledgeSource } from "@/types/knowledge-base";
import { SourcesTable } from "./sources-table";

/** Why one file was turned away, shown under the drop area. */
type Rejected = { name: string; reason: string };

/** The file going up right now. */
export type UploadingFile = {
  name: string;
  typeLabel: string;
  sizeBytes: number;
  /** 0–100, how much of the file has left the browser. */
  percent: number;
};

type StepKnowledgeBaseProps = {
  /** Rows the API does not list: waiting, on their way, or failed. */
  sources: KnowledgeSource[];
  /** Set once the chatbot exists. Its documents are listed from then on. */
  chatbotId?: string;
  /** Changes when the documents should be read again. */
  version: number;
  uploading: UploadingFile | null;
  /** Uploading or scraping, for the row being sent right now. */
  stageOf: (source: KnowledgeSource) => SourceStage | undefined;
  /** Tells the wizard which documents the chatbot has. */
  onDocuments: (documents: KnowledgeSource[]) => void;
  onAddFiles: (files: File[]) => void;
  onAddUrls: (urls: string[]) => void;
  onRemove: (id: string) => void;
};

/** Step 3: add documents or import web pages. The whole step is optional. */
export function StepKnowledgeBase({
  sources,
  chatbotId,
  version,
  uploading,
  stageOf,
  onDocuments,
  onAddFiles,
  onAddUrls,
  onRemove,
}: StepKnowledgeBaseProps) {
  const t = useTranslations("chatbots.wizard");
  const locale = useLocale();
  const [urls, setUrls] = useState<string[]>([""]);
  const [dragging, setDragging] = useState(false);
  const [rejected, setRejected] = useState<Rejected[]>([]);

  const filled = urls.map((url) => url.trim()).filter(Boolean);
  const canAddUrl = urls.length < MAX_IMPORT_URLS;

  /**
   * Only the file types the knowledge base can index, and only up to the size
   * limit. Anything else is listed with the reason and never added.
   */
  function takeFiles(files: File[]) {
    const keep: File[] = [];
    const turnedAway: Rejected[] = [];
    for (const file of files) {
      const problem = fileProblem(file, MAX_FILE_SIZE_BYTES);
      if (!problem) keep.push(file);
      else
        turnedAway.push({
          name: file.name,
          reason:
            problem === "SIZE"
              ? t("knowledge.rejectedSize", { size: MAX_FILE_SIZE_MB })
              : t("knowledge.rejectedType", {
                  // "PDF, DOCX, TXT, MD or XLSX" in the user's language.
                  types: formatOrList(locale, ACCEPTED_FILE_TYPES),
                }),
        });
    }

    setRejected(turnedAway);
    if (keep.length > 0) onAddFiles(keep);
  }

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h2 className="text-h4 text-ink">{t("steps.knowledgeTitle")}</h2>
        <p className="text-p3 text-ink-secondary mt-1">
          {t("knowledge.skippable")}
        </p>
        <p className="text-c1 text-ink-muted mt-2">{t("knowledge.note")}</p>
      </header>

      <label
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          takeFiles([...event.dataTransfer.files]);
        }}
        className={`rounded-card flex cursor-pointer flex-col items-center border border-dashed px-6 py-12 text-center transition-colors ${
          dragging ? "border-line-strong bg-subtle" : "border-line-dashed"
        }`}
      >
        <span className="bg-accent-tint rounded-small flex size-12 items-center justify-center">
          <Upload className="text-accent size-5" aria-hidden />
        </span>
        <span className="text-s2 text-ink mt-4">
          {t("knowledge.dropzone")}
        </span>
        <span className="text-c1 text-ink-secondary mt-1">
          {t("knowledge.fileRules", {
            types: ACCEPTED_FILE_TYPES.join(", "),
            size: MAX_FILE_SIZE_MB,
          })}
        </span>
        <input
          type="file"
          multiple
          accept={ACCEPT_ATTR}
          className="sr-only"
          onChange={(event) => {
            takeFiles([...(event.target.files ?? [])]);
            // Clear it, so picking the same file again still fires onChange.
            event.target.value = "";
          }}
        />
      </label>

      {rejected.length > 0 && (
        <ul className="flex flex-col gap-1">
          {rejected.map((file) => (
            <li key={file.name} className="text-c1 text-danger-text">
              <span className="font-bold">{file.name}</span> — {file.reason}
            </li>
          ))}
        </ul>
      )}

      <FormField
        label={t("knowledge.importLabel")}
        hint={t("knowledge.urlRules", {
          min: MIN_IMPORT_URLS,
          max: MAX_IMPORT_URLS,
        })}
      >
        <div className="flex flex-col gap-2">
          {urls.map((url, index) => (
            <div key={index} className="flex gap-2">
              <div className="relative flex-1">
                <label className="sr-only" htmlFor={`import-url-${index}`}>
                  {t("knowledge.linkLabel", { number: index + 1 })}
                </label>
                <Link
                  className="text-ink-muted pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2"
                  aria-hidden
                />
                <Input
                  id={`import-url-${index}`}
                  type="url"
                  value={url}
                  placeholder="https://example.com/help"
                  onChange={(event) => {
                    const next = [...urls];
                    next[index] = event.target.value;
                    setUrls(next);
                  }}
                  className="rounded-input border-line bg-card text-p3 text-ink h-12 pl-11"
                />
              </div>
              {urls.length > 1 && (
                <button
                  type="button"
                  aria-label={t("knowledge.removeLink", { number: index + 1 })}
                  onClick={() => setUrls(urls.filter((_, i) => i !== index))}
                  className="rounded-small text-ink-muted hover:bg-subtle hover:text-danger-text inline-flex size-12 shrink-0 items-center justify-center transition-colors"
                >
                  <X className="size-4" aria-hidden />
                </button>
              )}
            </div>
          ))}
        </div>
      </FormField>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          disabled={!canAddUrl}
          onClick={() => setUrls([...urls, ""])}
          className="text-btn-sm text-accent inline-flex items-center gap-1.5 transition-opacity hover:opacity-80 disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden />
          {t("knowledge.addUrl")}
        </button>
        <span className="text-c1 text-ink-muted tabular">
          {urls.length}/{MAX_IMPORT_URLS}
        </span>

        <Button
          type="button"
          variant="outline"
          disabled={filled.length === 0}
          onClick={() => {
            onAddUrls(filled);
            setUrls([""]);
          }}
          className="rounded-input border-line text-btn-md ml-auto h-12 px-5"
        >
          {filled.length === 0
            ? t("knowledge.importNone")
            : t("knowledge.import", { count: filled.length })}
        </Button>
      </div>

      {uploading && <UploadingCard file={uploading} />}

      {chatbotId ? (
        <LiveSources
          chatbotId={chatbotId}
          version={version}
          sources={sources}
          stageOf={stageOf}
          onRemove={onRemove}
          onDocuments={onDocuments}
        />
      ) : (
        sources.length > 0 && (
          <SourcesTable
            sources={sources}
            stageOf={stageOf}
            onRemove={onRemove}
          />
        )
      )}
    </div>
  );
}

/** The progress bar of the file going up, like on the Knowledge base tab. */
function UploadingCard({ file }: { file: UploadingFile }) {
  const t = useTranslations("chatbots.wizard.knowledge");
  const sentBytes = Math.round((file.sizeBytes * file.percent) / 100);

  return (
    <div
      role="status"
      className="rounded-small border-line flex items-center gap-3 border p-4"
    >
      <span className="bg-muted rounded-small text-c3 text-ink-body flex size-9 shrink-0 items-center justify-center font-mono">
        {file.typeLabel}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="text-p4 text-ink truncate font-bold">
            {file.name}
          </span>
          <span className="text-c1 text-ink-secondary shrink-0">
            {formatFileSize(file.sizeBytes)}
          </span>
        </span>
        <span className="bg-muted rounded-pill mt-2 block h-1.5 overflow-hidden">
          <span
            className="bg-accent rounded-pill block h-full transition-all"
            style={{ width: `${file.percent}%` }}
          />
        </span>
        <span className="text-c1 text-ink-secondary mt-1 block">
          {file.percent < 100
            ? t("uploading", {
                sent: formatFileSize(sentBytes),
                total: formatFileSize(file.sizeBytes),
              })
            : t("finishing")}
        </span>
      </span>

      <span className="text-c1 text-ink-secondary tabular shrink-0">
        {file.percent}%
      </span>
    </div>
  );
}

/**
 * The sources once the chatbot exists: its documents as the API lists them,
 * then the rows still waiting, on their way, or failed. The documents are read
 * again every few seconds while one is QUEUED or PROCESSING, so each row moves
 * on to READY or FAILED by itself.
 */
function LiveSources({
  chatbotId,
  version,
  sources,
  stageOf,
  onRemove,
  onDocuments,
}: {
  chatbotId: string;
  version: number;
  sources: KnowledgeSource[];
  stageOf: (source: KnowledgeSource) => SourceStage | undefined;
  onRemove: (id: string) => void;
  onDocuments: (documents: KnowledgeSource[]) => void;
}) {
  const { documents, refresh } = useDocuments(chatbotId, []);

  // Read again after every upload, import and delete.
  useEffect(() => {
    refresh();
    // `refresh` is a new function every render, so it cannot be listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatbotId, version]);

  useEffect(() => {
    onDocuments(documents);
    // Only when the list itself changes. The callback is a state setter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documents]);

  // A file that just arrived is in both lists for a moment. Show it once.
  const listed = new Set(documents.map((document) => document.id));
  const rows = [
    ...documents,
    ...sources.filter((source) => !listed.has(source.id)),
  ];

  if (rows.length === 0) return null;
  return <SourcesTable sources={rows} stageOf={stageOf} onRemove={onRemove} />;
}
