// Unit tests for turning the account API response into screen data. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { changedProfileFields, toAccountProfile, toWorkspaceSummary } from "../map-account.ts";

const ACCOUNT = {
  userId: "user-1",
  email: "owner@test.dev",
  fullName: "Test Owner",
  avatarKey: "avatars/user-1.png",
  language: "km",
  timezone: "Asia/Seoul",
  role: "USER",
  signupMethod: "PASSWORD",
  status: "ACTIVE",
  quota: { maxBots: 5, botCount: 2, maxStorageBytes: 100, storageUsedBytes: 10 },
  deletionRequestedAt: null,
  createdAt: "2026-09-02T10:15:30Z",
};

const OPTIONS = { role: "user", languages: ["en", "km", "ko"] };

describe("changedProfileFields", () => {
  const SAVED = { name: "Test Owner", language: "en", timezone: "UTC" };

  test("sends only what changed, with the API's field names", () => {
    assert.deepEqual(changedProfileFields(SAVED, { ...SAVED, name: "New Name" }), {
      fullName: "New Name",
    });
    assert.deepEqual(
      changedProfileFields(SAVED, { ...SAVED, language: "km", timezone: "Asia/Seoul" }),
      { language: "km", timezone: "Asia/Seoul" },
    );
  });

  test("sends nothing when nothing changed", () => {
    assert.deepEqual(changedProfileFields(SAVED, { ...SAVED }), {});
  });
});

describe("toAccountProfile", () => {
  test("maps the API fields to the screen fields", () => {
    const profile = toAccountProfile(ACCOUNT, OPTIONS);

    assert.equal(profile.name, "Test Owner");
    assert.equal(profile.email, "owner@test.dev");
    assert.equal(profile.language, "km");
    assert.equal(profile.timezone, "Asia/Seoul");
    assert.equal(profile.memberSince, "2026-09-02");
    assert.equal(profile.status, "ACTIVE");
    assert.deepEqual(profile.chatbots, { used: 2, limit: 5 });
    assert.equal(profile.deletionRequestedAt, null);
  });

  test("never makes up what the API does not have", () => {
    const profile = toAccountProfile(ACCOUNT, OPTIONS);

    assert.equal(profile.emailVerified, false);
    assert.equal(profile.pendingEmail, null);
    // avatarKey is not a URL, so it is not used as one.
    assert.equal(profile.photoUrl, null);
  });

  test("takes the email and emailVerified from Keycloak when it has them", () => {
    const profile = toAccountProfile(ACCOUNT, {
      ...OPTIONS,
      emailVerified: true,
      keycloakEmail: "new@test.dev",
    });
    assert.equal(profile.emailVerified, true);
    assert.equal(profile.email, "new@test.dev");
    // Without Keycloak, the account API's email is used.
    assert.equal(toAccountProfile(ACCOUNT, OPTIONS).email, "owner@test.dev");
  });

  test("uses the session name, and the photo address it is given", () => {
    const profile = toAccountProfile(
      { ...ACCOUNT, fullName: "" },
      { ...OPTIONS, sessionName: "From Session", photoUrl: "/api/account/avatar?v=k" },
    );

    assert.equal(profile.name, "From Session");
    assert.equal(profile.photoUrl, "/api/account/avatar?v=k");
  });

  test("language with a region, unknown and missing", () => {
    const language = (value) =>
      toAccountProfile({ ...ACCOUNT, language: value }, OPTIONS).language;

    assert.equal(language("ko-KR"), "ko");
    assert.equal(language("fr"), "en");
    assert.equal(language(null), "en");
  });

  test("an account with no quota", () => {
    const { quota: _quota, ...noQuota } = ACCOUNT;

    assert.deepEqual(toAccountProfile(noQuota, OPTIONS).chatbots, { used: 0, limit: 0 });
  });
});

describe("toWorkspaceSummary", () => {
  const chatbots = [
    { status: "ACTIVE", messageCount: 100 },
    { status: "PAUSED", messageCount: 20 },
    { status: "ACTIVE", messageCount: 3 },
  ];
  const summaries = [
    { documentCount: 10, indexSize: 1000 },
    { documentCount: 0, indexSize: 0 },
    { documentCount: 5, indexSize: 500 },
  ];

  test("adds up every chatbot and counts only ACTIVE as live", () => {
    assert.deepEqual(toWorkspaceSummary(chatbots, summaries, 4096), {
      chatbots: 3,
      liveChatbots: 2,
      documents: 15,
      storageBytes: 4096,
      indexSizeBytes: 1500,
      messages: 123,
    });
  });

  test("a failed document summary makes the document and index totals unknown", () => {
    const result = toWorkspaceSummary(chatbots, [summaries[0], null, summaries[2]], null);
    assert.equal(result.documents, null);
    assert.equal(result.indexSizeBytes, null);
    assert.equal(result.storageBytes, null);
    assert.equal(result.messages, 123);
  });

  test("no chatbots gives zeros, not unknown", () => {
    assert.deepEqual(toWorkspaceSummary([], [], 0), {
      chatbots: 0,
      liveChatbots: 0,
      documents: 0,
      storageBytes: 0,
      indexSizeBytes: 0,
      messages: 0,
    });
  });
});
