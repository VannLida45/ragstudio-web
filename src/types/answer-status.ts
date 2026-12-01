/**
 * What the chatbot is doing before the first words of its answer arrive: the
 * `status` events chat-service passes on (Playground, public link, widget).
 */
export type AnswerStep =
  | "UNDERSTANDING"
  | "CHECKING_CONVERSATION"
  | "SEARCHING"
  | "READING"
  | "WRITING";

export type AnswerStatus = {
  step: AnswerStep;
  /** How many sources are being read; only set on READING. */
  sources: number | null;
};

/** The text of each step; READING_COUNT says how many sources are read. */
export type AnswerStatusLabels = Record<
  AnswerStep | "STILL_WORKING",
  string
> & {
  READING_COUNT: (count: number) => string;
};
