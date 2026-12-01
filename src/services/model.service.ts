// Every API call for the models. Server side only.
import type {
  AdminModelResponse,
  Model,
  Models,
  NewModel,
} from "@/features/models/types";
import { api } from "@/lib/api";

/** Chat and embedding models the admin has enabled. */
export function getModels() {
  return api.get<Models>("/api/models");
}

// Admin ----------------------------------------------------------------------

const ADMIN_MODELS = "/api/admin/models";

/** Every model, enabled and disabled. The API returns a plain list, not a page. */
export function getAdminModels() {
  return api.get<AdminModelResponse[]>(ADMIN_MODELS);
}

/**
 * Registers a model with the three fields of the "Add model" form. Swagger
 * also takes `contextWindow` and `dimensions`, both optional.
 */
export function addAdminModel(model: NewModel) {
  return api.post<Model>(ADMIN_MODELS, {
    name: model.name,
    modelKey: model.modelId,
    type: model.type,
  });
}

// Enable, disable and remove need a reason (max 500). It goes to the audit log.

export function enableAdminModel(id: string, reason: string) {
  return api.post<Model>(`${ADMIN_MODELS}/${id}/enable`, { reason });
}

export function disableAdminModel(id: string, reason: string) {
  return api.post<Model>(`${ADMIN_MODELS}/${id}/disable`, { reason });
}

export function removeAdminModel(id: string, reason: string) {
  return api.delete<void>(`${ADMIN_MODELS}/${id}`, { reason });
}

// Default and fallback: the reason is optional, and the screen sends none.

/** Makes the model the default chat or default embedding model (by its type). */
export function setDefaultAdminModel(id: string) {
  return api.post<Model>(`${ADMIN_MODELS}/${id}/default`);
}

export function setFallbackAdminModel(id: string) {
  return api.post<Model>(`${ADMIN_MODELS}/${id}/fallback`);
}

/**
 * "No fallback model": `id` is the current fallback, which stops being the
 * fallback. Refused (409 FALLBACK_IN_USE) while chatbots answer with it.
 */
export function removeFallbackAdminModel(id: string) {
  return api.delete<Model>(`${ADMIN_MODELS}/${id}/fallback`);
}
