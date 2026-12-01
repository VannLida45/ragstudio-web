// Calls to Keycloak, not the Gateway: the backend does not manage sessions or
// passwords. Sessions use Keycloak's Account API with the signed-in person's
// own token. Server only. Never log a token, secret or password.
import {
  MFA_CODE_LENGTH,
  type MfaSetupErrorCode,
  type PasswordErrorCode,
} from "@/constants/account";
import { addKeycloakOtp, getOtpPolicy } from "@/lib/keycloak-totp";
import {
  DEFAULT_OTP_POLICY,
  checkOtpCode,
  fromSetupKey,
  newOtpSecret,
  otpAuthUri,
  toSetupKey,
} from "@/lib/totp";
import type {
  KeycloakCredentialType,
  KeycloakDevice,
  KeycloakEvent,
  KeycloakLinkedAccount,
} from "@/features/account/types";
import { ApiError, getAccessToken } from "@/lib/api";
import {
  changeKeycloakPassword,
  checkKeycloakPassword,
  setKeycloakPassword,
} from "@/lib/keycloak-password";

async function account<T>(method: "GET" | "DELETE", path: string): Promise<T> {
  const issuer = process.env.AUTH_KEYCLOAK_ISSUER;
  if (!issuer) {
    console.error("[keycloak] AUTH_KEYCLOAK_ISSUER is not set");
    throw new ApiError("KEYCLOAK_NOT_CONFIGURED", 500);
  }
  const token = await getAccessToken();
  if (!token) throw new ApiError("UNAUTHENTICATED", 401);

  let response: Response;
  try {
    response = await fetch(`${issuer}/account${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
      // A redirect here means a proxy (such as Cloudflare Access) is in the way.
      redirect: "manual",
    });
  } catch (error) {
    const cause = (error as { cause?: { code?: string } }).cause?.code;
    console.error(`[keycloak] could not reach ${method} /account${path}`, cause ?? "");
    throw new ApiError("NETWORK_ERROR", 503);
  }

  if (!response.ok) {
    // 401: the session ended or the token expired (expected: the page asks to sign in
    // again), or the token has no `account` audience/roles (Keycloak config).
    // A warning, so Next.js dev does not show an expected 401 as an error.
    const log = response.status === 401 ? console.warn : console.error;
    log(`[keycloak] ${method} /account${path} -> ${response.status}`);
    throw new ApiError(`HTTP_${response.status}`, response.status);
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** My Keycloak user id, read with my own token. */
async function getMyUserId() {
  return (await account<{ id: string }>("GET", "")).id;
}

/**
 * My email and whether Keycloak has verified it. Keycloak is where the email
 * is changed, so it can be newer than the one the account API has.
 */
export async function getMyKeycloakEmail() {
  const me = await account<{ email?: string; emailVerified?: boolean }>("GET", "");
  return { email: me.email ?? null, emailVerified: me.emailVerified === true };
}

/** Google and GitHub: which are linked to my account. */
export function getMyLinkedAccounts() {
  return account<KeycloakLinkedAccount[]>("GET", "/linked-accounts");
}

/**
 * Unlinks Google or GitHub. Keycloak refuses (400) when it is my only way to
 * sign in, so the person is never locked out.
 */
export function unlinkMyAccount(alias: string) {
  return account<void>("DELETE", `/linked-accounts/${encodeURIComponent(alias)}`);
}

/** Removes one of my credentials, such as my authenticator app (type "otp"). */
export function removeMyCredential(credentialId: string) {
  return account<void>("DELETE", `/credentials/${encodeURIComponent(credentialId)}`);
}

/** Keycloak events that mean "Google or GitHub was linked to this user". */
const LINK_EVENTS = [
  "IDENTITY_PROVIDER_FIRST_LOGIN",
  "IDENTITY_PROVIDER_LINK_ACCOUNT",
  "FEDERATED_IDENTITY_LINK",
];

/**
 * When each provider was last linked, by alias ({ google: 1730000000000 }).
 * Read from Keycloak's saved events with the `ragstudio-password` service
 * account (needs the realm-management `view-events` role). Links made before
 * events were turned on have no date. Never throws: no date is shown instead.
 */
export async function getMyLinkDates(): Promise<Record<string, number>> {
  const client = passwordClient();
  if (!client) return {};
  try {
    const userId = await getMyUserId();
    const serviceToken = await getServiceToken(client);
    if (!serviceToken) return {};

    const query = new URLSearchParams({ user: userId, max: "200" });
    for (const type of LINK_EVENTS) query.append("type", type);
    const adminUrl = client.issuer.replace("/realms/", "/admin/realms/");
    const response = await fetch(`${adminUrl}/events?${query}`, {
      headers: { Authorization: `Bearer ${serviceToken}`, Accept: "application/json" },
      cache: "no-store",
      redirect: "manual",
    });
    if (!response.ok) {
      console.error(`[keycloak] GET /events -> ${response.status}`);
      return {};
    }
    // Newest first, so the first event for each provider is the latest link.
    const dates: Record<string, number> = {};
    for (const event of (await response.json()) as KeycloakEvent[]) {
      const alias = event.details?.identity_provider;
      if (alias && !(alias in dates)) dates[alias] = event.time;
    }
    return dates;
  } catch (error) {
    if (error instanceof ApiError) return {};
    console.error("[keycloak] could not read link events");
    return {};
  }
}

/** A token for the `ragstudio-password` client's own service account. */
async function getServiceToken(client: NonNullable<ReturnType<typeof passwordClient>>) {
  const response = await fetch(`${client.issuer}/protocol/openid-connect/token`, {
    method: "POST",
    body: new URLSearchParams({
      client_id: client.clientId,
      client_secret: client.clientSecret,
      grant_type: "client_credentials",
    }),
    cache: "no-store",
  });
  const body = (await response.json().catch(() => ({}))) as { access_token?: string };
  if (!body.access_token) {
    console.error(`[keycloak] service account token -> ${response.status}`);
    return null;
  }
  return body.access_token;
}

/** My sign-in methods (password, authenticator app), with the date each was set. */
export function getMyCredentials() {
  return account<KeycloakCredentialType[]>("GET", "/credentials");
}

/** Devices signed in to my account, each with its sessions. */
export function getMySessions() {
  return account<KeycloakDevice[]>("GET", "/sessions/devices");
}

/** Logs out one of my sessions. */
export function logOutMySession(sessionId: string) {
  return account<void>("DELETE", `/sessions/${encodeURIComponent(sessionId)}`);
}

/** Logs out all my sessions except this one. */
export function logOutMyOtherSessions() {
  return account<void>("DELETE", "/sessions");
}

/**
 * Changes my password: checks the current one, then sets the new one with the
 * `ragstudio-password` client (AUTH_KEYCLOAK_PASSWORD_ID / _SECRET).
 * Returns an error code, or null when the password was changed.
 */
export async function changeMyPassword(input: {
  username: string;
  currentPassword: string;
  newPassword: string;
}): Promise<PasswordErrorCode | null> {
  const client = passwordClient();
  if (!client) return "PASSWORD_CHANGE_FAILED";
  const expectedUserId = await signedInUserId();
  if (!expectedUserId) return "PASSWORD_CHANGE_FAILED";
  return changeKeycloakPassword({ ...client, ...input, expectedUserId });
}

/**
 * "Set password" for an account with no password yet (signed up with Google
 * or GitHub). There is no current password to check, so it only works when
 * Keycloak says this account has no password, and the user id comes from the
 * person's own token, never from the form.
 */
export async function setMyFirstPassword(
  newPassword: string,
): Promise<PasswordErrorCode | null> {
  const client = passwordClient();
  if (!client) return "PASSWORD_CHANGE_FAILED";
  try {
    const credentials = await getMyCredentials();
    const hasPassword = credentials.some(
      (item) => item.type === "password" && item.userCredentialMetadatas?.length,
    );
    if (hasPassword) return "PASSWORD_ALREADY_SET";
    const userId = await getMyUserId();
    return await setKeycloakPassword({ ...client, userId, newPassword });
  } catch (error) {
    if (error instanceof ApiError) return "PASSWORD_CHANGE_FAILED";
    throw error;
  }
}

/**
 * Checks my current password before the email change. The change itself is
 * done by the backend (PUT /api/account/me/email), not here. Uses the same
 * `ragstudio-password` client as the password change.
 */
export async function checkMyPassword(input: {
  username: string;
  currentPassword: string;
}): Promise<"INVALID_CURRENT_PASSWORD" | "EMAIL_CHANGE_FAILED" | null> {
  const client = passwordClient();
  if (!client) return "EMAIL_CHANGE_FAILED";
  const expectedUserId = await signedInUserId();
  if (!expectedUserId) return "EMAIL_CHANGE_FAILED";
  const checked = await checkKeycloakPassword({ ...client, ...input, expectedUserId });
  if (!("errorCode" in checked)) return null;
  return checked.errorCode === "INVALID_CURRENT_PASSWORD"
    ? "INVALID_CURRENT_PASSWORD"
    : "EMAIL_CHANGE_FAILED";
}

/** Name shown in the authenticator app, next to the email. */
const OTP_ISSUER = "RAGStudio";

/**
 * Step 1 of "Set up authenticator app": a new secret and its QR address.
 * Nothing is saved yet. The setup key comes back in step 2.
 */
export async function startMyMfaSetup(
  account: string,
): Promise<{ setupKey: string; uri: string } | { errorCode: MfaSetupErrorCode }> {
  const client = passwordClient();
  if (!client) return { errorCode: "MFA_SETUP_FAILED" };
  const policy = await getOtpPolicy(client);
  if (policy.type !== "totp" || policy.digits !== MFA_CODE_LENGTH) {
    // Our screens only support 6-digit time-based codes.
    console.error(`[mfa-setup] realm OTP policy not supported: ${policy.type}, ${policy.digits} digits`);
    return { errorCode: "MFA_SETUP_FAILED" };
  }
  const secret = newOtpSecret();
  return {
    setupKey: toSetupKey(secret),
    uri: otpAuthUri({ secret, issuer: OTP_ISSUER, account, policy }),
  };
}

/** Demo mode (no Keycloak): a real setup key with the default policy. Nothing is saved. */
export function startDemoMfaSetup() {
  const secret = newOtpSecret();
  return {
    setupKey: toSetupKey(secret),
    uri: otpAuthUri({ secret, issuer: OTP_ISSUER, account: "demo", policy: DEFAULT_OTP_POLICY }),
  };
}

/**
 * Step 2: checks the code from the app, then saves the authenticator on my
 * Keycloak user. The user id comes from my own token, never from the form.
 */
export async function confirmMyMfaSetup(input: {
  setupKey: string;
  code: string;
}): Promise<MfaSetupErrorCode | "UNAUTHENTICATED" | null> {
  const client = passwordClient();
  if (!client) return "MFA_SETUP_FAILED";
  const secret = fromSetupKey(input.setupKey);
  if (!secret) return "MFA_SETUP_FAILED";

  const policy = await getOtpPolicy(client);
  if (!checkOtpCode(secret, input.code, policy)) return "MFA_CODE_INVALID";

  try {
    const credentials = await getMyCredentials();
    const hasOtp = credentials.some(
      (item) => item.type === "otp" && item.userCredentialMetadatas?.length,
    );
    if (hasOtp) return "MFA_ALREADY_ON";
    const userId = await getMyUserId();
    const saved = await addKeycloakOtp({
      ...client,
      userId,
      secret,
      policy,
      label: "Authenticator app",
    });
    return saved ? null : "MFA_SETUP_FAILED";
  } catch (error) {
    if (error instanceof ApiError) {
      return error.status === 401 ? "UNAUTHENTICATED" : "MFA_SETUP_FAILED";
    }
    throw error;
  }
}

/** My Keycloak id from my own token, or null when it can't be read. */
async function signedInUserId() {
  try {
    return await getMyUserId();
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

/** The `ragstudio-password` client, or null when its settings are missing. */
function passwordClient() {
  const issuer = process.env.AUTH_KEYCLOAK_ISSUER;
  const clientId = process.env.AUTH_KEYCLOAK_PASSWORD_ID;
  const clientSecret = process.env.AUTH_KEYCLOAK_PASSWORD_SECRET;
  if (!issuer || !clientId || !clientSecret) {
    // Only says which values are there, never the values.
    console.error("[change-password] not ready", {
      hasIssuer: !!issuer,
      hasClientId: !!clientId,
      hasClientSecret: !!clientSecret,
    });
    return null;
  }
  return { issuer, clientId, clientSecret };
}
