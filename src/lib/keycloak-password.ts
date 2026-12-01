// Changes a password with Keycloak's built-in endpoints. Server only, because it
// uses a client secret that can change any user's password. Never log the input.
import type { PasswordErrorCode } from "@/constants/account";

type Input = {
  /** For example https://auth.example.com/realms/ragstudio */
  issuer: string;
  clientId: string;
  clientSecret: string;
  username: string;
  currentPassword: string;
  newPassword: string;
  /**
   * Keycloak id of the signed-in person, read from their own token. The
   * password check must return a token for this same user, or nothing changes.
   */
  expectedUserId: string;
};

type TokenResponse = {
  access_token?: string;
  refresh_token?: string;
  error?: string;
  error_description?: string;
};

const FAILED: PasswordErrorCode = "PASSWORD_CHANGE_FAILED";

/** Returns an error code, or null when the password was changed. */
export async function changeKeycloakPassword(
  input: Input,
): Promise<PasswordErrorCode | null> {
  const checked = await checkKeycloakPassword(input);
  if ("errorCode" in checked) return checked.errorCode;
  return setKeycloakPassword({ ...input, userId: checked.userId });
}

/**
 * Checks a person's current password. Returns their Keycloak user id when it
 * is right, so only the person who passed the check can be changed.
 */
export async function checkKeycloakPassword(
  input: Client & { username: string; currentPassword: string; expectedUserId: string },
): Promise<{ userId: string } | { errorCode: PasswordErrorCode }> {
  try {
    const check = await token(input, {
      grant_type: "password",
      username: input.username,
      password: input.currentPassword,
    });
    // Keycloak versions differ: a wrong password can come back as 401 or 400.
    // invalid_grant alone is not enough, as 400 also means "Account is not fully set up".
    if (
      check.body.error === "invalid_grant" &&
      (check.status === 401 ||
        check.body.error_description === "Invalid user credentials")
    ) {
      // Keycloak gives this same answer for a wrong password, a missing
      // authenticator code (MFA on) and a locked account, so log what it said.
      // Never the username or password.
      console.warn(
        `[change-password] Keycloak refused the current password: status=${check.status} error=${check.body.error} description=${check.body.error_description ?? ""}`,
      );
      return { errorCode: "INVALID_CURRENT_PASSWORD" };
    }
    if (!check.ok || !check.body.access_token) {
      logFailure("check current password", check.status, check.body);
      return { errorCode: FAILED };
    }

    // This check opens a Keycloak session, so end it. If this fails, the session expires later.
    if (check.body.refresh_token) {
      await fetch(`${input.issuer}/protocol/openid-connect/logout`, {
        method: "POST",
        body: clientForm(input, { refresh_token: check.body.refresh_token }),
        cache: "no-store",
      }).catch(() => undefined);
    }

    const userId = readSubject(check.body.access_token);
    if (!userId) {
      logFailure("read user id from token", check.status, {});
      return { errorCode: FAILED };
    }
    // The token must be for the signed-in person. A token for anyone else
    // (another user, or the client's own service account) never passes.
    if (userId !== input.expectedUserId) {
      logFailure("token is not for the signed-in user", check.status, {});
      return { errorCode: FAILED };
    }
    return { userId };
  } catch (error) {
    // Keycloak could not be reached.
    const cause = (error as { cause?: { code?: string } }).cause?.code;
    console.error("[change-password] Keycloak could not be reached", cause ?? "");
    return { errorCode: FAILED };
  }
}

/** The Keycloak client that checks and sets passwords. */
export type Client = Pick<Input, "issuer" | "clientId" | "clientSecret">;

type SetInput = Omit<Input, "username" | "currentPassword" | "expectedUserId"> & {
  /** Keycloak user id. The caller must have proved who this is. */
  userId: string;
};

/**
 * Sets a user's password with the client's own service account, without the
 * current one. Only call it for a user whose identity is already checked.
 * Returns an error code, or null when the password was set.
 */
export async function setKeycloakPassword(
  input: SetInput,
): Promise<PasswordErrorCode | null> {
  try {
    const service = await token(input, { grant_type: "client_credentials" });
    if (!service.ok || !service.body.access_token) {
      logFailure("get service account token", service.status, service.body);
      return FAILED;
    }

    const adminUrl = input.issuer.replace("/realms/", "/admin/realms/");
    const reset = await fetch(
      `${adminUrl}/users/${encodeURIComponent(input.userId)}/reset-password`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${service.body.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "password",
          value: input.newPassword,
          temporary: false,
        }),
        cache: "no-store",
        // Never follow a redirect: fetch would send the new password to the other address.
        redirect: "manual",
      },
    );
    if (reset.status === 400) return "PASSWORD_POLICY_VIOLATION";
    if (reset.ok) return null;
    logFailure("set new password", reset.status, {});
    return FAILED;
  } catch (error) {
    const cause = (error as { cause?: { code?: string } }).cause?.code;
    console.error("[change-password] Keycloak could not be reached", cause ?? "");
    return FAILED;
  }
}

/** Says which step failed. Only the step, status and Keycloak's error text: never the input. */
function logFailure(step: string, status: number, body: TokenResponse) {
  console.error(
    `[change-password] failed at "${step}"`,
    status,
    body.error ?? "",
    body.error_description ?? "",
  );
}

/** A token for the client's own service account (it can manage users). Null on failure. */
export async function getServiceToken(input: Client): Promise<string | null> {
  const service = await token(input, { grant_type: "client_credentials" });
  if (!service.ok || !service.body.access_token) {
    logFailure("get service account token", service.status, service.body);
    return null;
  }
  return service.body.access_token;
}

async function token(input: Client, fields: Record<string, string>) {
  const response = await fetch(`${input.issuer}/protocol/openid-connect/token`, {
    method: "POST",
    body: clientForm(input, fields),
    cache: "no-store",
  });
  const body = (await response.json().catch(() => ({}))) as TokenResponse;
  // Which grant was sent and how Keycloak answered, so the terminal can be
  // matched with Keycloak's events. Never the username, password or tokens.
  console.info(
    `[keycloak-token] grant_type=${fields.grant_type} -> ${response.status}${body.error ? ` ${body.error}` : ""}`,
  );
  return { ok: response.ok, status: response.status, body };
}

function clientForm(input: Client, fields: Record<string, string>) {
  return new URLSearchParams({
    client_id: input.clientId,
    client_secret: input.clientSecret,
    ...fields,
  });
}

/** The user id in a token that came straight from Keycloak (server to server). */
function readSubject(accessToken: string): string | undefined {
  try {
    const payload = JSON.parse(
      Buffer.from(accessToken.split(".")[1], "base64url").toString(),
    ) as { sub?: string };
    return payload.sub;
  } catch {
    return undefined;
  }
}
