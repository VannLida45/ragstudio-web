// The models for the LLM status card on the admin Overview and Audit log.
// Server side only.

import { toAdminModel, toPlatformDefaults } from "@/features/models/map";
import type { AdminModel, PlatformDefaults } from "@/features/models/types";
import { ApiError } from "@/lib/api";
import { getAdminModels } from "@/services/model.service";

const NO_DEFAULTS: PlatformDefaults = {
  chatModelId: "",
  embeddingModelId: "",
  fallbackModelId: "",
};

/** `models` is null when GET /api/admin/models failed. The card then shows an error. */
export async function getLlmCardModels(): Promise<{
  models: AdminModel[] | null;
  defaults: PlatformDefaults;
}> {
  try {
    const list = await getAdminModels();
    return { models: list.map(toAdminModel), defaults: toPlatformDefaults(list) };
  } catch (error) {
    // Only API errors. Anything else is rethrown, because Next.js uses its own
    // errors to find out that this page must render on each request.
    if (error instanceof ApiError) return { models: null, defaults: NO_DEFAULTS };
    throw error;
  }
}
