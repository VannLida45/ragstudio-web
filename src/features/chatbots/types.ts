// The JSON the chatbot service returns, taken from Swagger
// (https://docs-chatbot.ragstudio-kshrd.site/v3/api-docs).
//
// This is the summary used by the chatbot list. The fuller shape in
// src/types/chatbot.ts is still used by the screens that run on mock data.

import type {
  AnswerLanguage,
  AnswerLength,
  ChatbotStatus,
  SearchMode,
  TonePreset,
} from "@/types/chatbot";

/** One chatbot in the list: ChatbotSummaryResponse. */
export type ChatbotSummary = {
  id: string;
  name: string;
  description: string;
  status: ChatbotStatus;
  /** Messages answered on all channels. */
  messageCount: number;
  /** Documents that finished indexing. Documents still queued are not counted. */
  readyDocumentCount: number;
  /** ISO date the chatbot was created. */
  createdAt: string;
  /** ISO date of the last change to the chatbot. */
  updatedAt: string;
  /** The connected (enabled) channels, in a fixed order. Empty when none is on. */
  channels?: ChatbotListChannel[];
};

/** A channel as the chatbot list names it (chatbot-service ChannelType). */
export type ChatbotListChannel = "PUBLIC_LINK" | "WIDGET" | "TELEGRAM";

/** One page of chatbots: PageResponseChatbotSummaryResponse. */
export type ChatbotSummaryPage = {
  items: ChatbotSummary[];
  /** Page number, starting at 0. */
  page: number;
  size: number;
  totalItems: number;
};

/**
 * One chatbot with everything on it: ChatbotResponse.
 *
 * Two names differ from the ones the mock screens use: the API says `tone`
 * where they say `tonePreset`, and `formatting` where they say `answerFormat`.
 */
export type ChatbotDetail = {
  id: string;
  name: string;
  description: string;
  status: ChatbotStatus;
  /** True while the owner's account is suspended, so the chatbot cannot answer. */
  ownerOffline: boolean;
  messageCount: number;
  readyDocumentCount: number;
  /** Why an admin disabled it, or null. */
  disabledReason: string | null;
  /** When an admin disabled it, UTC, or null. */
  disabledAt: string | null;
  /** Id of the admin who disabled it, or null. */
  disabledBy: string | null;
  /** Name of the admin who disabled it, or null. */
  disabledByName: string | null;
  /** ISO date it was first published, or null. */
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  config: ChatbotDetailConfig;
  starterQuestions: string[];
};

/** The saved settings of one chatbot: ChatbotConfigResponse. */
export type ChatbotDetailConfig = {
  chatModelId: string;
  /** Picked at creation and never changed. */
  embeddingModelId: string;
  /** True when the chatbot answers with the platform's fallback model. */
  onSystemFallback: boolean;
  systemInstructions: string;
  tone: TonePreset;
  customTone: string;
  answerLength: AnswerLength;
  formatting: "RICH_TEXT" | "PLAIN_TEXT";
  language: AnswerLanguage;
  temperature: number;
  maxResponseTokens: number;
  topK: number;
  searchMode: SearchMode;
  maxContextTokens: number;
  chunkSize: number;
  chunkOverlap: number;
  sourceVisibility: "FULL_DOCUMENT" | "NAME_ONLY" | "HIDDEN";
  activeIndexVersion: number;
  reindexStatus: "IDLE" | "QUEUED" | "PROCESSING" | "READY" | "FAILED";
};

/**
 * The three channels of one chatbot: ChannelsResponse.
 *
 * A channel that was never set up is missing from the response. The Channels
 * screen has its own, richer types in features/channels/, which are still mock.
 */
export type ChatbotChannels = {
  publicLink?: {
    channelId: string;
    enabled: boolean;
    token: string;
    url: string;
    expiresAt: string | null;
    createdAt: string;
  } | null;
  widget?: {
    channelId: string;
    enabled: boolean;
    token: string;
    allowedDomains: string[];
    snippet: string;
  } | null;
  telegram?: {
    channelId: string;
    status: "CONNECTED" | "ERROR";
    botUsername: string | null;
    errorReason: string | null;
    connectedAt: string | null;
  } | null;
};

/** One starter question: StarterQuestionResponse. */
export type StarterQuestion = {
  id: string;
  text: string;
  /** Row number, starting at 0. */
  position: number;
};

// What the Overview tab draws -----------------------------------------------
// Built from the analytics answers in overview.ts.

export type MessagePoint = {
  /** Short date under the chart, e.g. "Oct 7". */
  label: string;
  /** Full date in the tooltip, e.g. "Oct 7, 2026". */
  dateLabel: string;
  messages: number;
};

/** How many messages a range covers, and how it compares with the one before. */
export type MessageRange = {
  total: number;
  /** Percent against the previous range of the same length. */
  deltaPercent: number;
  averagePerDay: number;
  peak: number;
  peakLabel: string;
  today: number;
  points: MessagePoint[];
};

export type ChatbotOverviewData = {
  unansweredCount: number;
  /** Share of questions with no answer, e.g. 0.4 for 0.4%. */
  unansweredPercent: number;
  /** Messages per channel in the last 7 days. */
  channelMessages: Record<"WIDGET" | "TELEGRAM" | "LINK", number>;
  ranges: Record<"7d" | "14d" | "30d", MessageRange>;
};
