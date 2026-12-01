// Shapes of the data on the admin "Platform overview" page and the monitoring cards.
// They follow the analytics-notification and chat Swagger.

import type { LlmHealthStatus, LlmModelStatus } from "@/constants/admin-analytics";
import type { ChatbotStatus } from "@/constants/chatbot";
import type { AnalyticsChannel } from "@/features/analytics/types";

/** GET /api/admin/analytics/cards. Days are counted in UTC. */
export type AdminCards = {
  users: { registered: number; active: number; unverified: number };
  chatbots: {
    total: number;
    /** ACTIVE only. */
    published: number;
    byStatus: Partial<Record<ChatbotStatus, number>>;
  };
  messages: {
    today: number;
    yesterday: number;
    thisMonth: number;
    lastMonth: number;
  };
  openReports: number;
  pendingAppeals: number;
};

export type ChannelMessages = { channel: AnalyticsChannel; messages: number };

/** GET /api/admin/analytics/channels. `from` and `to` are UTC days. */
export type AdminChannels = {
  from: string;
  to: string;
  channels: ChannelMessages[];
};

/**
 * GET /api/admin/chat/sessions/live: guest sessions not yet expired
 * (Playground excluded). "Today" starts at 00:00 UTC.
 */
export type LiveSessions = {
  now: number;
  /** The most sessions open at the same time today, and when. */
  peak: { sessions: number; at: string | null } | null;
  /** One entry per UTC hour, from 00:00 today up to the current hour. */
  byHour: { hour: string; sessions: number }[] | null;
};

/** GET /api/admin/analytics/llm-health. */
export type LlmHealth = {
  server: string;
  status: LlmHealthStatus;
  checkedAt: string;
  /** How many models the LLM server has loaded (in memory now). */
  modelsLoaded: number | null;
  /** How many models are installed on the LLM server. */
  modelsInstalled: number | null;
  /** Chat and embedding models. The average is over the last 5 minutes. */
  models: LlmModelHealth[] | null;
};

export type LlmModelHealth = {
  modelId: string;
  modelKey: string;
  type: "CHAT" | "EMBEDDING";
  status: LlmModelStatus;
  /** False when the model is not installed on the LLM server. */
  installed: boolean;
  /** Calls in the last 5 minutes. */
  calls: number;
  /** Null when the model had no calls in the last 5 minutes. Not shown: see avgLatency. */
  avgLatencyMs: number | null;
  /** Average answer time over longer windows. Null when there were no calls in it. */
  avgLatency: LatencyWindows | null;
};

/** Only the count of GET /api/admin/moderation/chatbots (chatbots with an OPEN report). */
export type ReportedChatbotCount = { totalItems: number };

/** Data of the 3 monitoring cards. Null when that call failed. */
export type Monitoring = {
  sessions: LiveSessions | null;
  /** Messages per channel today (UTC). */
  today: ChannelMessages[] | null;
  /** The last 7 days and the 7 days before, for the weekly change. */
  week: { current: ChannelMessages[]; previous: ChannelMessages[] } | null;
  llm: LlmHealth | null;
};

/** Average answer time of a model, in ms, per window. */
export type LatencyWindows = {
  last24hMs: number | null;
  last7dMs: number | null;
  last30dMs: number | null;
};
