"use server";

// Saves for the admin models. Each one calls the model service, then
// refreshes the pages that show models (the Models page, and the LLM status
// card on the Overview and Audit log). It returns the error code to show,
// because a server action hides its message in production.

import { revalidatePath } from "next/cache";
import type { NewModel, PlatformDefaults } from "@/features/models/types";
import { ApiError } from "@/lib/api";
import {
  addAdminModel,
  removeFallbackAdminModel,
  disableAdminModel,
  enableAdminModel,
  removeAdminModel,
  setDefaultAdminModel,
  setFallbackAdminModel,
} from "@/services/model.service";

/** Empty when the call worked. */
export type ModelActionResult = { errorCode?: string; status?: number };

export type ModelActionKind = "disable" | "enable" | "remove";

function refreshModelPages() {
  revalidatePath("/admin/models");
  revalidatePath("/admin");
  revalidatePath("/admin/audit-log");
}

async function run(call: () => Promise<unknown>): Promise<ModelActionResult> {
  try {
    await call();
    refreshModelPages();
    return {};
  } catch (error) {
    if (error instanceof ApiError) {
      // 404 and 409 mean the page shows old data (for example another admin
      // changed it), so it loads the list again too.
      if (error.status === 404 || error.status === 409) refreshModelPages();
      return { errorCode: error.errorCode, status: error.status };
    }
    throw error;
  }
}

export async function addModelAction(model: NewModel) {
  return run(() => addAdminModel(model));
}

export async function runModelAction(
  kind: ModelActionKind,
  id: string,
  reason: string,
) {
  const calls = {
    enable: enableAdminModel,
    disable: disableAdminModel,
    remove: removeAdminModel,
  };
  return run(() => calls[kind](id, reason));
}

/** The fallback has its own endpoint; both defaults use /default. */
export async function setDefaultModelAction(
  slot: keyof PlatformDefaults,
  id: string,
) {
  return run(() =>
    slot === "fallbackModelId"
      ? setFallbackAdminModel(id)
      : setDefaultAdminModel(id),
  );
}

/** "No fallback model": `id` is the model that is the fallback now. */
export async function removeFallbackAction(id: string) {
  return run(() => removeFallbackAdminModel(id));
}
