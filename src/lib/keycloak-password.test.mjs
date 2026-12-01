// Unit tests for the Keycloak password change, with a fake Keycloak. Run with: npm test
import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { changeKeycloakPassword, setKeycloakPassword } from "./keycloak-password.ts";

const ISSUER = "https://kc.test/realms/ragstudio";
const INPUT = {
  issuer: ISSUER,
  clientId: "password-client",
  clientSecret: "client-secret",
  username: "admin@test.dev",
  currentPassword: "old-password",
  newPassword: "new-password",
  expectedUserId: "user-1",
};
const realFetch = globalThis.fetch;

function jwt(sub) {
  return `x.${Buffer.from(JSON.stringify({ sub })).toString("base64url")}.y`;
}
function json(status, body) {
  return new Response(JSON.stringify(body), { status });
}

/** Replaces fetch, and records each call. */
function fakeKeycloak({ check, service, reset }) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    const form = init.body instanceof URLSearchParams ? init.body : null;
    calls.push({ url: String(url), method: init.method, form, init });
    if (String(url).endsWith("/token")) {
      return form.get("grant_type") === "password" ? check() : service();
    }
    if (String(url).endsWith("/logout")) return new Response(null, { status: 204 });
    return reset();
  };
  return calls;
}

const okCheck = () =>
  json(200, { access_token: jwt("user-1"), refresh_token: "refresh-1" });
const okService = () => json(200, { access_token: "service-token" });
const okReset = () => new Response(null, { status: 204 });

afterEach(() => {
  globalThis.fetch = realFetch;
});

describe("changeKeycloakPassword", () => {
  test("checks, ends the check session, then sets the new password", async () => {
    const calls = fakeKeycloak({ check: okCheck, service: okService, reset: okReset });

    assert.equal(await changeKeycloakPassword(INPUT), null);

    assert.equal(calls[0].form.get("username"), "admin@test.dev");
    assert.equal(calls[0].form.get("password"), "old-password");
    assert.equal(calls[1].form.get("refresh_token"), "refresh-1");
    assert.equal(calls[2].form.get("grant_type"), "client_credentials");

    const reset = calls[3];
    assert.equal(reset.method, "PUT");
    assert.equal(
      reset.url,
      "https://kc.test/admin/realms/ragstudio/users/user-1/reset-password",
    );
    assert.equal(reset.init.headers.Authorization, "Bearer service-token");
    assert.deepEqual(JSON.parse(reset.init.body), {
      type: "password",
      value: "new-password",
      temporary: false,
    });
  });

  test("a wrong current password never sets a new one", async () => {
    const calls = fakeKeycloak({
      check: () => json(401, { error: "invalid_grant" }),
      service: okService,
      reset: okReset,
    });

    assert.equal(await changeKeycloakPassword(INPUT), "INVALID_CURRENT_PASSWORD");
    assert.equal(calls.length, 1);
  });

  test("a wrong current password that comes back as 400", async () => {
    const calls = fakeKeycloak({
      check: () =>
        json(400, {
          error: "invalid_grant",
          error_description: "Invalid user credentials",
        }),
      service: okService,
      reset: okReset,
    });

    assert.equal(await changeKeycloakPassword(INPUT), "INVALID_CURRENT_PASSWORD");
    assert.equal(calls.length, 1);
  });

  test("an account that is not set up is not reported as a wrong password", async () => {
    fakeKeycloak({
      check: () =>
        json(400, {
          error: "invalid_grant",
          error_description: "Account is not fully set up",
        }),
      service: okService,
      reset: okReset,
    });

    assert.equal(await changeKeycloakPassword(INPUT), "PASSWORD_CHANGE_FAILED");
  });

  test("never follows a redirect when sending the new password", async () => {
    const calls = fakeKeycloak({
      check: okCheck,
      service: okService,
      reset: () => new Response(null, { status: 302 }),
    });

    assert.equal(await changeKeycloakPassword(INPUT), "PASSWORD_CHANGE_FAILED");
    assert.equal(calls[3].init.redirect, "manual");
  });

  test("a wrong client secret is not reported as a wrong password", async () => {
    fakeKeycloak({
      check: () => json(401, { error: "invalid_client" }),
      service: okService,
      reset: okReset,
    });

    assert.equal(await changeKeycloakPassword(INPUT), "PASSWORD_CHANGE_FAILED");
  });

  test("a password the policy rejects", async () => {
    fakeKeycloak({
      check: okCheck,
      service: okService,
      reset: () => json(400, { error: "invalidPasswordMinLengthMessage" }),
    });

    assert.equal(await changeKeycloakPassword(INPUT), "PASSWORD_POLICY_VIOLATION");
  });

  test("a service account without the role fails", async () => {
    fakeKeycloak({
      check: okCheck,
      service: okService,
      reset: () => new Response(null, { status: 403 }),
    });

    assert.equal(await changeKeycloakPassword(INPUT), "PASSWORD_CHANGE_FAILED");
  });

  test("a token with no user id never sets a new password", async () => {
    const calls = fakeKeycloak({
      check: () => json(200, { access_token: jwt(undefined) }),
      service: okService,
      reset: okReset,
    });

    assert.equal(await changeKeycloakPassword(INPUT), "PASSWORD_CHANGE_FAILED");
    assert.equal(calls.length, 1);
  });

  test("the password check sends grant_type=password, never client_credentials", async () => {
    const calls = fakeKeycloak({
      check: () => json(401, { error: "invalid_grant" }),
      service: okService,
      reset: okReset,
    });

    await changeKeycloakPassword({ ...INPUT, currentPassword: "wrong" });

    assert.equal(calls.length, 1);
    assert.equal(calls[0].form.get("grant_type"), "password");
    assert.equal(calls[0].form.get("password"), "wrong");
  });

  test("a token for another user never sets a new password", async () => {
    const calls = fakeKeycloak({
      check: () => json(200, { access_token: jwt("someone-else") }),
      service: okService,
      reset: okReset,
    });

    assert.equal(await changeKeycloakPassword(INPUT), "PASSWORD_CHANGE_FAILED");
    assert.ok(calls.every((call) => !call.url.includes("reset-password")));
  });

  test("Keycloak not reachable", async () => {
    globalThis.fetch = async () => {
      throw new Error("offline");
    };

    assert.equal(await changeKeycloakPassword(INPUT), "PASSWORD_CHANGE_FAILED");
  });
});

describe("setKeycloakPassword (first password, Google or GitHub sign-up)", () => {
  const SET_INPUT = {
    issuer: ISSUER,
    clientId: "password-client",
    clientSecret: "client-secret",
    userId: "user-9",
    newPassword: "first-password",
  };

  test("sets the password with the service account, with no password check", async () => {
    const calls = fakeKeycloak({ check: okCheck, service: okService, reset: okReset });

    assert.equal(await setKeycloakPassword(SET_INPUT), null);

    assert.equal(calls.length, 2);
    assert.equal(calls[0].form.get("grant_type"), "client_credentials");
    assert.equal(
      calls[1].url,
      "https://kc.test/admin/realms/ragstudio/users/user-9/reset-password",
    );
    assert.equal(JSON.parse(calls[1].init.body).value, "first-password");
  });

  test("a password the policy rejects", async () => {
    fakeKeycloak({
      check: okCheck,
      service: okService,
      reset: () => new Response(null, { status: 400 }),
    });

    assert.equal(await setKeycloakPassword(SET_INPUT), "PASSWORD_POLICY_VIOLATION");
  });

  test("Keycloak not reachable", async () => {
    globalThis.fetch = async () => {
      throw new Error("offline");
    };

    assert.equal(await setKeycloakPassword(SET_INPUT), "PASSWORD_CHANGE_FAILED");
  });
});
