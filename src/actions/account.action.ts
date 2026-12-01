"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { auth, signOut } from "@/auth";
import {
  DELETE_ERROR_CODES,
  EMAIL_PATTERN,
  PASSWORD_MAX,
  PASSWORD_MIN,
  PHOTO_ERROR_MESSAGES,
  RESTORE_ERROR_CODES,
  type EmailErrorCode,
  type LinkErrorCode,
  type MfaSetupErrorCode,
  type PasswordErrorCode,
  type PhotoErrorCode,
  type ProfileErrorCode,
  type SessionErrorCode,
} from "@/constants/account";
import { ACCOUNT_URL } from "@/constants/auth";
import { ADMIN_SECURITY_HREF } from "@/features/account/tabs";
import { isAuthDemo } from "@/features/auth-demo/config";
import { ApiError } from "@/lib/api";
import {
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  toLocale,
} from "@/i18n/locales";
import * as accountService from "@/services/account.service";
import {
  changeMyPassword,
  checkMyPassword,
  confirmMyMfaSetup,
  startDemoMfaSetup,
  startMyMfaSetup,
  getMyKeycloakEmail,
  getMyCredentials,
  logOutMyOtherSessions,
  removeMyCredential,
  unlinkMyAccount,
  setMyFirstPassword,
  logOutMySession,
} from "@/services/keycloak.service";
import type { LinkedProvider, UpdateAccountRequest } from "@/features/account/types";

// Next.js hides the message of an error thrown in a server action in
// production, so each action catches ApiError and returns its code.
async function run<Code extends string>(
  call: () => Promise<unknown>,
  knownCodes: readonly string[],
  fallback: Code,
): Promise<{ errorCode?: Code | "UNAUTHENTICATED" }> {
  // MOCK: demo mode has no real token, so it only pretends to save.
  if (isAuthDemo) return {};

  try {
    await call();
    revalidatePath(ACCOUNT_URL, "layout");
    return {};
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(
      `[account] failed: status=${error.status} code=${error.errorCode}`,
    );
    if (error.status === 401) return { errorCode: "UNAUTHENTICATED" };
    return {
      errorCode: knownCodes.includes(error.errorCode)
        ? (error.errorCode as Code)
        : fallback,
    };
  }
}

/** Updates my profile. Only the fields sent are changed. */
export async function updateMyAccount(
  input: UpdateAccountRequest,
): Promise<{ errorCode?: ProfileErrorCode }> {
  // MOCK: demo mode has no real token, so it only pretends to save.
  if (isAuthDemo) {
    await applyUiLanguage(input.language);
    return {};
  }

  try {
    await accountService.updateMyAccount(input);
    await applyUiLanguage(input.language);
    revalidatePath(ACCOUNT_URL, "layout");
    return {};
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    // Only the status, code and field names: never the values.
    console.error(
      `[account] save failed: status=${error.status} code=${error.errorCode} fields=${Object.keys(input).join(",")}`,
    );
    if (error.status === 401) return { errorCode: "UNAUTHENTICATED" };
    if (error.status === 400) return { errorCode: "VALIDATION_FAILED" };
    return { errorCode: "PROFILE_SAVE_FAILED" };
  }
}

/** Puts the language saved on my account into this browser's cookie. */
export async function syncUiLanguage(language: string) {
  await applyUiLanguage(language);
}

/** Switches the whole app to the new UI language, when it changed. */
async function applyUiLanguage(language: string | undefined) {
  if (!language) return;
  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE, toLocale(language), {
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE,
    sameSite: "lax",
  });
  // Every page renders its text again in the new language.
  revalidatePath("/", "layout");
}

/** Removes my profile photo, so my initials show again. */
export async function removeMyAvatarAction() {
  return run<PhotoErrorCode>(
    () => accountService.removeMyAvatar(),
    Object.keys(PHOTO_ERROR_MESSAGES),
    "PHOTO_REMOVE_FAILED",
  );
}

/** Schedules my account for deletion. The email must match my account. */
export async function deleteMyAccount(email: string) {
  return run<(typeof DELETE_ERROR_CODES)[number]>(
    () => accountService.deleteMyAccount(email),
    DELETE_ERROR_CODES,
    "DELETE_FAILED",
  );
}

/** Restores my account within 7 days of the delete request. */
export async function restoreMyAccount() {
  return run<(typeof RESTORE_ERROR_CODES)[number]>(
    () => accountService.restoreMyAccount(),
    RESTORE_ERROR_CODES,
    "RESTORE_FAILED",
  );
}

/** Every page that shows whether the account has a password. */
function revalidatePasswordPages() {
  revalidatePath(ACCOUNT_URL, "layout");
  revalidatePath(ADMIN_SECURITY_HREF);
}

/**
 * The name to check the current password with: my email in Keycloak, which is
 * newer than the session's after an email change. Falls back to the session.
 */
async function signInName(): Promise<string | undefined> {
  const session = await auth();
  try {
    return (await getMyKeycloakEmail()).email ?? session?.user?.email ?? undefined;
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return session?.user?.email ?? undefined;
  }
}

/**
 * Changes the signed-in person's password directly in Keycloak (users and
 * admins). The backend has no password endpoint. The user always comes from
 * the session, never the form.
 */
export async function changePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ errorCode?: PasswordErrorCode }> {
  // MOCK: demo mode has no Keycloak, so it only pretends to save.
  if (isAuthDemo) return {};

  const username = await signInName();
  if (!username) {
    console.error("[change-password] not ready", { hasEmail: false });
    return { errorCode: "PASSWORD_CHANGE_FAILED" };
  }

  // A server action can be called without the dialog, so check again here.
  const { currentPassword, newPassword } = input;
  if (
    !currentPassword ||
    newPassword.length < PASSWORD_MIN ||
    newPassword.length > PASSWORD_MAX ||
    newPassword === currentPassword
  ) {
    return { errorCode: "PASSWORD_POLICY_VIOLATION" };
  }

  const errorCode = await changeMyPassword({
    username,
    currentPassword,
    newPassword,
  });
  if (errorCode) return { errorCode };
  revalidatePasswordPages();
  return {};
}

/** Backend error codes for PUT /api/account/me/email, and what we show for each. */
const EMAIL_API_CODES: Record<string, EmailErrorCode> = {
  VALIDATION_FAILED: "EMAIL_INVALID",
  EMAIL_UNCHANGED: "EMAIL_UNCHANGED",
  EMAIL_ALREADY_IN_USE: "EMAIL_IN_USE",
  PASSWORD_REQUIRED: "PASSWORD_REQUIRED",
  ACCOUNT_NOT_ACTIVE: "ACCOUNT_NOT_ACTIVE",
  KEYCLOAK_UNAVAILABLE: "EMAIL_CHANGE_UNAVAILABLE",
};

/**
 * Changes the signed-in person's email. We check their current password in
 * Keycloak first, then the backend changes the email, unlinks Google and
 * GitHub and ends every Keycloak session. So on success this also ends the
 * app session, and the dialog opens the "signed out" page.
 * `changed` is false in demo mode, where nothing is saved.
 */
export async function changeEmailAction(input: {
  newEmail: string;
  currentPassword: string;
}): Promise<{ errorCode?: EmailErrorCode; changed?: boolean }> {
  // MOCK: demo mode has no Keycloak, so it only pretends to send the link.
  if (isAuthDemo) return { changed: false };

  const username = await signInName();
  if (!username) {
    console.error("[change-email] not ready", { hasEmail: false });
    return { errorCode: "EMAIL_CHANGE_FAILED" };
  }

  // A server action can be called without the dialog, so check again here.
  const newEmail = input.newEmail.trim();
  if (!EMAIL_PATTERN.test(newEmail)) return { errorCode: "EMAIL_INVALID" };
  if (newEmail.toLowerCase() === username.toLowerCase()) {
    return { errorCode: "EMAIL_UNCHANGED" };
  }
  if (!input.currentPassword) return { errorCode: "INVALID_CURRENT_PASSWORD" };

  const passwordError = await checkMyPassword({
    username,
    currentPassword: input.currentPassword,
  });
  if (passwordError) return { errorCode: passwordError };

  try {
    await accountService.changeMyEmail(newEmail);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(
      `[change-email] failed: status=${error.status} code=${error.errorCode}`,
    );
    if (error.status === 401) return { errorCode: "UNAUTHENTICATED" };
    return { errorCode: EMAIL_API_CODES[error.errorCode] ?? "EMAIL_CHANGE_FAILED" };
  }

  // The refresh token no longer works, and the access token would keep
  // working until it expires, so drop the session now.
  await signOut({ redirect: false });
  return { changed: true };
}

/**
 * "Set password" for an account that signed up with Google or GitHub and has
 * no password yet. Afterwards the person can also sign in with email and
 * password. Keycloak is checked first, so this never replaces a password.
 */
export async function setPasswordAction(input: {
  newPassword: string;
}): Promise<{ errorCode?: PasswordErrorCode }> {
  // MOCK: demo mode has no Keycloak, so it only pretends to save.
  if (isAuthDemo) return {};

  const session = await auth();
  if (!session?.user) return { errorCode: "PASSWORD_CHANGE_FAILED" };

  // A server action can be called without the dialog, so check again here.
  const { newPassword } = input;
  if (newPassword.length < PASSWORD_MIN || newPassword.length > PASSWORD_MAX) {
    return { errorCode: "PASSWORD_POLICY_VIOLATION" };
  }

  const errorCode = await setMyFirstPassword(newPassword);
  if (errorCode) return { errorCode };
  revalidatePasswordPages();
  return {};
}

// Sessions live in Keycloak, not the backend, so these call the Keycloak service.

async function runSessionCall(
  call: () => Promise<unknown>,
): Promise<{ errorCode?: SessionErrorCode }> {
  // MOCK: demo mode has no real token, so it only pretends to log out.
  if (isAuthDemo) return {};
  try {
    await call();
    revalidatePath(ADMIN_SECURITY_HREF);
    revalidatePath(ACCOUNT_URL, "layout");
    return {};
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 401) return { errorCode: "UNAUTHENTICATED" };
    return { errorCode: "SESSION_LOGOUT_FAILED" };
  }
}

/** Logs out one of my sessions. Keycloak only lets me end my own. */
export async function logOutSessionAction(sessionId: string) {
  return runSessionCall(() => logOutMySession(sessionId));
}

/** Logs out all my sessions except this one. */
export async function logOutOtherSessionsAction() {
  return runSessionCall(() => logOutMyOtherSessions());
}

// Linked accounts and the authenticator app live in Keycloak too.

/** Pages that list sign-in methods. */
function revalidateSignInPages() {
  revalidatePath(ACCOUNT_URL, "layout");
}

function linkError(error: unknown, fallback: LinkErrorCode): { errorCode: LinkErrorCode } {
  if (!(error instanceof ApiError)) throw error;
  console.error(`[keycloak] failed: status=${error.status} code=${error.errorCode}`);
  if (error.status === 401) return { errorCode: "UNAUTHENTICATED" };
  return { errorCode: fallback };
}

/** "Disconnect". Keycloak refuses (400) when it is the only sign-in method. */
export async function disconnectProviderAction(
  provider: LinkedProvider,
): Promise<{ errorCode?: LinkErrorCode }> {
  // MOCK: demo mode has no Keycloak, so it only pretends to save.
  if (isAuthDemo) return {};
  try {
    await unlinkMyAccount(provider);
    revalidateSignInPages();
    return {};
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) {
      return { errorCode: "LAST_SIGN_IN_METHOD" };
    }
    return linkError(error, "UNLINK_FAILED");
  }
}

/** Step 1 of "Set up authenticator app": a new setup key and its QR address. */
export async function startMfaSetupAction(): Promise<
  { setupKey: string; uri: string } | { errorCode: MfaSetupErrorCode | "UNAUTHENTICATED" }
> {
  // MOCK: demo mode has no Keycloak. The key works in an app, but nothing is saved.
  if (isAuthDemo) return startDemoMfaSetup();
  try {
    const { email } = await getMyKeycloakEmail();
    return await startMyMfaSetup(email ?? "");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return { errorCode: "UNAUTHENTICATED" };
    if (error instanceof ApiError) return { errorCode: "MFA_SETUP_FAILED" };
    throw error;
  }
}

/** Step 2: checks the code from the app, then turns MFA on in Keycloak. */
export async function confirmMfaSetupAction(input: {
  setupKey: string;
  code: string;
}): Promise<{ errorCode?: MfaSetupErrorCode | "UNAUTHENTICATED" }> {
  // MOCK: demo mode has no Keycloak, so any 6-digit code turns it on.
  if (isAuthDemo) return {};
  const errorCode = await confirmMyMfaSetup(input);
  if (errorCode) return { errorCode };
  revalidateSignInPages();
  return {};
}

/** Removes my authenticator app (every "otp" credential), so MFA is off. */
export async function removeMfaAction(): Promise<{ errorCode?: LinkErrorCode }> {
  // MOCK: demo mode has no Keycloak, so it only pretends to save.
  if (isAuthDemo) return {};
  try {
    const otp = (await getMyCredentials()).find((item) => item.type === "otp");
    for (const meta of otp?.userCredentialMetadatas ?? []) {
      await removeMyCredential(meta.credential.id);
    }
    revalidateSignInPages();
    return {};
  } catch (error) {
    return linkError(error, "MFA_REMOVE_FAILED");
  }
}
