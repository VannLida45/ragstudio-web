// Unit tests for authenticator app codes (TOTP). Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  DEFAULT_OTP_POLICY,
  checkOtpCode,
  fromSetupKey,
  newOtpSecret,
  otpAuthUri,
  toSetupKey,
} from "./totp.ts";

// RFC 6238 test secret: 20 ASCII digits, the same shape as a Keycloak secret.
const RFC_SECRET = "12345678901234567890";

describe("totp", () => {
  test("a new secret is 20 letters and digits, like Keycloak's", () => {
    assert.match(newOtpSecret(), /^[A-Za-z0-9]{20}$/);
    assert.notEqual(newOtpSecret(), newOtpSecret());
  });

  test("the setup key is Base32 of the secret and turns back into it", () => {
    assert.equal(toSetupKey(RFC_SECRET), "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
    const secret = newOtpSecret();
    assert.equal(fromSetupKey(toSetupKey(secret)), secret);
    // Spaces and lower case, as a person may paste it.
    assert.equal(fromSetupKey("gezd gnbv gy3t qojq gezd gnbv gy3t qojq"), RFC_SECRET);
  });

  test("a key we did not make is refused", () => {
    assert.equal(fromSetupKey("JBSWY3DPEHPK3PXP"), null); // too short
    assert.equal(fromSetupKey("not-base32!"), null);
    assert.equal(fromSetupKey(""), null);
  });

  test("matches the RFC 6238 code (SHA1, time 59 s)", () => {
    // RFC value 94287082 with 8 digits, so 287082 with 6.
    assert.equal(checkOtpCode(RFC_SECRET, "287082", DEFAULT_OTP_POLICY, 59_000), true);
    assert.equal(
      checkOtpCode(RFC_SECRET, "94287082", { ...DEFAULT_OTP_POLICY, digits: 8 }, 59_000),
      true,
    );
  });

  test("accepts one period before or after, refuses older codes and bad input", () => {
    const at = 59_000 + 30_000; // the RFC code is now one period old
    assert.equal(checkOtpCode(RFC_SECRET, "287082", DEFAULT_OTP_POLICY, at), true);
    assert.equal(checkOtpCode(RFC_SECRET, "287082", DEFAULT_OTP_POLICY, at + 30_000), false);
    assert.equal(checkOtpCode(RFC_SECRET, "28708", DEFAULT_OTP_POLICY, 59_000), false);
    assert.equal(checkOtpCode(RFC_SECRET, "abcdef", DEFAULT_OTP_POLICY, 59_000), false);
  });

  test("the QR address has the key, issuer and policy", () => {
    const uri = otpAuthUri({
      secret: RFC_SECRET,
      issuer: "RAGStudio",
      account: "me@test.dev",
      policy: DEFAULT_OTP_POLICY,
    });
    assert.equal(
      uri,
      "otpauth://totp/RAGStudio%3Ame%40test.dev?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=RAGStudio&algorithm=SHA1&digits=6&period=30",
    );
  });
});
