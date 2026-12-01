"use client";

import { useEffect, useState } from "react";
import { STILL_WORKING_AFTER_MS } from "@/constants/chat";
import { ANSWER_STATUS_LABELS, answerStatusText } from "@/lib/answer-status";
import type { AnswerStatus, AnswerStatusLabels } from "@/types/answer-status";

type AnswerStatusLineProps = {
  /** The last `status` event; null before the first one. */
  status: AnswerStatus | null | undefined;
  /** The Playground passes its own language; guest pages use English. */
  labels?: AnswerStatusLabels;
};

/**
 * What the chatbot is doing before its first words, as shimmering text
 * ("Searching the documents…", "Reading 4 sources…"). It takes the place of
 * the answer and goes away when the first word arrives. Without a new step
 * for a while it says "Still working on it…", so a slow answer never looks
 * stuck. Used by the Playground, the public link and the widget.
 */
export function AnswerStatusLine({
  status,
  labels = ANSWER_STATUS_LABELS,
}: AnswerStatusLineProps) {
  const key = status ? `${status.step}:${status.sources ?? ""}` : "start";
  // A new step starts its own wait: the key gives it a fresh timer.
  return (
    <StatusText
      key={key}
      text={answerStatusText(status, labels)}
      stalledText={labels.STILL_WORKING}
    />
  );
}

function StatusText({
  text,
  stalledText,
}: {
  text: string;
  stalledText: string;
}) {
  const [stalled, setStalled] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setStalled(true), STILL_WORKING_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <p
      role="status"
      aria-live="polite"
      className="status-shimmer text-p3 w-fit"
    >
      {stalled ? stalledText : text}
    </p>
  );
}
