import { ArrowDown, ArrowUp, MessageSquareText, SquareActivity, User } from "lucide-react";
import { MONITORING_COPY } from "@/constants/admin-analytics";
import { UTC_LABEL } from "@/constants/time";
import { StatCard } from "@/features/analytics/components/stat-card";
import { formatNumber } from "@/features/analytics/format";
import { percentChange } from "../format";
import type { AdminCards } from "../types";

const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});

/** Green arrow up for growth, red arrow down for a drop. A dash when there is nothing to compare with. */
function Change({ percent }: { percent: number | null }) {
  if (percent === null) return <span className="text-ink-secondary">—</span>;
  const up = percent >= 0;
  const Arrow = up ? ArrowUp : ArrowDown;
  return (
    <span
      className={`inline-flex items-center gap-1 ${up ? "text-success-text" : "text-danger-text"}`}
    >
      <Arrow className="size-4" aria-hidden />
      {Math.abs(percent)}%
    </span>
  );
}

/** "—" while the number is not there. */
const show = (value: number | undefined) =>
  value === undefined ? "—" : formatNumber(value);

/** The three tinted summary cards at the top of the page. `cards` is null when the call failed. */
export function OverviewStats({ cards }: { cards: AdminCards | null }) {
  const { users, chatbots, messages } = cards ?? {};

  return (
    <div className="flex flex-col gap-2">
      <div className="motion-stagger grid gap-5 lg:grid-cols-3">
        <StatCard
          title="Registered users"
          icon={User}
          tone="info"
          value={show(users?.registered)}
          unit="accounts"
          details={[
            // The API still counts active users on UTC days, even with `timezone`.
            { label: `Active (30 days) ${UTC_LABEL}`, value: show(users?.active) },
            { label: "Unverified", value: show(users?.unverified) },
          ]}
        />
        <StatCard
          title="Chatbots"
          icon={SquareActivity}
          tone="success"
          value={show(chatbots?.total)}
          unit="chatbots"
          details={[{ label: "Published", value: show(chatbots?.published) }]}
        />
        <StatCard
          title="Messages · all chatbots"
          icon={MessageSquareText}
          tone="accent"
          value={show(messages?.today)}
          unit={`today`}
          details={[
            {
              label: "vs yesterday",
              value: messages ? (
                <Change percent={percentChange(messages.today, messages.yesterday)} />
              ) : (
                "—"
              ),
            },
            {
              label: "This month vs last month",
              value: messages ? (
                <>
                  {compact.format(messages.thisMonth)}{" "}
                  <Change
                    percent={percentChange(messages.thisMonth, messages.lastMonth)}
                  />
                </>
              ) : (
                "—"
              ),
            },
          ]}
        />
      </div>
      {!cards && (
        <p className="text-c1 text-danger-text">{MONITORING_COPY.loadFailed}</p>
      )}
    </div>
  );
}
