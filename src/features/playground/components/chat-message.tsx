"use client";

import { AnswerDetails } from "@/components/ui/answer-details";
import { AnswerMarkdown } from "@/components/ui/answer-markdown";
import {
  CopyAnswerButton,
  SourcesToggle,
  StoppedNote,
} from "@/components/chat/answer-footer";
import { Citation } from "@/components/ui/citation";
import { AnswerStatusLine } from "@/components/chat/answer-status";
import { ReplyHeader } from "@/components/chat/reply-header";
import type { AnswerStatusLabels } from "@/types/answer-status";
import { splitCitations } from "@/lib/citations";
import { useTranslations } from "@/i18n/client";
import type { SourceVisibility } from "@/constants/guest-chat";
import type { PlaygroundAnswer } from "@/types/playground";

export { UserBubble } from "@/components/ui/chat-bubble";

type AssistantAnswerProps = {
  botName: string;
  answer: PlaygroundAnswer;
  /** The chatbot's saved source visibility. HIDDEN shows no sources at all. */
  visibility: SourceVisibility;
  sourcesOpen: boolean;
  /** The citation whose source is highlighted in the panel, if any. */
  activeCitation: number | null;
  onToggleSources: () => void;
  /** Opens the panel at one source, from a chip inside the answer. */
  onOpenCitation: (citation: number) => void;
  /** The chatbot's max context size, shown against what the model read. */
  contextLimit?: number;
};

export function AssistantAnswer({
  botName,
  answer,
  visibility,
  sourcesOpen,
  activeCitation,
  onToggleSources,
  onOpenCitation,
  contextLimit,
}: AssistantAnswerProps) {
  const t = useTranslations("playground.answer");
  const tStatus = useTranslations("playground.answer.status");
  const statusLabels: AnswerStatusLabels = {
    UNDERSTANDING: tStatus("UNDERSTANDING"),
    CHECKING_CONVERSATION: tStatus("CHECKING_CONVERSATION"),
    SEARCHING: tStatus("SEARCHING"),
    READING: tStatus("READING"),
    READING_COUNT: (count) => tStatus("READING_COUNT", { count }),
    WRITING: tStatus("WRITING"),
    STILL_WORKING: tStatus("STILL_WORKING"),
  };
  // Nothing has come back yet. This one row says so and becomes the answer
  // when the first words arrive, so the screen never shows two status rows
  // for the same answer.
  const waiting = answer.streaming && !answer.text;
  const count = answer.sources.length;
  // The owner chose to show guests nothing, so the test answer shows nothing
  // either: the playground reads the saved settings.
  const hidden = visibility === "HIDDEN";

  // Every source number the answer came back with. An answer that cites two
  // documents gives a chip for each of them, and both open their own source.
  const cited = new Set(answer.sources.map((source) => source.markerNo));
  // The numbers decide which "(2)" in the text is a citation and which is
  // ordinary writing, so the answer's own sources are passed in.
  const parts = splitCitations(answer.text, cited);

  return (
    <div className="space-y-3">
      <ReplyHeader name={botName} size="sm" />

      {waiting ? (
        <AnswerStatusLine status={answer.status} labels={statusLabels} />
      ) : (
        <AnswerMarkdown
          className="text-p2 text-ink-body max-w-3xl leading-7"
          parts={parts}
          renderCitation={(citation) => (
            <Citation
              n={citation}
              active={activeCitation === citation}
              // A chip only opens a source the answer really came with, and
              // only when this chatbot shares its sources.
              onClick={
                !hidden && cited.has(citation)
                  ? () => onOpenCitation(citation)
                  : undefined
              }
            />
          )}
        />
      )}

      {answer.stopped && <StoppedNote label={t("stopped")} />}

      {/* One row, the same as on the public link: icons, then the sources chip. */}
      {!answer.streaming && (
        <div className="flex flex-wrap items-center gap-1">
          <CopyAnswerButton text={answer.text} label={t("copy")} />
          {answer.details && !answer.errorCode && (
            <AnswerDetails
              details={answer.details}
              audience="owner"
              sourceCount={count}
              question={answer.question}
              contextLimit={contextLimit}
            />
          )}
          {!answer.errorCode && !answer.stopped && (
            <span className="text-c1 text-ink-secondary ml-1">
              {answer.details?.model ?? answer.model} ·{" "}
              {((answer.details?.totalMs ?? answer.latencyMs) / 1000).toFixed(
                1,
              )}
              s
            </span>
          )}
          {!answer.errorCode && !hidden && (
            <SourcesToggle
              count={count}
              open={sourcesOpen}
              onToggle={onToggleSources}
              showLabel={t("sourcesCount", { count })}
              hideLabel={t("hideSources")}
            />
          )}
        </div>
      )}
    </div>
  );
}
