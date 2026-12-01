// Turns the analytics API answers into the numbers the Overview tab shows.
// Only pure logic here, so it can be tested and used for one chatbot or for all of them.

import type {
  LanguageBreakdownResponse,
  LanguageKey,
  LanguageStat,
  ActiveSessionsResponse,
  AnalyticsOverview,
  ChannelBreakdownResponse,
  ChannelKey,
  ChannelStat,
  ChannelType,
  DocumentSummary,
  OverviewResponse,
  StatsTotalsResponse,
  TrendPoint,
  TrendPointResponse,
  TrendsResponse,
} from "./types";

export type OverviewPeriods = {
  /** Days in the daily chart. */
  days: number;
  weeks: number;
  months: number;
  /** Weeks counted in the "Total messages" card. */
  messageWeeks: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** The order the channels are listed in. */
const CHANNELS: { type: ChannelType; key: ChannelKey }[] = [
  { type: "PUBLIC_LINK", key: "public-link" },
  { type: "WIDGET", key: "web-widget" },
  { type: "TELEGRAM", key: "telegram" },
  { type: "PLAYGROUND", key: "playground" },
];

/** Date labels under the chart, such as "Sep 26" and "Oct", in the viewer's language. */
function dateLabels(locale: string) {
  return {
    day: new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }),
    month: new Intl.DateTimeFormat(locale, {
      month: "short",
      timeZone: "UTC",
    }),
  };
}

/** Date in the format the API uses: 2026-11-05. */
function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function daysBefore(date: Date, days: number) {
  return new Date(date.getTime() - days * DAY_MS);
}

function parseDate(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

/** Days of daily numbers needed: the chart, and the messages card with its older half. */
function dailyDays(periods: OverviewPeriods) {
  return Math.max(periods.days, periods.messageWeeks * 7 * 2);
}

/** The dates to ask the API for. */
export function overviewRanges(today: Date, periods: OverviewPeriods) {
  const to = isoDate(today);
  return {
    // Covers the daily chart and twice the "Total messages" weeks: the older
    // half is only used for the % change. Too long for one call: ask in pieces.
    daily: { from: isoDate(daysBefore(today, dailyDays(periods) - 1)), to },
    channels: { from: isoDate(daysBefore(today, periods.days - 1)), to },
    weekly: { from: isoDate(daysBefore(today, periods.weeks * 7 - 1)), to },
    monthly: {
      from: isoDate(
        new Date(
          Date.UTC(
            today.getUTCFullYear(),
            today.getUTCMonth() - (periods.months - 1),
            1,
          ),
        ),
      ),
      to,
    },
  };
}

type PointTotals = Pick<
  StatsTotalsResponse,
  "messages" | "sessions" | "guests" | "unanswered"
>;

const NO_TOTALS: PointTotals = {
  messages: 0,
  sessions: 0,
  guests: 0,
  unanswered: 0,
};

function addTotals(a: PointTotals, b: PointTotals): PointTotals {
  return {
    messages: a.messages + b.messages,
    sessions: a.sessions + b.sessions,
    guests: a.guests + b.guests,
    unanswered: a.unanswered + b.unanswered,
  };
}

/**
 * Splits a date range into pieces of at most `maxDays` days.
 * The API rejects a long range with INVALID_RANGE, so a long range is asked for piece by piece.
 */
export function splitRange(
  range: { from: string; to: string },
  maxDays: number,
) {
  const pieces: { from: string; to: string }[] = [];
  const end = parseDate(range.to);
  let start = parseDate(range.from);
  while (start <= end) {
    const pieceEnd = new Date(
      Math.min(start.getTime() + (maxDays - 1) * DAY_MS, end.getTime()),
    );
    pieces.push({ from: isoDate(start), to: isoDate(pieceEnd) });
    start = new Date(pieceEnd.getTime() + DAY_MS);
  }
  return pieces;
}

/** The first day of the point's month, such as 2026-10-01 for 2026-10-08. */
function monthOf(from: string) {
  return `${from.slice(0, 7)}-01`;
}

/**
 * Adds up the chatbots point by point, keyed by the start date of each point.
 * `keyOf` can join points that belong together, such as two parts of one month.
 */
function mergePoints(
  responses: TrendsResponse[],
  keyOf: (from: string) => string = (from) => from,
) {
  const merged = new Map<string, PointTotals>();
  const allPoints: TrendPointResponse[] = responses.flatMap((r) => r.points);
  for (const point of allPoints) {
    const key = keyOf(point.from);
    merged.set(key, addTotals(merged.get(key) ?? NO_TOTALS, point.totals));
  }
  return merged;
}

/** Oldest first. Only the last `count` points are kept. */
function latestPoints(
  responses: TrendsResponse[],
  count: number,
  format: Intl.DateTimeFormat,
  keyOf?: (from: string) => string,
): TrendPoint[] {
  return [...mergePoints(responses, keyOf).entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-count)
    .map(([from, totals]) => ({
      label: format.format(parseDate(from)),
      messages: totals.messages,
      sessions: totals.sessions,
    }));
}

/** One decimal, such as 8.2. Null when there is nothing to compare with. */
export function changePercent(current: number, previous: number) {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function buildChannels(
  responses: ChannelBreakdownResponse[],
  names: Record<ChannelKey, string>,
): ChannelStat[] {
  const rows = responses.flatMap((r) => r.channels);
  return CHANNELS.map(({ type, key }) => {
    const matching = rows.filter((row) => row.channel === type);
    return {
      key,
      name: names[key],
      messages: matching.reduce((sum, row) => sum + row.totals.messages, 0),
      sessions: matching.reduce((sum, row) => sum + row.totals.sessions, 0),
    };
  });
}

/** The donut's languages, in its order. */
export const LANGUAGES: LanguageKey[] = ["km", "en", "ko"];

/** Messages per language of every picked chatbot together (one response per chatbot). */
export function buildLanguages(
  responses: LanguageBreakdownResponse[],
): LanguageStat[] {
  const rows = responses.flatMap((r) => r.languages);
  return LANGUAGES.map((key) => ({
    key,
    messages: rows
      .filter((row) => row.language === key)
      .reduce((sum, row) => sum + row.messages, 0),
  }));
}

export type OverviewInput = {
  today: Date;
  periods: OverviewPeriods;
  channelNames: Record<ChannelKey, string>;
  /** Language of the date labels, such as "km". English when not given. */
  locale?: string;
  /** One answer for each chatbot. Null means this part failed to load. */
  daily: TrendsResponse[] | null;
  weekly: TrendsResponse[] | null;
  monthly: TrendsResponse[] | null;
  channels: ChannelBreakdownResponse[] | null;
  /** Guest messages per reply language, one answer for each chatbot. Missing or null: not loaded. */
  languages?: LanguageBreakdownResponse[] | null;
  /** Overview totals for SESSIONS_PERIOD, one for each chatbot. Used for the Chat sessions card. */
  sessionTotals: OverviewResponse[] | null;
  /** Trends from each chatbot's creation date to today, in pieces. Used for total sessions. */
  allTime: TrendsResponse[] | null;
  /** Sessions chatting right now (one answer for all the picked chatbots). Null means it failed to load. */
  active?: ActiveSessionsResponse | null;
  documents: number;
  storage: { usedBytes: number; quotaBytes: number } | null;
  /** Document summary of each chatbot (index size in bytes). Null means it failed to load. */
  summaries:
    | Pick<DocumentSummary, "documentCount" | "readyCount" | "indexSize">[]
    | null;
};

/** "Total messages" card and daily chart: both come from the daily numbers. */
function buildDaily(
  responses: TrendsResponse[],
  today: Date,
  periods: OverviewPeriods,
  dayLabel: Intl.DateTimeFormat,
) {
  const byDate = mergePoints(responses);
  const count = dailyDays(periods);

  // A day with no activity may be missing from the API, so it counts as zero.
  const days = Array.from({ length: count }, (_, i) => {
    const date = isoDate(daysBefore(today, count - 1 - i));
    return { date, totals: byDate.get(date) ?? NO_TOTALS };
  });
  const cardDays = periods.messageWeeks * 7;
  const currentDays = days.slice(-cardDays);
  const previousDays = days.slice(-cardDays * 2, -cardDays);
  const chartDays = days.slice(-periods.days);

  const current = currentDays.reduce(
    (sum, day) => addTotals(sum, day.totals),
    NO_TOTALS,
  );
  const previous = previousDays.reduce(
    (sum, day) => addTotals(sum, day.totals),
    NO_TOTALS,
  );

  return {
    messages: {
      total: current.messages,
      changePercent: changePercent(current.messages, previous.messages),
      // The API has no answered count: the team agreed it is messages minus unanswered.
      answered: Math.max(0, current.messages - current.unanswered),
      unanswered: current.unanswered,
    },
    points: chartDays.map(({ date, totals }) => ({
      label: dayLabel.format(parseDate(date)),
      messages: totals.messages,
      sessions: totals.sessions,
    })),
  };
}

/** Builds the Overview tab data. With several chatbots, their numbers are added up. */
export function buildOverview(input: OverviewInput): AnalyticsOverview {
  const {
    today,
    periods,
    weekly,
    monthly,
    channels,
    sessionTotals,
    allTime,
    summaries,
  } = input;
  const labels = dateLabels(input.locale ?? "en-US");
  const daily =
    input.daily && buildDaily(input.daily, today, periods, labels.day);
  // The months are asked for in pieces, so a month can come back in two parts.
  const monthlyPoints =
    monthly && latestPoints(monthly, periods.months, labels.month, monthOf);

  return {
    messages: daily && daily.messages,
    // From the overview endpoint, not the daily numbers, so a session is counted once.
    sessions: sessionTotals && {
      activeNow: input.active ? input.active.activeSessions : null,
      guests: sessionTotals.reduce((sum, r) => sum + r.totals.guests, 0),
      total:
        allTime &&
        allTime
          .flatMap((r) => r.points)
          .reduce((sum, point) => sum + point.totals.sessions, 0),
    },
    knowledgeBase: {
      documents: input.documents,
      storage: input.storage,
      indexSizeBytes: summaries
        ? summaries.reduce((sum, s) => sum + s.indexSize, 0)
        : null,
      allIndexed:
        !!summaries &&
        summaries.some((s) => s.documentCount > 0) &&
        summaries.every((s) => s.readyCount === s.documentCount),
    },
    trend: {
      daily: daily && daily.points,
      weekly: weekly && latestPoints(weekly, periods.weeks, labels.day),
      monthly: monthlyPoints,
    },
    channels: channels && buildChannels(channels, input.channelNames),
    languages: input.languages ? buildLanguages(input.languages) : null,
    updatedAt: today.toISOString(),
  };
}
