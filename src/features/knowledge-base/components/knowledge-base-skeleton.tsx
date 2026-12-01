"use client";

import {
  ChevronDown,
  ChevronRight,
  CircleCheck,
  FileText,
  FileUp,
  Link,
  RotateCcw,
  Search,
  TriangleAlert,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { SkeletonBlock } from "@/components/ui/skeleton-block";
import {
  ACCEPTED_FILE_TYPES,
  MAX_FILE_SIZE_MB,
  MAX_IMPORT_URLS,
  MIN_IMPORT_URLS,
} from "@/constants/knowledge-base";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";

// Loading screen for the Knowledge base tab. Same layout as
// KnowledgeBaseScreen: the counts and the documents are grey blocks. The two
// add panels and the search and filters look real, but are `inert` until the
// page is ready. A client component, so it can read the translated text.

const ROWS = [0, 1, 2, 3, 4];

/**
 * Same four cards as the screen. `label` and `hint` are message keys under
 * knowledgeBase.stats. A null hint is counted from the data.
 */
const STATS = [
  { icon: FileText, label: "documents", hint: null, card: "bg-accent-tint", tone: "text-accent" },
  { icon: CircleCheck, label: "ready", hint: "readyHint", card: "bg-success-tint", tone: "text-success-text" },
  { icon: RotateCcw, label: "indexing", hint: "indexingHint", card: "bg-warning-tint", tone: "text-warning-text" },
  { icon: TriangleAlert, label: "failed", hint: "failedHint", card: "bg-danger-tint", tone: "text-danger-text" },
] as const;

export function KnowledgeBaseSkeleton() {
  const t = useTranslations("knowledgeBase");
  const tCommon = useTranslations("common.state");

  // Same columns as the document table, with a grey block in every cell.
  const columns: DataTableColumn<number>[] = [
    {
      key: "name",
      header: t("list.columnName"),
      cell: () => (
        <div className="flex min-w-0 items-center gap-3">
          <SkeletonBlock className="rounded-small size-10 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <SkeletonBlock className="h-4 w-48 max-w-full" />
            <SkeletonBlock className="h-3 w-24" />
          </div>
        </div>
      ),
    },
    { key: "type", header: t("list.columnType"), className: "w-20", cell: () => <SkeletonBlock className="h-4 w-10" /> },
    { key: "size", header: t("list.columnSize"), className: "w-24", cell: () => <SkeletonBlock className="h-4 w-14" /> },
    {
      key: "status",
      header: t("list.columnStatus"),
      className: "w-32",
      cell: () => <SkeletonBlock className="rounded-pill h-5 w-20" />,
    },
    { key: "uploaded", header: t("list.columnUploaded"), className: "w-32", cell: () => <SkeletonBlock className="h-4 w-20" /> },
    { key: "fetched", header: t("list.columnFetched"), className: "w-36", cell: () => <SkeletonBlock className="h-4 w-20" /> },
    {
      key: "actions",
      header: <span className="sr-only">{t("list.columnActions")}</span>,
      className: "w-40 text-right",
      cell: () => <SkeletonBlock className="rounded-pill ml-auto size-9" />,
    },
  ];

  return (
    <div role="status" aria-label={t("loading")} aria-busy="true" className="space-y-6">
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATS.map(({ icon: Icon, label, hint, card, tone }) => (
          <div key={label} className={cn("rounded-card-sm p-6", card)}>
            <div className="flex items-center gap-3">
              <Icon aria-hidden className={cn("size-6 shrink-0", tone)} />
              <dt className="text-p2 text-ink">{t(`stats.${label}`)}</dt>
            </div>
            <dd className="mt-5 py-1">
              <SkeletonBlock className="rounded-small h-10 w-16" />
            </dd>
            {hint ? (
              <p className="text-c1 text-ink-secondary mt-1">{t(`stats.${hint}`)}</p>
            ) : (
              <SkeletonBlock className="mt-1.5 h-3 w-48 max-w-full" />
            )}
          </div>
        ))}
      </dl>

      {/* Same as UploadPanel, without the drop area working yet */}
      <div inert className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="text-s1 text-ink">{t("upload.title")}</h2>
            <p className="text-c1 text-ink-secondary mt-1">
              {t("upload.rules", {
                types: ACCEPTED_FILE_TYPES.join(", "),
                max: MAX_FILE_SIZE_MB,
              })}
            </p>
          </CardHeader>
          <CardContent className="mt-5">
            <div className="rounded-small border-line-dashed flex flex-col items-center justify-center border border-dashed px-6 py-14 text-center">
              <span className="rounded-small border-line text-ink-secondary flex size-12 items-center justify-center border">
                <FileUp aria-hidden className="size-5" />
              </span>
              <p className="text-p4 text-ink mt-4">
                {t("upload.dropLead")}{" "}
                <span className="text-accent font-bold">
                  {t("upload.dropBrowse")}
                </span>
              </p>
              <p className="text-c1 text-ink-secondary mt-1">
                {t("upload.multiple")}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-s1 text-ink">{t("upload.importTitle")}</h2>
            <p className="text-c1 text-ink-secondary mt-1">
              {t("upload.importRules", {
                min: MIN_IMPORT_URLS,
                max: MAX_IMPORT_URLS,
              })}
            </p>
          </CardHeader>
          <CardContent className="mt-5">
            <button
              type="button"
              className="rounded-small border-line flex w-full items-center gap-3 border p-4 text-left"
            >
              <Link aria-hidden className="text-alert size-5 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="text-p4 text-ink block font-bold">
                  {t("upload.addLinks")}
                </span>
                <span className="text-c1 text-ink-secondary block">
                  {t("upload.addLinksHint")}
                </span>
              </span>
              <ChevronRight aria-hidden className="text-ink-muted size-4 shrink-0" />
            </button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-s1 text-ink">{t("list.title")}</h2>
          <SkeletonBlock className="mt-1.5 h-3 w-32" />
        </CardHeader>

        <CardContent className="mt-5">
          {/* Search, type filter, status filter, with their defaults */}
          <div inert className="flex flex-wrap items-center gap-3">
            <div className="relative w-full min-w-56 sm:w-auto sm:max-w-80 sm:flex-1">
              <label htmlFor="document-search-loading" className="sr-only">
                {t("list.search")}
              </label>
              <Search
                aria-hidden
                className="text-ink-muted pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2"
              />
              <Input
                id="document-search-loading"
                type="search"
                placeholder={t("list.search")}
                className="rounded-input border-line bg-card text-p3 text-ink h-12 w-full border pl-11"
              />
            </div>
            <FilterLook prefix={t("list.typePrefix")} value={tCommon("all")} className="w-44" />
            <FilterLook prefix={t("list.statusPrefix")} value={tCommon("all")} className="w-48" />
          </div>

          <div className="mt-6">
            <DataTable
              columns={columns}
              rows={ROWS}
              rowKey={String}
              className="min-w-5xl table-fixed"
              caption={t("list.caption")}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/** Same look as the closed Select filter, showing its default "All". */
function FilterLook({
  prefix,
  value,
  className,
}: {
  prefix: string;
  value: string;
  className: string;
}) {
  return (
    <button
      type="button"
      className={cn(
        "bg-card text-p1 rounded-small shadow-subtle border-line flex h-12 shrink-0 items-center gap-2 border px-4 text-left",
        className,
      )}
    >
      <span className="min-w-0 flex-1 truncate">
        <span className="text-ink-secondary">{prefix} </span>
        <span className="text-ink">{value}</span>
      </span>
      <ChevronDown aria-hidden />
    </button>
  );
}
