"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatNumber } from "@/features/analytics/format";
import { axisTick, edgeTicks, gridStroke, tooltipStyle } from "../chart-theme";
import type { PlatformTrendPoint } from "../types";
import { ChartCard } from "./chart-card";

/** Bars of sign-ups per point. The last (current) bar is dark and shows its value. */
export function NewUsersChart({
  points,
  unit,
}: {
  points: PlatformTrendPoint[];
  unit: string;
}) {
  const lastIndex = points.length - 1;

  return (
    <ChartCard title="New users" description={`Sign-ups per ${unit}`}>
      {/* Clicks must not focus the chart (it draws a border). Hover tooltips still work. */}
      <div className="h-56" onMouseDown={(event) => event.preventDefault()}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            accessibilityLayer={false}
            data={points}
            margin={{ top: 20, right: 0, bottom: 0, left: 0 }}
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
              width={40}
            />
            <Tooltip
              cursor={{ fill: "var(--bg-subtle)" }}
              formatter={(value) => formatNumber(Number(value))}
              {...tooltipStyle}
            />
            <Bar
              dataKey="newUsers"
              name="New users"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
              label={({ x, y, width, value, index }) =>
                index === lastIndex ? (
                  <text
                    x={Number(x) + Number(width) / 2}
                    y={Number(y) - 8}
                    textAnchor="middle"
                    fill="var(--accent)"
                    fontSize={12}
                    fontWeight={700}
                  >
                    {formatNumber(Number(value))}
                  </text>
                ) : (
                  <g />
                )
              }
            >
              {points.map((point, index) => (
                <Cell
                  key={point.label}
                  fill="var(--accent)"
                  fillOpacity={index === lastIndex ? 1 : 0.22}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
