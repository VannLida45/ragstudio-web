"use client";

import {
  CopyAnswerButton,
  SourcesToggle,
  StoppedNote,
} from "@/components/chat/answer-footer";
import { GUEST_STOP } from "@/constants/guest-chat";
import { AnswerDetails } from "@/components/ui/answer-details";
import { AnswerMarkdown } from "@/components/ui/answer-markdown";
import { AnswerStatusLine } from "@/components/chat/answer-status";
import { ReplyHeader } from "@/components/chat/reply-header";
import { Citation } from "@/components/ui/citation";
import type { SourceVisibility } from "@/constants/guest-chat";
import type {
  GuestChannel,
  GuestChatbot,
  GuestFeedback,
  GuestMessage,
  GuestSource,
} from "@/types/guest-chat";
import { splitCitations, stripCitations } from "@/lib/citations";
import { AnswerActions } from "./answer-actions";
import { GuestCitationHover } from "./guest-citation-hover";

type GuestAnswerProps = {
  chatbot: GuestChatbot;
  message: Extract<GuestMessage, { role: "assistant" }>;
  channel: GuestChannel;
  sourcesOpen: boolean;
  /** 1-based citation whose source is highlighted, if any. */
  activeCitation: number | null;
  onToggleSources: () => void;
  onOpenCitation: (citation: number) => void;
  /** Reads the cited document beside the chat. Unset on the widget. */
  onOpenDocument?: (source: GuestSource, citation: number) => void;
  /** True while a document is open beside the chat. */
  documentOpen?: boolean;
  /** Base path of the built-in document viewer, e.g. "/c/kshrd/d". */
  viewerBasePath: string;
  /** How much of its sources this chatbot shares. The view decides it. */
  visibility: SourceVisibility;
  onRate: (next: GuestFeedback) => void;
  onReport: () => void;
};

export function GuestAnswer({
  chatbot,
  message,
  channel,
  sourcesOpen,
  activeCitation,
  onToggleSources,
  onOpenCitation,
  onOpenDocument,
  documentOpen,
  viewerBasePath,
  visibility,
  onRate,
  onReport,
}: GuestAnswerProps) {
  const { answer } = message;
  // "Hidden": this chatbot tells a guest nothing about its sources, so the
  // markers in the answer go as well, and with them the "All sources" button
  // and the panel. Nothing came back at all means the same thing.
  // Nothing has come back yet: this one row says so, and becomes the answer
  // when the first words arrive. A second "searching" row underneath said
  // the same thing twice.
  const waiting = answer.streaming && !answer.text;
  const hidden = visibility === "HIDDEN" || answer.sources.length === 0;
  const count = hidden ? 0 : answer.sources.length;
  // "Hidden" sources: no "(1)" may be left in the text either (the AI leaves
  // them out; this catches the ones it missed).
  const shownText =
    visibility === "HIDDEN" ? stripCitations(answer.text) : answer.text;
  const plainText = shownText;

  // The chips in the answer point at the sources the API sent.
  const byMarker = new Map(
    answer.sources.map((source) => [source.markerNo, source]),
  );
  const parts = splitCitations(shownText, byMarker.keys());

  return (
    <div className="space-y-3">
      <ReplyHeader name={chatbot.name} initials={chatbot.initials} />

      {waiting ? (
        <AnswerStatusLine status={answer.status} />
      ) : (
        <AnswerMarkdown
          className="text-p2 text-ink-body max-w-4xl leading-7"
          parts={parts}
          renderCitation={(citation) =>
            hidden ? null : (
              <AnswerCitation
                n={citation}
                source={byMarker.get(citation)}
                visibility={visibility}
                viewerBasePath={viewerBasePath}
                channel={channel}
                themeColor={chatbot.themeColor}
                active={activeCitation === citation}
                onOpen={() => onOpenCitation(citation)}
                onOpenDocument={onOpenDocument}
                hoverDisabled={answer.streaming}
              />
            )
          }
        />
      )}

      {answer.stopped && <StoppedNote label={GUEST_STOP.stopped} />}

      {/* A stopped answer was never kept, so it can only be copied. */}
      {answer.stopped && (
        <div className="flex items-center gap-1">
          <CopyAnswerButton text={plainText} label="Copy answer" />
        </div>
      )}

      {/* Copy, rate and report belong to a finished answer. */}
      {!answer.streaming && !answer.stopped && (
        <div className="flex items-center gap-1">
          <AnswerActions
            answerText={plainText}
            feedback={message.feedback}
            reported={message.reported}
            onRate={onRate}
            onReport={onReport}
          />
          {answer.details && !answer.errorCode && (
            <AnswerDetails details={answer.details} audience="guest" />
          )}
          {!hidden && (
            <SourcesToggle
              count={count}
              open={sourcesOpen}
              onToggle={onToggleSources}
              showLabel={`${count} ${count === 1 ? "source" : "sources"}`}
              hideLabel="Hide sources"
            />
          )}
        </div>
      )}
    </div>
  );
}

/**
 * One citation chip. Shows the source preview on hover, and falls back to a
 * plain chip when the API did not send that source.
 */
function AnswerCitation({
  n,
  source,
  visibility,
  viewerBasePath,
  channel,
  themeColor,
  active,
  onOpen,
  onOpenDocument,
  hoverDisabled,
}: {
  n: number;
  source: GuestSource | undefined;
  visibility: SourceVisibility;
  viewerBasePath: string;
  channel: GuestChannel;
  themeColor: string | undefined;
  active: boolean;
  onOpen: () => void;
  onOpenDocument?: (source: GuestSource, citation: number) => void;
  hoverDisabled?: boolean;
}) {
  if (!source) {
    return <Citation n={n} active={active} onClick={onOpen} />;
  }
  return (
    <GuestCitationHover
      n={n}
      source={source}
      visibility={visibility}
      viewerBasePath={viewerBasePath}
      channel={channel}
      themeColor={themeColor}
      active={active}
      onOpen={onOpen}
      onOpenDocument={onOpenDocument && (() => onOpenDocument(source, n))}
      hoverDisabled={hoverDisabled}
    />
  );
}
