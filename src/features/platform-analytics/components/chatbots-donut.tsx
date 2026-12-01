"use client";

import { Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatNumber, percentOf } from "@/features/analytics/format";
import type { ChatbotStatus } from "@/constants/chatbot";
import type { ChatbotGroup } from "../types";
import { ChartCard } from "./chart-card";

// `dot` is a Tailwind class for the list; `fill` is the same color for the chart.
// The status pill colors from CLAUDE.md: ACTIVE success, PAUSED warning,
// PENDING info, DRAFT neutral, DISABLED danger.
const groupColor: Record<ChatbotStatus, { dot: string; fill: string; opacity: number }> = {
  ACTIVE: { dot: "bg-success", fill: "var(--success)", opacity: 1 },
  PAUSED: { dot: "bg-warning", fill: "var(--warning)", opacity: 1 },
  PENDING: { dot: "bg-info-text", fill: "var(--info-text)", opacity: 1 },
  DRAFT: { dot: "bg-neutral-text", fill: "var(--neutral-text)", opacity: 1 },
  DISABLED: { dot: "bg-danger-text", fill: "var(--danger-text)", opacity: 1 },
};

/** The card shown when the mouse is over a slice: that group's name, count and share. */
function SliceTooltip({
  group,
  total,
}: {
  group?: ChatbotGroup;
  total: number;
}) {
  if (!group) return null;

  return (
    <div className="bg-card border-line rounded-small shadow-elevated border px-3 py-2 whitespace-nowrap">
      <p className="text-p4 text-ink flex items-center gap-2 font-bold">
        <span
          className={`rounded-xs size-3 shrink-0 ${groupColor[group.key].dot}`}
          aria-hidden
        />
        {group.name}
      </p>
      <p className="text-c1 text-ink-secondary mt-0.5">
        {formatNumber(group.count)} chatbots · {percentOf(group.count, total)}%
      </p>
    </div>
  );
}

/** Donut of all chatbots on the platform, with a list of each group's count and share. */
export function ChatbotsDonut({
  groups,
  created,
  period,
}: {
  groups: ChatbotGroup[];
  /** Chatbots created in the period. Null when the trends could not be loaded. */
  created: number | null;
  period: string;
}) {
  const total = groups.reduce((sum, g) => sum + g.count, 0);
  // Recharts reads each slice's color from its `fill` field. A group with no count has no slice.
  const slices = groups.filter((g) => g.count !== null).map((g) => ({
    ...g,
    fill: groupColor[g.key].fill,
    fillOpacity: groupColor[g.key].opacity,
  }));

  return (
    <ChartCard title="Chatbots" description="Total chatbots on the platform">
      <div className="flex flex-col items-center gap-8 sm:flex-row">
        {/* Hover shows a slice's numbers. Keyboard users get the same numbers from the list beside it. */}
        <div
          className="relative size-52 shrink-0"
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
                    <SliceTooltip group={payload?.[0]?.payload} total={total} />
                  ) : null
                }
              />
              <Pie
                data={slices}
                dataKey="count"
                nameKey="name"
                innerRadius="70%"
                outerRadius="100%"
                startAngle={90}
                endAngle={-270}
                paddingAngle={1}
                stroke="var(--bg-card)"
                strokeWidth={2}
                isAnimationActive="auto"
                animationDuration={900}
                rootTabIndex={-1}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-h5 text-ink tabular font-bold">
              {formatNumber(total)}
            </span>
            <span className="text-c1 text-ink-secondary">chatbots</span>
          </div>
        </div>

        <div className="w-full min-w-0">
          <ul className="divide-line divide-y">
            {groups.map((g) => (
              <li key={g.key} className="flex items-center gap-3 py-3">
                <span
                  className={`rounded-xs size-3 shrink-0 ${groupColor[g.key].dot}`}
                  aria-hidden
                />
                <span className="text-p4 text-ink">{g.name}</span>
                <span className="text-s2 text-ink tabular ml-auto">
                  {formatNumber(g.count)}
                </span>
                <span className="bg-muted rounded-tag text-c1 text-ink-body w-11 py-0.5 text-center">
                  {`${percentOf(g.count, total)}%`}
                </span>
              </li>
            ))}
          </ul>
          {created !== null && (
            <p className="text-c1 text-ink-secondary mt-4">
              +{formatNumber(created)} created in the {period}
            </p>
          )}
        </div>
      </div>
    </ChartCard>
  );
}
