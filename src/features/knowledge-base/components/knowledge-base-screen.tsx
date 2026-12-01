"use client";

import { intlLocale } from "@/i18n/locales";
import { useMemo, useState, useTransition } from "react";
import {
  CircleCheck,
  FileText,
  MoreHorizontal,
  RotateCcw,
  Search,
  TriangleAlert,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { TablePagination } from "@/components/ui/table-pagination";
import { StatusPill } from "@/components/ui/status-pill";
import { Toast } from "@/components/ui/toast";
import {
  ACCEPTED_FILE_TYPES,
  DOCUMENT_PAGE_SIZE,
  DOCUMENT_STATUS_TONE,
  MAX_FILE_SIZE_MB,
} from "@/constants/knowledge-base";
import { formatStorage } from "@/features/analytics/format";
import { useLocale, useTranslations } from "@/i18n/client";
import { fallsBackToDraft } from "@/features/chatbots/status";
import { cn } from "@/lib/utils";
import type { ChatbotStatus } from "@/types/chatbot";
import type { DocumentStatus, KnowledgeSource } from "@/types/knowledge-base";
import {
  deleteDocument,
  rescrapePage,
  retryDocument,
} from "@/actions/document.action";
import { documentErrorKey } from "../errors";
import { formatDocumentDate, formatFileSize } from "../format";
import { useDocuments } from "../hooks";
import { importLinks } from "../import";
import { UploadError, replaceDocumentFile, uploadDocument } from "../upload";
import { findDuplicateFile, findDuplicateLink } from "../names";
import { DeleteDocumentDialog } from "./delete-document-dialog";
import { DocumentPreview } from "./document-preview";
import {
  DuplicateDialog,
  type Duplicate,
  type DuplicateChoice,
} from "./duplicate-dialog";
import { DocumentTypeBadge, documentBadge } from "./document-type-badge";
import { ImportLinksDialog } from "./import-links-dialog";
import { RenameDocumentDialog } from "./rename-document-dialog";
import {
  UploadPanel,
  UploadProgress,
  type RejectedFile,
  type Upload,
} from "./upload-panel";

type Tone = "accent" | "success" | "warning" | "danger";

const cardTone: Record<Tone, string> = {
  accent: "bg-accent-tint",
  success: "bg-success-tint",
  warning: "bg-warning-tint",
  danger: "bg-danger-tint",
};

const iconTone: Record<Tone, string> = {
  accent: "text-accent",
  success: "text-success-text",
  warning: "text-warning-text",
  danger: "text-danger-text",
};

// "All" is only the value of the filter. Its label on screen is translated.
const typeFilters = ["All", ...ACCEPTED_FILE_TYPES, "WEB"] as const;
const documentStatuses = ["READY", "PROCESSING", "QUEUED", "FAILED"] as const;

/** The Knowledge base tab: counts, the two add panels, and the document list. */
export function KnowledgeBaseScreen({
  chatbotId,
  status: chatbotStatus,
  documents: initialDocuments,
  storage,
}: {
  /**
   * The account's storage, from `quota` in GET /api/account/me, loaded with
   * the page. Null when it failed to load.
   */
  storage: { usedBytes: number; quotaBytes: number } | null;
  chatbotId: string;
  /** The chatbot's status. Deleting the last document sends it back to DRAFT. */
  status: ChatbotStatus;
  /** The list the page loaded on the server, before indexing moves on. */
  documents: KnowledgeSource[];
}) {
  // Indexing runs in the background, so the list keeps itself up to date
  // while any document is still QUEUED or PROCESSING.
  const { documents, refresh } = useDocuments(chatbotId, initialDocuments);
  const t = useTranslations("knowledgeBase");
  const tCommon = useTranslations("common");
  const locale = useLocale();

  /** Why a call failed, in words. Never the code itself. */
  function reason(errorCode: string | undefined) {
    return t(documentErrorKey(errorCode), { max: MAX_FILE_SIZE_MB });
  }

  /** "2 documents queued for indexing · 1 replaced · 1 skipped." */
  function duplicateSummary(
    added: number,
    replaced: number,
    skipped: number,
    isLinks: boolean,
  ) {
    const parts: string[] = [];
    if (added > 0) {
      parts.push(
        isLinks
          ? t("toast.queuedPages", { count: added })
          : t("toast.queuedDocuments", { count: added }),
      );
    }
    if (replaced > 0) parts.push(t("toast.replacedCount", { n: replaced }));
    if (skipped > 0) parts.push(t("toast.skippedCount", { n: skipped }));
    return t("toast.summary", { parts: parts.join(" · ") });
  }

  /**
   * Runs one save.
   *
   * Two things every save needs. A failure nobody expected ends as a toast:
   * a throw inside the transition would replace the whole screen with the
   * error page ("Internal server error") and lose what the owner was doing.
   * And the document list is always read again afterwards, so it shows what
   * really reached the knowledge base, even when part of the save failed.
   */
  function save(work: () => Promise<void>) {
    startSaving(async () => {
      try {
        await work();
      } catch (error) {
        console.error("[knowledge-base] save failed:", error);
        setToast({
          title: t("toast.actionFailedTitle"),
          description: t("errors.fallback"),
        });
      } finally {
        refresh();
      }
    });
  }

  /**
   * Uploads the files one at a time and reports the ones the API refused,
   * instead of saying everything arrived.
   */
  async function sendFiles(files: File[]): Promise<string[]> {
    const problems: string[] = [];
    for (const file of files) {
      try {
        await uploadDocument(chatbotId, file);
      } catch (error) {
        problems.push(
          error instanceof UploadError ? error.errorCode : "UPLOAD_FAILED",
        );
      }
    }
    return problems;
  }
  const [search, setSearch] = useState("");
  const [type, setType] = useState<string>("All");
  const [status, setStatus] = useState<string>("All");
  const [uploads, setUploads] = useState<Upload[]>([]);
  /** Duplicates still to answer, the first one being asked about now. */
  const [duplicates, setDuplicates] = useState<Duplicate[]>([]);
  /** What the owner is adding while the duplicates are being answered. */
  const [pending, setPending] = useState<{
    files: File[];
    links: string[];
    replace: Duplicate[];
    skipped: number;
    /** Links the fetch could not reach. They count as skipped in the toast. */
    failed: number;
  }>({ files: [], links: [], replace: [], skipped: 0, failed: 0 });
  const [toast, setToast] = useState<{
    title: string;
    description?: string;
  } | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [renaming, setRenaming] = useState<KnowledgeSource | null>(null);
  const [reading, setReading] = useState<KnowledgeSource | null>(null);
  const [deleting, setDeleting] = useState<KnowledgeSource | null>(null);
  const [page, setPage] = useState(1);
  const [, startSaving] = useTransition();

  const counts = useMemo(
    () => ({
      total: documents.length,
      ready: documents.filter((d) => d.status === "READY").length,
      indexing: documents.filter(
        (d) => d.status === "QUEUED" || d.status === "PROCESSING",
      ).length,
      failed: documents.filter((d) => d.status === "FAILED").length,
    }),
    [documents],
  );

  /** Back to the defaults, as the "Clear filters" link does. */
  function clearFilters() {
    setSearch("");
    setType("All");
    setStatus("All");
    setPage(1);
  }

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return documents.filter((doc) => {
      if (term && !doc.name.toLowerCase().includes(term)) return false;
      if (type !== "All" && doc.typeLabel !== type) return false;
      if (status !== "All" && doc.status !== status) return false;
      return true;
    });
  }, [documents, search, type, status]);

  // Back to the first page whenever the filters change the list.
  const pageCount = Math.max(1, Math.ceil(rows.length / DOCUMENT_PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const pageRows = rows.slice(
    (current - 1) * DOCUMENT_PAGE_SIZE,
    current * DOCUMENT_PAGE_SIZE,
  );

  const filtered = search !== "" || type !== "All" || status !== "All";

  const totalBytes = documents.reduce(
    (sum, doc) => sum + (doc.sizeBytes ?? 0),
    0,
  );

  // The account's usage was loaded with the page. Uploads and deletes on this
  // screen change it, so move it by how much this chatbot's documents changed.
  const initialBytes = initialDocuments.reduce(
    (sum, doc) => sum + (doc.sizeBytes ?? 0),
    0,
  );
  const accountUsedBytes =
    storage && Math.max(0, storage.usedBytes - initialBytes + totalBytes);

  // A dropped file whose name is already here asks Replace or Skip first.
  // Everything else goes straight into the upload list.
  function addFiles(files: File[], rejected: RejectedFile[] = []) {
    // The wrong type or over the size limit: listed with the reason, never
    // uploaded. The owner can clear the lines with the X on each one.
    if (rejected.length > 0) showRejected(rejected);

    const fresh: File[] = [];
    const clashes: Duplicate[] = [];
    for (const file of files) {
      const doc = findDuplicateFile(file.name, documents);
      if (doc) clashes.push({ doc, file });
      else fresh.push(file);
    }

    if (clashes.length === 0) {
      queue(files);
      return;
    }
    setPending({
      files: fresh,
      links: [],
      replace: [],
      skipped: 0,
      failed: 0,
    });
    setDuplicates(clashes);
  }

  // The same question for pasted links: a page already scraped is a duplicate.
  function addLinks(links: string[], failed: number) {
    const fresh: string[] = [];
    const clashes: Duplicate[] = [];
    for (const url of links) {
      const doc = findDuplicateLink(url, documents);
      if (doc) clashes.push({ doc, url });
      else fresh.push(url);
    }

    if (clashes.length === 0) {
      scrapeAndAdd(fresh, failed);
      return;
    }
    setPending({
      files: [],
      links: fresh,
      replace: [],
      skipped: 0,
      failed,
    });
    setDuplicates(clashes);
  }

  /** Replace or Skip for the duplicate on screen, and maybe for the rest. */
  function decide(choice: DuplicateChoice, applyToRest: boolean) {
    const [current, ...rest] = duplicates;
    const answered = applyToRest ? duplicates : [current];
    const waiting = applyToRest ? [] : rest;

    const next = {
      ...pending,
      replace:
        choice === "replace"
          ? [...pending.replace, ...answered]
          : pending.replace,
      skipped:
        choice === "skip" ? pending.skipped + answered.length : pending.skipped,
    };

    setDuplicates(waiting);
    setPending(next);
    if (waiting.length === 0) commit(next);
  }

  /** Everything the owner agreed to, saved in one go. */
  function commit(plan: typeof pending) {
    const isLinks = plan.links.length > 0 || plan.replace.some((d) => d.url);
    const added = isLinks ? plan.links.length : plan.files.length;
    const replaced = plan.replace.length;
    const skipped = plan.skipped + plan.failed;

    save(async () => {
      const problems = await sendFiles(plan.files);
      if (plan.links.length > 0) {
        const result = await importLinks(chatbotId, plan.links);
        if (result.errorCode) problems.push(result.errorCode);
      }
      for (const item of plan.replace) {
        try {
          if (item.file) {
            await replaceDocumentFile(chatbotId, item.doc.id, item.file);
          } else {
            const result = await rescrapePage(chatbotId, item.doc.id);
            if (result.errorCode) problems.push(result.errorCode);
          }
        } catch (error) {
          problems.push(
            error instanceof UploadError ? error.errorCode : "UPLOAD_FAILED",
          );
        }
      }

      if (problems.length > 0) {
        setUploads((current) =>
          current.filter((upload) => upload.state === "rejected"),
        );
        setToast({
          title: t("toast.uploadFailedTitle", { count: problems.length }),
          description: reason(problems[0]),
        });
        return;
      }

      setToast({
        title:
          added > 0
            ? isLinks
              ? t("toast.importedTitle", { count: added })
              : t("toast.addedTitle", { count: added })
            : replaced > 0
              ? isLinks
                ? t("toast.rescrapedTitle")
                : t("toast.replacedTitle")
              : isLinks
                ? t("toast.nothingImportedTitle")
                : t("toast.nothingUploadedTitle"),
        description: duplicateSummary(added, replaced, skipped, isLinks),
      });
    });
  }

  /** Pages with no duplicate to ask about. */
  function scrapeAndAdd(links: string[], failed: number) {
    if (links.length === 0) return;
    save(async () => {
      // The scrape reads each page, so some addresses can still come back
      // empty. The toast reports what really arrived.
      const result = await importLinks(chatbotId, links);

      if (result.imported === 0) {
        setToast({
          title: t("toast.importFailedTitle"),
          description: result.errorCode
            ? reason(result.errorCode)
            : t("import.allFailedText"),
        });
        return;
      }

      // "2 pages queued for indexing." and, when some were left out,
      // "1 link skipped." after it.
      const skipped = failed + result.failed;
      setToast({
        title: t("toast.importedTitle", { count: result.imported }),
        description: [
          t("toast.importedText", { count: result.imported }),
          skipped > 0 ? t("toast.linksSkipped", { count: skipped }) : "",
        ]
          .filter(Boolean)
          .join(" "),
      });
    });
  }

  /** Adds one line per turned-away file, with the reason it was turned away. */
  function showRejected(rejected: RejectedFile[]) {
    setUploads((current) => [
      ...current,
      ...rejected.map((file, index) => ({
        id: `rejected-${file.name}-${file.sizeBytes}-${current.length + index}`,
        name: file.name,
        typeLabel: file.typeLabel,
        sizeBytes: file.sizeBytes,
        percent: 0,
        state: "rejected" as const,
        reason: file.reason,
      })),
    ]);
  }

  function queue(files: File[]) {
    if (files.length === 0) return;
    setUploads((current) => [
      ...current,
      ...files.map((file) => ({
        id: `${file.name}-${file.size}-${current.length}`,
        name: file.name,
        typeLabel: file.name.split(".").pop()?.toUpperCase() ?? "FILE",
        sizeBytes: file.size,
        percent: 72,
        state: "uploading" as const,
      })),
    ]);
    save(async () => {
      const problems = await sendFiles(files);
      // The rows are in the list now, so the progress lines can go. Rejected
      // files stay: they were never uploaded and the owner should see why.
      setUploads((current) =>
        current.filter((upload) => upload.state === "rejected"),
      );

      if (problems.length > 0) {
        setToast({
          title: t("toast.uploadFailedTitle", { count: problems.length }),
          description: reason(problems[0]),
        });
        return;
      }

      setToast({
        title: t("toast.addedTitle", { count: files.length }),
        description:
          files.length === 1
            ? t("toast.addedOne", { name: files[0].name })
            : t("toast.addedMany", { n: files.length }),
      });
    });
  }

  const totalSize = totalBytes === 0 ? "0 MB" : formatFileSize(totalBytes);

  const stats: {
    icon: LucideIcon;
    tone: Tone;
    label: string;
    value: number;
    hint: string;
  }[] = [
    {
      icon: FileText,
      tone: "accent",
      label: t("stats.documents"),
      value: counts.total,
      // "0 MB · Account: 1.8 GB / 5 GB used". The account part is left out
      // when the account's storage failed to load.
      hint:
        storage && accountUsedBytes !== null
          ? t("stats.documentsHint", {
              size: totalSize,
              used: formatStorage(accountUsedBytes),
              quota: formatStorage(storage.quotaBytes),
            })
          : t("stats.documentsHintNoAccount", { size: totalSize }),
    },
    {
      icon: CircleCheck,
      tone: "success",
      label: t("stats.ready"),
      value: counts.ready,
      hint: t("stats.readyHint"),
    },
    {
      icon: RotateCcw,
      tone: "warning",
      label: t("stats.indexing"),
      value: counts.indexing,
      hint: t("stats.indexingHint"),
    },
    {
      icon: TriangleAlert,
      tone: "danger",
      label: t("stats.failed"),
      value: counts.failed,
      hint: t("stats.failedHint"),
    },
  ];

  const columns: DataTableColumn<KnowledgeSource>[] = [
    {
      key: "name",
      header: t("list.columnName"),
      // No width: with table-fixed below, this column takes the space the
      // other columns leave, and a long name is cut with an ellipsis.
      cell: (doc) => <DocumentNameCell doc={doc} />,
    },
    {
      key: "type",
      header: t("list.columnType"),
      className: "w-20",
      // A scraped page has no file type, so it says "Web page".
      cell: (doc) => (doc.kind === "URL" ? t("webPage") : doc.typeLabel),
    },
    {
      key: "size",
      header: t("list.columnSize"),
      className: "w-24",
      cell: (doc) => <span className="tabular">{formatFileSize(doc.sizeBytes)}</span>,
    },
    {
      key: "status",
      header: t("list.columnStatus"),
      className: "w-32",
      cell: (doc) => <DocumentStatusPill status={doc.status} />,
    },
    {
      key: "uploaded",
      header: t("list.columnUploaded"),
      className: "w-32",
      cell: (doc) => (
        <span className="text-ink-secondary whitespace-nowrap">
          {formatDocumentDate(doc.uploadedAt, intlLocale(locale))}
        </span>
      ),
    },
    {
      key: "fetched",
      header: t("list.columnFetched"),
      className: "w-36",
      // Only a web page is fetched again; a file keeps the copy it was given.
      cell: (doc) => (
        <span className="text-ink-secondary whitespace-nowrap">
          {doc.kind === "URL" && doc.lastIndexedAt
            ? formatDocumentDate(doc.lastIndexedAt, intlLocale(locale))
            : tCommon("state.noValue")}
        </span>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">{t("list.columnActions")}</span>,
      className: "w-40 text-right",
      cell: (doc) => (
        <div className="flex items-center justify-end gap-2">
          {doc.status === "FAILED" && (
            <Button
              variant="outline"
              className="rounded-pill h-9 shrink-0 gap-2 px-4"
              onClick={() =>
                save(async () => {
                  const result = await retryDocument(chatbotId, doc.id);
                  setToast(
                    result.errorCode
                      ? {
                          title: t("toast.actionFailedTitle"),
                          description: reason(result.errorCode),
                        }
                      : {
                          title: t("toast.retryTitle"),
                          description: t("toast.retryText", { name: doc.name }),
                        },
                  );
                })
              }
            >
              <RotateCcw aria-hidden className="size-4" />
              {t("list.retry")}
            </Button>
          )}
          <DocumentRowMenu
            doc={doc}
            onPreview={() => setReading(doc)}
            onRename={() => setRenaming(doc)}
            onDelete={() => setDeleting(doc)}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {chatbotStatus === "DRAFT" && documents.length === 0 && (
        <p className="rounded-small border-warning/40 bg-warning-tint text-p4 text-warning-text flex items-start gap-3 border px-5 py-4">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            <span className="font-bold">
              {t("draftBanner.lead")}
            </span>{" "}
            — {t("draftBanner.rest")}
          </span>
        </p>
      )}

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ icon: Icon, tone, label, value, hint }) => (
          <div
            key={label}
            className={cn("rounded-card-sm p-6", cardTone[tone])}
          >
            <div className="flex items-center gap-3">
              <Icon aria-hidden className={cn("size-6 shrink-0", iconTone[tone])} />
              <dt className="text-p2 text-ink">{label}</dt>
            </div>
            <dd className="text-h2 text-ink tabular mt-5">
              {value.toLocaleString(intlLocale(locale))}
            </dd>
            <p className="text-c1 text-ink-secondary mt-1">{hint}</p>
          </div>
        ))}
      </dl>

      <UploadPanel onFiles={addFiles} onAddLinks={() => setImportOpen(true)} />

      {/* The dialog checks the addresses; the scrape itself runs after it. */}
      <ImportLinksDialog
        open={importOpen}
        onCancel={() => setImportOpen(false)}
        onFetch={(links, skipped) => {
          setImportOpen(false);
          addLinks(links, skipped);
        }}
      />

      <DocumentPreview
        chatbotId={chatbotId}
        document={reading}
        onClose={() => setReading(null)}
      />

      <DeleteDocumentDialog
        document={deleting}
        status={chatbotStatus}
        isLast={documents.length === 1}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          const doc = deleting;
          setDeleting(null);
          if (!doc) return;
          const wasLast = documents.length === 1;
          save(async () => {
            const result = await deleteDocument(chatbotId, doc.id);
            if (result.errorCode) {
              setToast({
                title: t("toast.actionFailedTitle"),
                description: reason(result.errorCode),
              });
              return;
            }
            setToast(
              wasLast && fallsBackToDraft(chatbotStatus)
                ? {
                    title: t("toast.draftTitle"),
                    description: t("toast.draftText"),
                  }
                : {
                    title: t("toast.deletedTitle"),
                    description: t("toast.deletedText", { name: doc.name }),
                  },
            );
          });
        }}
      />

      <RenameDocumentDialog
        chatbotId={chatbotId}
        document={renaming}
        otherNames={documents
          .filter((doc) => doc.id !== renaming?.id)
          .map((doc) => doc.name)}
        onClose={() => setRenaming(null)}
        onRenamed={(from, to) => {
          refresh();
          setRenaming(null);
          setToast({
            title: t("toast.renamedTitle"),
            description: t("toast.renamedText", { from, to }),
          });
        }}
      />

      <UploadProgress
        uploads={uploads}
        onCancel={(id) =>
          setUploads((current) => current.filter((u) => u.id !== id))
        }
        onCancelAll={() => setUploads([])}
      />

      <Card>
        <CardHeader>
          <h2 className="text-s1 text-ink">{t("list.title")}</h2>
          <p className="text-c1 text-ink-secondary mt-1">
            {t("list.count", { count: documents.length })} ·{" "}
            {formatFileSize(totalBytes)}
          </p>
        </CardHeader>

        <CardContent className="mt-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full min-w-56 sm:w-auto sm:max-w-80 sm:flex-1">
              <label htmlFor="document-search" className="sr-only">
                {t("list.search")}
              </label>
              <Search
                aria-hidden
                className="text-ink-muted pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2"
              />
              <Input
                id="document-search"
                type="search"
                value={search}
                placeholder={t("list.search")}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                className="rounded-input border-line bg-card text-p3 text-ink h-12 w-full border pl-11"
              />
            </div>

            <Select
              label={t("list.filterType")}
              valuePrefix={t("list.typePrefix")}
              options={typeFilters.map((item) => ({
                value: item,
                // File type names (PDF, WEB...) are not translated.
                label: item === "All" ? tCommon("state.all") : item,
              }))}
              value={type}
              onChange={(next) => {
                setType(next);
                setPage(1);
              }}
              className="w-44 shrink-0"
            />
            <Select
              label={t("list.filterStatus")}
              valuePrefix={t("list.statusPrefix")}
              options={[
                { value: "All", label: tCommon("state.all") },
                ...documentStatuses.map((item) => ({
                  value: item,
                  label: t(`status.${item}`),
                })),
              ]}
              value={status}
              onChange={(next) => {
                setStatus(next);
                setPage(1);
              }}
              className="w-48 shrink-0"
            />

            {filtered && (
              <Button
                variant="link"
                className="text-accent px-1"
                onClick={clearFilters}
              >
                {t("list.clearFilters")}
              </Button>
            )}
          </div>

          <div className="mt-6">
            <DataTable
              columns={columns}
              rows={pageRows}
              rowKey={(doc) => doc.id}
              // Fixed layout so the columns keep the same width on every page
              // of results, whatever the rows hold. min-w keeps room for the
              // name: on a narrow screen the card scrolls sideways instead of
              // cutting every name to three letters.
              className="table-fixed min-w-5xl"
              caption={t("list.caption")}
              emptyText={t("list.empty")}
            />

            {rows.length > DOCUMENT_PAGE_SIZE && (
              <TablePagination
                page={current}
                pageSize={DOCUMENT_PAGE_SIZE}
                total={rows.length}
                itemLabel="documents"
                labels={{
                  summary: t("list.showing", {
                    shown: pageRows.length,
                    total: rows.length,
                  }),
                  previous: tCommon("pagination.prev"),
                  previousAria: tCommon("pagination.previousPage"),
                  next: tCommon("pagination.next"),
                  nextAria: tCommon("pagination.nextPage"),
                  page: (item) => tCommon("pagination.page", { page: item }),
                }}
                onPageChange={setPage}
                className="mt-6"
              />
            )}
          </div>
        </CardContent>
      </Card>

      <DuplicateDialog
        duplicate={duplicates[0] ?? null}
        more={Math.max(0, duplicates.length - 1)}
        onDecide={decide}
        onCancel={() => setDuplicates([])}
      />

      {toast && (
        <Toast
          title={toast.title}
          description={toast.description}
          placement="bottom"
          align="right"
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}

/** Status with a dot, as the design shows it in the table. */
function DocumentStatusPill({ status }: { status: DocumentStatus }) {
  const t = useTranslations("knowledgeBase.status");

  return (
    <StatusPill tone={DOCUMENT_STATUS_TONE[status]} plain className="gap-2">
      <span aria-hidden className="rounded-pill size-1.5 bg-current" />
      {t(status)}
    </StatusPill>
  );
}

/** Badge, name, and one line saying where the document is up to. */
function DocumentNameCell({ doc }: { doc: KnowledgeSource }) {
  const t = useTranslations("knowledgeBase");
  const badge = documentBadge(doc);
  const note =
    doc.status === "FAILED"
      ? doc.failureReason
      : doc.status === "PROCESSING"
        ? t("list.noteIndexing")
        : doc.status === "QUEUED"
          ? t("list.noteQueued")
          : doc.kind === "URL"
            ? t("webPage")
            : t("list.noteUploadedByYou");

  return (
    <div className="flex min-w-0 items-center gap-3">
      <DocumentTypeBadge label={badge} />
      <span className="min-w-0">
        <span className="text-p4 text-ink block truncate font-bold" title={doc.name}>
          {doc.name}
        </span>
        <span
          className={cn(
            "text-c1 block truncate",
            doc.status === "FAILED" ? "text-danger-text" : "text-ink-secondary",
          )}
        >
          {note}
        </span>
      </span>
    </div>
  );
}

/** Row actions: Preview, Rename and Delete. */
function DocumentRowMenu({
  doc,
  onPreview,
  onRename,
  onDelete,
}: {
  doc: KnowledgeSource;
  onPreview: () => void;
  onRename: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations("knowledgeBase.list");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t("rowActions", { name: doc.name })}
          className="rounded-small text-ink-muted hover:bg-subtle hover:text-ink inline-flex size-9 shrink-0 items-center justify-center transition-colors"
        >
          <MoreHorizontal className="size-4" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="rounded-small border-line bg-card shadow-elevated w-48"
      >
        <DropdownMenuItem
          onSelect={() => onPreview()}
          className="rounded-xs text-p3 text-ink-body focus:bg-subtle focus:text-ink"
        >
          {t("preview")}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => onRename()}
          className="rounded-xs text-p3 text-ink-body focus:bg-subtle focus:text-ink"
        >
          {t("rename")}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => onDelete()}
          className="rounded-xs text-p3 text-danger-text focus:bg-danger-tint focus:text-danger-text"
        >
          {t("delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
