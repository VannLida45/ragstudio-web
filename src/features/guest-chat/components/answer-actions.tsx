"use client";

import { useState } from "react";
import { Copy, Flag, ThumbsDown, ThumbsUp } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import type { GuestFeedback } from "@/types/guest-chat";

type AnswerActionsProps = {
  answerText: string;
  feedback: GuestFeedback;
  reported: boolean;
  onRate: (next: GuestFeedback) => void;
  onReport: () => void;
};

function iconClass(active: boolean) {
  return `flex size-7 items-center justify-center transition-colors ${
    active ? "text-ink" : "text-ink-muted hover:text-ink"
  }`;
}

/** Copy, helpful / not helpful, and report, shown under every answer. */
export function AnswerActions({
  answerText,
  feedback,
  reported,
  onRate,
  onReport,
}: AnswerActionsProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(answerText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the person can still select the text */
    }
  }

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={copy}
        aria-label="Copy answer"
        className={iconClass(false)}
      >
        <Copy aria-hidden className="size-4" />
      </button>

      <button
        type="button"
        onClick={() => onRate("HELPFUL")}
        aria-label="Helpful"
        aria-pressed={feedback === "HELPFUL"}
        className={iconClass(feedback === "HELPFUL")}
      >
        <ThumbsUp
          aria-hidden
          className="size-4"
          fill={feedback === "HELPFUL" ? "currentColor" : "none"}
        />
      </button>

      <button
        type="button"
        onClick={() => onRate("NOT_HELPFUL")}
        aria-label="Not helpful"
        aria-pressed={feedback === "NOT_HELPFUL"}
        className={iconClass(feedback === "NOT_HELPFUL")}
      >
        <ThumbsDown
          aria-hidden
          className="size-4"
          fill={feedback === "NOT_HELPFUL" ? "currentColor" : "none"}
        />
      </button>

      <Separator orientation="vertical" className="mx-1 h-4" />

      <button
        type="button"
        onClick={onReport}
        disabled={reported}
        aria-label="Report this answer"
        className={`flex items-center gap-1.5 transition-colors ${
          reported
            ? "text-danger-text"
            : "text-ink-muted hover:text-ink cursor-pointer"
        }`}
      >
        <Flag
          aria-hidden
          className="size-4"
          fill={reported ? "currentColor" : "none"}
        />
        {reported && <span className="text-c2">Reported</span>}
      </button>

      {(reported || feedback || copied) && (
        <span className="text-c1 text-ink-secondary ml-2">
          {reported
            ? "Report sent · the chatbot owner will review this answer"
            : copied
              ? "Copied"
              : "Thanks for your feedback"}
        </span>
      )}
    </div>
  );
}
