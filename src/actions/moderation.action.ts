"use server";

// Saves for the admin Moderation screens. Each one calls the moderation
// service, then refreshes the moderation pages. It returns the error code to
// show, because a server action hides its message in production.

import {
  revalidateChatbotPages,
  revalidateModerationPages,
  revalidateUserPages,
} from "./revalidate";
import { ApiError } from "@/lib/api";
import {
  disableChatbot,
  reactivateOwner,
  reenableChatbot,
  suspendOwner,
} from "@/services/admin-moderation.service";

/** Empty when the call worked. */
export type ModerationActionResult = { errorCode?: string; status?: number };

export type ModerationActionKind = "disable" | "reenable" | "suspend" | "reactivate";

/** `id` is the chatbot id for disable and re-enable, and the owner's user id for suspend and reactivate. */
export async function runModerationAction(
  kind: ModerationActionKind,
  id: string,
  reason: string,
): Promise<ModerationActionResult> {
  const calls = {
    disable: disableChatbot,
    reenable: reenableChatbot,
    suspend: suspendOwner,
    reactivate: reactivateOwner,
  };
  try {
    await calls[kind](id, reason);
    await revalidateModerationPages();
    if (kind === "disable" || kind === "reenable") {
      // `id` is the chatbot. Disabling stops its channels answering and
      // re-enabling leaves it PAUSED, which the owner's pages show.
      await revalidateChatbotPages(id);
    } else {
      // `id` is the owner. Suspending them is shown on the admin user screens.
      await revalidateUserPages();
    }
    return {};
  } catch (error) {
    if (error instanceof ApiError) {
      return { errorCode: error.errorCode, status: error.status };
    }
    throw error;
  }
}
