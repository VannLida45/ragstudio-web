// Checks with Keycloak that a sign-in is still alive, by renewing its tokens.
// Server only: it uses the client secret. Never log a token.
import { ADMIN_PROVIDER_ID, SESSION_END_REASONS, type SessionEndReason } from "@/constants/auth";
import { readAuthToken } from "@/lib/auth-token";

/** How often the app asks Keycloak whether the session is still alive. */
export const SESSION_CHECK_MS = 60_000;

/** Client id and secret for a provider. A session must be renewed or ended with the client that started it. */
export function keycloakClientFor(provider: string | undefined) {
  return provider === ADMIN_PROVIDER_ID
    ? {
        id: process.env.AUTH_KEYCLOAK_ADMIN_ID,
        secret: process.env.AUTH_KEYCLOAK_ADMIN_SECRET,
      }
    : {
        id: process.env.AUTH_KEYCLOAK_ID,
        secret: process.env.AUTH_KEYCLOAK_SECRET,
      };
}

type RefreshResult =
  | { ok: true; accessToken: string; refreshToken?: string }
  /** `reason` is null when Keycloak could not be reached: try again later. */
  | { ok: false; reason: SessionEndReason | null };

/**
 * Keycloak's answer when a session is gone:
 * - "Session not active": the session was ended, such as "Log out" from another device.
 * - anything else (such as "Token is not active"): the refresh token ran out, so the session expired.
 */
export function endReasonFrom(errorDescription: string | undefined): SessionEndReason {
  return errorDescription?.toLowerCase().includes("session not active")
    ? SESSION_END_REASONS.loggedOut
    : SESSION_END_REASONS.expired;
}

/** Renews the tokens. Fails with a reason when Keycloak says the session has ended. */
export async function refreshKeycloakToken(
  refreshToken: string,
  provider: string | undefined,
): Promise<RefreshResult> {
  const client = keycloakClientFor(provider);
  let response: Response;
  try {
    response = await fetch(
      `${process.env.AUTH_KEYCLOAK_ISSUER}/protocol/openid-connect/token`,
      {
        method: "POST",
        body: new URLSearchParams({
          grant_type: "refresh_token",
          client_id: client.id ?? "",
          client_secret: client.secret ?? "",
          refresh_token: refreshToken,
        }),
        cache: "no-store",
      },
    );
  } catch {
    return { ok: false, reason: null };
  }

  const body = (await response.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
    error?: string;
    error_description?: string;
  };
  if (response.ok && body.access_token) {
    return { ok: true, accessToken: body.access_token, refreshToken: body.refresh_token };
  }
  if (body.error === "invalid_grant") {
    return { ok: false, reason: endReasonFrom(body.error_description) };
  }
  // Any other answer (such as a 5xx): not proof that the session ended.
  console.error(`[session] token renew failed: ${response.status} ${body.error ?? ""}`);
  return { ok: false, reason: null };
}

/**
 * Why this browser's sign-in ended, asked from Keycloak now. Used by the
 * signed-out page when a page got a 401 before the next minute check.
 * Keycloak still accepting the session (or not reachable) counts as expired:
 * the access token ran out, and signing in again fixes it.
 */
export async function askSessionEndReason(): Promise<SessionEndReason> {
  const token = await readAuthToken().catch(() => null);
  if (token?.sessionEnded) return token.sessionEnded;
  if (!token?.refreshToken) return SESSION_END_REASONS.expired;
  const result = await refreshKeycloakToken(token.refreshToken, token.provider);
  return !result.ok && result.reason ? result.reason : SESSION_END_REASONS.expired;
}
