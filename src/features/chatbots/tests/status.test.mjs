// Unit tests for the chatbot status rules. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  fallsBackToDraft,
  isLive,
  statusAfterLastDocument,
} from "../status.ts";

describe("statusAfterLastDocument", () => {
  test("the chatbot goes back to DRAFT", () => {
    assert.equal(statusAfterLastDocument("ACTIVE"), "DRAFT");
    assert.equal(statusAfterLastDocument("PAUSED"), "DRAFT");
    assert.equal(statusAfterLastDocument("PENDING"), "DRAFT");
  });

  test("a disabled chatbot stays disabled: only an admin can lift that", () => {
    assert.equal(statusAfterLastDocument("DISABLED"), "DISABLED");
  });
});

describe("fallsBackToDraft", () => {
  test("true only when the status would really change", () => {
    assert.equal(fallsBackToDraft("ACTIVE"), true);
    assert.equal(fallsBackToDraft("PENDING"), true);
    assert.equal(fallsBackToDraft("DRAFT"), false);
    assert.equal(fallsBackToDraft("DISABLED"), false);
  });
});

describe("isLive", () => {
  test("published chatbots have channels that can answer", () => {
    assert.equal(isLive("ACTIVE"), true);
    assert.equal(isLive("PAUSED"), true);
    assert.equal(isLive("PENDING"), false);
  });
});
