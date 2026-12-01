"use client";

import { formatOrList } from "@/i18n/locales";
import { type FileRejection, useDropzone } from "react-dropzone";
import { ChevronRight, FileUp, Link, X } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  ACCEPTED_FILE_TYPES,
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_MB,
  MAX_IMPORT_URLS,
  MIN_IMPORT_URLS,
} from "@/constants/knowledge-base";
import { useLocale, useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { ACCEPT_MAP } from "../accept";
import { formatFileSize } from "../format";

/** What an upload in flight looks like. */
export type Upload = {
  id: string;
  name: string;
  typeLabel: string;
  sizeBytes: number;
  /** 0–100. Only meaningful while "uploading". */
  percent: number;
  state: "uploading" | "done" | "failed" | "rejected";
  /** Why it failed or was rejected. */
  reason?: string;
};

/** A dropped file we cannot take, with the reason to show the owner. */
export type RejectedFile = {
  name: string;
  typeLabel: string;
  sizeBytes: number;
  reason: string;
};

/**
 * The wrong type or too big: the same list, with the reason why.
 * `reasons` holds the two texts in the viewer's language.
 */
function toRejected(
  { file, errors }: FileRejection,
  reasons: { size: string; type: string },
): RejectedFile {
  const tooLarge = errors.some((error) => error.code === "file-too-large");
  return {
    name: file.name,
    typeLabel: file.name.split(".").pop()?.toUpperCase() ?? "FILE",
    sizeBytes: file.size,
    reason: tooLarge ? reasons.size : reasons.type,
  };
}

/** Drop files here, or paste links to import as pages. */
export function UploadPanel({
  onFiles,
  onAddLinks,
}: {
  /** Files we can take, and the ones we turned away with the reason. */
  onFiles: (files: File[], rejected: RejectedFile[]) => void;
  onAddLinks: () => void;
}) {
  const t = useTranslations("knowledgeBase.upload");
  const locale = useLocale();

  // "PDF, DOCX, TXT, MD or XLSX", joined the way the viewer's language does.
  const reasons = {
    size: t("rejectedSize", { max: MAX_FILE_SIZE_MB }),
    type: t("rejectedType", {
      types: formatOrList(locale, ACCEPTED_FILE_TYPES),
    }),
  };

  const { getRootProps, getInputProps, isDragActive, acceptedFiles } =
    useDropzone({
      accept: ACCEPT_MAP,
      maxSize: MAX_FILE_SIZE_BYTES,
      onDrop: (files, rejections) =>
        onFiles(
          files,
          rejections.map((rejection) => toRejected(rejection, reasons)),
        ),
    });

  // While dragging, name the files so the owner can see what lands.
  const dragging = isDragActive && acceptedFiles.length > 0;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <h2 className="text-s1 text-ink">{t("title")}</h2>
          <p className="text-c1 text-ink-secondary mt-1">
            {t("rules", {
              types: ACCEPTED_FILE_TYPES.join(", "),
              max: MAX_FILE_SIZE_MB,
            })}
          </p>
        </CardHeader>
        <CardContent className="mt-5">
          <div
            {...getRootProps()}
            className={cn(
              "rounded-small flex cursor-pointer flex-col items-center justify-center border border-dashed px-6 py-14 text-center transition-colors",
              isDragActive
                ? "border-accent bg-accent-tint"
                : "border-line-dashed hover:border-line-strong",
            )}
          >
            <input {...getInputProps()} />
            <span
              className={cn(
                "rounded-small border-line flex size-12 items-center justify-center border",
                isDragActive ? "border-accent text-accent" : "text-ink-secondary",
              )}
            >
              <FileUp aria-hidden className="size-5" />
            </span>

            {isDragActive ? (
              <>
                <p className="text-p4 text-accent mt-4 font-bold">
                  {acceptedFiles.length > 0
                    ? t("dropActive", { count: acceptedFiles.length })
                    : t("dropActiveNone")}
                </p>
                {dragging && (
                  <p className="text-c1 text-ink-secondary mt-1">
                    {acceptedFiles.map((file) => file.name).join(", ")}
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="text-p4 text-ink mt-4">
                  {t("dropLead")}{" "}
                  <span className="text-accent font-bold">
                    {t("dropBrowse")}
                  </span>
                </p>
                <p className="text-c1 text-ink-secondary mt-1">
                  {t("multiple")}
                </p>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-s1 text-ink">{t("importTitle")}</h2>
          <p className="text-c1 text-ink-secondary mt-1">
            {t("importRules", { min: MIN_IMPORT_URLS, max: MAX_IMPORT_URLS })}
          </p>
        </CardHeader>
        <CardContent className="mt-5">
          <button
            type="button"
            onClick={onAddLinks}
            className="rounded-small border-line hover:border-line-strong flex w-full items-center gap-3 border p-4 text-left transition-colors"
          >
            <Link aria-hidden className="text-alert size-5 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="text-p4 text-ink block font-bold">
                {t("addLinks")}
              </span>
              <span className="text-c1 text-ink-secondary block">
                {t("addLinksHint")}
              </span>
            </span>
            <ChevronRight aria-hidden className="text-ink-muted size-4 shrink-0" />
          </button>
        </CardContent>
      </Card>
    </div>
  );
}

/** Progress list shown under the two panels while files are going up. */
export function UploadProgress({
  uploads,
  onCancel,
  onCancelAll,
}: {
  uploads: Upload[];
  onCancel: (id: string) => void;
  onCancelAll: () => void;
}) {
  const t = useTranslations("knowledgeBase.progress");

  if (uploads.length === 0) return null;

  const counts = {
    done: uploads.filter((u) => u.state === "done").length,
    uploading: uploads.filter((u) => u.state === "uploading").length,
    failed: uploads.filter((u) => u.state === "failed").length,
    rejected: uploads.filter((u) => u.state === "rejected").length,
  };

  const summary = [
    counts.done && t("uploaded", { n: counts.done }),
    counts.uploading && t("uploading", { n: counts.uploading }),
    counts.failed && t("failed", { n: counts.failed }),
    counts.rejected && t("rejected", { n: counts.rejected }),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div>
          <h2 className="text-s1 text-ink">
            {counts.uploading > 0
              ? t("uploadingTitle", { count: counts.uploading })
              : t("rejectedTitle", { count: uploads.length })}
          </h2>
          <p className="text-c1 text-ink-secondary mt-1">{summary}</p>
        </div>
        <button
          type="button"
          onClick={onCancelAll}
          className="text-p4 text-ink hover:text-accent shrink-0 transition-colors"
        >
          {t("cancelAll")}
        </button>
      </CardHeader>

      <CardContent className="mt-5 space-y-3">
        {uploads.map((upload) => (
          <div
            key={upload.id}
            className="rounded-small border-line flex items-center gap-3 border p-4"
          >
            <span
              className={cn(
                "rounded-small text-c3 flex size-9 shrink-0 items-center justify-center font-mono",
                upload.state === "rejected" || upload.state === "failed"
                  ? "bg-danger-tint text-danger-text"
                  : "bg-muted text-ink-body",
              )}
            >
              {upload.typeLabel}
            </span>

            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-2">
                <span className="text-p4 text-ink truncate font-bold">
                  {upload.name}
                </span>
                <span className="text-c1 text-ink-secondary shrink-0">
                  {formatFileSize(upload.sizeBytes)}
                </span>
              </span>

              {upload.state === "uploading" ? (
                <>
                  <span className="bg-muted rounded-pill mt-2 block h-1.5 overflow-hidden">
                    <span
                      className="bg-accent rounded-pill block h-full"
                      style={{ width: `${upload.percent}%` }}
                    />
                  </span>
                  <span className="text-c1 text-ink-secondary mt-1 block">
                    {t("uploadingLine", {
                      sent: formatFileSize(
                        Math.round((upload.sizeBytes * upload.percent) / 100),
                      ),
                      total: formatFileSize(upload.sizeBytes),
                    })}
                  </span>
                </>
              ) : (
                <span
                  className={cn(
                    "text-c1 mt-1 block",
                    upload.state === "done"
                      ? "text-success-text"
                      : "text-danger-text",
                  )}
                >
                  {upload.reason ??
                    (upload.state === "done" ? t("done") : t("failedLine"))}
                </span>
              )}
            </span>

            {upload.state === "uploading" && (
              <span className="text-c1 text-ink-secondary tabular shrink-0">
                {upload.percent}%
              </span>
            )}

            <button
              type="button"
              aria-label={t("cancelOne", { name: upload.name })}
              onClick={() => onCancel(upload.id)}
              className="text-ink-muted hover:text-ink shrink-0 transition-colors"
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
