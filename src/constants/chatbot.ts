import type { BadgeTone } from "@/components/ui/badge";
import type {
  ChatbotConfig,
  ChatbotSort,
  ChatbotStatusFilter,
} from "@/types/chatbot";

export const CHATBOT_STATUSES = [
  "DRAFT",
  "PENDING",
  "ACTIVE",
  "PAUSED",
  "DISABLED",
] as const;

export type ChatbotStatus = (typeof CHATBOT_STATUSES)[number];

export const CHATBOT_STATUS_LABEL: Record<ChatbotStatus, string> = {
  DRAFT: "Draft",
  PENDING: "Pending",
  ACTIVE: "Active",
  PAUSED: "Paused",
  DISABLED: "Disabled",
};

// Pill colors for each status.
export const CHATBOT_STATUS_TONE: Record<ChatbotStatus, BadgeTone> = {
  ACTIVE: "success",
  PAUSED: "alert",
  DISABLED: "danger",
  PENDING: "warning",
  DRAFT: "neutral",
};

// The playground cannot be used for these statuses. A draft has nothing
// indexed to answer from, and a disabled chatbot answers nobody: the API
// refuses both with CHATBOT_NOT_AVAILABLE.
export const PLAYGROUND_BLOCKED_STATUSES: readonly ChatbotStatus[] = [
  "DRAFT",
  "DISABLED",
];

/** Why no sources are listed under an answer yet. */
/** Shown when an answer came back with no citations behind it. */
export const PLAYGROUND_SOURCES_EMPTY =
  "No sources came back with this answer.";

// Default plan quota. Show a warning from this percent of use.
export const DEFAULT_CHATBOT_QUOTA = 5;
export const DEFAULT_STORAGE_QUOTA_GB = 5;
export const QUOTA_WARNING_PERCENT = 80;

// Chatbot list screen ------------------------------------------------------

/** Chatbots per page in both the list and the card view. */
export const CHATBOT_PAGE_SIZE = 6;

/**
 * Chatbots asked for in one call to GET /api/chatbots. The screen searches,
 * filters, sorts and pages in the browser, so it needs them all. 100 is the
 * largest page the endpoint allows.
 */
export const CHATBOT_FETCH_SIZE = 100;

/**
 * Status filter menu, in the order the design shows it. First one is the
 * default. The labels are in messages/<locale>/chatbots.json.
 */
export const CHATBOT_STATUS_FILTERS: ChatbotStatusFilter[] = [
  "ALL",
  "ACTIVE",
  "PAUSED",
  "PENDING",
  "DRAFT",
  "DISABLED",
];

/**
 * Sort menu. First one is the default: the newest chatbot is on top.
 * The labels are in messages/<locale>/chatbots.json ("toolbar.sort").
 */
export const CHATBOT_SORTS: ChatbotSort[] = [
  "CREATED_DESC",
  "CREATED_ASC",
  "NAME_ASC",
  "NAME_DESC",
  "MESSAGES_DESC",
  "MESSAGES_ASC",
];

/** Shown when a chatbot screen could not be loaded. The screen picks one message. */
export const CHATBOT_LOAD_ERROR = {
  listTitle: "We could not load your chatbots",
  detailTitle: "We could not load this chatbot",
  createTitle: "We could not open the create form",
  /** 401: the access token is missing or has expired. */
  signedOut: "Your session has ended. Please sign in again.",
  /** NETWORK_ERROR, or 502-530: the API or the service behind it is down. */
  offline: "The server could not be reached. Please try again in a moment.",
  /** USER_NOT_REGISTERED: signed in, but the backend has no account yet. */
  notRegistered:
    "Your account is not set up yet. Please sign out and sign in again.",
  other: "Something went wrong on our side. Please try again in a moment.",
  retry: "Try again",
  signIn: "Sign in again",
} as const;

// Limits -------------------------------------------------------------------

export const BOT_NAME_MAX = 50;
export const SYSTEM_INSTRUCTIONS_MAX = 2000;
/**
 * A bot name is letters, numbers, spaces and the punctuation names often use
 * (- / & @ # ' . ,), so "HR & Admin" or "St. Mary's" stay as typed. \p{L} and
 * \p{M} cover every language, including Khmer and Korean (\p{M} keeps Khmer
 * vowel signs). \p{N} allows numbers, including Khmer digits. Any other
 * character shows a message; nothing is removed silently.
 */
export const BOT_NAME_PATTERN = /^[\p{L}\p{M}\p{N} \-/&@#'.,]*$/u;
export const BOT_DESCRIPTION_MAX = 200;
export const STARTER_QUESTIONS_MAX = 4;
/** Characters in one starter question (API: text max 200). */
export const STARTER_QUESTION_TEXT_MAX = 200;
export const CUSTOM_TONE_MAX = 300;

// Configuration options ----------------------------------------------------

/** Tone of the answers. "CUSTOM" shows a free text box, max CUSTOM_TONE_MAX. */
export const TONE_PRESETS = [
  { value: "PROFESSIONAL", label: "Professional" },
  { value: "FRIENDLY", label: "Friendly" },
  { value: "CASUAL", label: "Casual" },
  { value: "FORMAL", label: "Formal" },
  { value: "CUSTOM", label: "Custom" },
] as const;

export const ANSWER_LENGTHS = [
  { value: "CONCISE", label: "Concise" },
  { value: "DETAILED", label: "Detailed" },
] as const;

export const ANSWER_FORMATS = [
  { value: "MARKDOWN", label: "Rich text" },
  { value: "PLAIN", label: "Plain text only" },
] as const;

/** Chatbot answer languages. Auto-detect is the default. */
export const ANSWER_LANGUAGES = [
  { value: "AUTO", label: "Auto-detect (default)" },
  { value: "KM", label: "Khmer" },
  { value: "EN", label: "English" },
  { value: "KO", label: "Korean" },
] as const;

/** How much of a source a guest may open. "Name only" is the default. */
export const SOURCE_VISIBILITIES = [
  { value: "FULL", label: "Full document" },
  { value: "NAME_ONLY", label: "Name only (default)" },
  { value: "HIDDEN", label: "Hidden" },
] as const;

export const SEARCH_MODES = [
  { value: "SEMANTIC", label: "Semantic" },
  { value: "KEYWORD", label: "Keyword" },
  { value: "HYBRID", label: "Hybrid (default)" },
] as const;

/**
 * Ranges for the number inputs under "Advanced configuration". The same ranges
 * are checked by chatbot-service (setting_limits) and the AI service.
 */
export const ADVANCED_RANGES = {
  temperature: { min: 0, max: 1, step: 0.1 },
  maxResponseTokens: { min: 256, max: 4096, step: 1 },
  topK: { min: 1, max: 20, step: 1 },
  maxContextTokens: { min: 1024, max: 16384, step: 1 },
  chunkSize: { min: 256, max: 1024, step: 1 },
  chunkOverlap: { min: 0, max: 128, step: 1 },
} as const;

/** Values a new chatbot starts with. */
export const ADVANCED_DEFAULTS = {
  temperature: 0,
  maxResponseTokens: 1024,
  topK: 5,
  maxContextTokens: 4096,
  chunkSize: 512,
  chunkOverlap: 64,
} as const;

/**
 * Settings a brand new chatbot starts with in the create wizard. The two
 * models are left empty here: the page fills them with the admin's default
 * models from `GET /api/models`. These are product defaults (auto-detect
 * language, "Name only" sources, hybrid search), not mock data.
 */
export const NEW_CHATBOT_DEFAULTS: Omit<
  ChatbotConfig,
  "chatModelId" | "embeddingModelId"
> = {
  systemInstructions: "",
  tonePreset: "PROFESSIONAL",
  customTone: "",
  answerLength: "CONCISE",
  answerFormat: "MARKDOWN",
  language: "AUTO",
  sourceVisibility: "NAME_ONLY",
  starterQuestions: [],
  searchMode: "HYBRID",
  ...ADVANCED_DEFAULTS,
};

/**
 * A warning badge under a number input when the value is allowed but very
 * small (at or below `low`) or very large (at or above `high`).
 * The text is in the message files ("configuration.warnings").
 */
export const ADVANCED_WARNINGS: Record<
  keyof typeof ADVANCED_RANGES,
  { low?: number; high?: number }
> = {
  temperature: { high: 0.8 },
  maxResponseTokens: { low: 256, high: 4096 },
  topK: { low: 2, high: 15 },
  maxContextTokens: { low: 1024, high: 16384 },
  chunkSize: { low: 256, high: 1024 },
  chunkOverlap: { low: 0, high: 128 },
};

/**
 * Shown in place of a model's name when its id is not in the enabled models.
 * GET /api/models lists enabled models only, so a model an admin switched off
 * cannot be named here.
 */
export const MODEL_NOT_AVAILABLE = "Not available";

/** Fixed text that must read the same everywhere. */
export const EMBEDDING_MODEL_LOCKED =
  "Can't be changed after creation, to protect vector index integrity.";

export const REINDEX_WARNING =
  "Changing the chunk size or the overlap re-indexes every document in the knowledge base. Answers may be slower until it finishes.";

/** Note under the chunking fields. The confirm dialog uses REINDEX_WARNING. */
export const CHUNKING_NOTE =
  "Chunk size and overlap are applied when your documents are first ingested. Changing them later re-indexes all documents.";

/**
 * What a row of step 3 says while its file or link is on its way. Before and
 * after, it shows a document status (QUEUED, PROCESSING, READY, FAILED).
 */
export type SourceStage = "UPLOADING" | "SCRAPING";
