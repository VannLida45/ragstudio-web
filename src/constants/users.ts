// Fixed values for the admin "Users" pages.

export const USER_STATUSES = [
  "ACTIVE",
  "UNVERIFIED",
  "SUSPENDED",
  "PENDING_DELETION",
] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

/** Text in the status pill. Pending deletion is shortened to fit the table. */
export const USER_STATUS_PILL: Record<UserStatus, string> = {
  ACTIVE: "Active",
  UNVERIFIED: "Unverified",
  SUSPENDED: "Suspended",
  PENDING_DELETION: "Pending",
};

/** Name of the status in the filter menu. */
export const USER_STATUS_LABEL: Record<UserStatus, string> = {
  ACTIVE: "Active",
  UNVERIFIED: "Unverified",
  SUSPENDED: "Suspended",
  PENDING_DELETION: "Pending deletion",
};

export const SIGN_UP_METHODS = ["EMAIL", "GOOGLE", "GITHUB"] as const;
export type SignUpMethod = (typeof SIGN_UP_METHODS)[number];

export const SIGN_UP_LABEL: Record<SignUpMethod, string> = {
  EMAIL: "Email",
  GOOGLE: "Google",
  GITHUB: "GitHub",
};

export const USERS_FILTER_ALL = "all";

/** Users per page in the admin users table. */
export const USERS_PAGE_SIZE = 5;

/** "Inactive 30+ days" filter: no sign-in for at least this many days. */
export const USER_INACTIVE_DAYS = 30;

/** Quick-add buttons next to the quota fields. */
export const QUOTA_STEPS = [5, 10, 25] as const;

/** Fixed text on the users pages. */
export const USERS_COPY = {
  invalidQuota: "Enter a valid number.",
  quotaZero: "The limit must be more than 0.",
  quotaBelowUsage: (used: string) =>
    `The limit can't be lower than what is in use (${used}).`,
  fixQuota: "Fix the highlighted field to save the quota.",
  noQuotaChanges: "No changes yet.",
  manageReasonPlaceholder: "Required for Suspend, Reactivate and Reset MFA…",
} as const;

export type UserAction =
  | "suspend"
  | "reactivate"
  | "logout"
  | "reset-mfa"
  | "quota";

/** Toast shown after each admin action on a user. */
export const USER_ACTION_TOAST: Record<
  UserAction,
  {
    title: string;
    description: (name: string) => string;
    /** Red for actions that cut off the user. Green when not set. */
    tone?: "danger";
  }
> = {
  suspend: {
    tone: "danger",
    title: "User suspended",
    description: (name) =>
      `${name} can't sign in and their published chatbots are offline.`,
  },
  reactivate: {
    title: "User reactivated",
    description: (name) =>
      `${name} can sign in again and their published chatbots are back online.`,
  },
  logout: {
    tone: "danger",
    title: "Sessions logged out",
    description: (name) => `${name} is signed out on every device.`,
  },
  "reset-mfa": {
    title: "MFA reset",
    description: (name) =>
      `${name} will set up MFA again the next time they sign in.`,
  },
  quota: {
    title: "Quota updated",
    description: (name) => `The new limits apply to ${name} right away.`,
  },
};

/** What a reactivation does, shown in the Reactivate user pop-up. */
export const REACTIVATE_EFFECTS = [
  { icon: "lock", text: "They can sign in again right away." },
  { icon: "chat", text: "Their published chatbots go back online." },
  {
    icon: "mail",
    text: "Your reason is emailed to them and logged as REACTIVATE_USER.",
  },
] as const;

/** What an MFA reset does, shown in the Reset MFA pop-up. */
export const RESET_MFA_EFFECTS = [
  { icon: "lock", text: "Their current sessions stay signed in." },
  { icon: "chat", text: "Their chatbots are not affected." },
  { icon: "mail", text: "The reset and your reason are written to the audit log." },
] as const;

/** What a force logout does, shown in the Force logout all sessions pop-up. */
export const FORCE_LOGOUT_EFFECTS = [
  {
    icon: "chat",
    text: "They need their password and authenticator code to sign in again.",
  },
  { icon: "mail", text: "Your reason is written to the audit log as FORCE_LOGOUT." },
] as const;

/** Shown when a users call fails, by errorCode. Codes not listed show USER_ERROR_FALLBACK. */
export const USER_ERROR_COPY: Record<string, string> = {
  HTTP_401: "Your session has ended. Please sign in again.",
  UNAUTHENTICATED: "Your session has ended. Please sign in again.",
  HTTP_403: "You do not have access to this.",
  FORBIDDEN: "You do not have access to this.",
  USER_NOT_FOUND: "This user no longer exists.",
  CANNOT_SUSPEND_SELF: "You can't suspend your own account.",
  ADMIN_CANNOT_BE_SUSPENDED: "An admin account can't be suspended.",
  INVALID_STATUS_TRANSITION: "The user's status changed. The page is now up to date.",
  KEYCLOAK_UNAVAILABLE: "The sign-in service did not answer. Please try again in a moment.",
  VALIDATION_FAILED: "Some values were not accepted. Check them and try again.",
  REASON_REQUIRED: "Enter a reason.",
  NETWORK_ERROR: "The server could not be reached. Please try again in a moment.",
};

export const USER_ERROR_FALLBACK =
  "Something went wrong on our side. Please try again in a moment.";

/** Text of the connected users screens. */
export const USERS_SCREEN_COPY = {
  loadTitle: "We could not load the users",
  detailLoadTitle: "We could not load this user",
  partFailed: "This could not be loaded. Reload the page to try again.",
  loading: "Loading users…",
  empty: "No users match these filters.",
  retry: "Try again",
  signIn: "Sign in again",
  actionFailedTitle: "Change not saved",
  forceLogoutReasonPlaceholder: "Explain why you are signing this user out…",
  quotaReasonPlaceholder: "Explain why you are changing this user's quota…",
  sessionStarted: "Started",
  sessionUnknownClient: "Unknown app",
} as const;

/**
 * Keycloak client ids of a session, as people read them. Keycloak gives no
 * device or location, so a session shows its app, start time and IP.
 * An id that is not listed here shows as it is.
 */
export const SESSION_CLIENT_LABEL: Record<string, string> = {
  "ragstudio-web": "RAGStudio web",
  "ragstudio-admin": "RAGStudio admin",
};

/**
 * The address of a user's photo for the admin screens, or null when the user
 * has none (the screen shows initials). avatarKey changes with every upload,
 * so a new photo is never hidden by the browser cache.
 */
export function adminUserAvatarUrl(
  userId: string,
  avatarKey: string | null | undefined,
): string | null {
  return avatarKey
    ? `/api/admin/users/${encodeURIComponent(userId)}/avatar?v=${encodeURIComponent(avatarKey)}`
    : null;
}
