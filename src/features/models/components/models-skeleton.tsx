import { ChevronDown, Plus } from "lucide-react";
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
import { buttonStyles } from "@/features/account/styles";
import { cn } from "@/lib/utils";

// Loading screen for the admin "Models" page. Titles, labels and table headers
// are fixed, so they show right away; model data and the Type / Status filters
// are grey blocks. Buttons look real, but `inert` keeps them from being used until
// the data is here. The row buttons (Disable/Enable, Remove) depend on each
// model, so they stay grey.

const defaultLabels = [
  "Default chat model",
  "Default embedding model",
  "System fallback model",
];

const rows = [0, 1, 2, 3, 4];

/** Same headers as the real model table; every cell is a grey block. */
const columns: DataTableColumn<number>[] = [
  {
    key: "model",
    header: "Model",
    className: "w-1/4",
    cell: () => (
      <span className="flex flex-col gap-1.5">
        <SkeletonBlock className="h-4 w-32" />
        <SkeletonBlock className="h-3 w-24" />
      </span>
    ),
  },
  { key: "type", header: "Type", cell: () => <SkeletonBlock className="h-4 w-16" /> },
  {
    key: "status",
    header: "Status",
    cell: () => <SkeletonBlock className="rounded-pill h-6 w-20" />,
  },
  {
    key: "context",
    header: "Context window",
    cell: () => <SkeletonBlock className="h-4 w-14" />,
  },
  {
    key: "using",
    header: "Chatbots using",
    cell: () => <SkeletonBlock className="h-4 w-8" />,
  },
  {
    key: "role",
    header: "Role",
    cell: () => <SkeletonBlock className="rounded-pill h-6 w-24" />,
  },
  {
    key: "action",
    header: "Action",
    className: "text-center",
    cell: () => (
      <span className="flex justify-center gap-2">
        <SkeletonBlock className="rounded-pill h-9 w-20" />
        <SkeletonBlock className="rounded-pill h-9 w-20" />
      </span>
    ),
  },
];

/** Whole "Models" page while the model list loads. */
export function ModelsSkeleton() {
  return (
    <div role="status" aria-label="Loading models" aria-busy="true">
      <PageHeader
        title="Models"
        description="Enable models and choose the platform defaults. Models run locally on the platform server."
      />

      <div className="mt-8 flex flex-col gap-6">
        <section className="bg-card rounded-card-sm border-line shadow-subtle border p-7">
          <h2 className="text-h5 text-ink">Platform defaults</h2>
          <p className="text-p4 text-ink-secondary mt-1">
            Applied to new chatbots and used when a chatbot has no fallback
          </p>

          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {defaultLabels.map((label) => (
              <div key={label} className="flex flex-col gap-2">
                <span className="text-p4 text-ink font-bold">{label}</span>
                <span className="rounded-input border-line bg-card flex h-12 items-center justify-between gap-2 border px-4">
                  {/* The picked model comes from the API: frame only, no grey value */}
                  <span className="flex-1" />
                  <ChevronDown className="text-ink-secondary size-4 shrink-0" aria-hidden />
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-card rounded-card-sm border-line shadow-subtle border p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-h5 text-ink">Model list</h2>
              <p className="text-p4 text-ink-secondary mt-1">
                All chat and embedding models on the platform server
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3" inert>
              {/* Type and Status filters */}
              <SkeletonBlock className="rounded-input h-12 w-48 max-w-full" />
              <SkeletonBlock className="rounded-input h-12 w-48 max-w-full" />
              <Button
                type="button"
                className={cn(buttonStyles.primary, "text-btn-md rounded-input h-12 px-6")}
              >
                <Plus className="size-4" aria-hidden />
                Add model
              </Button>
            </div>
          </div>

          <DataTable
            className="mt-6"
            caption="Model list"
            columns={columns}
            rows={rows}
            rowKey={(row) => String(row)}
          />

          {/* Same as TablePagination on page 1. The count comes from the API. */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex h-5 items-center">
              <SkeletonBlock className="h-4 w-36" />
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
