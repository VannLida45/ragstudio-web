// Time-based codes (TOTP) for authenticator apps: secrets, setup keys, QR
// addresses and code checks, in the same format as Keycloak. Pure functions,
// no network. Server only. Never log a secret or a code.
import { createHmac, randomInt } from "node:crypto";

/** The realm's OTP policy (Authentication → Policies → OTP Policy). */
export type OtpPolicy = {
  type: string;
  /** Keycloak name: HmacSHA1, HmacSHA256 or HmacSHA512. */
  algorithm: string;
  digits: number;
  period: number;
  /** How many periods before and after now are still accepted. */
  lookAround: number;
};

/** Keycloak's defaults, used when the realm policy can't be read. */
export const DEFAULT_OTP_POLICY: OtpPolicy = {
  type: "totp",
  algorithm: "HmacSHA1",
  digits: 6,
  period: 30,
  lookAround: 1,
};

const SECRET_LENGTH = 20;
const ALPHANUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** A new secret in Keycloak's format: 20 random letters and digits. */
export function newOtpSecret(): string {
  let secret = "";
  for (let i = 0; i < SECRET_LENGTH; i++) secret += ALPHANUM[randomInt(ALPHANUM.length)];
  return secret;
}

/** The setup key the app needs: Base32 of the secret's bytes, no padding. */
export function toSetupKey(secret: string): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of Buffer.from(secret, "utf8")) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32[(value << (5 - bits)) & 31];
  return out;
}

/**
 * Back from a setup key to the secret. Null when the key is not one we made
 * (wrong characters or not 20 letters and digits), so nothing odd is saved.
 */
export function fromSetupKey(key: string): string | null {
  const clean = key.replace(/\s/g, "").toUpperCase();
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const char of clean) {
    const index = BASE32.indexOf(char);
    if (index < 0) return null;
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  const secret = Buffer.from(bytes).toString("utf8");
  return new RegExp(`^[A-Za-z0-9]{${SECRET_LENGTH}}$`).test(secret) ? secret : null;
}

/** The otpauth:// address shown as the QR code. */
export function otpAuthUri(input: {
  secret: string;
  issuer: string;
  account: string;
  policy: OtpPolicy;
}): string {
  const label = encodeURIComponent(`${input.issuer}:${input.account}`);
  const query = new URLSearchParams({
    secret: toSetupKey(input.secret),
    issuer: input.issuer,
    algorithm: input.policy.algorithm.replace(/^Hmac/, ""),
    digits: String(input.policy.digits),
    period: String(input.policy.period),
  });
  return `otpauth://totp/${label}?${query}`;
}

/** The code the app shows at `time` (ms) for one period step. */
function codeAt(secret: string, policy: OtpPolicy, time: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(time / 1000 / policy.period)));
  const hash = policy.algorithm.replace(/^Hmac/, "").toLowerCase(); // sha1, sha256, sha512
  const mac = createHmac(hash, Buffer.from(secret, "utf8")).update(counter).digest();
  const offset = mac[mac.length - 1] & 15;
  const number = mac.readUInt32BE(offset) & 0x7fffffff;
  return String(number % 10 ** policy.digits).padStart(policy.digits, "0");
}

/** True when `code` is right now, or within the realm's look-around window. */
export function checkOtpCode(
  secret: string,
  code: string,
  policy: OtpPolicy,
  now = Date.now(),
): boolean {
  if (!new RegExp(`^\\d{${policy.digits}}$`).test(code)) return false;
  for (let step = -policy.lookAround; step <= policy.lookAround; step++) {
    if (codeAt(secret, policy, now + step * policy.period * 1000) === code) return true;
  }
  return false;
}
