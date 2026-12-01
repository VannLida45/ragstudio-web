import { Button } from "@/components/ui/button";
import { SkeletonBlock } from "@/components/ui/skeleton-block";
import {
  ADMIN_CHANNEL_LABEL,
  ADMIN_CHANNEL_ORDER,
} from "@/constants/admin-analytics";
import { UTC_LABEL } from "@/constants/time";

// Loading look of the 3 monitoring cards (sessions, channels, LLM status).
// The Overview and the Audit log both show them. Fixed text shows right away;
// numbers and names from the API are grey blocks of the same size.

const card = "bg-card rounded-card-sm border-line shadow-subtle border p-6";

/** Same grid as on the real pages. */
export function MonitoringCardsSkeleton() {
  return (
    <div className="grid gap-5 xl:grid-cols-3">
      <SessionsCardSkeleton />
      <ChannelActivityCardSkeleton />
      <LlmStatusCardSkeleton />
    </div>
  );
}

/** Same shape as SessionsCard. */
function SessionsCardSkeleton() {
  return (
    <section className={`${card} flex flex-col`}>
      <h3 className="text-s1 text-ink">Chat sessions today {UTC_LABEL}</h3>
      <p className="text-p3 text-ink-secondary">
        Live sessions by hour · all channels
      </p>

      <div className="mt-6 flex h-12 items-center">
        <SkeletonBlock className="rounded-small h-10 w-16" />
      </div>
      <SkeletonBlock className="h-3.5 w-36" />

      <SkeletonBlock className="rounded-small mt-4 min-h-32 flex-1" />
    </section>
  );
}

/** Same shape as ChannelActivityCard: one row and bar per channel. */
function ChannelActivityCardSkeleton() {
  return (
    <section className={card}>
      <h3 className="text-s1 text-ink">Channel activity</h3>
      <p className="text-p3 text-ink-secondary">Messages today</p>

      <ul className="mt-6 flex flex-col gap-5">
        {ADMIN_CHANNEL_ORDER.map((channel) => (
          <li key={channel}>
            <div className="text-p4 text-ink flex items-center justify-between">
              <span>{ADMIN_CHANNEL_LABEL[channel]}</span>
              <SkeletonBlock className="h-4 w-10" />
            </div>
            <SkeletonBlock className="rounded-pill mt-2 h-2 w-full" />
          </li>
        ))}
      </ul>

      <div className="border-line rounded-small mt-6 border p-4">
        <p className="text-eyebrow text-ink-secondary font-mono uppercase">
          Weekly change
        </p>
        <div className="mt-2 flex h-5 items-center">
          <SkeletonBlock className="h-3.5 w-4/5" />
        </div>
      </div>
    </section>
  );
}

/** Same shape as LlmStatusCard: server status, 3 model rows, the button. */
function LlmStatusCardSkeleton() {
  const roles = ["Default chat", "System fallback", "Embedding"];

  return (
    <section className={`${card} flex flex-col`}>
      <h3 className="text-s1 text-ink">LLM service status</h3>
      <div className="text-p3 text-ink-secondary flex flex-wrap items-center gap-2">
        <SkeletonBlock className="h-3.5 w-24" />
        <SkeletonBlock className="rounded-pill h-6 w-20" />
        <SkeletonBlock className="h-3.5 w-28" />
      </div>

      <ul className="mt-5 mb-5 flex flex-col gap-3">
        {roles.map((role) => (
          <li
            key={role}
            className="border-line rounded-small flex items-center justify-between gap-3 border px-4 py-3"
          >
            <div className="min-w-0">
              <p className="text-p4 text-ink flex items-center gap-1">
                <SkeletonBlock className="h-3.5 w-24" />
                <span>· {role}</span>
              </p>
              <SkeletonBlock className="mt-1 h-3 w-28" />
            </div>
            <SkeletonBlock className="rounded-pill h-6 w-24" />
          </li>
        ))}
      </ul>

      {/* The real outline button. `inert`: it cannot be used until the data is here. */}
      <Button
        inert
        type="button"
        variant="outline"
        className="rounded-pill text-btn-md mt-auto h-12 w-full"
      >
        Switch system fallback LLM
      </Button>
    </section>
  );
}
