// Unit tests for the admin appeal mapping. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { peopleIds, toAdminAppeal, toAppeal } from "../map.ts";

const appeal = (extra = {}) => ({
  id: "a1",
  chatbotId: "c1",
  chatbotName: "Clinic FAQ",
  chatbotStatus: "DISABLED",
  chatbotDisabledReason: "Wrong fees",
  ownerId: "u1",
  message: "Fixed the documents.",
  status: "PENDING",
  decisionReason: null,
  createdAt: "2026-11-01T02:00:00Z",
  decidedAt: null,
  decidedBy: null,
  ...extra,
});

const people = new Map([
  ["u1", { userId: "u1", email: "owner@mail.com", fullName: "Sokha Chan" }],
  ["admin1", { userId: "admin1", email: "lyda@ragstudio.io", fullName: null }],
]);

describe("peopleIds", () => {
  test("owners and deciders, once each", () => {
    assert.deepEqual(
      peopleIds([appeal(), appeal({ id: "a2", decidedBy: "admin1" }), appeal({ id: "a3" })]),
      ["u1", "admin1"],
    );
  });
});

describe("toAdminAppeal", () => {
  test("a pending appeal has no decision", () => {
    const result = toAdminAppeal(appeal(), people);
    assert.deepEqual(result.owner, { name: "Sokha Chan", email: "owner@mail.com" });
    assert.equal(result.disableReason, "Wrong fees");
    assert.equal(result.chatbot.status, "DISABLED");
    assert.equal(result.decision, null);
  });

  test("a decided appeal, with the admin's email when there is no name", () => {
    const result = toAdminAppeal(
      appeal({
        status: "APPROVED",
        chatbotStatus: "PAUSED",
        decidedAt: "2026-11-02T03:00:00Z",
        decidedBy: "admin1",
        decisionReason: null,
      }),
      people,
    );
    assert.deepEqual(result.decision, {
      by: "lyda@ragstudio.io",
      at: "2026-11-02T03:00:00Z",
      note: null,
    });
  });

  test("names not loaded", () => {
    const result = toAdminAppeal(appeal({ status: "REJECTED", decidedAt: "2026-11-02T03:00:00Z", decidedBy: "admin1" }), null);
    assert.equal(result.owner, null);
    assert.equal(result.decision?.by, null);
  });
});

describe("toAppeal", () => {
  test("renames the API fields for the owner dialog", () => {
    const owner = toAppeal({
      id: "a1",
      chatbotId: "c1",
      ownerId: "u1",
      message: "Fixed it.",
      status: "REJECTED",
      decisionReason: "Still has the file.",
      createdAt: "2026-11-01T02:00:00Z",
      decidedAt: "2026-11-02T03:00:00Z",
      decidedBy: "admin1",
    });
    assert.deepEqual(owner, {
      id: "a1",
      chatbotId: "c1",
      status: "REJECTED",
      message: "Fixed it.",
      submittedAt: "2026-11-01T02:00:00Z",
      reviewedAt: "2026-11-02T03:00:00Z",
      rejectionReason: "Still has the file.",
    });
  });
});
