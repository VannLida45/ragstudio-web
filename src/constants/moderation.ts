import type { ChatbotStatus } from "@/constants/chatbot";
import { GUEST_MESSAGES } from "@/constants/messages";

/** Reported chatbots per page in the moderation table. */
export const MODERATION_PAGE_SIZE = 10;

/** Every admin action on a chatbot or an owner needs a reason of at most this many characters. */
export const MODERATION_REASON_MAX = 500;

export const MODERATION_FILTER_ALL = "all";

/** Statuses a reported chatbot can have. Draft and pending bots are not public, so they are not reported. */
export const MODERATION_STATUSES: readonly ChatbotStatus[] = [
  "ACTIVE",
  "PAUSED",
  "DISABLED",
];

export type ModerationSort = "most" | "fewest";

/** Sort menu. First one is the default. */
export const MODERATION_SORTS: { value: ModerationSort; label: string }[] = [
  { value: "most", label: "Most reports" },
  { value: "fewest", label: "Fewest reports" },
];

/** Fixed text for the reason pop-ups. */
export const MODERATION_COPY = {
  reasonHint: "The reason is saved in the audit log. The owner can see it.",
  reasonRequired: "Enter a reason.",
  disabledToast: "Guests can't use it. The owner can send an appeal.",
  reenableEffectsTitle: "What happens",
  reenableAuditNote:
    "Written to the audit log as REENABLE_CHATBOT with your reason.",
} as const;

/** "What happens next" steps in the Force disable pop-up. */
export const FORCE_DISABLE_STEPS = [
  {
    title: "Goes offline everywhere",
    text: `Status becomes Disabled. Guests see "${GUEST_MESSAGES.disabled}".`,
  },
  {
    title: "Owner is notified",
    text: "By email and push notification, with your reason.",
  },
  {
    title: "One appeal allowed",
    text: "On the web dashboard. If approved, the chatbot returns as Paused.",
  },
] as const;

/** What re-enabling does, shown in the Re-enable chatbot pop-up. */
export const REENABLE_EFFECTS = [
  "The chatbot returns as PAUSED. The owner resumes it when ready.",
  "The owner is notified by email and push notification.",
  "Use this to re-enable directly, without waiting for an appeal.",
] as const;

/** What a suspension does, shown under the reason in the Suspend user pop-up. */
export const SUSPEND_EFFECTS = [
  { icon: "lock", text: "They can't sign in while suspended." },
  { icon: "chat", text: "All of their published chatbots go offline." },
  {
    icon: "mail",
    text: "Your reason is emailed to them. They appeal by replying to that email.",
  },
] as const;

/** Channel names as the chat and chatbot services send them. Playground answers cannot be reported. */
export const MODERATION_CHANNEL_LABEL: Record<
  "PUBLIC_LINK" | "WIDGET" | "TELEGRAM" | "PLAYGROUND",
  string
> = {
  PUBLIC_LINK: "Public link",
  WIDGET: "Web widget",
  TELEGRAM: "Telegram",
  PLAYGROUND: "Playground",
};

/** Shown when a moderation call fails, by errorCode. Codes not listed show MODERATION_ERROR_FALLBACK. */
export const MODERATION_ERROR_COPY: Record<string, string> = {
  HTTP_401: "Your session has ended. Please sign in again.",
  UNAUTHENTICATED: "Your session has ended. Please sign in again.",
  HTTP_403: "You do not have access to this.",
  FORBIDDEN: "You do not have access to this.",
  CHATBOT_NOT_FOUND: "This chatbot no longer exists.",
  USER_NOT_FOUND: "This user no longer exists.",
  INVALID_STATUS_TRANSITION:
    "The chatbot or user changed status. The page is now up to date.",
  REASON_REQUIRED: "Enter a reason.",
  CANNOT_SUSPEND_SELF: "You can't suspend your own account.",
  ADMIN_CANNOT_BE_SUSPENDED: "An admin account can't be suspended.",
  KEYCLOAK_UNAVAILABLE: "The sign-in service did not answer. Please try again in a moment.",
  VALIDATION_FAILED: "Some values were not accepted. Check them and try again.",
  NETWORK_ERROR: "The server could not be reached. Please try again in a moment.",
};

export const MODERATION_ERROR_FALLBACK =
  "Something went wrong on our side. Please try again in a moment.";

/** Text of the connected moderation screens. */
export const MODERATION_SCREEN_COPY = {
  loadTitle: "We could not load the reported chatbots",
  reviewLoadTitle: "We could not load this chatbot",
  partFailed: "This could not be loaded. Reload the page to try again.",
  loading: "Loading reported chatbots…",
  empty: "No chatbot has an open report.",
  retry: "Try again",
  signIn: "Sign in again",
  actionFailedTitle: "Change not saved",
  noSources: "No sources were cited in these answers.",
  noComment: "No comment.",
} as const;
