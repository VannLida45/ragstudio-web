import { intlLocale } from "@/i18n/locales";
import {
  ALL_CHATBOTS,
  ANALYTICS_CHANNEL_LABEL,
  OVERVIEW_PERIODS,
  SESSIONS_PERIOD,
  TRENDS_MAX_DAYS,
  UNANSWERED_LIST_SIZE,
  UNANSWERED_TOP_COUNT,
} from "@/constants/analytics";
import {
  buildAnswerQuality,
  toUnansweredEntries,
} from "@/features/analytics/answer-quality";
import {
  buildOverview,
  overviewRanges,
  splitRange,
} from "@/features/analytics/overview";
import type {
  ActiveSessionsResponse,
  AnalyticsTrends,
  ChannelBreakdown,
  LanguageBreakdownResponse,
  ChannelBreakdownResponse,
  ChatbotAnalyticsOverview,
  OverviewResponse,
  QuestionStatPage,
  TrendGranularity,
  TrendsResponse,
} from "@/features/analytics/types";
import { getLocale } from "@/i18n/server";
import { api, ApiError } from "@/lib/api";
import { getMyAccount } from "@/services/account.service";
import { getDocumentSummary } from "@/services/document.service";
import { getChatbotReports } from "@/services/report.service";
import type { ChatbotSummaryResponse } from "@/types/chatbot";

type DateRange = { from: string; to: string };

// ---------------------------------------------------------------------------
// Chatbot detail page and Channels page (from the develop branch).
// ---------------------------------------------------------------------------

/** Totals for one period. The API picks the dates from `period`. */
export function getChatbotAnalyticsOverview(
  chatbotId: string,
  period: "DAY" | "WEEK" | "MONTH",
) {
  return api.get<ChatbotAnalyticsOverview>(
    `/api/analytics/chatbots/${chatbotId}/overview`,
    { params: { period } },
  );
}

/** One point per day between the two dates ("2026-11-05"). */
export function getChatbotTrends(chatbotId: string, from: string, to: string) {
  return api.get<AnalyticsTrends>(
    `/api/analytics/chatbots/${chatbotId}/trends`,
    { params: { from, to, granularity: "DAY" } },
  );
}

/** Totals per channel between the two dates. */
export function getChatbotChannelStats(
  chatbotId: string,
  from: string,
  to: string,
) {
  return api.get<ChannelBreakdown>(
    `/api/analytics/chatbots/${chatbotId}/channels`,
    { params: { from, to } },
  );
}

// ---------------------------------------------------------------------------
// User analytics dashboard (/dashboard).
// ---------------------------------------------------------------------------

/** Trends for any date range and granularity. */
function getTrendsForRange(
  chatbotId: string,
  range: DateRange,
  granularity: TrendGranularity,
) {
  return api.get<TrendsResponse>(
    `/api/analytics/chatbots/${chatbotId}/trends`,
    {
      params: { ...range, granularity },
    },
  );
}

function getChatbotOverview(chatbotId: string, period: TrendGranularity) {
  return api.get<OverviewResponse>(
    `/api/analytics/chatbots/${chatbotId}/overview`,
    { params: { period } },
  );
}

function getChatbotUnanswered(chatbotId: string) {
  return api.get<QuestionStatPage>(
    `/api/analytics/chatbots/${chatbotId}/questions/unanswered`,
    { params: { size: UNANSWERED_LIST_SIZE } },
  );
}

function getChatbotChannels(chatbotId: string, range: DateRange) {
  return api.get<ChannelBreakdownResponse>(
    `/api/analytics/chatbots/${chatbotId}/channels`,
    { params: range },
  );
}

/** Guest messages per reply language (km, en, ko) between the two dates. */
function getChatbotLanguages(chatbotId: string, range: DateRange) {
  return api.get<LanguageBreakdownResponse>(
    `/api/analytics/chatbots/${chatbotId}/languages`,
    { params: range },
  );
}

/** Sessions chatting right now: for one chatbot, or for all my chatbots with ALL_CHATBOTS. */
function getActiveSessions(chatbotId: string) {
  return api.get<ActiveSessionsResponse>(
    chatbotId === ALL_CHATBOTS
      ? "/api/analytics/active-sessions"
      : `/api/analytics/chatbots/${chatbotId}/active-sessions`,
  );
}

/**
 * A part of the screen that fails becomes null, so the other parts still show.
 * An expired sign in still stops everything, because no part can load without it.
 */
async function orNull<T>(part: string, call: Promise<T>): Promise<T | null> {
  try {
    return await call;
  } catch (error) {
    if (error instanceof ApiError && error.status !== 401) {
      console.warn(`Analytics part failed to load: ${part}`, error.errorCode);
      return null;
    }
    throw error;
  }
}

/** The chatbots to ask about. Only ids from my own list reach the API path. */
function pickChatbots(chatbotId: string, myChatbots: ChatbotSummaryResponse[]) {
  const chatbots =
    chatbotId === ALL_CHATBOTS
      ? myChatbots
      : myChatbots.filter((bot) => bot.id === chatbotId);
  if (chatbots.length === 0) throw new ApiError("CHATBOT_NOT_FOUND", 404);
  return chatbots;
}

/**
 * Overview tab data for one of my chatbots, or for ALL_CHATBOTS.
 * The API only has numbers per chatbot, so "all" adds up one set of calls per chatbot.
 */
export async function getAnalyticsOverview(
  chatbotId: string,
  myChatbots: ChatbotSummaryResponse[],
) {
  const chatbots = pickChatbots(chatbotId, myChatbots);
  const today = new Date();
  const ranges = overviewRanges(today, OVERVIEW_PERIODS);
  const ids = chatbots.map((bot) => bot.id);

  const [
    daily,
    weekly,
    monthly,
    channels,
    sessionTotals,
    allTime,
    active,
    account,
    summaries,
    languages,
  ] = await Promise.all([
    // If one chatbot fails, the whole part is null: a total missing a chatbot would be wrong.
    // 24 weeks is too long for one call, so each chatbot is asked in pieces.
    orNull(
      "daily trends",
      Promise.all(
        ids.flatMap((id) =>
          splitRange(ranges.daily, TRENDS_MAX_DAYS).map((piece) =>
            getTrendsForRange(id, piece, "DAY"),
          ),
        ),
      ),
    ),
    orNull(
      "weekly trends",
      Promise.all(
        ids.map((id) => getTrendsForRange(id, ranges.weekly, "WEEK")),
      ),
    ),
    // Six months is too long for one call, so each chatbot is asked in pieces.
    orNull(
      "monthly trends",
      Promise.all(
        ids.flatMap((id) =>
          splitRange(ranges.monthly, TRENDS_MAX_DAYS).map((piece) =>
            getTrendsForRange(id, piece, "MONTH"),
          ),
        ),
      ),
    ),
    orNull(
      "channels",
      Promise.all(ids.map((id) => getChatbotChannels(id, ranges.channels))),
    ),
    orNull(
      "guests this month",
      Promise.all(
        ids.map((id) => getChatbotOverview(id, SESSIONS_PERIOD.period)),
      ),
    ),
    // Total sessions: there is no all-time endpoint, so ask from the day each
    // chatbot was created until today. An older chatbot needs more pieces.
    orNull(
      "all-time sessions",
      Promise.all(
        chatbots.flatMap((bot) =>
          splitRange(
            { from: bot.createdAt.slice(0, 10), to: ranges.daily.to },
            TRENDS_MAX_DAYS,
          ).map((piece) => getTrendsForRange(bot.id, piece, "MONTH")),
        ),
      ),
    ),
    // pickChatbots above already checked that chatbotId is one of mine.
    orNull("active sessions", getActiveSessions(chatbotId)),
    orNull("account storage", getMyAccount()),
    orNull(
      "document summary",
      Promise.all(ids.map((id) => getDocumentSummary(id))),
    ),
    // Same days as the channel breakdown, so the two donuts compare.
    orNull(
      "languages",
      Promise.all(ids.map((id) => getChatbotLanguages(id, ranges.channels))),
    ),
  ]);

  return buildOverview({
    locale: intlLocale(await getLocale()),
    today,
    periods: OVERVIEW_PERIODS,
    channelNames: ANALYTICS_CHANNEL_LABEL,
    daily,
    weekly,
    monthly,
    channels,
    languages,
    sessionTotals,
    allTime,
    active,
    documents: chatbots.reduce((sum, bot) => sum + bot.readyDocumentCount, 0),
    storage: account && {
      usedBytes: account.quota.storageUsedBytes,
      quotaBytes: account.quota.maxStorageBytes,
    },
    summaries,
  });
}

/**
 * Sessions chatting right now for one of my chatbots, or for ALL_CHATBOTS.
 * The Overview card reloads only this number on a timer.
 */
export async function getActiveSessionCount(
  chatbotId: string,
  myChatbots: ChatbotSummaryResponse[],
) {
  // Checks that the chatbot is mine before its id goes into the API path.
  pickChatbots(chatbotId, myChatbots);
  const response = await getActiveSessions(chatbotId);
  return response.activeSessions;
}

/**
 * Answer quality tab data for one of my chatbots, or for ALL_CHATBOTS.
 * Every endpoint needs one chatbot, so "all" makes one set of calls per chatbot.
 */
export async function getAnswerQuality(
  chatbotId: string,
  myChatbots: ChatbotSummaryResponse[],
) {
  const ids = pickChatbots(chatbotId, myChatbots).map((bot) => bot.id);
  // Feedback covers the same 14 days as the channel breakdown.
  const days = overviewRanges(new Date(), OVERVIEW_PERIODS).channels;

  const [feedback, unanswered, reports] = await Promise.all([
    orNull(
      "feedback",
      Promise.all(ids.map((id) => getTrendsForRange(id, days, "DAY"))),
    ),
    orNull(
      "unanswered questions",
      Promise.all(ids.map((id) => getChatbotUnanswered(id))),
    ),
    orNull("reports", Promise.all(ids.map((id) => getChatbotReports(id)))),
  ]);

  return buildAnswerQuality({
    feedback,
    unanswered,
    reports,
    topCount: UNANSWERED_TOP_COUNT,
    locale: intlLocale(await getLocale()),
  });
}

/**
 * Rows of the "All unanswered questions" page for one of my chatbots, or for ALL_CHATBOTS.
 * Up to UNANSWERED_LIST_SIZE questions for each chatbot (the API maximum).
 */
export async function getUnansweredQuestions(
  chatbotId: string,
  myChatbots: ChatbotSummaryResponse[],
) {
  const ids = pickChatbots(chatbotId, myChatbots).map((bot) => bot.id);
  const pages = await Promise.all(
    ids.map(async (id) => ({
      chatbotId: id,
      page: await getChatbotUnanswered(id),
    })),
  );
  return toUnansweredEntries(pages, intlLocale(await getLocale()));
}

/**
 * My plan limits and usage for the Usage and quota tab.
 * Null when it fails to load, so the chatbot table still shows.
 */
export async function getMyQuota() {
  const account = await orNull("account quota", getMyAccount());
  return account && account.quota;
}

/**
 * Document summary (storage and index size) of each chatbot, by id, for the Usage and quota table.
 * A chatbot whose summary failed to load is null, so the other rows still show.
 */
export async function getDocumentSummaryByChatbot(ids: string[]) {
  const summaries = await Promise.all(
    ids.map((id) => orNull("chatbot document summary", getDocumentSummary(id))),
  );
  return new Map(ids.map((id, i) => [id, summaries[i]]));
}
