// Demo auth screens (/demo/...): a Next.js copy of the Keycloak theme screens,
// used only when demo mode (default, AUTH_UI not "keycloak") (see src/features/auth-demo/config.ts).
// MOCK: demo accounts and fixed values, no real sign in.

export const DEMO_URLS = {
  signIn: "/demo/sign-in",
  adminSignIn: "/demo/admin-sign-in",
  signUp: "/demo/sign-up",
  verifyEmail: "/demo/verify-email",
  verifyFirst: "/demo/verify-first",
  verifyingEmail: "/demo/verifying-email",
  emailVerified: "/demo/email-verified",
  verifyLinkExpired: "/demo/verify-link-expired",
  forgotPassword: "/demo/forgot-password",
  checkEmail: "/demo/check-email",
  resetPassword: "/demo/reset-password",
  resetLinkExpired: "/demo/reset-link-expired",
  mfaSetup: "/demo/mfa-setup",
  mfa: "/demo/mfa",
  accountSuspended: "/demo/account-suspended",
  pendingDeletion: "/demo/pending-deletion",
  noAccount: "/demo/no-account",
  linkAccount: "/demo/link-account",
  pageExpired: "/demo/page-expired",
  error: "/demo/error",
} as const;

/** Every demo URL starts with this (public in the route guard). */
export const DEMO_PATH = "/demo";

/** Cookie that holds the demo session ({ email, name, role } as JSON). */
export const DEMO_SESSION_COOKIE = "ragstudio_demo_session";

export const DEMO_PASSWORD = "Demo1234";
/** The demo "authenticator app" code. */
export const DEMO_MFA_CODE = "123456";
/** Shown as the "enter this key manually" text on the MFA setup screen. */
export const DEMO_MFA_KEY = "KVVF G2BY N4YX S6LB IUYT K2LH IFYE 4SBV";
export const MFA_DIGITS = 6;

export type DemoRole = "user" | "admin";
/** "unverified", "suspended" and "deleting" accounts open those screens instead of signing in. */
export type DemoAccountStatus =
  | "active"
  | "unverified"
  | "suspended"
  | "deleting";

export const DEMO_ACCOUNTS: {
  email: string;
  name: string;
  role: DemoRole;
  status: DemoAccountStatus;
  /** A user who turned on the authenticator app (optional for users). */
  mfaEnabled?: boolean;
}[] = [
  {
    email: "user@ragstudio.demo",
    name: "Demo User",
    role: "user",
    status: "active",
  },
  {
    email: "admin@ragstudio.demo",
    name: "Demo Admin",
    role: "admin",
    status: "active",
  },
  {
    email: "mfa@ragstudio.demo",
    name: "Demo MFA User",
    role: "user",
    status: "active",
    mfaEnabled: true,
  },
  {
    email: "unverified@ragstudio.demo",
    name: "Unverified User",
    role: "user",
    status: "unverified",
  },
  {
    email: "suspended@ragstudio.demo",
    name: "Suspended User",
    role: "user",
    status: "suspended",
  },
  {
    email: "deleting@ragstudio.demo",
    name: "Leaving User",
    role: "user",
    status: "deleting",
  },
];

export type DemoProvider = "google" | "github";

export const DEMO_PROVIDER_NAMES: Record<DemoProvider, string> = {
  google: "Google",
  github: "GitHub",
};

/** MOCK: the account each social button "returns" (there is no real Google or GitHub). */
export const DEMO_SOCIAL: Record<
  DemoProvider,
  { email: string; name: string }
> = {
  // Same email as the demo user, not linked yet: asks to link first
  google: { email: "user@ragstudio.demo", name: "Demo User" },
  // No account yet: "No Account Found" at sign in, a new account at sign up
  github: { email: "github.user@ragstudio.demo", name: "GitHub User" },
};

/** Wrong passwords allowed before the temporary lock. */
export const MAX_ATTEMPTS = 5;
/** First lock. Each wrong password after that adds this much. */
export const LOCKOUT_SECONDS = 60;
export const MAX_LOCKOUT_SECONDS = 15 * 60;
export const VERIFY_LINK_HOURS = 24;
export const RESET_LINK_MINUTES = 15;
export const RESEND_WAIT_SECONDS = 45;
/** Wait on the "New Link Sent" page, after the user already pressed resend. */
export const NEW_LINK_WAIT_SECONDS = 59;
/** Days a deleted account can still be restored. */
export const DELETION_GRACE_DAYS = 7;

/** MOCK: shown on the "Account Suspended" screen. */
export const DEMO_SUSPENSION = {
  reason: "Repeated reports of inaccurate answers on 2 chatbots",
  suspendedAt: "2026-10-08",
};

/** TODO(team): real support address or page. */
export const SUPPORT_URL = "mailto:support@ragstudio.app";
export const AUTHENTICATOR_APPS =
  "Google Authenticator, Microsoft Authenticator or 1Password";
