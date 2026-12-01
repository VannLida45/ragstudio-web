"use client";

import { intlLocale } from "@/i18n/locales";
import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardAction, CardContent, CardHeader } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { useLocale, useTranslations } from "@/i18n/client";
import { OVERVIEW_RANGE_DAYS } from "../overview";
import type { ChatbotOverviewData, MessagePoint } from "../types";

type RangeKey = "7d" | "14d" | "30d";

const RANGE_KEYS: RangeKey[] = ["7d", "14d", "30d"];

const axisTick = { fill: "var(--ink-muted)", fontSize: 12 };

/** Four dates under the chart: first, last and two in between. */
function xTicks(points: MessagePoint[]) {
  const last = points.length - 1;
  if (last < 3) return points.map((point) => point.label);
  return [0, 1, 2, 3].map((i) => points[Math.floor((last * i) / 3)].label);
}

/**
 * Round gridlines from 0 to just above the peak, e.g. 0 / 100 / 200 / 300.
 * Recharts picks its own otherwise, which gives steps like 60 or 180.
 */
function yTicks(max: number) {
  const rough = Math.max(max, 1) / 3;
  const unit = 10 ** Math.floor(Math.log10(rough));
  const step =
    [1, 2, 2.5, 5, 10].map((n) => n * unit).find((n) => n >= rough) ?? unit * 10;
  return [0, step, step * 2, step * 3];
}

/** Messages over time, with a 7d / 14d / 30d switch next to the title. */
export function MessagesChartCard({
  overview,
}: {
  overview: ChatbotOverviewData;
}) {
  const t = useTranslations("chatbots.messagesCard");
  const locale = useLocale();
  const formatNumber = (value: number) => value.toLocaleString(intlLocale(locale));
  const [range, setRange] = useState<RangeKey>("14d");
  const data = overview.ranges[range];
  const days = OVERVIEW_RANGE_DAYS[range];

  // Under the title, e.g. "Last 14 days · Sep 26 – Oct 9, 2026".
  const first = data.points[0];
  const last = data.points[data.points.length - 1];
  const period = first
    ? t("period", { days, from: first.label, to: last.dateLabel })
    : t("periodEmpty", { days });

  const ticks = yTicks(Math.max(...data.points.map((point) => point.messages)));

  return (
    <Card>
      <CardHeader>
        <h2 className="text-s1 text-ink">{t("title")}</h2>
        <p className="text-c1 text-ink-secondary">{period}</p>
        <CardAction>
          <Segmented
            label={t("rangeLabel")}
            value={range}
            onValueChange={setRange}
            options={RANGE_KEYS.map((value) => ({
              value,
              label: t(`range.${value}`),
            }))}
            variant="subtle"
            className="h-8"
          />
        </CardAction>
      </CardHeader>

      <CardContent className="mt-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2">
              <span className="text-h2 text-ink tabular">
                {formatNumber(data.total)}
              </span>
              <span className="bg-success-tint text-success-text rounded-pill text-c1 px-2 py-0.5">
                ↑ +{data.deltaPercent}%
              </span>
            </p>
            <p className="text-c1 text-ink-secondary mt-1">
              {t("totalVsPrevious", { days })}
            </p>
          </div>

          <dl className="flex gap-8">
            <Stat label={t("avgPerDay")} value={formatNumber(data.averagePerDay)} />
            <Stat
              label={t("peak")}
              value={`${formatNumber(data.peak)} · ${data.peakLabel}`}
            />
            <Stat label={t("today")} value={formatNumber(data.today)} />
          </dl>
        </div>

        <div className="mt-8 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data.points}
              margin={{ top: 4, right: 16, bottom: 0, left: -16 }}
            >
              <defs>
                <linearGradient id="messagesFill" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--ink-primary)"
                    stopOpacity={0.14}
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--ink-primary)"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="4 4"
                stroke="var(--border-default)"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                ticks={xTicks(data.points)}
                interval={0}
                tick={axisTick}
                tickLine={false}
                axisLine={false}
                tickMargin={12}
              />
              <YAxis
                domain={[0, ticks[ticks.length - 1]]}
                ticks={ticks}
                tick={axisTick}
                tickLine={false}
                axisLine={false}
                width={48}
              />
              <Tooltip
                cursor={{ stroke: "var(--border-default)", strokeDasharray: "4 4" }}
                content={({ active, payload }) => (
                  <MessagesTooltip
                    active={active}
                    point={payload?.[0]?.payload as MessagePoint | undefined}
                  />
                )}
              />
              <Area
                type="monotone"
                dataKey="messages"
                stroke="var(--ink-primary)"
                strokeWidth={2}
                fill="url(#messagesFill)"
                dot={false}
                activeDot={{
                  r: 4,
                  fill: "var(--bg-card)",
                  stroke: "var(--ink-primary)",
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

/** Black box over the hovered day: the date, then the count. */
function MessagesTooltip({
  active,
  point,
}: {
  active?: boolean;
  point?: MessagePoint;
}) {
  const t = useTranslations("chatbots.messagesCard");
  if (!active || !point) return null;

  return (
    <div className="rounded-small bg-inverse text-on-inverse shadow-elevated px-3.5 py-2 text-center">
      <p className="text-c2 opacity-70">{point.dateLabel}</p>
      <p className="text-p4 tabular font-bold">
        {t("tooltip", { count: point.messages })}
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-c1 text-ink-secondary">{label}</dt>
      <dd className="text-p4 text-ink tabular mt-1 font-bold">{value}</dd>
    </div>
  );
}
