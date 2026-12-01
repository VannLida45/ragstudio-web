/**
 * How an answer was made, from the `done` event, for the "…" under a reply.
 * Each field is missing when the API did not send it (an older service, or a
 * step that did not run). Times are in milliseconds.
 */
export type AnswerDetails = {
  /** Question to the first word of the answer. */
  firstTokenMs?: number;
  /** Question to the whole answer. */
  totalMs?: number;
  /** The document search. Playground only. */
  retrievalMs?: number;
  /** The model that really answered. Playground only. */
  model?: string;
  promptTokens?: number;
  completionTokens?: number;
};
