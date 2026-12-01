import type { ChatbotStatus } from "@/types/chatbot";

/**
 * The status after the last document is deleted.
 *
 * CLAUDE.md: the chatbot goes back to DRAFT. A DISABLED chatbot keeps its
 * status, because only an admin can lift that.
 */
export function statusAfterLastDocument(status: ChatbotStatus): ChatbotStatus {
  return status === "DISABLED" ? "DISABLED" : "DRAFT";
}

/** True when deleting the last document would change the chatbot's status. */
export function fallsBackToDraft(status: ChatbotStatus): boolean {
  return status !== "DRAFT" && status !== "DISABLED";
}

/** True when the chatbot is published, so its channels are answering guests. */
export function isLive(status: ChatbotStatus): boolean {
  return status === "ACTIVE" || status === "PAUSED";
}
