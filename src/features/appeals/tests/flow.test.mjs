// Unit tests for the appeal step rules. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { appealIsAboutThisDisable, canSubmitAppeal, openingStep } from "../flow.ts";

const appeal = (status, extra = {}) => ({
  id: "a1",
  chatbotId: "c1",
  status,
  message: "I removed the wrong price list.",
  submittedAt: "2026-11-01T02:00:00Z",
  reviewedAt: status === "PENDING" ? null : "2026-11-03T02:00:00Z",
  rejectionReason: status === "REJECTED" ? "Still wrong." : null,
  ...extra,
});

describe("which appeal belongs to this disable", () => {
  test("no appeal at all", () => {
    assert.equal(appealIsAboutThisDisable(null, "DISABLED"), false);
  });

  test("a waiting appeal, while the chatbot is disabled", () => {
    assert.equal(appealIsAboutThisDisable(appeal("PENDING"), "DISABLED"), true);
  });

  test("a rejected appeal: the chatbot never left DISABLED", () => {
    assert.equal(appealIsAboutThisDisable(appeal("REJECTED"), "DISABLED"), true);
  });

  test("an approved appeal, with the chatbot released to PAUSED", () => {
    assert.equal(appealIsAboutThisDisable(appeal("APPROVED"), "PAUSED"), true);
  });

  // The bug this file was written for: approved, then disabled a second time.
  test("an approved appeal, but the chatbot is disabled again", () => {
    assert.equal(appealIsAboutThisDisable(appeal("APPROVED"), "DISABLED"), false);
  });
});

describe("the step the dialog opens at", () => {
  test("no appeal yet: the admin's reason", () => {
    assert.equal(openingStep(null, "DISABLED"), "reason");
  });

  test("an appeal under review: its status", () => {
    assert.equal(openingStep(appeal("PENDING"), "DISABLED"), "track");
  });

  test("a rejected appeal: its status, so the reason is read first", () => {
    assert.equal(openingStep(appeal("REJECTED"), "DISABLED"), "track");
  });

  test("an approved appeal on a paused chatbot: its status", () => {
    assert.equal(openingStep(appeal("APPROVED"), "PAUSED"), "track");
  });

  test("disabled again after an approval: the new reason, not the old win", () => {
    assert.equal(openingStep(appeal("APPROVED"), "DISABLED"), "reason");
  });
});

describe("whether the owner may send an appeal", () => {
  test("disabled with no appeal", () => {
    assert.equal(canSubmitAppeal(null, "DISABLED"), true);
  });

  test("disabled after a rejection", () => {
    assert.equal(canSubmitAppeal(appeal("REJECTED"), "DISABLED"), true);
  });

  test("disabled again after an approval", () => {
    assert.equal(canSubmitAppeal(appeal("APPROVED"), "DISABLED"), true);
  });

  test("not while one is waiting for review", () => {
    assert.equal(canSubmitAppeal(appeal("PENDING"), "DISABLED"), false);
  });

  test("not for a chatbot that is not disabled", () => {
    assert.equal(canSubmitAppeal(appeal("APPROVED"), "PAUSED"), false);
    assert.equal(canSubmitAppeal(null, "ACTIVE"), false);
  });
});
