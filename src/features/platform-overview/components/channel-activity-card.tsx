import {
  ADMIN_CHANNEL_BAR,
  ADMIN_CHANNEL_LABEL,
  ADMIN_CHANNEL_ORDER,
  MONITORING_COPY,
} from "@/constants/admin-analytics";
import { formatNumber } from "@/features/analytics/format";
import type { AnalyticsChannel } from "@/features/analytics/types";
import { weeklyChange } from "../format";
import type { Monitoring } from "../types";

/** Messages today per channel, and the weekly change of the busiest channel. */
export function ChannelActivityCard({
  today,
  week,
}: {
  today: Monitoring["today"];
  week: Monitoring["week"];
}) {
  // Every channel gets a row, with 0 when the API left it out.
  const rows = ADMIN_CHANNEL_ORDER.map((channel) => ({
    channel,
    messages: today?.find((item) => item.channel === channel)?.messages ?? 0,
  }));
  const max = Math.max(...rows.map((row) => row.messages), 1);
  const change = week ? weeklyChange(week.current, week.previous) : null;
  const changeName = change
    ? ADMIN_CHANNEL_LABEL[change.channel as AnalyticsChannel]
    : "";

  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle border p-6">
      <h3 className="text-s1 text-ink">Channel activity</h3>
      <p className="text-p3 text-ink-secondary">Messages today</p>

      {today ? (
        <ul className="mt-6 flex flex-col gap-5">
          {rows.map((row) => (
            <li key={row.channel}>
              <div className="text-p4 text-ink flex items-center justify-between">
                <span>{ADMIN_CHANNEL_LABEL[row.channel]}</span>
                <span className="tabular">{formatNumber(row.messages)}</span>
              </div>
              <div
                className="bg-subtle rounded-pill mt-2 h-2 overflow-hidden"
                aria-hidden
              >
                <div
                  className={`rounded-pill h-full ${ADMIN_CHANNEL_BAR[row.channel]}`}
                  // The width depends on the data, so it cannot be a Tailwind class.
                  style={{ width: `${(row.messages / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-c1 text-danger-text mt-6">{MONITORING_COPY.loadFailed}</p>
      )}

      <div className="border-line rounded-small mt-6 border p-4">
        <p className="text-eyebrow text-ink-secondary font-mono uppercase">
          Weekly change
        </p>
        <p className="text-p3 text-ink mt-2">
          {!week
            ? MONITORING_COPY.loadFailed
            : !change
              ? MONITORING_COPY.noMessagesThisWeek
              : change.percent === null
                ? MONITORING_COPY.weeklyNew(changeName)
                : MONITORING_COPY.weeklyChange(changeName, change.percent)}
        </p>
      </div>
    </section>
  );
}
