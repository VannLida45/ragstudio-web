import {
  ChevronDown,
  ListFilter,
  MessagesSquare,
  UserRoundCheck,
  UserRoundX,
  XIcon,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { SkeletonBlock } from "@/components/ui/skeleton-block";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ADMIN_APPEAL_COPY, ADMIN_APPEAL_SCREEN_COPY } from "@/constants/appeals";
import { cn } from "@/lib/utils";

// Loading screen for the admin Appeals page. Fixed text shows right away;
// everything that comes from the API is a grey block of the same size.
// Filters and buttons look real, but `inert` keeps them from being used until
// the data is here. Reject / Approve only show for a pending appeal, so they
// stay grey.

const columns = ["Chatbot", "Owner", "Message", "Submitted", "Status", "Action"];

const headClass =
  "bg-inverse text-on-inverse text-eyebrow first:rounded-l-small last:rounded-r-small h-12 px-4 font-mono uppercase";

/** Widths for the chatbot name and the message, so the rows do not look copied. */
const rowWidths = [
  { name: "w-28", message: "w-56" },
  { name: "w-36", message: "w-64" },
  { name: "w-24", message: "w-48" },
  { name: "w-32", message: "w-60" },
  { name: "w-28", message: "w-52" },
];

/** Same shape as SummaryCard: tinted card, icon box, title, big number, note. */
function SummaryCardSkeleton({
  tone,
  icon,
  title,
  note,
}: {
  tone: string;
  icon: React.ReactNode;
  title: string;
  note: string;
}) {
  return (
    <section className={cn("rounded-card-sm border-line border p-6", tone)}>
      <div className="flex items-center gap-3">
        <span className="bg-card rounded-small flex size-12 shrink-0 items-center justify-center">
          {icon}
        </span>
        <h2 className="text-p2 text-ink">{title}</h2>
      </div>
      <SkeletonBlock className="rounded-small bg-card mt-6 h-10 w-16" />
      <p className="text-p3 text-ink-secondary mt-1">{note}</p>
    </section>
  );
}

/** Same shape as the "Appeal detail" drawer, shown on /admin/appeals/[appealId]. */
function DrawerSkeleton() {
  const fields = [
    ADMIN_APPEAL_COPY.chatbot,
    ADMIN_APPEAL_COPY.submitted,
    ADMIN_APPEAL_COPY.disableReason,
  ];

  return (
    <div className="bg-card border-line rounded-l-card-sm shadow-modal fixed inset-y-0 right-0 z-50 flex h-full w-full flex-col overflow-y-auto border-l p-8 sm:max-w-xl">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col items-start gap-3">
          <p className="text-h4 text-ink">{ADMIN_APPEAL_COPY.detailTitle}</p>
          <SkeletonBlock className="rounded-pill h-6 w-20" />
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          className="rounded-pill"
          aria-label="Close"
          inert
        >
          <XIcon className="size-5" aria-hidden />
        </Button>
      </div>

      <dl className="mt-8 flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <dt className="text-eyebrow text-ink-muted font-mono uppercase">
            {ADMIN_APPEAL_COPY.owner}
          </dt>
          <dd className="flex items-center gap-3">
            <SkeletonBlock className="rounded-pill size-10 shrink-0" />
            <span className="flex flex-col gap-1.5">
              <SkeletonBlock className="h-4 w-32" />
              <SkeletonBlock className="h-3 w-44" />
            </span>
          </dd>
        </div>
        {fields.map((label) => (
          <div key={label} className="flex flex-col gap-1.5">
            <dt className="text-eyebrow text-ink-muted font-mono uppercase">
              {label}
            </dt>
            <dd>
              <SkeletonBlock className="h-4 w-60 max-w-full" />
            </dd>
          </div>
        ))}
        <div className="flex flex-col gap-1.5">
          <dt className="text-eyebrow text-ink-muted font-mono uppercase">
            {ADMIN_APPEAL_COPY.message}
          </dt>
          <dd className="flex flex-col gap-2">
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-2/3" />
          </dd>
        </div>
      </dl>

      <div className="mt-auto flex justify-end gap-3 pt-8">
        <SkeletonBlock className="rounded-pill h-10 w-24" />
        <SkeletonBlock className="rounded-pill h-10 w-28" />
      </div>
    </div>
  );
}

/**
 * Whole Appeals page: real header, card titles and column names, grey blocks
 * for numbers and rows. `withDrawer` also shows the detail drawer, for the
 * /admin/appeals/[appealId] link that opens on one appeal.
 */
export function AdminAppealsSkeleton({ withDrawer = false }: { withDrawer?: boolean }) {
  return (
    <div role="status" aria-label={ADMIN_APPEAL_SCREEN_COPY.loading} aria-busy="true">
      <PageHeader
        title={ADMIN_APPEAL_COPY.title}
        description={ADMIN_APPEAL_COPY.description}
      />

      <div className="mt-8 flex flex-col gap-5">
        <div className="grid gap-5 lg:grid-cols-3">
          <SummaryCardSkeleton
            tone="bg-warning-tint"
            icon={<MessagesSquare className="text-warning-text size-6" aria-hidden />}
            title={ADMIN_APPEAL_COPY.pendingTitle}
            note={ADMIN_APPEAL_COPY.pendingNote}
          />
          <SummaryCardSkeleton
            tone="bg-success-tint"
            icon={<UserRoundCheck className="text-success-text size-6" aria-hidden />}
            title={ADMIN_APPEAL_COPY.approvedTitle}
            note={ADMIN_APPEAL_COPY.approvedNote}
          />
          <SummaryCardSkeleton
            tone="bg-danger-tint"
            icon={<UserRoundX className="text-danger-text size-6" aria-hidden />}
            title={ADMIN_APPEAL_COPY.rejectedTitle}
            note={ADMIN_APPEAL_COPY.rejectedNote}
          />
        </div>

        <section className="bg-card rounded-card-sm border-line shadow-subtle border p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-h5 text-ink">{ADMIN_APPEAL_COPY.listTitle}</h2>
              <p className="text-p3 text-ink-secondary mt-1">
                {ADMIN_APPEAL_COPY.listNote}
              </p>
            </div>
            {/* Same look as the real status filter, default "All". */}
            <button
              type="button"
              className="rounded-input border-line bg-card text-p3 text-ink flex h-12 w-56 max-w-full items-center gap-2 border px-4"
              inert
            >
              <span className="flex flex-1 items-center gap-2 truncate text-left">
                <span className="text-ink-secondary">Status: </span>
                <ListFilter className="size-4 shrink-0" aria-hidden />
                <span className="text-ink font-bold">All</span>
              </span>
              <ChevronDown className="text-ink-muted size-4 shrink-0" aria-hidden />
            </button>
          </div>

          <Table className="text-p3 mt-6" aria-hidden inert>
            <TableHeader className="[&_tr]:border-0">
              <TableRow className="hover:bg-transparent">
                {columns.map((column) => (
                  <TableHead key={column} className={headClass}>
                    {column}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rowWidths.map((widths, row) => (
                <TableRow key={row} className="border-line hover:bg-transparent">
                  <TableCell className="px-4 py-5">
                    <SkeletonBlock className={cn("h-4", widths.name)} />
                  </TableCell>
                  <TableCell className="px-4 py-5">
                    <span className="flex items-center gap-3">
                      <SkeletonBlock className="rounded-pill size-10 shrink-0" />
                      <span className="flex flex-col gap-1.5">
                        <SkeletonBlock className="h-4 w-28" />
                        <SkeletonBlock className="h-3 w-40" />
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className="px-4 py-5">
                    <span className="flex max-w-sm flex-col gap-1.5">
                      <SkeletonBlock className="h-4 w-full" />
                      <SkeletonBlock className={cn("h-4", widths.message)} />
                    </span>
                  </TableCell>
                  <TableCell className="px-4 py-5">
                    <SkeletonBlock className="h-4 w-24" />
                  </TableCell>
                  <TableCell className="px-4 py-5">
                    <SkeletonBlock className="rounded-pill h-6 w-20" />
                  </TableCell>
                  <TableCell className="px-4 py-5">
                    {/* Same button as the real row. Its label never changes. */}
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-pill text-btn-sm h-10 px-5"
                    >
                      {ADMIN_APPEAL_COPY.view}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* "Showing x of y appeals" and the page buttons */}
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

      {withDrawer && <DrawerSkeleton />}
    </div>
  );
}
