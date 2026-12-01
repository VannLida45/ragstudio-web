"use client";

import { CalendarRange, ChevronDown, ListFilter } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { AppBreadcrumb } from "@/components/layout/app-breadcrumb";
import { PageHeader } from "@/components/layout/page-header";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { SkeletonBlock } from "@/components/ui/skeleton-block";
import { UNANSWERED_DEFAULT_RANGE } from "@/constants/analytics";
import { cn } from "@/lib/utils";

// Loading screen for "All unanswered questions". Same layout as the page and
// UnansweredQuestionsList: real titles, column names, filters (with their
// defaults) and page buttons, grey rows. The controls are `inert` until the
// page is ready.

/** Same classes as the ModerationSelect trigger. */
const triggerClass =
  "rounded-input border-line bg-card text-p3 text-ink flex h-12 max-w-full items-center gap-2 border px-4";

const ROW_WIDTHS = ["w-3/5", "w-4/5", "w-1/2", "w-2/3", "w-3/4", "w-2/5"];

/**
 * Column widths, shared with the real table in UnansweredQuestionsList.
 * The table uses `table-fixed`, so it never gets wider than its card (no
 * sideways scroll). Long text wraps and is cut at 2 lines.
 */
export const UNANSWERED_TABLE_CLASS = "mt-6 table-fixed";
export const UNANSWERED_COLUMN_CLASS = {
  question: "w-2/5 whitespace-normal break-words",
  reply: "whitespace-normal break-words",
  channel: "w-32",
  times: "w-20",
  date: "w-32",
} as const;

export function UnansweredSkeleton() {
  const t = useTranslations("analytics");

  return (
    <div role="status" aria-label={t("common.loading")} aria-busy="true">
      <PageHeader title={t("title")} description={t("descriptions.bot")} />
      <div className="mt-8 flex flex-col gap-6">
        <AppBreadcrumb
          items={[
            {
              label: t("tabs.answer-quality"),
              href: "/dashboard?tab=answer-quality",
            },
            { label: t("unanswered.title") },
          ]}
        />

        <section className="bg-card rounded-card-sm border-line shadow-subtle border p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-h5 text-ink">{t("unanswered.title")}</h2>
              <p className="text-p3 text-ink-secondary mt-1">
                {t("unanswered.subtitle")}
              </p>
            </div>
            {/* Chatbot and date range filters, with their defaults */}
            <div inert className="flex flex-wrap gap-3">
              <button type="button" className={cn(triggerClass, "w-64")}>
                <span className="text-p3 flex flex-1 items-center gap-2 truncate text-left">
                  <span className="text-ink-secondary">
                    {t("common.chatbotPrefix")}{" "}
                  </span>
                  <ListFilter className="size-4 shrink-0" aria-hidden />
                  <span className="text-ink font-bold">{t("common.allChatbots")}</span>
                </span>
                <ChevronDown className="size-4 shrink-0" aria-hidden />
              </button>
              <button type="button" className={cn(triggerClass, "w-56")}>
                <span className="text-p3 flex flex-1 items-center gap-2 truncate text-left">
                  <span className="text-ink-secondary">
                    {t("unanswered.datePrefix")}{" "}
                  </span>
                  <CalendarRange className="size-4 shrink-0" aria-hidden />
                  <span className="text-ink font-bold">
                    {t(`unanswered.ranges.${UNANSWERED_DEFAULT_RANGE}`)}
                  </span>
                </span>
                <ChevronDown className="size-4 shrink-0" aria-hidden />
              </button>
            </div>
          </div>

          <UnansweredTableSkeleton />
        </section>
      </div>
    </div>
  );
}

/**
 * Only the table and page buttons, with grey rows.
 * Used on the first page load and while a new chatbot filter loads.
 */
export function UnansweredTableSkeleton() {
  const t = useTranslations("analytics");

  /** Same columns as the real table. The row value is the width of the question. */
  const columns: DataTableColumn<string>[] = [
    {
      key: "question",
      header: t("unanswered.columns.question"),
      className: UNANSWERED_COLUMN_CLASS.question,
      cell: (width) => <SkeletonBlock className={cn("h-4", width)} />,
    },
    {
      key: "reply",
      header: t("unanswered.columns.lastBotReply"),
      className: UNANSWERED_COLUMN_CLASS.reply,
      cell: () => <SkeletonBlock className="h-4 w-40 max-w-full" />,
    },
    {
      key: "channel",
      header: t("unanswered.columns.channel"),
      className: UNANSWERED_COLUMN_CLASS.channel,
      cell: () => <SkeletonBlock className="h-4 w-20" />,
    },
    {
      key: "times",
      header: t("unanswered.columns.times"),
      className: UNANSWERED_COLUMN_CLASS.times,
      cell: () => <SkeletonBlock className="h-4 w-8" />,
    },
    {
      key: "date",
      header: t("unanswered.columns.lastAsked"),
      className: UNANSWERED_COLUMN_CLASS.date,
      cell: () => <SkeletonBlock className="h-4 w-20" />,
    },
  ];

  return (
    <>
      <DataTable
        className={UNANSWERED_TABLE_CLASS}
        caption={t("unanswered.title")}
        columns={columns}
        rows={ROW_WIDTHS}
        rowKey={(width) => width}
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 px-4">
        {/* "Showing x of y questions" is counted from the data */}
        <SkeletonBlock className="h-4 w-40" />
        <Pagination inert>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious disabled label={t("common.prev")} />
            </PaginationItem>
            <PaginationItem>
              <PaginationLink isActive aria-label={t("common.page", { page: 1 })}>
                1
              </PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationNext label={t("common.next")} />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </>
  );
}
