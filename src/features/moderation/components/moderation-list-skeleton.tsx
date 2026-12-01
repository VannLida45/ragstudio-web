import {
  ArrowDownWideNarrow,
  ChevronDown,
  Cpu,
  MessageSquareWarning,
} from "lucide-react";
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
import { MODERATION_SCREEN_COPY, MODERATION_SORTS } from "@/constants/moderation";

// Loading screen for the admin Moderation page. Fixed text shows right away;
// numbers and table rows are grey blocks in the same place as the real ones.
// Filters and page buttons look real, but `inert` keeps them from being used
// until the data is here. The row button is "Review" or "Re-enable" by the
// chatbot's status, so it stays grey.

const ROWS = [0, 1, 2, 3, 4];

/** Same shape as SummaryCard in moderation-list.tsx. */
function SummaryCardSkeleton({
  tone,
  icon,
  title,
  note,
}: {
  tone: string;
  icon: React.ReactNode;
  title: string;
  /** Null when the note has a number from the API. */
  note: string | null;
}) {
  return (
    <section className={`${tone} rounded-card-sm border-line border p-6`}>
      <div className="flex items-center gap-3">
        <span className="bg-card rounded-small flex size-12 shrink-0 items-center justify-center">
          {icon}
        </span>
        <h2 className="text-p2 text-ink">{title}</h2>
      </div>
      <SkeletonBlock className="rounded-small mt-6 h-12 w-20" />
      {note ? (
        <p className="text-p3 text-ink-secondary mt-1">{note}</p>
      ) : (
        <SkeletonBlock className="mt-2 h-4 w-36" />
      )}
    </section>
  );
}

/** Same look as a ModerationSelect showing its default value. */
function SelectLookalike({
  prefix,
  value,
  icon,
  className,
}: {
  prefix: string;
  value: string;
  icon?: React.ReactNode;
  className: string;
}) {
  return (
    <button
      type="button"
      className={`rounded-input border-line bg-card text-p3 text-ink flex h-12 items-center gap-2 border px-4 ${className}`}
    >
      <span
        className={`flex flex-1 items-center truncate text-left ${icon ? "gap-2" : "gap-1"}`}
      >
        <span className="text-ink-secondary">{prefix} </span>
        {icon}
        <span className="text-ink font-bold">{value}</span>
      </span>
      <ChevronDown className="text-ink-muted size-4 shrink-0" aria-hidden />
    </button>
  );
}

const columns: DataTableColumn<number>[] = [
  {
    key: "chatbot",
    header: "Chatbot",
    cell: () => (
      <span className="flex flex-col gap-1.5">
        <SkeletonBlock className="h-4 w-32" />
        <SkeletonBlock className="bg-muted h-3 w-24" />
      </span>
    ),
  },
  {
    key: "owner",
    header: "Owner",
    cell: () => (
      <span className="flex items-center gap-3">
        <SkeletonBlock className="rounded-pill size-10 shrink-0" />
        <span className="flex flex-col gap-1.5">
          <SkeletonBlock className="h-4 w-28" />
          <SkeletonBlock className="bg-muted h-3 w-36" />
        </span>
      </span>
    ),
  },
  {
    key: "open",
    header: "Open reports",
    cell: () => <SkeletonBlock className="h-4 w-6" />,
  },
  {
    key: "last",
    header: "Last report",
    cell: () => <SkeletonBlock className="h-4 w-24" />,
  },
  {
    key: "status",
    header: "Status",
    cell: () => <SkeletonBlock className="rounded-pill h-6 w-18" />,
  },
  {
    key: "action",
    header: "Action",
    cell: () => <SkeletonBlock className="rounded-pill h-10 w-24" />,
  },
];

/** Whole Moderation page: real header and titles, blocks for the data. */
export function ModerationListSkeleton() {
  return (
    <div
      role="status"
      aria-label={MODERATION_SCREEN_COPY.loading}
      aria-busy="true"
    >
      <PageHeader
        title="Moderation"
        description="Review reported chatbots and take action. Every action needs a reason."
      />

      <div className="mt-8 flex flex-col gap-5">
        <div className="grid gap-5 lg:grid-cols-3">
          <SummaryCardSkeleton
            tone="bg-danger-tint"
            icon={
              <MessageSquareWarning
                className="text-danger-text size-6"
                aria-hidden
              />
            }
            title="Open reports"
            note={null}
          />
          <SummaryCardSkeleton
            tone="bg-warning-tint"
            icon={<Cpu className="text-warning-text size-6" aria-hidden />}
            title="Reported chatbots"
            note="With at least 1 open report"
          />
          <SummaryCardSkeleton
            tone="bg-danger-tint"
            icon={<Cpu className="text-danger-text size-6" aria-hidden />}
            title="Disabled chatbots"
            note="Force disabled by admin"
          />
        </div>

        <section className="bg-card rounded-card-sm border-line shadow-subtle border p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-h5 text-ink">Reported chatbots</h2>
              <p className="text-p3 text-ink-secondary mt-1">
                Chatbots with reported answers
              </p>
            </div>
            <div className="flex flex-wrap gap-3" inert>
              <SelectLookalike
                prefix="Status:"
                value="All"
                className="w-56 max-w-full"
              />
              <SelectLookalike
                prefix="Sort:"
                value={MODERATION_SORTS[0].label}
                icon={<ArrowDownWideNarrow className="size-4 shrink-0" aria-hidden />}
                className="w-64 max-w-full"
              />
            </div>
          </div>

          <DataTable
            className="mt-6"
            caption="Reported chatbots"
            columns={columns}
            rows={ROWS}
            rowKey={(row) => String(row)}
          />

          {/* Same place as TablePagination: count on the left, pages on the right. */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 px-4">
            <div className="flex h-5 items-center">
              <SkeletonBlock className="h-4 w-56" />
            </div>
            <Pagination inert>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious disabled />
                </PaginationItem>
                <PaginationItem>
                  <PaginationLink isActive aria-label="Page 1">
                    1
                  </PaginationLink>
                </PaginationItem>
                <PaginationItem>
                  <PaginationNext />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </section>
      </div>
    </div>
  );
}
