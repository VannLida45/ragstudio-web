"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import type { PlatformAnalytics as PlatformAnalyticsData, TrendRange } from "../types";
import { ActiveUsersChart } from "./active-users-chart";
import { ChartCard } from "./chart-card";
import { ChatbotsDonut } from "./chatbots-donut";
import { MessagesChart } from "./messages-chart";
import { NewUsersChart } from "./new-users-chart";
import { StorageChart } from "./storage-chart";
import { TokensByModel } from "./tokens-by-model";
import { TopUsersTable } from "./top-users-table";

const ranges: { key: TrendRange; label: string; period: string; unit: string }[] = [
  { key: "daily", label: "Daily", period: "last 14 days", unit: "day" },
  { key: "weekly", label: "Weekly", period: "last 8 weeks", unit: "week" },
  { key: "monthly", label: "Monthly", period: "last 6 months", unit: "month" },
];

const LOAD_FAILED = "This could not be loaded. Reload the page to try again.";

/** A chart card whose data could not be loaded. */
function FailedCard({ title, className }: { title: string; className?: string }) {
  return (
    <ChartCard title={title} description={LOAD_FAILED} className={className}>
      <div className="border-line-dashed rounded-small flex min-h-40 flex-1 items-center justify-center border border-dashed">
        <span className="text-p3 text-ink-muted">—</span>
      </div>
    </ChartCard>
  );
}

/** Admin "Platform analytics": growth, usage and storage across the platform. */
export function PlatformAnalytics({ data }: { data: PlatformAnalyticsData }) {
  const [range, setRange] = useState<TrendRange>("daily");
  const current = ranges.find((r) => r.key === range) ?? ranges[0];
  const points = data.trend[range];
  const tokens = data.tokensByModel[range];

  return (
    <div>
      <PageHeader
        title="Platform analytics"
        description="Growth, usage and storage across the platform."
      />

      <div className="mt-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-s1 text-ink">Platform trends</h2>
          <p className="text-p3 text-ink-secondary">
            {current.period.charAt(0).toUpperCase() + current.period.slice(1)}{" "}
            · switch the period to see weekly or monthly trends
          </p>
        </div>

        <div
          role="group"
          aria-label="Time range"
          className="bg-subtle rounded-small flex p-1"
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
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        {points ? (
          <NewUsersChart points={points} unit={current.unit} />
        ) : (
          <FailedCard title="New users" />
        )}
        {points ? <ActiveUsersChart points={points} /> : <FailedCard title="Active users" />}
        {data.chatbotGroups ? (
          <ChatbotsDonut
            groups={data.chatbotGroups}
            created={
              points ? points.reduce((sum, point) => sum + point.chatbotsCreated, 0) : null
            }
            period={current.period}
          />
        ) : (
          <FailedCard title="Chatbots" />
        )}
        {points ? <MessagesChart points={points} /> : <FailedCard title="Messages" />}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        {points ? (
          <StorageChart points={points} className="xl:col-span-2" />
        ) : (
          <FailedCard title="Storage used" className="xl:col-span-2" />
        )}
        {tokens ? <TokensByModel models={tokens} /> : <FailedCard title="Tokens by model" />}
      </div>

      <div className="mt-5">
        {data.topUsers ? (
          <TopUsersTable users={data.topUsers} />
        ) : (
          <FailedCard title="Top users by token usage" />
        )}
      </div>
    </div>
  );
}
