import type { AnswerDetails } from "@/types/answer-details";

type Payload = Record<string, unknown> | string | null;

function number(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : undefined;
}

/**
 * The timings, model and tokens of a `done` event (chat-service sends
 * `timings{firstTokenMs, totalMs, retrievalMs}`; the Playground also `model`,
 * `promptTokens`, `completionTokens`). Null when there is nothing to show.
 */
export function readAnswerDetails(payload: Payload): AnswerDetails | null {
  if (!payload || typeof payload !== "object") return null;
  const timings =
    payload.timings && typeof payload.timings === "object"
      ? (payload.timings as Record<string, unknown>)
      : {};
  const details: AnswerDetails = {
    firstTokenMs: number(timings.firstTokenMs),
    totalMs: number(timings.totalMs),
    retrievalMs: number(timings.retrievalMs),
    model:
      typeof payload.model === "string" && payload.model
        ? payload.model
        : undefined,
    promptTokens: number(payload.promptTokens),
    completionTokens: number(payload.completionTokens),
  };
  return Object.values(details).some((value) => value !== undefined)
    ? details
    : null;
}

/** "2.4 s" for 2400 ms; "0.3 s" for fast steps. */
export function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)} s`;
}

/**
 * About how many tokens a short text is, for the "…" (the model's own count
 * is not sent for the question alone). Latin text is about 4 characters a
 * token; Khmer, Korean and other scripts take more, about 2 characters a
 * token. Close enough to compare with the max context size, not exact.
 */
export function estimateTokens(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  let ascii = 0;
  let other = 0;
  for (const char of trimmed) {
    if (char.charCodeAt(0) < 128) ascii++;
    else other++;
  }
  return Math.max(1, Math.round(ascii / 4 + other / 2));
}
