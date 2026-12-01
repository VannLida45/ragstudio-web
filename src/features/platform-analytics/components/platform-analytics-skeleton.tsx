import { PageHeader } from "@/components/layout/page-header";
import { UTC_LABEL } from "@/constants/time";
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
import { channelColor } from "../chart-theme";
import type { ChannelKey } from "../types";
import { ChartCard } from "./chart-card";

// Loading screen for the admin "Platform analytics". Titles, legends and
// table headers are fixed, so they show right away; charts and numbers are
// grey blocks of the same size. "Daily" is the period that opens first.
// The period switch and page buttons look real, but `inert` keeps them from
// being used until the data is here.

const ranges = ["Daily", "Weekly", "Monthly"];
const stackOrder: ChannelKey[] = ["web-widget", "telegram", "public-link", "playground"];

/** A chart area of the same height as the real charts (h-56). */
function ChartAreaSkeleton({ bars = false }: { bars?: boolean }) {
  return (
    <div className="flex h-56 gap-3">
      <div className="flex flex-col justify-between pt-5 pb-8">
        <SkeletonBlock className="h-3 w-8" />
        <SkeletonBlock className="h-3 w-6" />
        <SkeletonBlock className="h-3 w-4" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        {bars ? (
          <div className="border-line flex flex-1 items-end gap-2 border-b pt-5">
            {["h-1/3", "h-1/2", "h-2/5", "h-3/5", "h-1/2", "h-2/3", "h-3/4", "h-4/5"].map(
              (height, i) => (
                <SkeletonBlock key={i} className={`flex-1 rounded-b-none ${height}`} />
              ),
            )}
          </div>
        ) : (
          <SkeletonBlock className="mt-5 flex-1 opacity-60" />
        )}
        <div className="flex justify-between pt-3">
          <SkeletonBlock className="h-3 w-12" />
          <SkeletonBlock className="h-3 w-12" />
        </div>
      </div>
    </div>
  );
}

const userRows = [0, 1, 2, 3, 4];

const userColumns: DataTableColumn<number>[] = [
  { key: "rank", header: "#", cell: () => <SkeletonBlock className="h-4 w-5" /> },
  {
    key: "user",
    header: "User",
    className: "w-full",
    cell: () => (
      <span className="flex items-center gap-3">
        <SkeletonBlock className="rounded-pill size-10 shrink-0" />
        <span className="flex flex-col gap-1.5">
          <SkeletonBlock className="h-4 w-28" />
          <SkeletonBlock className="h-3 w-40" />
        </span>
      </span>
    ),
  },
  { key: "chatbots", header: "Chatbots", cell: () => <SkeletonBlock className="h-4 w-6" /> },
  { key: "messages", header: "Messages", cell: () => <SkeletonBlock className="h-4 w-12" /> },
  { key: "input", header: "Input", cell: () => <SkeletonBlock className="h-4 w-10" /> },
  { key: "output", header: "Output", cell: () => <SkeletonBlock className="h-4 w-10" /> },
  { key: "total", header: "Total", cell: () => <SkeletonBlock className="h-4 w-10" /> },
];

/** Whole "Platform analytics" page while its data loads. */
export function PlatformAnalyticsSkeleton() {
  return (
    <div role="status" aria-label="Loading platform analytics" aria-busy="true">
      <PageHeader
        title="Platform analytics"
        description="Growth, usage and storage across the platform."
      />

      <div className="mt-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-s1 text-ink">Platform trends</h2>
          <p className="text-p3 text-ink-secondary">
            Last 14 days · switch the period to see weekly or monthly trends
          </p>
        </div>

        {/* The real period switch, "Daily" chosen. */}
        <div
          role="group"
          aria-label="Time range"
          className="bg-subtle rounded-small flex p-1"
          inert
        >
          {ranges.map((label, i) => (
            <button
              key={label}
              type="button"
              aria-pressed={i === 0}
              className={`rounded-tag text-btn-sm px-4 py-2 transition-colors ${
                i === 0 ? "bg-inverse text-on-inverse" : "text-ink-body hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <ChartCard title="New users" description="Sign-ups per day">
          <ChartAreaSkeleton bars />
        </ChartCard>
        <ChartCard
          title="Active users"
          // The API still counts active users on UTC days, even with `timezone`.
          description={`Signed in during the period ${UTC_LABEL}`}
          legend={[
            { label: "This period", dot: "bg-accent", line: true },
            { label: "Previous", dashed: true },
          ]}
        >
          <ChartAreaSkeleton />
        </ChartCard>
        <ChartCard title="Chatbots" description="Total chatbots on the platform">
          <div className="flex flex-col items-center gap-8 sm:flex-row">
            <div className="relative size-52 shrink-0">
              <SkeletonBlock className="rounded-pill size-full" />
              {/* The hole in the middle of the donut */}
              <div className="bg-card rounded-pill absolute inset-7 flex flex-col items-center justify-center gap-1">
                <SkeletonBlock className="h-6 w-14" />
                <span className="text-c1 text-ink-secondary">chatbots</span>
              </div>
            </div>
            <div className="w-full min-w-0">
              <ul className="divide-line divide-y">
                {["w-14", "w-16", "w-16", "w-12", "w-16", "w-18"].map((width, i) => (
                  <li key={i} className="flex items-center gap-3 py-3">
                    <SkeletonBlock className="rounded-xs size-3 shrink-0" />
                    <SkeletonBlock className={`h-4 ${width}`} />
                    <SkeletonBlock className="ml-auto h-5 w-8" />
                    <SkeletonBlock className="h-5 w-11" />
                  </li>
                ))}
              </ul>
              <SkeletonBlock className="mt-4 h-3.5 w-48" />
            </div>
          </div>
        </ChartCard>
        <ChartCard
          title="Messages"
          description="All chatbots, all channels"
          legend={stackOrder.map((key) => ({
            label: channelColor[key].name,
            dot: channelColor[key].dot,
          }))}
        >
          <ChartAreaSkeleton bars />
        </ChartCard>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <ChartCard
          title="Storage used"
          description="Documents across all users"
          className="xl:col-span-2"
        >
          <ChartAreaSkeleton />
        </ChartCard>
        {/* The description holds the token total, so it is a block too. */}
        <section className="bg-card rounded-card-sm border-line shadow-subtle flex flex-col border p-6">
          <h3 className="text-s1 text-ink">Tokens by model</h3>
          <div className="flex h-5 items-center">
            <SkeletonBlock className="h-3.5 w-48" />
          </div>
          <div className="mt-6 flex-1">
            <SkeletonBlock className="rounded-xs h-4 w-full" />
            <ul className="mt-3 flex flex-col gap-3">
              {["w-24", "w-32", "w-20"].map((width, i) => (
                <li
                  key={i}
                  className="border-line rounded-small flex items-center gap-3 border px-4 py-3"
                >
                  <SkeletonBlock className="rounded-pill size-2.5 shrink-0" />
                  <SkeletonBlock className={`h-4 ${width}`} />
                  <SkeletonBlock className="ml-auto h-5 w-12" />
                  <SkeletonBlock className="h-3 w-8" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <section className="bg-card rounded-card-sm border-line shadow-subtle mt-5 border p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="text-s1 text-ink">Top users by token usage</h3>
            <p className="text-p3 text-ink-secondary">
              Ranked by total tokens · last 30 days
            </p>
          </div>
          {/* "N users": the number comes from the API. */}
          <SkeletonBlock className="rounded-pill h-7 w-20" />
        </div>

        <DataTable
          className="mt-6"
          caption="Top users by token usage"
          columns={userColumns}
          rows={userRows}
          rowKey={(row) => String(row)}
        />

        {/* Same as TablePagination on page 1. The count comes from the API. */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 px-4">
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
  );
}
