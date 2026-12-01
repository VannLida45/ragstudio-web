// Shapes of the data on the admin "Platform analytics" page.

import type { ChatbotStatus } from "@/constants/chatbot";
import type {
  AnalyticsChannel,
  ChannelKey,
  TrendRange,
} from "@/features/analytics/types";

export type { ChannelKey, TrendRange };

// API shapes (analytics-notification and account Swagger) -----------------------

/** One point of GET /api/admin/analytics/trends. Days are UTC. */
export type ApiPlatformTrendPoint = {
  from: string;
  to: string;
  newUsers: number;
  /** Different users who signed in during the point. */
  activeUsers: number;
  /** Running total at the end of the point. */
  chatbots: number;
  /** Chatbots created during the point, deleted ones included. */
  chatbotsCreated: number;
  publishedChatbots: number;
  messages: number;
  /** Platform total at the end of the point. */
  storageUsedBytes: number;
  tokens: number;
  /** Messages per channel. Swagger does not list the keys; we read the analytics channel names. */
  messagesByChannel: Partial<Record<AnalyticsChannel, number>> | null;
};

export type ApiPlatformTrends = {
  granularity: "DAY" | "WEEK" | "MONTH";
  from: string;
  to: string;
  points: ApiPlatformTrendPoint[];
};

/** GET /api/admin/analytics/token-usage/models. Chat answers only. */
export type ApiModelUsage = {
  from: string;
  to: string;
  models: {
    modelId: string;
    points: { from: string; to: string; tokens: number; messages: number }[];
  }[];
};

/** GET /api/admin/analytics/top-users. Playground is not counted. */
export type ApiTopUsers = {
  from: string;
  to: string;
  users: {
    userId: string;
    tokens: number;
    inputTokens: number;
    outputTokens: number;
    messages: number;
  }[];
};

/** The part of GET /api/admin/analytics/cards this page uses. */
export type ApiChatbotCards = {
  chatbots: {
    total: number;
    published: number;
    byStatus: Partial<Record<ChatbotStatus, number>> | null;
  };
};

/** The fields of a row of GET /api/admin/users?ids= this page uses. */
export type ApiUserName = {
  userId: string;
  email: string;
  fullName: string | null;
  quota: { botCount: number };
};

// Screen shapes ----------------------------------------------------------------

/** One point on the trend charts. Messages are split by channel (one field per ChannelKey). */
export type PlatformTrendPoint = {
  label: string; // e.g. "Sep 26"
  newUsers: number;
  activeUsers: number;
  /** Same point in the period before. Null when that period could not be loaded. */
  activeUsersPrevious: number | null;
  /** Platform total at the end of the point. The chart picks KB, MB, GB or TB. */
  storageBytes: number;
  chatbotsCreated: number;
} & Record<ChannelKey, number>;

export type ChatbotGroup = {
  key: ChatbotStatus;
  name: string;
  count: number;
};

export type ModelTokens = {
  id: string;
  name: string;
  tokens: number;
};

export type UserTokenUsage = {
  id: string;
  /** Null when the names could not be loaded. */
  name: string | null;
  email: string | null;
  chatbots: number | null;
  messages: number;
  /** Input + output, from the API. Input and output are 0 for days before the backend split them. */
  tokens: number;
  inputTokens: number;
  outputTokens: number;
};

/** Everything the page shows. A null part could not be loaded. */
export type PlatformAnalytics = {
  trend: Record<TrendRange, PlatformTrendPoint[] | null>;
  chatbotGroups: ChatbotGroup[] | null;
  tokensByModel: Record<TrendRange, ModelTokens[] | null>;
  topUsers: UserTokenUsage[] | null;
};
