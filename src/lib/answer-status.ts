// Reading the `status` events that come before an answer's first words, and
// the text shown for each one. No value imports, so the unit tests can load
// this file on its own.

import type {
  AnswerStatus,
  AnswerStatusLabels,
  AnswerStep,
} from "@/types/answer-status";

const STEPS: readonly AnswerStep[] = [
  "UNDERSTANDING",
  "CHECKING_CONVERSATION",
  "SEARCHING",
  "READING",
  "WRITING",
];

/**
 * One `status` event: `{"step": "READING", "sources": 4}`. Null for a step
 * this page does not know, so a new backend step is skipped, never shown raw.
 */
export function readAnswerStatus(data: string): AnswerStatus | null {
  let payload: unknown;
  try {
    payload = JSON.parse(data);
  } catch {
    return null;
  }
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;
  const step = STEPS.find((known) => known === record.step);
  if (!step) return null;
  const sources =
    typeof record.sources === "number" && record.sources > 0
      ? record.sources
      : null;
  return { step, sources };
}

/** The line shown for a step, e.g. "Reading 4 sources…". */
export function answerStatusText(
  status: AnswerStatus | null | undefined,
  labels: AnswerStatusLabels,
): string {
  if (!status) return labels.UNDERSTANDING;
  if (status.step === "READING" && status.sources !== null) {
    return labels.READING_COUNT(status.sources);
  }
  return labels[status.step];
}

/** English, for the public link and the widget (and the Playground's default). */
export const ANSWER_STATUS_LABELS: AnswerStatusLabels = {
  UNDERSTANDING: "Understanding your question…",
  CHECKING_CONVERSATION: "Checking our conversation…",
  SEARCHING: "Searching the documents…",
  READING: "Reading the sources…",
  READING_COUNT: (count) =>
    `Reading ${count} ${count === 1 ? "source" : "sources"}…`,
  WRITING: "Writing the answer…",
  STILL_WORKING: "Still working on it…",
};
