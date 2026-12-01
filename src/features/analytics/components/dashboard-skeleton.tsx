"use client";

import { ChevronDown } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { ANALYTICS_TABS } from "@/constants/analytics";
import { cn } from "@/lib/utils";

// Loading screens for the owner dashboard. Each block has the same size and
// place as the real content, so the page does not jump when data arrives.

/** One grey block with a light sweeping over it. */
function Bone({ className }: { className?: string }) {
  return (
    <Skeleton
      aria-hidden
      className={cn("skeleton-shimmer rounded-tag animate-none", className)}
    />
  );
}

/**
 * Whole page: real header and tab bar, then blocks for the open tab.
 * `tab` is the `?tab=` value from the link; anything else means Overview.
 */
export function DashboardSkeleton({ tab }: { tab?: string | null }) {
  const t = useTranslations("analytics");
  const current =
    ANALYTICS_TABS.find((item) => item.key === tab) ?? ANALYTICS_TABS[0];

  return (
    <div role="status" aria-label={t("common.loading")} aria-busy="true">
      {/* The header text is fixed, so it shows right away. */}
      <PageHeader
        title={t("title")}
        description={t(`descriptions.${current.description}`)}
      />

      {/* Same look as the real tab bar. Not clickable while loading. */}
      <div className="border-line mt-8 flex gap-8 overflow-x-auto border-b">
        {ANALYTICS_TABS.map((item) => (
          <span
            key={item.key}
            className={cn(
              "text-p1 -mb-px shrink-0 border-b-2 pb-3",
              item.key === current.key
                ? "border-line-strong text-ink font-bold"
                : "text-ink-secondary border-transparent",
            )}
          >
            {t(`tabs.${item.key}`)}
          </span>
        ))}
      </div>

      <div className="mt-7">
        {current.key === "usage" ? (
          <UsageSkeletonContent />
        ) : (
          <>
            {/* Chatbot filter with its default (looks real, cannot be used
                until the page loads), and the note on the right */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div
                inert
                className="rounded-input border-line bg-card text-p3 text-ink flex h-12 w-80 max-w-full items-center gap-2 border px-4"
              >
                <span className="flex-1 truncate">
                  <span className="text-ink-secondary">
                    {t("common.chatbotPrefix")}{" "}
                  </span>
                  <span className="font-bold">{t("common.allChatbots")}</span>
                </span>
                <ChevronDown aria-hidden className="text-ink-muted size-4 shrink-0" />
              </div>
              <Bone className="h-3.5 w-48" />
            </div>
            {current.key === "answer-quality" ? (
              <AnswerQualitySkeletonContent />
            ) : (
              <OverviewSkeletonContent />
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Only the Overview tab, shown while a new chatbot filter loads. */
export function OverviewSkeleton() {
  const t = useTranslations("analytics.common");
  return (
    <div role="status" aria-label={t("loading")} aria-busy="true">
      <OverviewSkeletonContent />
    </div>
  );
}

/** Only the Answer quality tab, shown while a new chatbot filter loads. */
export function AnswerQualitySkeleton() {
  const t = useTranslations("analytics.common");
  return (
    <div role="status" aria-label={t("loading")} aria-busy="true">
      <AnswerQualitySkeletonContent />
    </div>
  );
}

function OverviewSkeletonContent() {
  return (
    <>
      <div className="grid gap-5 lg:grid-cols-3">
        <StatCardSkeleton tint="bg-info-tint" titleWidth="w-36" />
        <StatCardSkeleton tint="bg-success-tint" titleWidth="w-44" />
        <StatCardSkeleton tint="bg-accent-tint" titleWidth="w-32" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <ChannelBreakdownSkeleton />
        <ChannelBreakdownSkeleton />
      </div>

      <div className="mt-5">
        <TrendChartSkeleton />
      </div>
    </>
  );
}

/** Same shape as StatCard: icon, title, badge, big number, two small boxes. */
function StatCardSkeleton({
  tint,
  titleWidth,
}: {
  tint: string;
  titleWidth: string;
}) {
  return (
    <section className={cn("rounded-card-sm border-line border p-6", tint)}>
      <div className="flex items-center gap-3">
        <span className="bg-card rounded-small size-10 shrink-0" />
        <Bone className={cn("h-5", titleWidth)} />
        <Bone className="rounded-pill bg-card ml-auto h-7 w-16" />
      </div>

      <div className="mt-5 flex items-end gap-3">
        <Bone className="rounded-small h-12 w-28" />
        <Bone className="mb-1 h-3.5 w-20" />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {[0, 1].map((box) => (
          <div
            key={box}
            className="bg-card rounded-small flex flex-col gap-2 px-4 py-3"
          >
            <Bone className="h-5 w-16" />
            <Bone className="bg-muted h-3 w-24 max-w-full" />
          </div>
        ))}
      </div>
    </section>
  );
}

/** Same shape as MessageTrendChart: title, legend, period switch, chart. */
function TrendChartSkeleton() {
  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle flex h-full flex-col border p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
            <Bone className="h-5 w-36" />
            <div className="flex items-center gap-4">
              <Bone className="h-3 w-20" />
              <Bone className="h-3 w-16" />
            </div>
          </div>
          <Bone className="h-3.5 w-64 max-w-full" />
        </div>
        <div className="bg-subtle rounded-small flex shrink-0 gap-1 p-1">
          <Bone className="h-8 w-16" />
          <Bone className="bg-muted h-8 w-16" />
          <Bone className="bg-muted h-8 w-20" />
        </div>
      </div>

      {/* Y labels on the left, a faded line shape, X labels below */}
      <div className="mt-6 flex h-72 gap-3">
        <div className="flex flex-col justify-between pb-8">
          <Bone className="h-3 w-10" />
          <Bone className="h-3 w-8" />
          <Bone className="h-3 w-4" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="border-line skeleton-shimmer relative flex-1 border-y">
            <div className="border-line absolute inset-x-0 top-1/2 border-t" />
            <svg
              viewBox="0 0 1000 520"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full"
              aria-hidden
            >
              <path
                d="M0 240 C 80 200, 140 220, 200 180 S 320 120, 380 200 S 460 400, 540 330 S 660 170, 760 150 S 880 150, 1000 100 L 1000 520 L 0 520 Z"
                className="fill-skeleton/40"
              />
              <path
                d="M0 240 C 80 200, 140 220, 200 180 S 320 120, 380 200 S 460 400, 540 330 S 660 170, 760 150 S 880 150, 1000 100"
                fill="none"
                strokeWidth="4"
                vectorEffect="non-scaling-stroke"
                className="stroke-skeleton"
              />
              <path
                d="M0 440 C 100 420, 200 420, 300 400 S 450 460, 540 430 S 700 380, 1000 360"
                fill="none"
                strokeWidth="2"
                strokeDasharray="8 8"
                vectorEffect="non-scaling-stroke"
                className="stroke-skeleton"
              />
            </svg>
          </div>
          <div className="flex justify-between pt-4">
            <Bone className="h-3 w-12" />
            <Bone className="h-3 w-10" />
            <Bone className="h-3 w-10" />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Same shape as ChannelBreakdown: title, donut, one row per channel. */
function ChannelBreakdownSkeleton() {
  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle h-full border p-6">
      <Bone className="h-5 w-44" />
      <Bone className="mt-2 h-3.5 w-64 max-w-full" />

      <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
        <Skeleton
          aria-hidden
          className="skeleton-shimmer rounded-pill relative size-44 shrink-0 animate-none"
        >
          {/* The hole in the middle, drawn above the shimmer */}
          <div className="bg-card rounded-pill absolute inset-6 z-10 flex flex-col items-center justify-center gap-2">
            <Bone className="h-6 w-20" />
            <Bone className="bg-muted h-3 w-16" />
          </div>
        </Skeleton>
      <ul className="divide-line w-full min-w-0 flex-1 divide-y" aria-hidden>
        {["w-24", "w-28", "w-20", "w-24"].map((width, row) => (
          <li key={row} className="flex items-center gap-3 py-3">
            <Bone className="rounded-pill size-3 shrink-0" />
            <div className="flex flex-col gap-1.5">
              <Bone className={cn("h-4", width)} />
              <Bone className="bg-muted h-3 w-24" />
            </div>
            <Bone className="rounded-pill ml-auto h-6 w-12" />
            <Bone className="h-5 w-14" />
          </li>
        ))}
      </ul>
      </div>
    </section>
  );
}

/* ---------- Answer quality tab ---------- */

function AnswerQualitySkeletonContent() {
  return (
    <>
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Same shape as the "Answer feedback" card */}
        <section className="bg-success-tint rounded-card-sm border-line flex flex-col border p-6">
          <CardHeadingSkeleton titleWidth="w-36" />
          <div className="mt-8 flex items-end gap-3">
            <Bone className="rounded-small h-14 w-32" />
            <Bone className="mb-1 h-3.5 w-24" />
          </div>
          <div className="mt-6 flex h-3 gap-1">
            <Bone className="rounded-pill h-3 flex-3" />
            <Bone className="rounded-pill bg-card h-3 flex-1" />
          </div>
          <div className="mt-auto grid grid-cols-2 gap-3 pt-8">
            {[0, 1].map((box) => (
              <div
                key={box}
                className="bg-card rounded-small flex flex-col gap-2 px-4 py-3"
              >
                <Bone className="h-5 w-14" />
                <Bone className="bg-muted h-3 w-20" />
              </div>
            ))}
          </div>
        </section>

        {/* Same shape as the "Unanswered questions" card */}
        <section className="bg-warning-tint rounded-card-sm border-line flex flex-col border p-6">
          <div className="flex items-start gap-3">
            <CardHeadingSkeleton titleWidth="w-44" />
            <Bone className="rounded-pill bg-card ml-auto h-7 w-24 shrink-0" />
          </div>
          <div className="mt-4 flex flex-col gap-2">
            {["w-3/5", "w-4/5", "w-1/2", "w-2/3", "w-3/4"].map((width, row) => (
              <div
                key={row}
                className="bg-card rounded-small flex items-center gap-4 px-4 py-3"
              >
                <Bone className="h-3 w-5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <Bone className={cn("h-4", width)} />
                </div>
                <Bone className="h-3 w-12 shrink-0" />
              </div>
            ))}
          </div>
          <Bone className="mt-4 ml-auto h-4 w-52" />
        </section>
      </div>

      {/* Same shape as the "Reported answers" card */}
      <section className="bg-card rounded-card-sm border-line shadow-subtle mt-5 border p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <Bone className="h-5 w-40" />
            <Bone className="h-3.5 w-72 max-w-full" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Bone className="rounded-input h-12 w-56 max-w-full" />
            <Bone className="rounded-input h-12 w-56 max-w-full" />
          </div>
        </div>
        <TableSkeleton columns={["w-28", "w-36", "w-28", "w-20", "w-16", "w-12", "w-20"]} />
      </section>
    </>
  );
}

/** Icon box with a title and a subtitle next to it. */
function CardHeadingSkeleton({ titleWidth }: { titleWidth: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="bg-card rounded-small size-12 shrink-0" />
      <div className="flex flex-col gap-2">
        <Bone className={cn("h-5", titleWidth)} />
        <Bone className="h-3.5 w-48" />
      </div>
    </div>
  );
}

/* ---------- Usage and quota tab ---------- */

function UsageSkeletonContent() {
  return (
    <>
      <div className="grid gap-5 lg:grid-cols-2">
        <QuotaCardSkeleton tint="bg-accent-tint" meter="segments" />
        <QuotaCardSkeleton tint="bg-info-tint" meter="bar" />
      </div>

      {/* Same shape as the "Usage by chatbot" card */}
      <section className="bg-card rounded-card-sm border-line shadow-subtle mt-5 border p-6">
        <Bone className="h-5 w-40" />
        <Bone className="mt-2 h-3.5 w-72 max-w-full" />
        <TableSkeleton columns={["w-40", "w-10", "w-16", "w-16", "w-12"]} footer />
      </section>
    </>
  );
}

/** Same shape as QuotaCard: icon, title, percent ring, big number, meter. */
function QuotaCardSkeleton({
  tint,
  meter,
}: {
  tint: string;
  meter: "segments" | "bar";
}) {
  return (
    <section className={cn("rounded-card-sm border-line border p-6", tint)}>
      <div className="flex items-center gap-4">
        <span className="bg-card rounded-small size-14 shrink-0" />
        <Bone className="h-6 w-28" />
        <Bone className="rounded-pill bg-card ml-auto size-18 shrink-0" />
      </div>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="flex items-end gap-2">
          <Bone className="rounded-small h-14 w-16" />
          <Bone className="mb-1 h-6 w-32" />
        </div>
        <Bone className="mb-1 h-4 w-44" />
      </div>

      {meter === "segments" ? (
        <div className="mt-6 flex gap-2">
          {[0, 1, 2, 3, 4].map((part) => (
            <Bone key={part} className="rounded-pill bg-card h-3 flex-1" />
          ))}
        </div>
      ) : (
        <Bone className="rounded-pill bg-card mt-6 h-3 w-full" />
      )}
    </section>
  );
}

/* ---------- Shared ---------- */

/** Same shape as DataTable: header bar, rows split by lines, optional total row. */
function TableSkeleton({
  columns,
  rows = 4,
  footer = false,
}: {
  /** Width of the block in each column. */
  columns: string[];
  rows?: number;
  footer?: boolean;
}) {
  const row = (key: number, className?: string) => (
    <div key={key} className={cn("border-line flex gap-6 border-b px-4 py-5", className)}>
      {columns.map((width, col) => (
        <div key={col} className={cn("flex min-w-0", col === 0 ? "flex-3" : "flex-1")}>
          <Bone className={cn("h-4 max-w-full", width)} />
        </div>
      ))}
    </div>
  );

  return (
    <div className="mt-4">
      <Bone className="rounded-small h-12 w-full" />
      {Array.from({ length: rows }, (_, i) => row(i))}
      {footer && row(rows, "border-b-0")}
    </div>
  );
}
