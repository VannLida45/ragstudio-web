import { ArrowRight, MessageSquareText, SquareActivity, User } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { UTC_LABEL } from "@/constants/time";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { SkeletonBlock } from "@/components/ui/skeleton-block";
import { MonitoringCardsSkeleton } from "./monitoring-cards-skeleton";

// Loading screen for the admin "Platform overview". Each block has the same
// size and place as the real content, so the page does not jump when data arrives.

/** Same shape as StatCard: real title, icon, unit and labels; blocks for numbers. */
function StatCardSkeleton({
  title,
  icon: Icon,
  tint,
  iconColor,
  unit,
  labels,
}: {
  title: string;
  icon: LucideIcon;
  tint: string;
  iconColor: string;
  unit: string;
  labels: string[];
}) {
  return (
    <section className={`rounded-card-sm border-line border p-6 ${tint}`}>
      <div className="flex items-center gap-3">
        <span className="bg-card rounded-small flex size-10 shrink-0 items-center justify-center">
          <Icon className={`size-5 ${iconColor}`} aria-hidden />
        </span>
        <h2 className="text-p2 text-ink">{title}</h2>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <div className="flex h-12 items-center">
          <SkeletonBlock className="rounded-small h-10 w-24" />
        </div>
        <span className="text-p3 text-ink-secondary">{unit}</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {labels.map((label) => (
          <div key={label} className="bg-card rounded-small flex flex-col px-4 py-3">
            <div className="flex h-7 items-center">
              <SkeletonBlock className="h-5 w-16" />
            </div>
            <span className="text-c1 text-ink-secondary">{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Same shape as AttentionCard. The real button shows, but `inert` keeps it from being used. */
function AttentionCardSkeleton({
  eyebrow,
  action,
  note,
}: {
  eyebrow: string;
  action: string;
  /** Null when the note holds a number from the API. */
  note: string | null;
}) {
  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle flex items-end justify-between gap-4 border p-6">
      <div>
        <p className="text-eyebrow text-ink-secondary font-mono uppercase">
          {eyebrow}
        </p>
        <div className="mt-2 flex h-12 items-center">
          <SkeletonBlock className="rounded-small h-10 w-16" />
        </div>
        {note ? (
          <p className="text-p3 text-ink-secondary mt-2">{note}</p>
        ) : (
          <div className="mt-2 flex h-5 items-center">
            <SkeletonBlock className="h-3.5 w-56 max-w-full" />
          </div>
        )}
      </div>
      <Button inert type="button" className="rounded-pill text-btn-sm h-10 px-5">
        {action}
        <ArrowRight aria-hidden />
      </Button>
    </section>
  );
}

/** Whole "Platform overview" page while its numbers load. */
export function PlatformOverviewSkeleton() {
  return (
    <div role="status" aria-label="Loading platform overview" aria-busy="true">
      <PageHeader
        title="Platform overview"
        description="Users, chatbots, platform messages, open reports and pending appeals."
      />

      <div className="mt-8 flex flex-col gap-5">
        <div className="grid gap-5 lg:grid-cols-3">
          <StatCardSkeleton
            title="Registered users"
            icon={User}
            tint="bg-info-tint"
            iconColor="text-info-text"
            unit="accounts"
            labels={[`Active (30 days) ${UTC_LABEL}`, "Unverified"]}
          />
          <StatCardSkeleton
            title="Chatbots"
            icon={SquareActivity}
            tint="bg-success-tint"
            iconColor="text-success-text"
            unit="chatbots"
            labels={["Published"]}
          />
          <StatCardSkeleton
            title="Messages · all chatbots"
            icon={MessageSquareText}
            tint="bg-accent-tint"
            iconColor="text-accent"
            unit={`today`}
            labels={["vs yesterday", "This month vs last month"]}
          />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <AttentionCardSkeleton
            eyebrow="Open reports"
            action="Review reports"
            note={null}
          />
          <AttentionCardSkeleton
            eyebrow="Pending appeals"
            action="Review appeals"
            note="Owners waiting for a response"
          />
        </div>

        <MonitoringCardsSkeleton />
      </div>
    </div>
  );
}
