"use client";

import { CopyAnswerButton, StoppedNote } from "@/components/chat/answer-footer";
import { GUEST_STOP } from "@/constants/guest-chat";
import { AnswerDetails } from "@/components/ui/answer-details";
import { FileText } from "lucide-react";
import { AnswerMarkdown } from "@/components/ui/answer-markdown";
import { Citation } from "@/components/ui/citation";
import { AnswerStatusLine } from "@/components/chat/answer-status";
import { ReplyHeader } from "@/components/chat/reply-header";
import type { SourceVisibility } from "@/constants/guest-chat";
import { splitCitations, stripCitations } from "@/lib/citations";
import { sourceAddress, sourceBadge, sourceFileAddress } from "../sources";
import type {
  GuestChatbot,
  GuestFeedback,
  GuestMessage,
  GuestSource,
} from "@/types/guest-chat";
import { AnswerActions } from "./answer-actions";

type WidgetAnswerProps = {
  chatbot: GuestChatbot;
  message: Extract<GuestMessage, { role: "assistant" }>;
  /** Where a source opens. The widget always opens it in a new browser tab. */
  /** Base path of the built-in document viewer, e.g. "/c/kshrd/d". */
  viewerBasePath: string;
  /** How much of its sources this chatbot shares. The view decides it. */
  visibility: SourceVisibility;
  onRate: (next: GuestFeedback) => void;
  onReport: () => void;
  /** False: copy only, no helpful / not helpful / report (the owner's preview). */
  feedback?: boolean;
};

export function WidgetAnswer({
  chatbot,
  message,
  viewerBasePath,
  visibility,
  onRate,
  onReport,
  feedback = true,
}: WidgetAnswerProps) {
  const { answer } = message;
  // Nothing has come back yet: this row says so, and becomes the answer when
  // the first words arrive.
  const waiting = answer.streaming && !answer.text;
  const hidden = visibility === "HIDDEN";
  const canOpen = visibility === "FULL_DOCUMENT";
  // "Hidden" sources: no "(1)" may be left in the text either.
  const shownText = hidden ? stripCitations(answer.text) : answer.text;
  const plainText = shownText;
  // The widget is narrow, so it only lists the sources of this answer.
  const cited = answer.sources.map((source) => source.markerNo);

  return (
    <div className="space-y-2.5">
      <ReplyHeader name={chatbot.name} initials={chatbot.initials} />

      {waiting ? (
        <AnswerStatusLine status={answer.status} />
      ) : (
        <AnswerMarkdown
          className="text-p3 text-ink-body leading-6"
          parts={splitCitations(shownText, cited)}
          // "Hidden" takes the markers with it: the chatbot tells a guest
          // nothing about where the answer came from.
          renderCitation={(citation) =>
            hidden ? null : <Citation n={citation} />
          }
        />
      )}

      {answer.stopped && <StoppedNote label={GUEST_STOP.stopped} />}

      {!answer.streaming && !hidden && cited.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {answer.sources.map((source) => {
            // Its own number, not its place in the list: an answer can cite
            // (2) and (4) without ever citing (1) or (3).
            const n = source.markerNo;
            // The widget sits in someone else's page, so a source always
            // opens in a new browser tab: our route that serves an uploaded
            // file (it needs the citation's documentId), or the scraped page.
            const href =
              sourceFileAddress(viewerBasePath, source) ??
              source.location?.sourceUrl ??
              sourceAddress(source);
            return (
              <li
                key={`${source.markerNo}-${source.documentId ?? source.locationLabel}`}
                className="min-w-0"
              >
                <SourceChip
                  source={source}
                  index={n}
                  href={canOpen && href ? href : undefined}
                />
              </li>
            );
          })}
        </ul>
      )}

      {/* Copy, rate and report belong to a finished answer. */}
      {!answer.streaming && (
        <div className="flex items-center gap-1">
          {feedback ? (
            <AnswerActions
              answerText={plainText}
              feedback={message.feedback}
              reported={message.reported}
              onRate={onRate}
              onReport={onReport}
            />
          ) : (
            <CopyAnswerButton text={plainText} label="Copy answer" />
          )}
          {answer.details && !answer.errorCode && (
            <AnswerDetails details={answer.details} audience="guest" />
          )}
        </div>
      )}
    </div>
  );
}

/** One source as a small chip. A link only when the chatbot shares documents. */
function SourceChip({
  source,
  index,
  href,
}: {
  source: GuestSource;
  index: number;
  href?: string;
}) {
  const name = source.documentName.replace(/\.[^.]+$/, "");
  const inside = (
    <>
      <span className="bg-muted text-c3 text-ink-secondary rounded-pill flex size-4 shrink-0 items-center justify-center">
        {index}
      </span>
      <FileText aria-hidden className="text-ink-muted size-3.5 shrink-0" />
      <span className="text-c2 text-ink truncate">{name}</span>
      <span className="text-c3 text-ink-muted shrink-0 font-mono uppercase">
        {sourceBadge(source)}
      </span>
    </>
  );

  const base =
    "rounded-tag border-line flex max-w-full items-center gap-1.5 border px-2 py-1.5";

  if (!href) {
    return <span className={base}>{inside}</span>;
  }

  // Opens outside the iframe, in a new browser tab.
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`${base} hover:border-line-strong transition-colors`}
    >
      {inside}
    </a>
  );
}
