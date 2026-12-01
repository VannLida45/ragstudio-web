/**
 * API `errorCode`s that have their own message in the Playground
 * ("playground.errors" in the message files). Any other code shows
 * "playground.errors.fallback".
 */
export const PLAYGROUND_ERROR_CODES = [
  "CHATBOT_NOT_FOUND",
  "MODEL_NOT_FOUND",
  "MODEL_DISABLED",
  "NETWORK_ERROR",
  "INTERNAL_ERROR",
  "INVALID_RESPONSE",
  "UNAUTHENTICATED",
  "UNAUTHORIZED",
  "HTTP_401",
  "USER_NOT_REGISTERED",
  // The answer itself failed (sent by the AI service through chat-service).
  "LLM_UNAVAILABLE",
  "LLM_INTERRUPTED",
  "RETRIEVAL_FAILED",
  "UPSTREAM_UNAVAILABLE",
] as const;
