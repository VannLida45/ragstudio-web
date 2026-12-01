"use client";

import { useTranslations } from "@/i18n/client";
import { Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatNumber, percentOf } from "../format";
import type { ChannelKey, ChannelStat } from "../types";

// `dot` is a Tailwind class for the list; `fill` is the same color for the chart.
const channelColor: Record<ChannelKey, { dot: string; fill: string }> = {
  "public-link": { dot: "bg-accent", fill: "var(--accent)" },
  "web-widget": { dot: "bg-warning", fill: "var(--warning)" },
  telegram: { dot: "bg-info-text", fill: "var(--info-text)" },
  playground: { dot: "bg-success", fill: "var(--success)" },
};

/** The card shown when the mouse is over a slice: that channel's name, messages, share and sessions. */
function SliceTooltip({
  channel,
  total,
}: {
  channel?: ChannelStat;
  total: number;
}) {
  const t = useTranslations("analytics");
  if (!channel) return null;

  return (
    <div className="bg-card border-line rounded-small shadow-elevated border px-3 py-2 whitespace-nowrap">
      <p className="text-p4 text-ink flex items-center gap-2 font-bold">
        <span
          className={`rounded-pill size-3 shrink-0 ${channelColor[channel.key].dot}`}
          aria-hidden
        />
        {t(`channels.${channel.key}`)}
      </p>
      <p className="text-c1 text-ink-secondary mt-0.5">
        {t("channelBreakdown.messagesShare", {
          count: channel.messages,
          percent: percentOf(channel.messages, total),
        })}
      </p>
      <p className="text-c1 text-ink-secondary">
        {t("channelBreakdown.sessions", { count: channel.sessions })}
      </p>
    </div>
  );
}

/** Donut of messages per channel, with a list of each channel's share beside it. */
export function ChannelBreakdown({ channels }: { channels: ChannelStat[] }) {
  const t = useTranslations("analytics");
  const total = channels.reduce((sum, c) => sum + c.messages, 0);
  // Recharts reads each slice's color from its `fill` field.
  const slices = channels.map((c) => ({ ...c, fill: channelColor[c.key].fill }));

  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle h-full border p-6">
      <h2 className="text-s1 text-ink">{t("channelBreakdown.title")}</h2>
      <p className="text-p3 text-ink-secondary">
        {t("channelBreakdown.subtitle")}{" "}
        <span className="text-c2 text-ink-muted">{t("common.utc")}</span>
      </p>

      {/* Donut on the left, the list on the right (stacked on phones). */}
      <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
        {/* Hover shows a slice's numbers. Keyboard users get the same numbers from the list below. */}
        <div
          className="relative size-44 shrink-0"
          // A click would focus the slice, and the browser draws a box around it.
          onMouseDown={(event) => event.preventDefault()}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart accessibilityLayer={false}>
              <Tooltip
                isAnimationActive={false}
                allowEscapeViewBox={{ x: true, y: true }}
                wrapperStyle={{ zIndex: 10 }}
                content={({ active, payload }) =>
                  active ? (
                    <SliceTooltip channel={payload?.[0]?.payload} total={total} />
                  ) : null
                }
              />
              <Pie
                data={slices}
                dataKey="messages"
                nameKey="name"
                innerRadius="72%"
                outerRadius="100%"
                startAngle={90}
                endAngle={-270}
                paddingAngle={2}
                stroke="none"
                isAnimationActive="auto"
                animationDuration={900}
                rootTabIndex={-1}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-h5 text-ink tabular">
              {formatNumber(total)}
            </span>
            <span className="text-c1 text-ink-secondary">
              {t("channelBreakdown.messages")}
            </span>
          </div>
        </div>
      <ul className="divide-line w-full min-w-0 flex-1 divide-y">
        {channels.map((c) => (
          <li key={c.key} className="flex items-center gap-3 py-3">
            <span
              className={`rounded-pill size-3 shrink-0 ${channelColor[c.key].dot}`}
              aria-hidden
            />
            <div className="min-w-0">
              <p className="text-p4 text-ink">{t(`channels.${c.key}`)}</p>
              <p className="text-c1 text-ink-secondary">
                {t("channelBreakdown.sessions", { count: c.sessions })}
              </p>
            </div>
            <span className="bg-muted rounded-pill text-c1 text-ink-body ml-auto px-2 py-0.5">
              {percentOf(c.messages, total)}%
            </span>
            <span className="text-s2 text-ink tabular w-14 text-right">
              {formatNumber(c.messages)}
            </span>
          </li>
        ))}
      </ul>
      </div>
    </section>
  );
}
