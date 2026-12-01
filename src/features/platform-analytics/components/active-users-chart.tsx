"use client";

import { UTC_LABEL } from "@/constants/time";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatNumber } from "@/features/analytics/format";
import { axisTick, edgeTicks, gridStroke, tooltipStyle } from "../chart-theme";
import type { PlatformTrendPoint } from "../types";
import { ChartCard } from "./chart-card";

/** This period (solid, with dots) against the period before (dashed). */
export function ActiveUsersChart({ points }: { points: PlatformTrendPoint[] }) {
  const lastIndex = points.length - 1;
  const last = points[lastIndex];
  // No percent when the period before had 0 (or could not be loaded): there is nothing to compare.
  const change = last?.activeUsersPrevious
    ? Math.round(
        ((last.activeUsers - last.activeUsersPrevious) / last.activeUsersPrevious) * 100,
      )
    : null;
  const count = formatNumber(last?.activeUsers ?? 0);
  const badgeText =
    change === null ? count : `${count}  ${change >= 0 ? "+" : ""}${change}%`;

  return (
    <ChartCard
      title="Active users"
      // The API still counts active users on UTC days, even with `timezone`.
      description={`Signed in during the period ${UTC_LABEL}`}
      legend={[
        { label: "This period", dot: "bg-accent", line: true },
        { label: "Previous", dashed: true },
      ]}
    >
      {/* Clicks must not focus the chart (it draws a border). Hover tooltips still work. */}
      <div className="h-56" onMouseDown={(event) => event.preventDefault()}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            accessibilityLayer={false}
            data={points}
            margin={{ top: 28, right: 24, bottom: 0, left: 0 }}
          >
            <CartesianGrid vertical={false} stroke={gridStroke} />
            <XAxis
              dataKey="label"
              ticks={edgeTicks(points.map((p) => p.label))}
              interval={0}
              tickLine={false}
              axisLine={false}
              tick={axisTick}
              tickMargin={12}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={axisTick}
              tickCount={3}
              tickFormatter={formatNumber}
              width={48}
            />
            <Tooltip
              formatter={(value) => formatNumber(Number(value))}
              {...tooltipStyle}
            />
            <Line
              type="linear"
              dataKey="activeUsersPrevious"
              name="Previous"
              stroke="var(--ink-muted)"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={false}
            />
            <Line
              type="linear"
              dataKey="activeUsers"
              name="This period"
              stroke="var(--accent)"
              strokeWidth={2}
              dot={{ r: 3.5, fill: "var(--bg-card)", strokeWidth: 1.5 }}
              activeDot={{ r: 5 }}
              label={({ x, y, index }) =>
                index === lastIndex ? (
                  // Black badge above the last point, e.g. "835  +25%".
                  <g transform={`translate(${Number(x) - 76}, ${Number(y) - 34})`}>
                    <rect width={76} height={24} rx={6} fill="var(--bg-inverse)" />
                    <text
                      x={38}
                      y={16}
                      textAnchor="middle"
                      fill="var(--ink-inverse)"
                      fontSize={11}
                      fontWeight={700}
                      style={{ whiteSpace: "pre" }}
                    >
                      {badgeText}
                    </text>
                  </g>
                ) : (
                  <g />
                )
              }
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
