// Sign in / Sign up buttons. These routes send the user to the Keycloak
// sign-in or sign-up page (see src/app/auth/).
export const SIGN_IN_URL = "/auth/sign-in";
export const SIGN_UP_URL = "/auth/sign-up";
// Admin sign in: same Keycloak, but through the admin client, so Keycloak shows
// the "Admin sign-in" page (no Google/GitHub, no sign up). Signed-out visits to /admin go here.
export const ADMIN_SIGN_IN_URL = "/auth/admin-sign-in";
// Sign out button (POST): ends the app and Keycloak session, then opens the sign-in page.
export const SIGN_OUT_URL = "/auth/sign-out";
// After deleting an account: this route signs the user out (POST), then opens the page.
export const ACCOUNT_DELETED_ACTION = "/auth/account-deleted";
export const ACCOUNT_DELETED_URL = "/account-deleted";
// Short cookie that lets the page open. Without it the page goes to sign in.
export const ACCOUNT_DELETED_COOKIE = "ragstudio_account_deleted";
export const ACCOUNT_DELETED_COOKIE_SECONDS = 10 * 60;
export const SIGN_OUT_COPY = {
  title: "Sign out?",
  description: "You will need to sign in again to use RAGStudio.",
  confirm: "Sign out",
} as const;

// Shown when the sign-in has ended: Keycloak says so, or the API answers 401.
export const SESSION_EXPIRED_URL = "/auth/session-expired";
/** Why the sign-in ended. Sent to the page as ?reason=. */
export const SESSION_END_REASON_PARAM = "reason";
export const SESSION_END_REASONS = {
  /** Logged out from another device ("Active sessions" → Log out). */
  loggedOut: "logged-out",
  /** Inactive for too long. Also the default when the reason is not known. */
  expired: "expired",
  /** The person changed their email, which signs them out everywhere. */
  emailChanged: "email-changed",
} as const;
export type SessionEndReason = (typeof SESSION_END_REASONS)[keyof typeof SESSION_END_REASONS];
export const SESSION_EXPIRED_COPY: Record<
  SessionEndReason,
  { title: string; description: string }
> = {
  "logged-out": {
    title: "You've been signed out",
    description:
      "This session was logged out of RAGStudio from another device. Sign in again to continue.",
  },
  expired: {
    title: "Your session has expired",
    description: "You were inactive for too long. Sign in again to continue.",
  },
  "email-changed": {
    title: "Your email was changed",
    description:
      "Sign in with your new email and your password. Google and GitHub are no longer linked to this account.",
  },
};
export const SESSION_EXPIRED_ACTION = "Sign in";

// Auth.js opens this page when sign in fails (?error=Configuration, AccessDenied, ...).
export const AUTH_ERROR_URL = "/auth/error";
export const AUTH_ERROR_COPY = {
  // Server problem: wrong or missing Auth.js / Keycloak settings, or Keycloak is down
  Configuration: {
    code: "500",
    title: "Something went wrong on our side",
    description:
      "We couldn't sign you in right now. Please try again in a few minutes.",
  },
  AccessDenied: {
    title: "Access denied",
    description: "You don't have permission to sign in to RAGStudio.",
  },
  Verification: {
    title: "This link has expired",
    description: "The sign-in link is no longer valid. Please sign in again.",
  },
  Default: {
    title: "We couldn't sign you in",
    description: "Something went wrong while signing in. Please try again.",
  },
  retry: "Try again",
  retrying: "Trying again…",
  home: "Go to home page",
} as const;

// After Keycloak sign in, this route sends each role to its home page,
// or back to the page they wanted (?next=/chatbots/123).
export const AFTER_SIGN_IN_URL = "/auth/continue";
export const RETURN_TO_PARAM = "next";
// A new user opens this page after verifying their email.
export const GET_STARTED_URL = "/get-started";
/**
 * Set once Get started has been offered in this browser, so a user with no
 * chatbots is sent there one time only, not on every sign in.
 */
export const GET_STARTED_SEEN_COOKIE = "ragstudio_get_started_seen";
/** One year, in seconds. */
export const GET_STARTED_SEEN_MAX_AGE = 60 * 60 * 24 * 365;

// ON: every page except PUBLIC_PATHS needs Keycloak sign in.
// Set to false to open every page without signing in (no Keycloak needed).
export const ROUTE_GUARD_ENABLED = true;

// Pages anyone can open (with everything under them). Every other page needs
// sign in, so new pages are protected by default. "/" (landing) is public too.
export const PUBLIC_PATHS = ["/c", "/w", "/auth", "/api/auth", ACCOUNT_DELETED_URL];

// Keycloak realm roles are UPPERCASE (USER, ADMIN)
export const ADMIN_ROLE = "ADMIN";
export const ADMIN_HOME_URL = "/admin";
// Auth.js provider ids: one per Keycloak client (see src/auth.ts)
export const USER_PROVIDER_ID = "keycloak";
export const ADMIN_PROVIDER_ID = "keycloak-admin";
export const USER_HOME_URL = "/dashboard";
export const ACCOUNT_URL = "/account";
export const DELETE_ACCOUNT_URL = "/account/delete-account";
