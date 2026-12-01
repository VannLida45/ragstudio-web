// Types for one chatbot owned by the signed-in user.
// Status rules and limits live in constants/chatbot.ts.

/** Lifecycle status of a chatbot. */
export type ChatbotStatus =
  | "DRAFT"
  | "PENDING"
  | "ACTIVE"
  | "PAUSED"
  | "DISABLED";

/** A channel the chatbot answers on. */
export type ChatbotChannel = "LINK" | "WIDGET" | "TELEGRAM";

/** One chatbot row in the chatbot list. */
export type Chatbot = {
  id: string;
  /** Max 50 characters. */
  name: string;
  /** Max 200 characters. */
  description: string;
  status: ChatbotStatus;
  /** Documents in the knowledge base, both ready and still indexing. */
  documentCount: number;
  /** How many of those documents are still QUEUED or PROCESSING. */
  processingCount: number;
  /** Channels that are switched on. Empty means not connected. */
  channels: ChatbotChannel[];
  /** Messages answered on all channels. */
  messageCount: number;
  /** ISO date the chatbot was created. */
  createdAt: string;
  /** ISO date of the last change to the chatbot. */
  updatedAt: string;
  /** ISO date of the last answered message. null when the bot never answered. */
  lastActivityAt: string | null;
  /** Full name of the owner, shown in the detail header. */
  ownerName: string;
};

/** Status the list is filtered by. "ALL" keeps every chatbot. */
export type ChatbotStatusFilter = "ALL" | ChatbotStatus;

/** Order of the chatbot list. */
export type ChatbotSort =
  | "CREATED_DESC"
  | "CREATED_ASC"
  | "NAME_ASC"
  | "NAME_DESC"
  | "MESSAGES_DESC"
  | "MESSAGES_ASC";

/** Layout picked with the view toggle in the toolbar. */
export type ChatbotView = "list" | "card";

// Configuration ------------------------------------------------------------

export type TonePreset =
  | "PROFESSIONAL"
  | "FRIENDLY"
  | "CASUAL"
  | "FORMAL"
  | "CUSTOM";
export type AnswerLength = "CONCISE" | "DETAILED";
export type AnswerFormat = "PLAIN" | "MARKDOWN";
export type AnswerLanguage = "AUTO" | "KM" | "EN" | "KO";
export type SourceVisibility = "FULL" | "NAME_ONLY" | "HIDDEN";
export type SearchMode = "HYBRID" | "SEMANTIC" | "KEYWORD";

/**
 * Every setting an owner can change on the Configuration tab.
 * The owner picks the chat model only — there is no per-chatbot fallback model.
 */
export type ChatbotConfig = {
  /** Id of a chat model the admin allows. */
  chatModelId: string;
  /** Picked at creation, read-only afterwards. */
  embeddingModelId: string;
  systemInstructions: string;
  tonePreset: TonePreset;
  /** Only used when tonePreset is "CUSTOM". Max CUSTOM_TONE_MAX characters. */
  customTone: string;
  answerLength: AnswerLength;
  answerFormat: AnswerFormat;
  language: AnswerLanguage;
  sourceVisibility: SourceVisibility;
  /** Max STARTER_QUESTIONS_MAX questions. */
  starterQuestions: string[];
  // Advanced configuration
  temperature: number;
  maxResponseTokens: number;
  topK: number;
  searchMode: SearchMode;
  maxContextTokens: number;
  /** Changing this re-indexes every document. */
  chunkSize: number;
  /** Changing this re-indexes every document. */
  chunkOverlap: number;
};

/** A chat or embedding model the admin made available. */
export type LlmModel = {
  id: string;
  label: string;
  /** Admins cannot remove a model while it is the default or the system fallback. */
  isDefault: boolean;
};

/** One row of GET /api/chatbots, taken from Swagger (chatbot service). */
export type ChatbotSummaryResponse = {
  id: string;
  name: string;
  description: string | null;
  status: ChatbotStatus;
  messageCount: number;
  /** Only documents with status READY. */
  readyDocumentCount: number;
  createdAt: string; // ISO date and time
  updatedAt: string; // ISO date and time
};

export type ChatbotSummaryPage = {
  items: ChatbotSummaryResponse[];
  page: number;
  size: number;
  totalItems: number;
};
