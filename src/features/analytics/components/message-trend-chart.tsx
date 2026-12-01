"use client";

import { intlLocale } from "@/i18n/locales";
import { useState } from "react";
import { useLocale, useTranslations } from "@/i18n/client";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TrendPoint, TrendRange } from "../types";

// `period` is the message key of the text after the title, such as "last 14 days".
const ranges = [
  { key: "daily", period: "periodDaily" },
  { key: "weekly", period: "periodWeekly" },
  { key: "monthly", period: "periodMonthly" },
] as const satisfies readonly { key: TrendRange; period: string }[];

const axisTick = { fill: "var(--ink-muted)", fontSize: 12 };

/** Area chart of messages (solid) and sessions (dashed) with a Daily / Weekly / Monthly switch. */
export function MessageTrendChart({
  trend,
  unavailable,
}: {
  /** A range that failed to load is null. */
  trend: Record<TrendRange, TrendPoint[] | null>;
  /** Shown in place of the chart for a range that failed to load. */
  unavailable: React.ReactNode;
}) {
  const t = useTranslations("analytics.trend");
  const locale = useLocale();
  const formatNumber = (value: number) => value.toLocaleString(intlLocale(locale));
  const [range, setRange] = useState<TrendRange>("daily");
  const failed = trend[range] === null;
  const points = trend[range] ?? [];
  const periodKey = ranges.find((r) => r.key === range)?.period;
  const period = periodKey ? t(periodKey) : "";

  // Show only the first, middle and last date under the chart.
  const xTicks = [
    points[0]?.label,
    points[Math.floor((points.length - 1) / 2)]?.label,
    points[points.length - 1]?.label,
  ].filter((label): label is string => Boolean(label));

  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle flex h-full flex-col border p-6">
      {/* The time range buttons always stay on the title's row, on the right.
          The text on the left takes the space that is left and wraps inside it. */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
            <h2 className="text-s1 text-ink">{t("title")}</h2>
            <ul className="text-c1 text-ink-body flex items-center gap-4">
              <li className="flex items-center gap-2">
                <span className="rounded-pill bg-accent h-0.5 w-4" aria-hidden />
                {t("messages")}
              </li>
              <li className="flex items-center gap-2">
                <span
                  className="border-ink-muted w-4 border-t-2 border-dashed"
                  aria-hidden
                />
                {t("sessions")}
              </li>
            </ul>
          </div>
          <p className="text-p3 text-ink-secondary">
            {t("subtitle", { period })}{" "}
            <span className="text-c2 text-ink-muted">{t("utc")}</span>
          </p>
        </div>

        <div
          role="group"
          aria-label={t("timeRange")}
          className="bg-subtle rounded-small flex shrink-0 p-1"
        >
          {ranges.map((r) => (
            <button
              key={r.key}
              type="button"
              aria-pressed={range === r.key}
              onClick={() => setRange(r.key)}
              className={`rounded-tag text-btn-sm px-4 py-2 transition-colors ${
                range === r.key
                  ? "bg-inverse text-on-inverse"
                  : "text-ink-body hover:text-ink"
              }`}
            >
              {t(r.key)}
            </button>
          ))}
        </div>
      </div>

      {/* Clicks must not focus the chart (it draws a border). Hover tooltips still work. */}
      <div
        className="mt-6 h-72"
        onMouseDown={failed ? undefined : (event) => event.preventDefault()}
      >
        {failed ? unavailable : (
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            accessibilityLayer={false}
            data={points}
            margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          >
            <CartesianGrid vertical={false} stroke="var(--border-default)" />
            <XAxis
              dataKey="label"
              ticks={xTicks}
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
              tickFormatter={formatNumber}
              width={48}
            />
            <Tooltip
              formatter={(value) => formatNumber(Number(value))}
              contentStyle={{
                background: "var(--bg-card)",
                border: "1px solid var(--border-default)",
                borderRadius: 12,
                fontSize: 12,
              }}
              labelStyle={{ color: "var(--ink-primary)" }}
            />
            <Area
              type="monotone"
              dataKey="messages"
              name={t("messages")}
              stroke="var(--accent)"
              strokeWidth={2}
              fill="var(--accent)"
              fillOpacity={0.1}
              dot={false}
              activeDot={{ r: 5 }}
              // Draws in when the page opens; off with reduced motion ("auto").
              isAnimationActive="auto"
              animationDuration={900}
            />
            <Line
              type="monotone"
              dataKey="sessions"
              name={t("sessions")}
              stroke="var(--ink-muted)"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={false}
              isAnimationActive="auto"
              animationDuration={900}
            />
          </ComposedChart>
        </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
