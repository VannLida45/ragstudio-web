// Between the API's configuration and the one the form uses.
//
// Three names differ: the API says `tone` for `tonePreset` and `formatting`
// for `answerFormat`, and it spells full source visibility `FULL_DOCUMENT`.
// Starter questions are their own endpoints, so they are passed in and out
// separately.

import type { ChatbotDetailConfig } from "@/features/chatbots/types";
import type { ConfigValues } from "./schemas";

/** API configuration to form values. */
export function toConfigValues(
  config: ChatbotDetailConfig,
  starterQuestions: string[],
): ConfigValues {
  return {
    chatModelId: config.chatModelId,
    embeddingModelId: config.embeddingModelId,
    systemInstructions: config.systemInstructions ?? "",
    tonePreset: config.tone,
    customTone: config.customTone ?? "",
    answerLength: config.answerLength,
    answerFormat: config.formatting === "RICH_TEXT" ? "MARKDOWN" : "PLAIN",
    language: config.language,
    sourceVisibility:
      config.sourceVisibility === "FULL_DOCUMENT"
        ? "FULL"
        : config.sourceVisibility,
    starterQuestions,
    temperature: config.temperature,
    maxResponseTokens: config.maxResponseTokens,
    topK: config.topK,
    searchMode: config.searchMode,
    maxContextTokens: config.maxContextTokens,
    chunkSize: config.chunkSize,
    chunkOverlap: config.chunkOverlap,
  };
}

/**
 * Form values to the body of PUT /api/chatbots/{id}/config.
 *
 * The call is a full replace. The embedding model is not in it: it is picked
 * at creation and can never change. Starter questions are not in it either.
 */
export function toConfigRequest(
  values: ConfigValues,
  confirmReindex: boolean,
): Record<string, unknown> {
  return {
    chatModelId: values.chatModelId,
    systemInstructions: values.systemInstructions,
    tone: values.tonePreset,
    customTone: values.customTone,
    answerLength: values.answerLength,
    formatting: values.answerFormat === "MARKDOWN" ? "RICH_TEXT" : "PLAIN_TEXT",
    language: values.language,
    temperature: values.temperature,
    maxResponseTokens: values.maxResponseTokens,
    topK: values.topK,
    searchMode: values.searchMode,
    maxContextTokens: values.maxContextTokens,
    chunkSize: values.chunkSize,
    chunkOverlap: values.chunkOverlap,
    sourceVisibility:
      values.sourceVisibility === "FULL"
        ? "FULL_DOCUMENT"
        : values.sourceVisibility,
    confirmReindex,
  };
}
