// Adds an authenticator app (TOTP) to a Keycloak user from our own Security
// page, instead of Keycloak's "Set up authenticator" page. Server only.
// Never log a secret or a code.
//
// Keycloak has no "set up TOTP" endpoint, so this does what its own page does:
// 1. make a secret, the same way Keycloak does (see lib/totp.ts),
// 2. check a code from the person's app against it,
// 3. save it as an "otp" credential with the admin API (PUT /users/{id} with
//    `credentials`), using the same secretData / credentialData format as Keycloak.
import { getServiceToken, type Client } from "@/lib/keycloak-password";
import { DEFAULT_OTP_POLICY, type OtpPolicy } from "@/lib/totp";

/**
 * The realm's OTP policy. The service account needs `view-realm` to read it;
 * without it Keycloak leaves these fields out, so the defaults are used.
 */
export async function getOtpPolicy(client: Client): Promise<OtpPolicy> {
  try {
    const token = await getServiceToken(client);
    if (!token) return DEFAULT_OTP_POLICY;
    const response = await fetch(client.issuer.replace("/realms/", "/admin/realms/"), {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
      redirect: "manual",
    });
    if (!response.ok) {
      console.warn(`[mfa-setup] GET realm -> ${response.status}, using the default OTP policy`);
      return DEFAULT_OTP_POLICY;
    }
    const realm = (await response.json()) as {
      otpPolicyType?: string;
      otpPolicyAlgorithm?: string;
      otpPolicyDigits?: number;
      otpPolicyPeriod?: number;
      otpPolicyLookAheadWindow?: number;
    };
    return {
      type: realm.otpPolicyType ?? DEFAULT_OTP_POLICY.type,
      algorithm: realm.otpPolicyAlgorithm ?? DEFAULT_OTP_POLICY.algorithm,
      digits: realm.otpPolicyDigits ?? DEFAULT_OTP_POLICY.digits,
      period: realm.otpPolicyPeriod ?? DEFAULT_OTP_POLICY.period,
      lookAround: realm.otpPolicyLookAheadWindow ?? DEFAULT_OTP_POLICY.lookAround,
    };
  } catch {
    console.warn("[mfa-setup] could not read the realm, using the default OTP policy");
    return DEFAULT_OTP_POLICY;
  }
}

/**
 * Saves the secret as the user's authenticator app ("otp" credential).
 * The caller must have checked a code from the app first, and `userId` must
 * come from the person's own token. Returns true when it was saved.
 */
export async function addKeycloakOtp(
  input: Client & { userId: string; secret: string; policy: OtpPolicy; label: string },
): Promise<boolean> {
  try {
    const token = await getServiceToken(input);
    if (!token) return false;
    const userUrl = `${input.issuer.replace("/realms/", "/admin/realms/")}/users/${encodeURIComponent(input.userId)}`;
    const response = await fetch(userUrl, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      // Only `credentials` is sent, so nothing else on the user changes.
      // No `value` field: Keycloak would treat that as a password.
      body: JSON.stringify({
        credentials: [
          {
            type: "otp",
            userLabel: input.label,
            createdDate: Date.now(),
            secretData: JSON.stringify({ value: input.secret }),
            credentialData: JSON.stringify({
              subType: "totp",
              digits: input.policy.digits,
              counter: 0,
              period: input.policy.period,
              algorithm: input.policy.algorithm,
            }),
          },
        ],
      }),
      cache: "no-store",
      redirect: "manual",
    });
    if (!response.ok) {
      console.error(`[mfa-setup] failed at "save authenticator": ${response.status}`);
      return false;
    }
    return true;
  } catch (error) {
    const cause = (error as { cause?: { code?: string } }).cause?.code;
    console.error("[mfa-setup] Keycloak could not be reached", cause ?? "");
    return false;
  }
}
