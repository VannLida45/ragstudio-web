import { MONITORING_COPY } from "@/constants/admin-analytics";
import { CountUp } from "@/components/ui/count-up";
import { UTC_LABEL } from "@/constants/time";
import { formatNumber } from "@/features/analytics/format";
import type { LiveSessions } from "../types";
import { SessionsToday } from "./sessions-today";

/** Live guest sessions now, today's peak and a chart of sessions per hour today. */
export function SessionsCard({ sessions }: { sessions: LiveSessions | null }) {
  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle flex flex-col border p-6">
      <h3 className="text-s1 text-ink">Chat sessions today {UTC_LABEL}</h3>
      <p className="text-p3 text-ink-secondary">
        Live sessions by hour · all channels
      </p>

      <p className="text-h2 text-ink tabular mt-6">
        {sessions ? <CountUp value={formatNumber(sessions.now)} /> : "—"}
      </p>
      {sessions ? (
        <SessionsToday
          peak={sessions.peak}
          byHour={sessions.byHour ?? []}
          // The browser switches to the viewer's own time zone after it loads.
          serverTimeZone={Intl.DateTimeFormat().resolvedOptions().timeZone}
        />
      ) : (
        <p className="text-c1 text-danger-text mt-1">{MONITORING_COPY.loadFailed}</p>
      )}
    </section>
  );
}
