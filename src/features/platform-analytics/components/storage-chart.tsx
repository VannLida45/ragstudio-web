"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  axisTick,
  edgeTicks,
  formatStorage,
  gridStroke,
  storageUnit,
  tooltipStyle,
} from "../chart-theme";
import type { PlatformTrendPoint } from "../types";
import { ChartCard } from "./chart-card";

/** Area chart of document storage used across all users. The last point has a dot. */
export function StorageChart({
  points,
  className,
}: {
  points: PlatformTrendPoint[];
  className?: string;
}) {
  const lastIndex = points.length - 1;
  // One unit for the whole axis, from the largest point, so small totals do not show as 0.
  const axisUnit = storageUnit(Math.max(0, ...points.map((p) => p.storageBytes)));

  return (
    <ChartCard
      title="Storage used"
      description="Documents across all users"
      className={className}
    >
      {/* Clicks must not focus the chart (it draws a border). Hover tooltips still work. */}
      <div className="h-56" onMouseDown={(event) => event.preventDefault()}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            accessibilityLayer={false}
            data={points}
            margin={{ top: 8, right: 24, bottom: 0, left: 0 }}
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
              tickFormatter={(value: number) => formatStorage(value, axisUnit)}
              width={60}
            />
            <Tooltip
              formatter={(value) => formatStorage(Number(value))}
              {...tooltipStyle}
            />
            <Area
              type="monotone"
              dataKey="storageBytes"
              name="Storage"
              stroke="var(--accent)"
              strokeWidth={2}
              fill="var(--accent)"
              fillOpacity={0.1}
              dot={({ cx, cy, index }) => (
                <circle
                  key={index}
                  cx={cx}
                  cy={cy}
                  r={index === lastIndex ? 6 : 0}
                  fill="var(--accent)"
                />
              )}
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
