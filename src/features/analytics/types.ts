// Shapes of the analytics data shown on the dashboard.

import type { ChatbotStatus } from "@/types/chatbot";
import type { ReportReason, ReportStatus } from "@/constants/reports";

export type ChannelKey =
  "public-link" | "web-widget" | "telegram" | "playground";

export type TrendRange = "daily" | "weekly" | "monthly";

export type TrendPoint = {
  label: string; // e.g. "Sep 26"
  messages: number;
  sessions: number;
};

export type ChannelStat = {
  key: ChannelKey;
  name: string;
  messages: number;
  sessions: number;
};

/** A reply language of the chatbot's answers. */
export type LanguageKey = "km" | "en" | "ko";

/** One slice of the language donut: guest messages answered in that language. */
export type LanguageStat = {
  key: LanguageKey;
  messages: number;
};

export type ChatbotOption = {
  id: string;
  name: string;
};

/** Each part loads on its own. A part that failed to load is null, so the others still show. */
export type AnalyticsOverview = {
  messages: {
    total: number;
    /** Compared with the weeks before (OVERVIEW_PERIODS.messageWeeks). Null when there is nothing to compare with. */
    changePercent: number | null;
    /** Messages minus unanswered. */
    answered: number;
    unanswered: number;
  } | null;
  sessions: {
    /** Sessions chatting right now, from the active-sessions endpoint. Null when it failed to load. */
    activeNow: number | null;
    /** Guests this month (SESSIONS_PERIOD), from the overview endpoint. */
    guests: number;
    /** Every session since the chatbot was created. Null when that part failed to load. */
    total: number | null;
  } | null;
  knowledgeBase: {
    documents: number;
    /** For the whole account: the API has no storage per chatbot. */
    storage: { usedBytes: number; quotaBytes: number } | null;
    /** Search index of the picked chatbots, in bytes. Null when a summary failed to load. */
    indexSizeBytes: number | null;
    /** True only when there are documents and every one of them is READY. */
    allIndexed: boolean;
  };
  trend: Record<TrendRange, TrendPoint[] | null>;
  channels: ChannelStat[] | null;
  /** Guest messages per reply language, all picked chatbots together. Null when it failed to load. */
  languages: LanguageStat[] | null;
  /** When the server loaded these numbers (ISO date and time). */
  updatedAt: string;
};

/** Why the Overview tab could not load: "sign-in" means the token is no longer valid. */
export type OverviewLoadError = "sign-in" | "failed";

// The JSON from the analytics API, taken from Swagger (analytics service).

export type StatsTotalsResponse = {
  messages: number;
  sessions: number;
  guests: number;
  unanswered: number;
  helpful: number;
  notHelpful: number;
  fallback: number;
  tokens: number;
};

export type TrendGranularity = "DAY" | "WEEK" | "MONTH";

/** GET /api/analytics/active-sessions and /api/analytics/chatbots/{chatbotId}/active-sessions. */
export type ActiveSessionsResponse = {
  activeSessions: number;
  /** A session counts as active when it had a message in the last N minutes. */
  windowMinutes: number;
  asOf: string;
};

export type TrendPointResponse = {
  from: string; // 2026-11-05
  to: string;
  totals: StatsTotalsResponse;
};

export type TrendsResponse = {
  granularity: TrendGranularity;
  from: string;
  to: string;
  points: TrendPointResponse[];
};

/** Totals for one whole period. MONTH is the calendar month, such as 2026-11-01 to 2026-11-30. */
export type OverviewResponse = {
  period: TrendGranularity;
  from: string;
  to: string;
  totals: StatsTotalsResponse;
};

export type ChannelType = "PLAYGROUND" | "PUBLIC_LINK" | "WIDGET" | "TELEGRAM";

export type ChannelStatsResponse = {
  channel: ChannelType;
  totals: StatsTotalsResponse;
};

/** GET /api/analytics/chatbots/{id}/languages (analytics service). */
export type LanguageBreakdownResponse = {
  from: string;
  to: string;
  totalMessages: number;
  languages: { language: string; messages: number; percent: number }[];
};

export type ChannelBreakdownResponse = {
  from: string;
  to: string;
  channels: ChannelStatsResponse[];
};

// "Answer quality" tab

export type UnansweredQuestion = {
  question: string;
  count: number;
};

/** One row of the full "All unanswered questions" list. */
export type UnansweredEntry = {
  id: string;
  chatbotId: string;
  question: string;
  /** How many times the bot could not answer it. */
  times: number;
  lastAskedAt: string; // ISO date and time
  dateLabel: string; // e.g. "Oct 19"
  /** Null when the API did not send it. */
  channel: ChannelKey | null;
  /** Null when the API did not send it. */
  lastBotReply: string | null;
};

export type ReportedAnswer = {
  id: string;
  chatbotId: string;
  question: string;
  botAnswer: string;
  comment: string;
  reason: ReportReason;
  channel: ChannelKey;
  dateLabel: string; // e.g. "Oct 9"
  status: ReportStatus;
};

/** Each part loads on its own. A part that failed to load is null, so the others still show. */
export type AnswerQuality = {
  feedback: {
    helpful: number;
    notHelpful: number;
  } | null;
  unanswered: {
    /** How many different questions were not answered. */
    total: number;
    top: UnansweredQuestion[];
  } | null;
  /** Newest first. */
  reports: ReportedAnswer[] | null;
};

// The JSON from the unanswered questions and reports APIs, taken from Swagger.

export type QuestionStatResponse = {
  questionText: string;
  askCount: number;
  unansweredCount: number;
  lastAskedAt: string; // ISO date and time
  /** Channel of the last time it was asked. Swagger does not mark it required. */
  channel?: ChannelType | null;
  /** What the bot replied the last time. Swagger does not mark it required. */
  lastBotReply?: string | null;
};

export type QuestionStatPage = {
  items: QuestionStatResponse[];
  page: number;
  size: number;
  totalItems: number;
};

export type ReportResponse = {
  reportId: string;
  chatbotId: string;
  messageId: string;
  type: ReportReason;
  status: ReportStatus;
  channelType: ChannelType;
  question: string;
  answer: string;
  comment: string | null;
  createdAt: string; // ISO date and time
  resolvedAt: string | null;
};

export type ReportPage = {
  items: ReportResponse[];
  page: number;
  size: number;
  totalItems: number;
};

// "Usage and quota" tab

/** One row of the "Usage by chatbot" table, from GET /api/chatbots. */
export type UsageRow = {
  id: string;
  name: string;
  status: ChatbotStatus;
  /** Only documents with status READY. */
  documents: number;
  /** All documents of this chatbot added up. Null when the summary failed to load. */
  storageBytes: number | null;
  /** Size of this chatbot's search index, in bytes. Null when the summary failed to load. */
  indexSizeBytes: number | null;
  messages: number;
};

/** GET /api/knowledge/chatbots/{id}/documents/summary: DocumentSummaryResponse. */
export type DocumentSummary = {
  documentCount: number;
  readyCount: number;
  storageBytes: number;
  /** In bytes, like storageBytes. */
  indexSize: number;
};

/** My plan limits and usage, from `quota` in GET /api/account/me. */
export type UsageQuota = {
  botCount: number;
  maxBots: number;
  storageUsedBytes: number;
  maxStorageBytes: number;
};

// From the analytics service ------------------------------------------------
// (https://docs-analytics-notification.ragstudio-kshrd.site/v3/api-docs)

/** The counters every analytics answer is built from: StatsTotalsResponse. */
export type StatsTotals = {
  messages: number;
  sessions: number;
  guests: number;
  unanswered: number;
  helpful: number;
  notHelpful: number;
  fallback: number;
  tokens: number;
};

/** GET /api/analytics/chatbots/{id}/overview: OverviewResponse. */
export type ChatbotAnalyticsOverview = {
  period: "DAY" | "WEEK" | "MONTH";
  /** ISO date, e.g. "2026-11-05". */
  from: string;
  to: string;
  totals: StatsTotals;
};

/** One bucket of a trend: TrendPointResponse. With DAY, one day. */
export type AnalyticsTrendPoint = {
  from: string;
  to: string;
  totals: StatsTotals;
};

/** GET /api/analytics/chatbots/{id}/trends: TrendsResponse. */
export type AnalyticsTrends = {
  granularity: "DAY" | "WEEK" | "MONTH";
  from: string;
  to: string;
  points: AnalyticsTrendPoint[];
};

/** The channel names analytics uses. The UI calls PUBLIC_LINK "LINK". */
export type AnalyticsChannel =
  "PLAYGROUND" | "PUBLIC_LINK" | "WIDGET" | "TELEGRAM";

/** GET /api/analytics/chatbots/{id}/channels: ChannelBreakdownResponse. */
export type ChannelBreakdown = {
  from: string;
  to: string;
  channels: { channel: AnalyticsChannel; totals: StatsTotals }[];
};
