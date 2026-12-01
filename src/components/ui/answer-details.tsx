"use client";

import { Ellipsis } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { estimateTokens, formatSeconds } from "@/lib/answer-details";
import type { AnswerDetails as Details } from "@/types/answer-details";

type AnswerDetailsProps = {
  details: Details;
  /**
   * "guest": only how fast the answer came (public link, widget).
   * "owner": also the search time, the model, the tokens and the sources (Playground).
   */
  audience: "guest" | "owner";
  /** Sources behind the answer (owner only). */
  sourceCount?: number;
  /** The owner's question, for "Question ≈ n tokens" (owner only). */
  question?: string;
  /** The chatbot's max context size, for "Model read 1,145 / 4,096" (owner only). */
  contextLimit?: number;
};

const number = (n: number) => n.toLocaleString("en-US");

/** "…" under a finished reply; hover or focus it to see how the answer was made. */
export function AnswerDetails({
  details,
  audience,
  sourceCount,
  question,
  contextLimit,
}: AnswerDetailsProps) {
  const rows: [string, string][] = [];
  if (details.totalMs !== undefined)
    rows.push(["Response time", formatSeconds(details.totalMs)]);
  if (details.firstTokenMs !== undefined)
    rows.push(["First word", formatSeconds(details.firstTokenMs)]);
  if (audience === "owner") {
    if (details.retrievalMs !== undefined)
      rows.push(["Search", formatSeconds(details.retrievalMs)]);
    if (details.model) rows.push(["Model", details.model]);
    // The question alone (an estimate), then everything the model read for
    // this answer (instructions, passages, history and the question) against
    // the max context size it may not pass, then the reply.
    if (question) {
      rows.push(["Question", `≈ ${number(estimateTokens(question))} tokens`]);
    }
    if (details.promptTokens !== undefined) {
      rows.push([
        "Model read",
        contextLimit
          ? `${number(details.promptTokens)} / ${number(contextLimit)} tokens`
          : `${number(details.promptTokens)} tokens`,
      ]);
    }
    if (details.completionTokens !== undefined) {
      rows.push(["Reply", `${number(details.completionTokens)} tokens`]);
    }
    if (sourceCount !== undefined) rows.push(["Sources", String(sourceCount)]);
  }
  if (rows.length === 0) return null;

  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label="Answer details"
            className="text-ink-muted hover:text-ink flex size-7 items-center justify-center rounded-md transition-colors"
          >
            <Ellipsis aria-hidden className="size-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="px-3 py-2">
          <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-1">
            {rows.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="opacity-70">{label}</dt>
                <dd className="tabular text-right">{value}</dd>
              </div>
            ))}
          </dl>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
