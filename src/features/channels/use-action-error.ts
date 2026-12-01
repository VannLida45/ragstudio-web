"use client";

import { useCallback } from "react";
import { useTranslations } from "@/i18n/client";

/** Error codes of the channel actions that have their own sentence in the messages. */
const KNOWN_CODES = [
  "INVALID_STATUS_TRANSITION",
  "CHATBOT_NOT_FOUND",
  "CHANNEL_NOT_FOUND",
  "ALLOWED_DOMAIN_INVALID",
  "TELEGRAM_TOKEN_INVALID",
  "TELEGRAM_ALREADY_CONNECTED",
  "TELEGRAM_CONNECT_SUPERSEDED",
  "ACCOUNT_SERVICE_UNAVAILABLE",
  "VALIDATION_FAILED",
  "NETWORK_ERROR",
  "INTERNAL_ERROR",
  "INVALID_RESPONSE",
  "UNAUTHENTICATED",
  "UNAUTHORIZED",
  "HTTP_401",
  "USER_NOT_REGISTERED",
] as const;

/** Why a channel action failed, in the user's language. Unknown codes get a general sentence. */
export function useActionError() {
  const t = useTranslations("channels.actionErrors");
  return useCallback(
    (errorCode: string | undefined) => {
      const known = KNOWN_CODES.find((code) => code === errorCode);
      return t(known ?? "fallback");
    },
    [t],
  );
}
