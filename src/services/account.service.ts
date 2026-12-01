import { cache } from "react";
import { ApiError, api, getFile } from "@/lib/api";
import type {
  AccountResponse,
  UpdateAccountRequest,
} from "@/features/account/types";

/**
 * My account. The backend creates it on the first call after sign in.
 * `cache` makes it one API call per page load, even when the layout
 * (admin sidebar) and the page both ask for it.
 */
export const getMyAccount = cache(() =>
  api.get<AccountResponse>("/api/account/me"),
);

/**
 * Makes sure my account exists before another call needs it. The sidebar and
 * the page load at the same time, so without this a page can ask for
 * chatbots before the account is created and get 403 USER_NOT_REGISTERED.
 * Never throws: if the call fails, the error is logged and the page goes on
 * (its own call then shows the error screen).
 */
export async function ensureMyAccount() {
  try {
    await getMyAccount();
  } catch (error) {
    // Only API errors. Anything else (such as Next.js's own "this page is
    // dynamic" signal while building) must go on up.
    if (!(error instanceof ApiError)) throw error;
    logAccountError("ensureMyAccount", error);
  }
}

/**
 * Logs why GET /api/account/me failed, so it shows in the terminal running
 * `npm run dev`. warn, not error: the page shows its own error screen, and
 * console.error would also open the Next.js dev overlay (same as lib/api.ts).
 */
export function logAccountError(where: string, error: unknown) {
  if (error instanceof ApiError) {
    console.warn(
      `[account] ${where}: GET /api/account/me failed: status=${error.status} errorCode=${error.errorCode}`,
    );
  } else {
    console.warn(`[account] ${where}: GET /api/account/me failed:`, error);
  }
}

/** Updates my profile. Only the fields sent are changed. */
export function updateMyAccount(input: UpdateAccountRequest) {
  return api.patch<AccountResponse>("/api/account/me", input);
}

/**
 * Schedules my account for deletion (PENDING_DELETION, purged after 7 days).
 * `email` must be my account email, retyped by the person.
 */
export function deleteMyAccount(email: string) {
  return api.delete<AccountResponse>("/api/account/me", { email });
}

/**
 * Changes my sign-in email (204, no body). The backend also unlinks Google and
 * GitHub and ends all my Keycloak sessions, so the caller must sign me out.
 */
export function changeMyEmail(email: string) {
  return api.put<void>("/api/account/me/email", { email });
}

/** Restores my account within 7 days of the delete request. */
export function restoreMyAccount() {
  return api.post<AccountResponse>("/api/account/me/restore");
}

/** My profile photo, as image bytes. Throws ApiError 404 when there is none. */
export function getMyAvatar() {
  return getFile("/api/account/me/avatar");
}

/** Uploads or replaces my profile photo. `form` holds one `file` (JPEG, PNG or WebP, up to 2 MB). */
export function uploadMyAvatar(form: FormData) {
  return api.put<AccountResponse>("/api/account/me/avatar", form);
}

/** Removes my profile photo. Works when there is none. */
export function removeMyAvatar() {
  return api.delete<AccountResponse>("/api/account/me/avatar");
}
