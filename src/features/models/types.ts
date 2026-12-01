// Shapes of the data shown on the admin "Models" page.

import type { ModelStatus, ModelType } from "@/constants/models";

export type AdminModel = {
  id: string;
  /** Name shown in the UI, e.g. "Llama 3.1 8B". */
  name: string;
  /** Name of the model on the platform server, e.g. "llama3.1:8b". */
  modelId: string;
  type: ModelType;
  status: ModelStatus;
  contextTokens: number;
  /** Chatbots using the model (GET /api/admin/models → chatbotCount). Null when the API leaves it out. */
  chatbotCount: number | null;
};

/** Ids (AdminModel.id) of the models that hold a platform role. */
export type PlatformDefaults = {
  chatModelId: string;
  embeddingModelId: string;
  fallbackModelId: string;
};

export type NewModel = Pick<AdminModel, "name" | "modelId" | "type">;

// From the chatbot service ---------------------------------------------------

/** One model as the API returns it: ModelResponse. */
export type Model = {
  id: string;
  /** Name of the model on the platform server, e.g. "llama3.1:8b". */
  modelKey: string;
  /** Name shown in the UI, e.g. "Llama 3.1 8B". */
  name: string;
  type: ModelType;
  /** Embedding models only. */
  dimensions: number | null;
  contextWindow: number;
  enabled: boolean;
  defaultChat: boolean;
  defaultEmbedding: boolean;
  /** The model the platform falls back to. It cannot be removed. */
  systemFallback: boolean;
};

/** GET /api/models: ModelsResponse. */
export type Models = { chat: Model[]; embedding: Model[] };

/**
 * One item of GET /api/admin/models. `chatbotCount` is the live chatbots using
 * the model: answering with a chat model (the system fallback also counts the
 * bots moved to it) or indexed with an embedding model.
 */
export type AdminModelResponse = Model & { chatbotCount?: number };
