"use client";

import { X } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusPill, type PillTone } from "@/components/ui/status-pill";
import type { SourceStage } from "@/constants/chatbot";
import { DOCUMENT_STATUS_TONE } from "@/constants/knowledge-base";
import { useTranslations } from "@/i18n/client";
import type { Translator } from "@/i18n/translator";
import type { KnowledgeSource } from "@/types/knowledge-base";

type SourcesTableProps = {
  sources: KnowledgeSource[];
  /**
   * Uploading or scraping, for a row that is on its way right now. Return
   * undefined to show the document's own status. A row on its way cannot be
   * removed.
   */
  stageOf?: (source: KnowledgeSource) => SourceStage | undefined;
  /** Adds a remove button to each row. */
  onRemove?: (id: string) => void;
};

type Shown = { label: string; tone: PillTone; busy: boolean };

/** What the status pill of one row says. A row on its way has a pulsing dot. */
function shownStatus(
  source: KnowledgeSource,
  stage: SourceStage | undefined,
  t: Translator<"chatbots">,
): Shown {
  if (stage) {
    return {
      label: t(stage === "UPLOADING" ? "sources.uploading" : "sources.scraping"),
      tone: "info",
      busy: true,
    };
  }
  return {
    label: t(`documentStatus.${source.status}`),
    tone: DOCUMENT_STATUS_TONE[source.status],
    busy: source.status === "PROCESSING",
  };
}

/** The files and links of the create wizard, with a live status on each row. */
export function SourcesTable({
  sources,
  stageOf,
  onRemove,
}: SourcesTableProps) {
  const t = useTranslations("chatbots");
  const shown = new Map(
    sources.map((source) => [
      source.id,
      shownStatus(source, stageOf?.(source), t),
    ]),
  );

  // "1 processing · 1 queued", in the order the rows first show each status.
  const counts = new Map<string, number>();
  for (const { label } of shown.values()) {
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }

  const columns: DataTableColumn<KnowledgeSource>[] = [
    {
      key: "name",
      header: t("sources.name"),
      className: "w-full max-w-0",
      cell: (source) => (
        <span className="flex items-center gap-3">
          <span className="bg-muted rounded-xs text-c2 text-ink-secondary shrink-0 px-2 py-1 font-mono">
            {source.kind === "URL" ? "URL" : source.typeLabel}
          </span>
          <span className="min-w-0">
            <span className="text-p3 text-ink block truncate">
              {source.name}
            </span>
            {source.status === "FAILED" && source.failureReason && (
              <span className="text-c1 text-danger-text block truncate">
                {source.failureReason}
              </span>
            )}
          </span>
        </span>
      ),
    },
    {
      key: "type",
      header: t("sources.type"),
      cell: (source) => (
        <span className="text-ink-secondary">{source.typeLabel}</span>
      ),
    },
    {
      key: "size",
      header: t("sources.size"),
      className: "text-right",
      cell: (source) => (
        <span className="tabular text-ink-secondary">
          {formatSize(source.sizeBytes)}
        </span>
      ),
    },
    {
      key: "status",
      header: t("sources.status"),
      cell: (source) => {
        const status = shown.get(source.id)!;
        return (
          <StatusPill tone={status.tone}>
            <span
              className={`rounded-pill size-1.5 shrink-0 bg-current ${
                status.busy ? "animate-pulse" : ""
              }`}
              aria-hidden
            />
            {status.label}
          </StatusPill>
        );
      },
    },
    ...(onRemove
      ? [
          {
            key: "actions",
            header: <span className="sr-only">{t("sources.actions")}</span>,
            className: "text-right",
            cell: (source: KnowledgeSource) => (
              <button
                type="button"
                aria-label={t("sources.remove", { name: source.name })}
                disabled={Boolean(stageOf?.(source))}
                onClick={() => onRemove(source.id)}
                className="rounded-small text-ink-muted hover:bg-subtle hover:text-danger-text inline-flex size-9 items-center justify-center transition-colors disabled:pointer-events-none disabled:opacity-50"
              >
                <X className="size-4" aria-hidden />
              </button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-p4 text-ink font-bold">
          {t("sources.title", { count: sources.length })}
        </h3>
        {/* Read out when a status changes, so the progress is not silent. */}
        <p className="text-c1 text-ink-secondary" aria-live="polite">
          {[...counts]
            .map(([label, count]) =>
              t("sources.countByStatus", {
                count,
                status: label.toLowerCase(),
              }),
            )
            .join(" · ")}
        </p>
      </div>

      <DataTable
        variant="framed"
        columns={columns}
        rows={sources}
        rowKey={(source) => source.id}
        caption={t("sources.caption")}
      />
    </div>
  );
}

/** 1_258_291 → "1.2 MB". null (a web page) → "—". */
function formatSize(bytes: number | null) {
  if (bytes === null) return "—";
  if (bytes < 1000 * 1000) return `${Math.round(bytes / 1000)} KB`;
  return `${(bytes / (1000 * 1000)).toFixed(1)} MB`;
}
