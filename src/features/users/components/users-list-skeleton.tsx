import {
  ChevronDown,
  ListFilter,
  UserCheck,
  UserRoundX,
  Users,
  UserX,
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
import { USER_INACTIVE_DAYS, USERS_SCREEN_COPY } from "@/constants/users";
import { cn } from "@/lib/utils";

// Loading screen for the admin Users list. Same layout as UsersList:
// fixed text shows right away, numbers and rows are grey blocks.
// Filters, the Manage button and page buttons look real, but `inert` keeps
// them from being used until the data is here.

const columns = [
  "User",
  "Sign-up",
  "Status",
  "Bots",
  "Storage",
  `Msgs / mo`,
  "Last login",
  "Created",
  "Quota",
  "Action",
];

const rowCount = 5;

function SummaryCardSkeleton({
  tone,
  icon,
  title,
  note,
}: {
  tone: string;
  icon: React.ReactNode;
  title: string;
  /** Null when the note comes from the API. */
  note: string | null;
}) {
  return (
    <section className={cn(tone, "rounded-card-sm border-line border p-5")}>
      <div className="flex items-center gap-3">
        <span className="bg-card rounded-small flex size-11 shrink-0 items-center justify-center">
          {icon}
        </span>
        <h2 className="text-p3 text-ink font-bold">{title}</h2>
      </div>
      <SkeletonBlock className="rounded-small mt-5 h-10 w-24" />
      {note ? (
        <p className="text-c1 text-ink-secondary mt-1">{note}</p>
      ) : (
        <SkeletonBlock className="mt-1 h-4 w-32" />
      )}
    </section>
  );
}

/** Same look as the real ModerationSelect with its default "All". */
function SelectShape({ prefix, className }: { prefix: string; className: string }) {
  return (
    <button
      type="button"
      className={cn(
        "rounded-input border-line bg-card text-p3 text-ink flex h-12 items-center gap-2 border px-4",
        className,
      )}
    >
      <span className="flex flex-1 items-center gap-2 truncate text-left">
        <span className="text-ink-secondary">{prefix} </span>
        <ListFilter className="size-4 shrink-0" aria-hidden />
        <span className="text-ink font-bold">All</span>
      </span>
      <ChevronDown className="text-ink-muted size-4 shrink-0" aria-hidden />
    </button>
  );
}

/** Same look as the real FilterChip when it is off (the default). */
function ChipShape({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={false}
      className="rounded-input text-p4 border-line bg-card text-ink hover:bg-subtle h-12 border px-4 transition-colors"
    >
      {children}
    </button>
  );
}

export function UsersListSkeleton() {
  return (
    <div role="status" aria-label={USERS_SCREEN_COPY.loading} aria-busy="true">
      <PageHeader
        title="Users"
        description="Manage accounts, status, sessions and sign-in security for every user."
      />

      <div className="mt-8 flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCardSkeleton
            tone="bg-accent-tint"
            icon={<Users className="text-accent size-5" aria-hidden />}
            title="Total users"
            note="Registered accounts"
          />
          <SummaryCardSkeleton
            tone="bg-success-tint"
            icon={<UserCheck className="text-success-text size-5" aria-hidden />}
            title="Active users"
            note={null}
          />
          <SummaryCardSkeleton
            tone="bg-warning-tint"
            icon={<UserRoundX className="text-warning-text size-5" aria-hidden />}
            title="Unverified users"
            note="Cannot sign in"
          />
          <SummaryCardSkeleton
            tone="bg-danger-tint"
            icon={<UserX className="text-danger-text size-5" aria-hidden />}
            title="Suspended users"
            note="Chatbots offline"
          />
        </div>

        <section className="bg-card rounded-card-sm border-line shadow-subtle border p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-h5 text-ink">All users</h2>
              <p className="text-p4 text-ink-secondary mt-1">
                Filter and manage user accounts
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3" inert>
              <SelectShape prefix="Status:" className="w-60 max-w-full" />
              <SelectShape prefix="Sign-up:" className="w-48 max-w-full" />
              <ChipShape>Over quota</ChipShape>
              <ChipShape>Inactive {USER_INACTIVE_DAYS}+ days</ChipShape>
            </div>
          </div>

          {/* Same header bar and cell paddings as the DataTable in UsersList. */}
          <Table className="text-p3 mt-6" aria-hidden>
            <TableHeader className="[&_tr]:border-0">
              <TableRow className="hover:bg-transparent">
                {columns.map((header) => (
                  <TableHead
                    key={header}
                    className="bg-inverse text-on-inverse text-eyebrow first:rounded-l-small last:rounded-r-small h-12 px-3 font-mono uppercase"
                  >
                    {header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: rowCount }, (_, row) => (
                <TableRow key={row} className="border-line hover:bg-transparent">
                  <TableCell className="px-3 py-5 whitespace-normal">
                    <span className="flex items-center gap-3">
                      <SkeletonBlock className="rounded-pill size-10 shrink-0" />
                      <span className="flex min-w-24 flex-col gap-1.5">
                        <SkeletonBlock className="h-4 w-28" />
                        <SkeletonBlock className="h-3 w-40" />
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className="px-3 py-5">
                    <SkeletonBlock className="h-4 w-14" />
                  </TableCell>
                  <TableCell className="px-3 py-5">
                    <SkeletonBlock className="rounded-pill h-6 w-20" />
                  </TableCell>
                  <TableCell className="px-3 py-5">
                    <SkeletonBlock className="h-4 w-6" />
                  </TableCell>
                  <TableCell className="px-3 py-5">
                    <SkeletonBlock className="h-4 w-14" />
                  </TableCell>
                  <TableCell className="px-3 py-5">
                    <SkeletonBlock className="h-4 w-12" />
                  </TableCell>
                  <TableCell className="px-3 py-5">
                    <SkeletonBlock className="h-4 w-20" />
                  </TableCell>
                  <TableCell className="px-3 py-5">
                    <SkeletonBlock className="h-4 w-20" />
                  </TableCell>
                  <TableCell className="px-3 py-5">
                    <SkeletonBlock className="h-4 w-24" />
                  </TableCell>
                  <TableCell className="px-3 py-5">
                    {/* Same button as the real row. Its label never changes. */}
                    <Button
                      type="button"
                      variant="outline"
                      className="bg-card rounded-pill text-btn-sm h-10 px-5"
                      inert
                    >
                      Manage
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* Same as TablePagination on page 1. The count comes from the API. */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex h-5 items-center">
              <SkeletonBlock className="h-4 w-44" />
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
