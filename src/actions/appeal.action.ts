"use server";

// Appeal saves. The owner sends an appeal from the chatbot header; the admin
// approves or rejects it on the Appeals screen. Each calls a service, then
// refreshes the pages. They return the error code to show, because a server
// action hides its message in production.

import { revalidateAppealPages, revalidateChatbotPages } from "./revalidate";
import { ApiError } from "@/lib/api";
import { toAppeal } from "@/features/appeals/map";
import { approveAppeal, rejectAppeal } from "@/services/admin-appeal.service";
import { submitAppeal } from "@/services/appeal.service";
import type { Appeal, AppealDecisionKind } from "@/types/appeal";

/** Empty when the call worked. */
export type AppealActionResult = { errorCode?: string; status?: number };

export async function decideAppealAction(
  kind: AppealDecisionKind,
  appealId: string,
  reason: string,
): Promise<AppealActionResult> {
  try {
    const decided = await (kind === "approve" ? approveAppeal : rejectAppeal)(
      appealId,
      reason,
    );
    await revalidateAppealPages();
    // Approving moves the chatbot to PAUSED and rejecting leaves it DISABLED,
    // so the owner's own pages are stale until they are cleared too.
    await revalidateChatbotPages(decided.chatbotId);
    return {};
  } catch (error) {
    if (error instanceof ApiError) {
      return { errorCode: error.errorCode, status: error.status };
    }
    throw error;
  }
}

/** The new PENDING appeal, or why it was not sent. */
export type SubmitAppealResult = { appeal?: Appeal; errorCode?: string };

/** The owner sends an appeal for a chatbot an admin disabled. */
export async function submitAppealAction(
  chatbotId: string,
  message: string,
): Promise<SubmitAppealResult> {
  try {
    const appeal = toAppeal(await submitAppeal(chatbotId, message));
    await revalidateChatbotPages(chatbotId);
    // The admin's Appeals list has a new row waiting for a decision.
    await revalidateAppealPages();
    return { appeal };
  } catch (error) {
    if (error instanceof ApiError) return { errorCode: error.errorCode };
    throw error;
  }
}
