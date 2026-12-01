import { CalendarRange, ChevronDown, ListFilter } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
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
import { AUDIT_DATE_RANGES } from "@/constants/audit-log";
import { MonitoringCardsSkeleton } from "@/features/platform-overview/components/monitoring-cards-skeleton";
import { cn } from "@/lib/utils";
import { DEFAULT_AUDIT_FILTERS } from "../filters";

// Loading screen for the admin "Audit log and monitoring". Each block has the
// same size and place as the real content, so the page does not jump.
// Filters, buttons and page buttons look real, but `inert` keeps them from
// being used until the data is here. Only API data is grey.

const rows = [0, 1, 2, 3, 4];

const defaultRange =
  AUDIT_DATE_RANGES.find((r) => r.value === DEFAULT_AUDIT_FILTERS.range)?.label ?? "";

/** The filters with their default values, same look as AuditLogFilterMenu. */
const filters = [
  { prefix: "Admin:", value: "All", icon: ListFilter, className: "min-w-52" },
  { prefix: "Action:", value: "All", icon: ListFilter, className: "min-w-64" },
  { prefix: "Target:", value: "All", icon: ListFilter, className: "min-w-40" },
  // The default range is the last 30 days.
  { prefix: "Date range:", value: defaultRange, icon: CalendarRange, className: "min-w-60" },
];

/** Same headers as the real log table; every cell is a grey block. */
const columns: DataTableColumn<number>[] = [
  { key: "date", header: "Date", cell: () => <SkeletonBlock className="h-4 w-32" /> },
  {
    key: "admin",
    header: "Admin",
    cell: () => (
      <span className="flex items-center gap-3">
        <SkeletonBlock className="rounded-pill size-10 shrink-0" />
        <span className="flex flex-col gap-1.5">
          <SkeletonBlock className="h-4 w-24" />
          <SkeletonBlock className="h-3 w-36" />
        </span>
      </span>
    ),
  },
  {
    key: "action",
    header: "Action type",
    cell: () => <SkeletonBlock className="rounded-pill h-6 w-36" />,
  },
  {
    key: "target",
    header: "Target",
    className: "w-3/5 max-w-0",
    cell: () => <SkeletonBlock className="h-4 w-3/4" />,
  },
  {
    key: "reason",
    header: "Reason",
    className: "w-2/5 max-w-0",
    cell: () => <SkeletonBlock className="h-4 w-2/3" />,
  },
  {
    key: "view",
    header: <span className="sr-only">Details</span>,
    // Same button as the real row. Its label never changes.
    cell: () => (
      <Button
        type="button"
        variant="outline"
        className="rounded-pill text-btn-sm h-10 px-5"
        inert
      >
        View
      </Button>
    ),
  },
];

/** Whole "Audit log and monitoring" page while it loads. */
export function AuditLogSkeleton() {
  return (
    <div role="status" aria-label="Loading audit log" aria-busy="true">
      <PageHeader
        title="Audit log and monitoring"
        description="Every admin action with its reason. Logs are read-only."
      />

      <div className="mt-8 flex flex-col gap-5">
        <MonitoringCardsSkeleton />

        <section className="bg-card rounded-card-sm border-line shadow-subtle border p-6">
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="text-s1 text-ink">Log list</h3>
              <p className="text-p3 text-ink-secondary">
                Filter by admin, action, target and date range
              </p>
            </div>

            <div className="flex flex-wrap gap-3" inert>
              {filters.map((filter) => (
                <button
                  key={filter.prefix}
                  type="button"
                  className={cn(
                    "rounded-input border-line bg-card text-p3 text-ink flex h-12 shrink-0 items-center gap-2 border px-4",
                    filter.className,
                  )}
                >
                  <span className="text-ink-secondary">{filter.prefix}</span>
                  <filter.icon className="size-4 shrink-0" aria-hidden />
                  <span className="truncate font-bold">{filter.value}</span>
                  <ChevronDown className="text-ink-muted ml-auto size-4 shrink-0" aria-hidden />
                </button>
              ))}
            </div>
          </div>

          <DataTable
            className="mt-6"
            caption="Admin action log"
            columns={columns}
            rows={rows}
            rowKey={(row) => String(row)}
          />

          {/* Same as TablePagination on page 1. The count comes from the API. */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 px-4">
            <div className="flex h-5 items-center">
              <SkeletonBlock className="h-4 w-40" />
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
