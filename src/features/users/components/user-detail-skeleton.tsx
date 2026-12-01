import Link from "next/link";
import { CircleArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SkeletonBlock } from "@/components/ui/skeleton-block";
import { USERS_SCREEN_COPY } from "@/constants/users";
import { cn } from "@/lib/utils";

// Loading screen for the admin User detail. Same layout as UserDetail:
// titles show right away, the user's data is grey blocks. The action buttons
// look real, but `inert` keeps them from being used until the data is here.

/** Same classes as the outline buttons in UserDetail. */
const outlineButtonClass = "bg-card rounded-pill text-btn-sm h-11 px-5";

/** Same shape as UsageCard: title, number, optional bar, note. */
function UsageCardSkeleton({ title, meter }: { title: string; meter: boolean }) {
  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle flex flex-col gap-3 border p-6">
      <h3 className="text-p4 text-ink font-bold">{title}</h3>
      <SkeletonBlock className="h-7 w-24" />
      {meter && <SkeletonBlock className="rounded-pill h-1.5 w-full" />}
      <SkeletonBlock className="h-4 w-40 max-w-full" />
    </section>
  );
}

/** Same shape as ListCard: title, count line, rows split by thin lines. */
function ListCardSkeleton({ title, end }: { title: string; end: "bot" | "session" }) {
  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle border p-6">
      <h3 className="text-s1 text-ink">{title}</h3>
      <SkeletonBlock className="mt-1 h-4 w-52 max-w-full" />
      <ul className="border-line divide-line mt-4 divide-y border-t">
        {["w-32", "w-40", "w-28"].map((width, row) => (
          <li key={row} className="flex items-center justify-between gap-4 py-3">
            <span className="flex min-w-0 flex-col gap-1.5">
              <SkeletonBlock className={cn("h-4", width)} />
              <SkeletonBlock className="h-3 w-44 max-w-full" />
            </span>
            <span className="flex shrink-0 items-center gap-3">
              {end === "bot" ? (
                <>
                  <SkeletonBlock className="h-3 w-24" />
                  <SkeletonBlock className="rounded-pill h-6 w-16" />
                </>
              ) : (
                <SkeletonBlock className="h-3 w-32" />
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function UserDetailSkeleton() {
  return (
    <div role="status" aria-label={USERS_SCREEN_COPY.loading} aria-busy="true">
      <PageHeader
        title="User detail"
        description="Profile, status, quota, chatbots and sessions for one user."
      />

      <div className="mt-8 flex flex-col gap-6">
        {/* Same as AppBreadcrumb; only the user's name is still loading. */}
        <div className="flex items-center gap-2">
          <Link
            href="/admin/users"
            aria-label="Go back"
            className="text-ink-muted hover:text-ink"
          >
            <CircleArrowLeft className="size-4" aria-hidden />
          </Link>
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/admin/users">Users</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <SkeletonBlock className="h-4 w-28" />
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        <section className="bg-card rounded-card-sm border-line shadow-subtle flex flex-wrap items-center justify-between gap-6 border p-6">
          <div className="flex min-w-0 items-center gap-4">
            <SkeletonBlock className="rounded-small size-14 shrink-0" />
            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <SkeletonBlock className="h-6 w-40" />
                <SkeletonBlock className="rounded-pill h-6 w-20" />
              </div>
              <SkeletonBlock className="h-4 w-96 max-w-full" />
            </div>
          </div>

          <div className="flex flex-wrap gap-2" inert>
            <Button type="button" variant="outline" className={outlineButtonClass}>
              Set quota
            </Button>
            <Button type="button" variant="outline" className={outlineButtonClass}>
              Force logout all
            </Button>
            <Button type="button" variant="outline" className={outlineButtonClass}>
              Reset MFA
            </Button>
            {/* "Suspend user" or "Reactivate user" depends on the user's status. */}
            <SkeletonBlock className="rounded-pill h-11 w-36" />
          </div>
        </section>

        <div className="grid gap-5 md:grid-cols-3">
          <UsageCardSkeleton title="Chatbots" meter />
          <UsageCardSkeleton title="Storage" meter />
          <UsageCardSkeleton title={`Messages this month`} meter={false} />
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <ListCardSkeleton title="Chatbots" end="bot" />
          <ListCardSkeleton title="Active sessions" end="session" />
        </div>
      </div>
    </div>
  );
}
