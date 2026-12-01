// Turns the analytics answers into what the Overview tab draws.
// Pure functions, so the page only fetches and the card only renders.

import type {
  AnalyticsTrendPoint,
  ChannelBreakdown,
  StatsTotals,
} from "@/features/analytics/types";
import type {
  ChatbotOverviewData,
  MessagePoint,
  MessageRange,
} from "./types";

/** Days each range of the Messages card covers. */
export const OVERVIEW_RANGE_DAYS = { "7d": 7, "14d": 14, "30d": 30 } as const;

/**
 * Days of history one page load needs: the longest range, and the same
 * length again before it, so every range can be compared with the one before.
 */
export const OVERVIEW_TREND_DAYS = OVERVIEW_RANGE_DAYS["30d"] * 2;

/** "2026-11-05", the format the analytics endpoints take. */
export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** The day `days` before `date`, as "2026-11-05". */
export function isoDaysBefore(date: Date, days: number): string {
  const earlier = new Date(date);
  earlier.setUTCDate(earlier.getUTCDate() - days);
  return isoDate(earlier);
}

/** "Oct 7" for the axis, "Oct 7, 2026" for the tooltip, in the UI language. */
function labels(isoDay: string, locale: string) {
  const date = new Date(`${isoDay}T00:00:00Z`);
  const label = date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  const dateLabel = date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return { label, dateLabel };
}

function toPoint(point: AnalyticsTrendPoint, locale: string): MessagePoint {
  return { ...labels(point.from, locale), messages: point.totals.messages };
}

function sum(points: MessagePoint[]) {
  return points.reduce((total, point) => total + point.messages, 0);
}

/**
 * Change against the range before, in whole percent.
 *
 * Nothing before means there is nothing to compare with, so the change is 0
 * rather than an infinite rise.
 */
function deltaPercent(total: number, previous: number) {
  if (previous === 0) return 0;
  return Math.round(((total - previous) / previous) * 100);
}

/** One range of the Messages card, cut from the daily points. */
export function messageRange(
  points: MessagePoint[],
  days: number,
): MessageRange {
  const rangePoints = points.slice(-days);
  const before = points.slice(-(days * 2), -days);
  const total = sum(rangePoints);

  const peakPoint = rangePoints.reduce<MessagePoint | undefined>(
    (best, point) => (!best || point.messages > best.messages ? point : best),
    undefined,
  );

  const last = rangePoints[rangePoints.length - 1];

  return {
    total,
    deltaPercent: deltaPercent(total, sum(before)),
    averagePerDay: rangePoints.length
      ? Math.round(total / rangePoints.length)
      : 0,
    peak: peakPoint?.messages ?? 0,
    peakLabel: peakPoint?.label ?? "",
    today: last?.messages ?? 0,
    points: rangePoints,
  };
}

/** Share of questions that went unanswered, to one decimal. */
export function unansweredPercent(totals: StatsTotals) {
  if (totals.messages === 0) return 0;
  return Math.round((totals.unanswered / totals.messages) * 1000) / 10;
}

/** Messages of each guest channel. The screen writes the text around them. */
function channelMessages(breakdown: ChannelBreakdown) {
  const messages = (channel: string) =>
    breakdown.channels.find((stats) => stats.channel === channel)?.totals
      .messages ?? 0;

  // The UI calls the public link channel LINK; analytics calls it PUBLIC_LINK.
  return {
    LINK: messages("PUBLIC_LINK"),
    WIDGET: messages("WIDGET"),
    TELEGRAM: messages("TELEGRAM"),
  };
}

/**
 * Everything the Overview tab needs, from the three analytics answers.
 * `locale` is the UI language, used for the dates under the chart.
 */
export function buildChatbotOverview(
  trendPoints: AnalyticsTrendPoint[],
  breakdown: ChannelBreakdown,
  monthTotals: StatsTotals,
  locale: string = "en-US",
): ChatbotOverviewData {
  const dateLocale = locale === "en" ? "en-US" : locale;
  const points = trendPoints.map((point) => toPoint(point, dateLocale));

  return {
    unansweredCount: monthTotals.unanswered,
    unansweredPercent: unansweredPercent(monthTotals),
    channelMessages: channelMessages(breakdown),
    ranges: {
      "7d": messageRange(points, OVERVIEW_RANGE_DAYS["7d"]),
      "14d": messageRange(points, OVERVIEW_RANGE_DAYS["14d"]),
      "30d": messageRange(points, OVERVIEW_RANGE_DAYS["30d"]),
    },
  };
}
