// Max context is the budget for document text in one answer. If it cannot hold
// Top K passages of Chunk size each, the AI service silently uses fewer.
// chatbot-service checks the same rule (400 CONTEXT_TOO_SMALL).

type ContextValues = { topK: number; chunkSize: number; maxContextTokens: number };

/** Tokens Max context needs to hold Top K passages of Chunk size each. */
export function contextNeeded(values: Pick<ContextValues, "topK" | "chunkSize">) {
  return values.topK * values.chunkSize;
}

/** True when Max context cannot hold every passage Top K asks for. */
export function contextTooSmall(values: ContextValues) {
  return values.maxContextTokens < contextNeeded(values);
}
