// Which message to show for an error code from the document API.
// The texts are in src/messages/<locale>/knowledgeBase.json under "errors".

/** Every code that has its own text. Any other code shows the fallback. */
const KNOWN_CODES = [
  "CHATBOT_NOT_FOUND",
  "ACCOUNT_SERVICE_UNAVAILABLE",
  "VALIDATION_FAILED",
  "NETWORK_ERROR",
  "INTERNAL_ERROR",
  "INVALID_RESPONSE",
  "UPLOAD_FAILED",
  "STORAGE_LIMIT_REACHED",
  "FILE_TOO_LARGE",
  "UNSUPPORTED_FILE_TYPE",
  "SCRAPE_TIMEOUT",
  "SCRAPE_FAILED",
  "UNAUTHENTICATED",
  "USER_NOT_REGISTERED",
  "UNAUTHORIZED",
  "HTTP_401",
] as const;

type KnownCode = (typeof KNOWN_CODES)[number];

/** The key to give `t` from useTranslations("knowledgeBase"). */
export function documentErrorKey(
  errorCode: string | undefined,
): `errors.${KnownCode}` | "errors.fallback" {
  const known = KNOWN_CODES.find((code) => code === errorCode);
  return known ? `errors.${known}` : "errors.fallback";
}
