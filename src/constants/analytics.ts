import type { ChannelKey } from "@/features/analytics/types";

/** Value of the chatbot filter that means every chatbot. */
export const ALL_CHATBOTS = "all";

/**
 * Time shown on the Overview tab. The chart text in message-trend-chart.tsx matches these.
 * `messageWeeks` is the "Total messages" card, compared with the same number of weeks before.
 * The text under that number (analytics.overview.last12Weeks in messages) must match it.
 */
export const OVERVIEW_PERIODS = {
  days: 14,
  weeks: 8,
  months: 6,
  messageWeeks: 12,
} as const;

/**
 * The Chat sessions card uses the overview endpoint, which counts each session once.
 * MONTH means the calendar month. The card text ("Guests this month", analytics.overview.guestsThisMonth) must match it.
 */
export const SESSIONS_PERIOD = { period: "MONTH" } as const;

/** How often the "chatting right now" count reloads while the page is open. */
export const ACTIVE_SESSIONS_REFRESH_MS = 30_000;

/**
 * Longest range sent in one trends call. The API rejects a 159-day range with
 * INVALID_RANGE, and its real limit is not documented yet. 30 days is its own
 * default range, so it is known to work. Raise this once the backend confirms the limit.
 */
export const TRENDS_MAX_DAYS = 30;

/** Answer quality tab: how many unanswered questions the card lists. */
export const UNANSWERED_TOP_COUNT = 5;

/**
 * Unanswered questions loaded for each chatbot (the API maximum). The API does not
 * say how it sorts them, so the page loads many and picks the top ones itself.
 */
export const UNANSWERED_LIST_SIZE = 100;

/** Reports loaded for each chatbot (the API maximum). Older reports are not shown. */
export const REPORTS_LIST_SIZE = 100;

export const ANALYTICS_CHANNEL_LABEL: Record<ChannelKey, string> = {
  "public-link": "Public link",
  "web-widget": "Web widget",
  telegram: "Telegram",
  playground: "Playground",
};

// Date filter for the full list of unanswered questions.
// The text for each is in messages (analytics.unanswered.ranges).
export const UNANSWERED_DATE_RANGES = [
  { value: "7d", days: 7 },
  { value: "30d", days: 30 },
  { value: "90d", days: 90 },
] as const;

export type UnansweredDateRange =
  (typeof UNANSWERED_DATE_RANGES)[number]["value"];

export const UNANSWERED_DEFAULT_RANGE: UnansweredDateRange = "30d";

/**
 * Tabs of the owner dashboard. The tab name is analytics.tabs.<key> in messages,
 * and the header text is analytics.descriptions.<description>.
 */
export const ANALYTICS_TABS = [
  { key: "overview", description: "bot" },
  { key: "answer-quality", description: "bot" },
  { key: "usage", description: "usage" },
] as const;
