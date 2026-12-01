// Fixed values of the Configuration tab. The text for each one is in
// src/messages/<locale>/configuration.json, under the same value.

/** Tone of the answers. "CUSTOM" shows a free text box. */
export const TONE_PRESET_VALUES = [
  "PROFESSIONAL",
  "FRIENDLY",
  "CASUAL",
  "FORMAL",
  "CUSTOM",
] as const;

export const ANSWER_LENGTH_VALUES = ["CONCISE", "DETAILED"] as const;

export const ANSWER_FORMAT_VALUES = ["MARKDOWN", "PLAIN"] as const;

/** Chatbot answer languages. Auto-detect is the default. */
export const ANSWER_LANGUAGE_VALUES = ["AUTO", "KM", "EN", "KO"] as const;

/** How much of a source a guest may open. "NAME_ONLY" is the default. */
export const SOURCE_VISIBILITY_VALUES = ["FULL", "NAME_ONLY", "HIDDEN"] as const;

export const SEARCH_MODE_VALUES = ["SEMANTIC", "KEYWORD", "HYBRID"] as const;

/**
 * API `errorCode`s that have their own message when saving the configuration
 * ("configuration.errors" in the message files). Any other code shows
 * "configuration.errors.fallback".
 */
export const CONFIG_ERROR_CODES = [
  "CHATBOT_NOT_FOUND",
  "MODEL_NOT_FOUND",
  "MODEL_DISABLED",
  "CONTEXT_WINDOW_EXCEEDED",
  "SETTING_OUT_OF_RANGE",
  "SETTING_NOT_ALLOWED",
  "CONTEXT_TOO_SMALL",
  "STARTER_QUESTION_LIMIT_REACHED",
  "STARTER_QUESTION_ORDER_INVALID",
  "STARTER_QUESTION_NOT_FOUND",
  "CUSTOM_TONE_REQUIRED",
  "VALIDATION_FAILED",
  "NETWORK_ERROR",
  "INTERNAL_ERROR",
  "INVALID_RESPONSE",
  "UNAUTHENTICATED",
  "UNAUTHORIZED",
  "HTTP_401",
  "USER_NOT_REGISTERED",
] as const;
