// Turns the analytics API answers into the shapes the charts show.
// Only type imports, so the tests can load this file directly.

import type { ChatbotStatus } from "@/constants/chatbot";
import type { AnalyticsChannel } from "@/features/analytics/types";
import type {
  ApiModelUsage,
  ApiPlatformTrendPoint,
  ApiTopUsers,
  ApiUserName,
  ChannelKey,
  ChatbotGroup,
  ModelTokens,
  PlatformTrendPoint,
  TrendRange,
  UserTokenUsage,
} from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** UTC day of `date`, moved by `days`, as "2026-11-06". */
function utcDay(date: Date, days = 0) {
  const day = new Date(date);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

/** The 1st of the UTC month `months` before the month of `date`. */
function monthStart(date: Date, monthsBefore: number) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - monthsBefore, 1));
}

type DayRange = { from: string; to: string };

/**
 * The days each range asks for, and the same length just before it (for the
 * "Previous" line). Daily: last 14 days. Weekly: last 8 weeks (56 days).
 * Monthly: this month and the 5 before it. `now` is today at 00:00 UTC of the
 * viewer's calendar day (see zoneToday), so the days are the viewer's days.
 */
export function rangeDays(
  range: TrendRange,
  now: Date,
): { granularity: "DAY" | "WEEK" | "MONTH"; current: DayRange; previous: DayRange } {
  const today = utcDay(now);
  if (range === "daily") {
    return {
      granularity: "DAY",
      current: { from: utcDay(now, -13), to: today },
      previous: { from: utcDay(now, -27), to: utcDay(now, -14) },
    };
  }
  if (range === "weekly") {
    return {
      granularity: "WEEK",
      current: { from: utcDay(now, -55), to: today },
      previous: { from: utcDay(now, -111), to: utcDay(now, -56) },
    };
  }
  const start = monthStart(now, 5);
  return {
    granularity: "MONTH",
    current: { from: utcDay(start), to: today },
    previous: { from: utcDay(monthStart(now, 11)), to: utcDay(start, -1) },
  };
}

/** "2026-10-26" → "Oct 26" for days and weeks, "Oct" for months. */
export function pointLabel(day: string, range: TrendRange) {
  const [, month, date] = day.split("-");
  const name = MONTHS[Number(month) - 1];
  return range === "monthly" ? name : `${name} ${Number(date)}`;
}

const CHANNEL_KEY: Record<AnalyticsChannel, ChannelKey> = {
  PUBLIC_LINK: "public-link",
  WIDGET: "web-widget",
  TELEGRAM: "telegram",
  PLAYGROUND: "playground",
};

/**
 * One chart point per API point. `previous` is the period before, matched by
 * position; it is null when it could not be loaded.
 */
export function toTrendPoints(
  points: ApiPlatformTrendPoint[],
  previous: ApiPlatformTrendPoint[] | null,
  range: TrendRange,
): PlatformTrendPoint[] {
  // Line the two periods up from the end, so the newest points match.
  const offset = previous ? previous.length - points.length : 0;
  return points.map((point, index) => {
    const channels = Object.fromEntries(
      (Object.keys(CHANNEL_KEY) as AnalyticsChannel[]).map((channel) => [
        CHANNEL_KEY[channel],
        point.messagesByChannel?.[channel] ?? 0,
      ]),
    ) as Record<ChannelKey, number>;
    return {
      label: pointLabel(point.from, range),
      newUsers: point.newUsers,
      activeUsers: point.activeUsers,
      activeUsersPrevious: previous?.[index + offset]?.activeUsers ?? null,
      chatbotsCreated: point.chatbotsCreated ?? 0,
      storageBytes: point.storageUsedBytes,
      ...channels,
    };
  });
}

const STATUS_GROUPS: { key: ChatbotStatus; name: string }[] = [
  { key: "ACTIVE", name: "Active" },
  { key: "PAUSED", name: "Paused" },
  { key: "PENDING", name: "Pending" },
  { key: "DRAFT", name: "Draft" },
  { key: "DISABLED", name: "Disabled" },
];

/** One group per chatbot status. */
export function toChatbotGroups(
  byStatus: Partial<Record<ChatbotStatus, number>>,
): ChatbotGroup[] {
  return STATUS_GROUPS.map(({ key, name }) => ({ key, name, count: byStatus[key] ?? 0 }));
}

/** Total tokens per model over the period, most first. Unknown models keep their id as the name. */
export function toModelTokens(
  usage: ApiModelUsage,
  names: Map<string, string>,
): ModelTokens[] {
  return usage.models
    .map((model) => ({
      id: model.modelId,
      name: names.get(model.modelId) ?? model.modelId,
      tokens: model.points.reduce((sum, point) => sum + point.tokens, 0),
    }))
    .filter((model) => model.tokens > 0)
    .sort((a, b) => b.tokens - a.tokens);
}

/** Top users with their names. `people` is null when the names could not be loaded. */
export function toTopUsers(
  top: ApiTopUsers,
  people: ApiUserName[] | null,
): UserTokenUsage[] {
  const byId = new Map(people?.map((person) => [person.userId, person]));
  return top.users.map((user) => {
    const person = byId.get(user.userId);
    return {
      id: user.userId,
      name: person ? (person.fullName ?? person.email) : null,
      email: person?.email ?? null,
      chatbots: person?.quota.botCount ?? null,
      messages: user.messages,
      tokens: user.tokens,
      inputTokens: user.inputTokens,
      outputTokens: user.outputTokens,
    };
  });
}
