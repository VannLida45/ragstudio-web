import type { PillTone } from "@/components/ui/status-pill";
import { GUEST_MESSAGES } from "@/constants/messages";
import type { AppealStatus } from "@/types/appeal";
import type { ChatbotStatus } from "@/types/chatbot";

/**
 * Where an approved appeal leaves the chatbot. The appeal screen shows this
 * status, and offers Resume, even while the chatbot itself still reads
 * DISABLED: approving the appeal is what releases it.
 */
export const APPEAL_APPROVED_STATUS: ChatbotStatus = "PAUSED";

/**
 * Pill color for each appeal status. PENDING is amber, not blue: the Figma
 * appeal frames show a waiting appeal in the same warning tone as a paused
 * chatbot. The blue info tone stays with the PENDING *chatbot* status.
 */
export const APPEAL_STATUS_TONE: Record<AppealStatus, PillTone> = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "danger",
};

/** One appeal message is at most this many characters. */
export const APPEAL_MESSAGE_MAX = 500;

/**
 * The owner's appeal dialog is translated, so its text lives in
 * `src/messages/<locale>/appeals.json`, not here. Only text that must stay
 * the same in every language is kept in this file.
 */
export const APPEAL_COPY = {
  /**
   * What a guest is told while the chatbot is DISABLED (not the paused text).
   * It quotes the real guest message, so it is never translated.
   */
  guestsSee: `“${GUEST_MESSAGES.disabled}”`,
} as const;

// Admin appeal screens -----------------------------------------------------

/** Appeals per page in the admin table. */
export const ADMIN_APPEAL_PAGE_SIZE = 5;

/** The "every status" option of the admin status filter. */
export const APPEAL_FILTER_ALL = "all";

/** Status filter options, in this order. */
export const APPEAL_STATUSES: readonly AppealStatus[] = [
  "PENDING",
  "APPROVED",
  "REJECTED",
];

export const APPEAL_STATUS_LABEL: Record<AppealStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

/** An admin's note on a decision is at most this many characters. */
export const APPEAL_DECISION_MAX = 500;

/** Fixed text on the admin appeal screens. */
export const ADMIN_APPEAL_COPY = {
  title: "Appeals",
  description:
    "Owners appeal a disabled chatbot. Approve to return it as PAUSED, or reject with a reason.",
  pendingTitle: "Pending appeals",
  pendingNote: "Owners waiting for a response",
  approvedTitle: "Approved this month",
  approvedNote: "Chatbots returned as PAUSED",
  rejectedTitle: "Rejected this month",
  rejectedNote: "Owner may appeal again",

  listTitle: "Appeal list",
  listNote: "One pending appeal per chatbot",
  listEmpty: "No appeals match this filter.",
  view: "View",

  detailTitle: "Appeal detail",
  owner: "Owner",
  chatbot: "Chatbot",
  submitted: "Submitted",
  disableReason: "Admin's reason for disabling",
  message: "Appeal message",
  decision: "Decision",
  noNote: "Approved without a note.",

  approveTitle: "Approve appeal",
  approveConfirm: "Approve appeal",
  approvePlaceholder: "Add a note for the owner (optional)",
  approveDone: "Appeal approved",
  rejectTitle: "Reject appeal",
  rejectConfirm: "Reject appeal",
  rejectPlaceholder: "Tell the owner what to fix before appealing again",
  rejectDone: "Appeal rejected",
  reasonLabel: "Reason",
  reasonOptional: "optional",
  reasonRequired: "required",
  reasonMissing: "Enter a reason.",
  reasonTooLong: `Keep the reason under ${APPEAL_DECISION_MAX} characters.`,
} as const;

/** Shown when an admin appeal call fails, by errorCode. Codes not listed show ADMIN_APPEAL_ERROR_FALLBACK. */
export const ADMIN_APPEAL_ERROR_COPY: Record<string, string> = {
  HTTP_401: "Your session has ended. Please sign in again.",
  UNAUTHENTICATED: "Your session has ended. Please sign in again.",
  HTTP_403: "You do not have access to this.",
  FORBIDDEN: "You do not have access to this.",
  APPEAL_NOT_FOUND: "This appeal no longer exists.",
  CHATBOT_NOT_FOUND: "The chatbot of this appeal no longer exists.",
  INVALID_STATUS_TRANSITION:
    "This appeal or its chatbot changed. The page is now up to date.",
  REASON_REQUIRED: "Enter a reason.",
  VALIDATION_FAILED: "Some values were not accepted. Check them and try again.",
  NETWORK_ERROR: "The server could not be reached. Please try again in a moment.",
};

export const ADMIN_APPEAL_ERROR_FALLBACK =
  "Something went wrong on our side. Please try again in a moment.";

/** Text of the connected admin appeal screens. */
export const ADMIN_APPEAL_SCREEN_COPY = {
  loadTitle: "We could not load the appeals",
  loading: "Loading appeals…",
  retry: "Try again",
  signIn: "Sign in again",
  actionFailedTitle: "Decision not saved",
  /**
   * Approve without a reason is allowed by the product rule. Shown when the
   * API still refuses it, until the backend makes the reason optional.
   */
  approveNeedsReason:
    "The server did not accept an approval without a reason. Add a reason and approve again.",
  /** The decision the admin just made, before the page loads the name. */
  decidedByYou: "You",
  unknownAdmin: "—",
  unknown: "—",
} as const;
