// Turns an API `errorCode` into text in the user's language.
// The texts are in messages/<locale>/chatbots.json, under "errors".

import type { Translator } from "@/i18n/translator";
import type { Messages } from "@/messages";

type ErrorKey = keyof Messages["chatbots"]["errors"];

/** Every code that has its own text. TypeScript checks the list is complete. */
const KNOWN: Record<Exclude<ErrorKey, "fallback">, true> = {
  PUBLISH_CHECKLIST_FAILED: true,
  INVALID_STATUS_TRANSITION: true,
  CHATBOT_NOT_FOUND: true,
  QUOTA_EXCEEDED: true,
  MODEL_NOT_FOUND: true,
  MODEL_DISABLED: true,
  CONTEXT_WINDOW_EXCEEDED: true,
  SETTING_OUT_OF_RANGE: true,
  STARTER_QUESTION_LIMIT_REACHED: true,
  STARTER_QUESTION_ORDER_INVALID: true,
  STARTER_QUESTION_NOT_FOUND: true,
  SETTING_NOT_ALLOWED: true,
  CUSTOM_TONE_REQUIRED: true,
  ACCOUNT_SERVICE_UNAVAILABLE: true,
  NAME_CONFIRMATION_MISMATCH: true,
  VALIDATION_FAILED: true,
  NETWORK_ERROR: true,
  INTERNAL_ERROR: true,
  INVALID_RESPONSE: true,
  UPLOAD_FAILED: true,
  STORAGE_LIMIT_REACHED: true,
  FILE_TOO_LARGE: true,
  UNSUPPORTED_FILE_TYPE: true,
  SCRAPE_TIMEOUT: true,
  SCRAPE_FAILED: true,
  UNAUTHENTICATED: true,
  USER_NOT_REGISTERED: true,
  UNAUTHORIZED: true,
  HTTP_401: true,
};

const KNOWN_CODES = new Set<string>(Object.keys(KNOWN));

/**
 * Why a publish, pause, resume, rename, delete or upload did not happen.
 * `t` is `useTranslations("chatbots.errors")`. Never shows the code itself.
 */
export function chatbotErrorText(
  t: Translator<"chatbots.errors">,
  errorCode: string | null | undefined,
): string {
  return errorCode && KNOWN_CODES.has(errorCode)
    ? t(errorCode as ErrorKey)
    : t("fallback");
}
