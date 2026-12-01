// Loads everything the admin "Platform analytics" page shows. Server side only.

import { ApiError } from "@/lib/api";
import { getViewerTimeZone } from "@/lib/viewer-time-zone";
import { zoneToday } from "@/lib/zone-day";
import { getAdminModels } from "@/services/model.service";
import {
  getChatbotCards,
  getModelTokenUsage,
  getPlatformTrends,
  getTopUsers,
  getUserNames,
} from "@/services/platform-analytics.service";
import {
  rangeDays,
  toChatbotGroups,
  toModelTokens,
  toTopUsers,
  toTrendPoints,
} from "./map";
import type { PlatformAnalytics, TrendRange } from "./types";

/** Top users table: the last 30 days, and the API's largest limit. */
const TOP_USERS_DAYS = 30;
const TOP_USERS_LIMIT = 50;

const RANGES: TrendRange[] = ["daily", "weekly", "monthly"];

/**
 * The result of a call, or null when the API refused it, so one failed chart
 * does not break the page. Any other error is thrown again, because Next.js
 * uses its own errors to find out that a page must render on each request.
 */
async function orNull<T>(call: Promise<T>): Promise<T | null> {
  try {
    return await call;
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

/** The trend points and the tokens per model of one range. */
async function loadRange(
  range: TrendRange,
  today: Date,
  timeZone: string,
  modelNames: Map<string, string>,
) {
  const { granularity, current, previous } = rangeDays(range, today);
  const [trends, before, usage] = await Promise.all([
    orNull(getPlatformTrends(current.from, current.to, granularity, timeZone)),
    orNull(getPlatformTrends(previous.from, previous.to, granularity, timeZone)),
    orNull(getModelTokenUsage(current.from, current.to, granularity, timeZone)),
  ]);
  return {
    points: trends ? toTrendPoints(trends.points, before?.points ?? null, range) : null,
    tokens: usage ? toModelTokens(usage, modelNames) : null,
  };
}

export async function loadPlatformAnalytics(now: Date): Promise<PlatformAnalytics> {
  // Days are in the viewer's time zone, which the API is told.
  const timeZone = await getViewerTimeZone();
  const today = zoneToday(now, timeZone);
  const topTo = today.toISOString().slice(0, 10);
  const topFromDate = new Date(today);
  topFromDate.setUTCDate(topFromDate.getUTCDate() - (TOP_USERS_DAYS - 1));
  const topFrom = topFromDate.toISOString().slice(0, 10);

  const [models, cards, top] = await Promise.all([
    orNull(getAdminModels()),
    orNull(getChatbotCards(timeZone)),
    orNull(getTopUsers(topFrom, topTo, TOP_USERS_LIMIT, timeZone)),
  ]);
  const modelNames = new Map(models?.map((model) => [model.id, model.name]));

  const [ranges, people] = await Promise.all([
    Promise.all(RANGES.map((range) => loadRange(range, today, timeZone, modelNames))),
    top && top.users.length > 0
      ? orNull(getUserNames(top.users.map((user) => user.userId)))
      : Promise.resolve([]),
  ]);

  return {
    trend: {
      daily: ranges[0].points,
      weekly: ranges[1].points,
      monthly: ranges[2].points,
    },
    tokensByModel: {
      daily: ranges[0].tokens,
      weekly: ranges[1].tokens,
      monthly: ranges[2].tokens,
    },
    chatbotGroups: cards ? toChatbotGroups(cards.chatbots.byStatus ?? {}) : null,
    topUsers: top ? toTopUsers(top, people) : null,
  };
}
