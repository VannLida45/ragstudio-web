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
import { MONITORING_COPY } from "@/constants/admin-analytics";
import { formatNumber } from "@/features/analytics/format";
import {
  axisTick,
  edgeTicks,
  gridStroke,
  tooltipStyle,
} from "@/features/platform-analytics/chart-theme";
import { useViewerTimeZone } from "@/hooks/use-viewer-time-zone";
import { timeInZone } from "../format";
import type { LiveSessions } from "../types";

/**
 * Today's peak and the bars of sessions per hour. The API gives UTC hours;
 * they show in the viewer's time zone.
 */
export function SessionsToday({
  peak,
  byHour,
  serverTimeZone,
}: {
  peak: LiveSessions["peak"];
  byHour: NonNullable<LiveSessions["byHour"]>;
  serverTimeZone: string;
}) {
  const timeZone = useViewerTimeZone(serverTimeZone);
  const bars = byHour.map((hour) => ({
    label: timeInZone(hour.hour, timeZone),
    sessions: hour.sessions,
  }));
  const lastIndex = bars.length - 1;
  const hasSessions = bars.some((bar) => bar.sessions > 0);

  return (
    <>
      {peak?.at && (
        <p className="text-p3 text-ink-secondary">
          Peak today {formatNumber(peak.sessions)} at {timeInZone(peak.at, timeZone)}
        </p>
      )}

      {hasSessions ? (
        // Clicks must not focus the chart (it draws a border). Hover tooltips still work.
        <div className="mt-4 h-32 flex-1" onMouseDown={(event) => event.preventDefault()}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart accessibilityLayer={false} data={bars} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke={gridStroke} />
              <XAxis
                dataKey="label"
                ticks={edgeTicks(bars.map((bar) => bar.label))}
                interval={0}
                tickLine={false}
                axisLine={false}
                tick={axisTick}
                tickMargin={8}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={axisTick}
                tickCount={3}
                allowDecimals={false}
                tickFormatter={formatNumber}
                width={32}
              />
              <Tooltip
                cursor={{ fill: "var(--bg-subtle)" }}
                formatter={(value) => formatNumber(Number(value))}
                {...tooltipStyle}
              />
              <Bar dataKey="sessions" name="Sessions" radius={[4, 4, 0, 0]} maxBarSize={16}>
                {bars.map((bar, index) => (
                  <Cell
                    // Index, not label: two UTC hours can show the same local time.
                    key={index}
                    fill="var(--accent)"
                    fillOpacity={index === lastIndex ? 1 : 0.22}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="border-line-dashed rounded-small mt-4 flex min-h-32 flex-1 items-center justify-center border border-dashed">
          <span className="text-p3 text-ink-muted">{MONITORING_COPY.noSessionsToday}</span>
        </div>
      )}
    </>
  );
}
