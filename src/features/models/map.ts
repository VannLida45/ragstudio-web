// Turns the API's model list into the shapes the admin "Models" page shows.

import type {
  AdminModel,
  AdminModelResponse,
  PlatformDefaults,
} from "./types";

export function toAdminModel(model: AdminModelResponse): AdminModel {
  return {
    id: model.id,
    name: model.name,
    modelId: model.modelKey,
    type: model.type,
    status: model.enabled ? "ENABLED" : "DISABLED",
    contextTokens: model.contextWindow,
    chatbotCount: model.chatbotCount ?? null,
  };
}

/**
 * The API marks the defaults on each model. An empty id means no model holds
 * that role, and the page shows "Choose a model".
 */
export function toPlatformDefaults(
  models: AdminModelResponse[],
): PlatformDefaults {
  return {
    chatModelId: models.find((model) => model.defaultChat)?.id ?? "",
    embeddingModelId: models.find((model) => model.defaultEmbedding)?.id ?? "",
    fallbackModelId: models.find((model) => model.systemFallback)?.id ?? "",
  };
}
