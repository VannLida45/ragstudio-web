// Account and security pages (profile, password, MFA, sessions, linked accounts).

export const FULL_NAME_MAX = 100;

/** Account status for a normal account. The API can send others, such as a suspended one. */
export const ACCOUNT_STATUS_ACTIVE = "ACTIVE";
/** After a delete request: the account can still sign in and be restored. */
export const ACCOUNT_STATUS_PENDING_DELETION = "PENDING_DELETION";

// Password rules (the same rules as the Keycloak password policy).
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 64;

// Error codes of the account screens. The text for each code is in
// messages/<locale>/account.json, under "errors".

/**
 * Why a password change failed. PASSWORD_ALREADY_SET: "Set password" when the
 * account got a password in the meantime.
 */
export type PasswordErrorCode =
  | "INVALID_CURRENT_PASSWORD"
  | "PASSWORD_POLICY_VIOLATION"
  | "PASSWORD_CHANGE_FAILED"
  | "PASSWORD_ALREADY_SET";

/** A simple check that a value looks like an email address. */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Why an email change failed. On any error nothing was changed. The codes
 * after EMAIL_CHANGE_FAILED come from PUT /api/account/me/email.
 */
export type EmailErrorCode =
  | "INVALID_CURRENT_PASSWORD"
  | "EMAIL_IN_USE"
  | "EMAIL_INVALID"
  | "EMAIL_CHANGE_FAILED"
  | "EMAIL_UNCHANGED"
  | "PASSWORD_REQUIRED"
  | "ACCOUNT_NOT_ACTIVE"
  | "EMAIL_CHANGE_UNAVAILABLE"
  | "UNAUTHENTICATED";

/** Why a profile save failed. UNAUTHENTICATED opens the sign-in-again page. */
export type ProfileErrorCode =
  | "VALIDATION_FAILED"
  | "PROFILE_SAVE_FAILED"
  | "UNAUTHENTICATED";

/** Errors of the "Active sessions" card. UNAUTHENTICATED opens the sign-in-again page. */
export type SessionErrorCode =
  | "SESSIONS_LOAD_FAILED"
  | "SESSION_LOGOUT_FAILED"
  | "UNAUTHENTICATED";

/** Why a delete failed. The last code is used for any error not in this list. */
export const DELETE_ERROR_CODES = [
  "EMAIL_MISMATCH",
  "INVALID_STATUS_TRANSITION",
  "ADMIN_ACCOUNT_DELETION_NOT_ALLOWED",
  "DELETE_FAILED",
] as const;
/** UNAUTHENTICATED opens the sign-in-again page. */
export type DeleteErrorCode = (typeof DELETE_ERROR_CODES)[number] | "UNAUTHENTICATED";

/** Why a restore failed. The last code is used for any error not in this list. */
export const RESTORE_ERROR_CODES = [
  "RESTORE_WINDOW_EXPIRED",
  "INVALID_STATUS_TRANSITION",
  "RESTORE_FAILED",
] as const;
/** UNAUTHENTICATED opens the sign-in-again page. */
export type RestoreErrorCode = (typeof RESTORE_ERROR_CODES)[number] | "UNAUTHENTICATED";

// Profile photo
export const PHOTO_MAX_BYTES = 2 * 1024 * 1024; // 2 MB
export const PHOTO_TYPES = ["image/jpeg", "image/png"];
/**
 * Size (px) of the square photo we save after cropping.
 * The large preview shows it at 256px wide, and a sharp screen draws two
 * pixels for each one, so 512 keeps it clear there.
 */
export const PHOTO_OUTPUT_SIZE = 512;

/** Our route that shows my profile photo. The browser cannot call the API itself. */
export const AVATAR_ROUTE = "/api/account/avatar";

/**
 * The address of my photo. avatarKey changes with every upload, so it is
 * added to the address and a new photo is never hidden by the browser cache.
 */
export function avatarUrl(avatarKey: string | null | undefined): string | null {
  return avatarKey ? `${AVATAR_ROUTE}?v=${encodeURIComponent(avatarKey)}` : null;
}

/**
 * Error codes of a failed photo upload or removal. The avatar route and the
 * photo dialog read the codes (the keys). The screens show the text from
 * messages/<locale>/account.json ("errors.photo"), not the text here.
 */
export const PHOTO_ERROR_MESSAGES = {
  AVATAR_TOO_LARGE: "This photo is too large. The limit is 2 MB.",
  UNSUPPORTED_AVATAR_TYPE: "Choose a JPG or PNG photo.",
  VALIDATION_FAILED: "This photo can't be used. Try another one.",
  STORAGE_UNAVAILABLE: "Photos can't be saved right now. Please try again later.",
  PHOTO_SAVE_FAILED: "We couldn't save your photo. Please try again.",
  PHOTO_REMOVE_FAILED: "We couldn't remove your photo. Please try again.",
} as const;
export type PhotoErrorCode = keyof typeof PHOTO_ERROR_MESSAGES;

export const MFA_CODE_LENGTH = 6;

/** Why "Set up authenticator app" failed. */
export type MfaSetupErrorCode =
  | "MFA_CODE_INVALID"
  | "MFA_ALREADY_ON"
  | "MFA_SETUP_FAILED";

/** Links in "Change email" expire after this many hours. */
export const EMAIL_LINK_HOURS = 24;
/** The Profile page reads the result of a change-email link from /account?emailChange=... */
export const EMAIL_CHANGE_PARAM = "emailChange";
export const EMAIL_CHANGE_RESULTS = ["updated", "expired"] as const;
export type EmailChangeResult = (typeof EMAIL_CHANGE_RESULTS)[number];

/** Days a deleted account can still be restored. */
export const DELETE_GRACE_DAYS = 7;

// App language for the account owner. Label is shown in its own language.
// Values are the codes the account API uses.
export const UI_LANGUAGES = [
  { value: "en", label: "English", lang: "en" },
  { value: "km", label: "ខ្មែរ", lang: "km" },
  { value: "ko", label: "한국어", lang: "ko" },
] as const;

export type UiLanguage = (typeof UI_LANGUAGES)[number]["value"];

export const TIMEZONES = [
  { value: "Asia/Phnom_Penh", label: "Asia/Phnom_Penh (UTC+7)" },
  { value: "Asia/Ho_Chi_Minh", label: "Asia/Ho_Chi_Minh (UTC+7)" },
  { value: "Asia/Singapore", label: "Asia/Singapore (UTC+8)" },
  { value: "Asia/Seoul", label: "Asia/Seoul (UTC+9)" },
  { value: "Asia/Tokyo", label: "Asia/Tokyo (UTC+9)" },
  { value: "Europe/London", label: "Europe/London (UTC+0)" },
  { value: "America/New_York", label: "America/New_York (UTC−5)" },
  { value: "UTC", label: "UTC" },
];

/**
 * Errors of Linked accounts and the authenticator app.
 * LAST_SIGN_IN_METHOD: Keycloak refused to unlink the only way to sign in.
 * UNAUTHENTICATED opens the sign-in-again page.
 */
export type LinkErrorCode =
  | "LAST_SIGN_IN_METHOD"
  | "LINK_FAILED"
  | "UNLINK_FAILED"
  | "MFA_REMOVE_FAILED"
  | "LINKED_LOAD_FAILED"
  | "UNAUTHENTICATED";

/** Query added to Linked accounts / Security when Keycloak sends the browser back. */
export const LINKED_PARAM = "linked";

/** Shown in the "What will be deleted" card when a number failed to load. */
export const WORKSPACE_UNKNOWN = "—";
