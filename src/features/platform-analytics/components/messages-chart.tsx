"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatNumber } from "@/features/analytics/format";
import {
  axisTick,
  channelColor,
  edgeTicks,
  formatCompact,
  gridStroke,
  tooltipStyle,
} from "../chart-theme";
import type { ChannelKey, PlatformTrendPoint } from "../types";
import { ChartCard } from "./chart-card";

// Bottom of the stack first.
const stackOrder: ChannelKey[] = ["web-widget", "telegram", "public-link", "playground"];

/** Stacked bars of messages per point, split by channel. */
export function MessagesChart({ points }: { points: PlatformTrendPoint[] }) {
  return (
    <ChartCard
      title="Messages"
      description="All chatbots, all channels"
      legend={stackOrder.map((key) => ({
        label: channelColor[key].name,
        dot: channelColor[key].dot,
      }))}
    >
      {/* Clicks must not focus the chart (it draws a border). Hover tooltips still work. */}
      <div className="h-56" onMouseDown={(event) => event.preventDefault()}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            accessibilityLayer={false}
            data={points}
            margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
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
              tickFormatter={formatCompact}
              width={40}
            />
            <Tooltip
              cursor={{ fill: "var(--bg-subtle)" }}
              formatter={(value) => formatNumber(Number(value))}
              {...tooltipStyle}
            />
            {stackOrder.map((key, i) => (
              <Bar
                key={key}
                dataKey={key}
                name={channelColor[key].name}
                stackId="messages"
                fill={channelColor[key].fill}
                fillOpacity={channelColor[key].opacity}
                maxBarSize={28}
                radius={i === stackOrder.length - 1 ? [3, 3, 0, 0] : 0}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
