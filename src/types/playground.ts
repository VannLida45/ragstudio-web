import type { AnswerStatus } from "./answer-status";
import type { AnswerDetails } from "@/types/answer-details";
import type { AnswerSource } from "@/types/answer-source";
import type { ChatbotStatus } from "@/constants/chatbot";
import type { SourceVisibility } from "@/constants/guest-chat";

/** Enough to list a chatbot in the picker. */
export type PlaygroundChatbotSummary = {
  id: string;
  name: string;
  status: ChatbotStatus;
};

/** The chatbot being tested. Loaded one at a time, when it is picked. */
export type PlaygroundChatbot = PlaygroundChatbotSummary & {
  /** Display name of the saved chat model. */
  model: string;
  starterQuestions: string[];
  /**
   * From the chatbot's saved configuration: how much of a source the reader
   * may see. The playground uses the saved settings, so it follows this too.
   */
  sourceVisibility: SourceVisibility;
  /** "Max context size" from the configuration: how much the model may read per answer. */
  maxContextTokens?: number;
};

/**
 * One passage the engine matched for an answer.
 *
 * The same shape the guest channels read, because both come from the same
 * `done` event. See `src/types/answer-source.ts`.
 */
export type RetrievedSource = AnswerSource;

export type PlaygroundAnswer = {
  /** The answer, as it arrives from the stream. */
  text: string;
  /** The owner's question, for its token estimate in the "…". */
  question?: string;
  /** True while tokens are still coming in. */
  streaming: boolean;
  /** The passages the engine matched, from the `done` event. */
  sources: RetrievedSource[];
  model: string;
  latencyMs: number;
  /** Timings, the model that really answered and tokens, from the `done` event. */
  details?: AnswerDetails | null;
  /** Set when the stream ended with an error instead of an answer. */
  errorCode?: string;
  /** The step before the first word, from the `status` events. */
  status?: AnswerStatus | null;
  /** The owner or guest pressed Stop: the text is what arrived before it. */
  stopped?: boolean;
};

export type PlaygroundMessage =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "assistant"; answer: PlaygroundAnswer };
