// Which appeal screen the owner sees, and whether they may send an appeal.
// Only type imports, so the tests can load this file.

import type { Appeal } from "@/types/appeal";
import type { ChatbotStatus } from "@/types/chatbot";

/** The three screens of the appeal dialog. */
export type AppealStep = "reason" | "form" | "track";

/**
 * True when the newest appeal is about the disable the chatbot is under now.
 *
 * An approved appeal releases the chatbot to PAUSED, so it is finished. A
 * chatbot that reads DISABLED again has been disabled a second time, and that
 * old approval says nothing about the new reason: the owner starts over.
 *
 * A rejected appeal is different. The chatbot never left DISABLED, so the
 * rejection is still about this disable and the owner reads it before
 * writing a new appeal.
 */
export function appealIsAboutThisDisable(
  appeal: Appeal | null,
  chatbotStatus: ChatbotStatus,
) {
  if (!appeal) return false;
  if (appeal.status !== "APPROVED") return true;
  return chatbotStatus !== "DISABLED";
}

/**
 * The step the dialog opens at: the status of an appeal that is still about
 * this disable, otherwise the admin's reason and a fresh appeal.
 */
export function openingStep(
  appeal: Appeal | null,
  chatbotStatus: ChatbotStatus,
): AppealStep {
  return appealIsAboutThisDisable(appeal, chatbotStatus) ? "track" : "reason";
}

/**
 * True when the owner may send an appeal now.
 *
 * This is the API's own rule: POST /api/chatbots/{id}/appeals is allowed only
 * for a DISABLED chatbot with no appeal waiting for review. Anything else is
 * refused with APPEAL_NOT_ALLOWED or APPEAL_PENDING, so the button that would
 * send it is not offered.
 */
export function canSubmitAppeal(
  appeal: Appeal | null,
  chatbotStatus: ChatbotStatus,
) {
  if (chatbotStatus !== "DISABLED") return false;
  return appeal === null || appeal.status !== "PENDING";
}
