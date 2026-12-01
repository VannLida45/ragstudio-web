// Fixed values for the admin "Models" page.

import type { PillTone } from "@/components/ui/status-pill";

export const MODEL_TYPES = ["CHAT", "EMBEDDING"] as const;
export type ModelType = (typeof MODEL_TYPES)[number];

export const MODEL_TYPE_LABEL: Record<ModelType, string> = {
  CHAT: "Chat",
  EMBEDDING: "Embedding",
};

export const MODEL_STATUSES = ["ENABLED", "DISABLED"] as const;
export type ModelStatus = (typeof MODEL_STATUSES)[number];

export const MODEL_STATUS_LABEL: Record<ModelStatus, string> = {
  ENABLED: "Enabled",
  DISABLED: "Disabled",
};

export const MODEL_STATUS_TONE: Record<ModelStatus, PillTone> = {
  ENABLED: "success",
  DISABLED: "danger",
};

/** A model can hold at most one platform role. */
export type ModelRole = "DEFAULT_CHAT" | "DEFAULT_EMBEDDING" | "SYSTEM_FALLBACK";

export const MODEL_ROLE_LABEL: Record<ModelRole, string> = {
  DEFAULT_CHAT: "Default chat",
  DEFAULT_EMBEDDING: "Default embedding",
  SYSTEM_FALLBACK: "System fallback",
};

/** Text in the Action column for a model that cannot be disabled or removed. */
export const MODEL_ROLE_LOCK: Record<ModelRole, string> = {
  DEFAULT_CHAT: "Locked · default",
  DEFAULT_EMBEDDING: "Locked",
  SYSTEM_FALLBACK: "Locked · fallback",
};

export const MODELS_FILTER_ALL = "all";

/** The "No fallback model" choice in the fallback picker. */
export const NO_FALLBACK = {
  /** Radio value. A real model id is never this. */
  value: "none",
  label: "No fallback model",
  hint: "Chatbots have no backup when their chat model is down",
} as const;

/** Models per page in the admin model list. */
export const MODELS_PAGE_SIZE = 5;

export const MODEL_NAME_MAX = 50;
export const MODEL_ID_MAX = 100;
/** Reason sent with enable, disable and remove (Swagger: max 500). */
export const MODEL_REASON_MAX = 500;

/** Audit log names of the model actions. */
export const MODEL_AUDIT_ACTIONS = {
  disable: "DISABLE_MODEL",
  enable: "ENABLE_MODEL",
  remove: "REMOVE_MODEL",
} as const;

/**
 * Message for each `errorCode` the model endpoints return. Codes not listed
 * here show MODELS_COPY.saveFailed.
 */
export const MODEL_ERROR_COPY: Record<string, string> = {
  MODEL_IS_DEFAULT:
    "This model is a platform default. Choose another default first.",
  MODEL_IS_FALLBACK:
    "This model is the system fallback. Choose another fallback first.",
  MODEL_IN_USE:
    "Chatbots still use this embedding model, so it can't be disabled or removed.",
  MODEL_DISABLED: "This model is disabled. Enable it first.",
  MODEL_TYPE_MISMATCH: "Only a chat model can be the system fallback.",
  NO_FALLBACK_MODEL:
    "No system fallback is set, so a chat model that chatbots use can't be disabled or removed. Choose a fallback first.",
  MODEL_NOT_FALLBACK:
    "This model is no longer the system fallback. The page is now up to date.",
  FALLBACK_IN_USE:
    "Chatbots are answering with the system fallback right now, so it can't be removed.",
  MODEL_NOT_FOUND: "This model no longer exists. The list is now up to date.",
  MODEL_ALREADY_DEFAULT: "This model is already the default. The page is now up to date.",
  MODEL_ALREADY_FALLBACK:
    "This model is already the system fallback. The page is now up to date.",
  MODEL_ALREADY_ENABLED: "This model is already enabled. The page is now up to date.",
  MODEL_ALREADY_DISABLED: "This model is already disabled. The page is now up to date.",
};

/** Fixed text on the models page. */
export const MODELS_COPY = {
  nameRequired: "Enter a display name.",
  nameTaken: "Name already exists. Choose a different display name.",
  modelIdRequired: "Enter the model ID.",
  modelNotFound:
    "Model not found on the platform server. Check the model ID and type.",
  modelIdTaken: "This model ID is already in the list.",
  /** 503 MODEL_TEST_UNAVAILABLE: the backend tests a new model through the AI service, which is down. */
  modelTestUnavailable:
    "The model could not be added because the AI service is unavailable. Please try again later.",
  loadTitle: "We could not load the models",
  saveFailedTitle: "Change not saved",
  saveFailed: "Something went wrong on our side. Please try again in a moment.",
  signedOut: "Your session has ended. Please sign in again.",
  reasonRequired: "Enter a reason.",
  reasonPlaceholder: "Why are you making this change? It is saved in the audit log.",
  /** Shown while the API does not send the "chatbots using" count. */
  countUnknown: "—",
} as const;
