// What becomes of a report, and whether the answer counts as reported.
// Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { reportOutcome, wasReported } from "../report-feedback.ts";

describe("reportOutcome", () => {
  test("no error code means the owner has it", () => {
    assert.equal(reportOutcome(), "SENT");
  });

  test("a second report on the same answer is not a failure", () => {
    // The API answers 409 REPORT_ALREADY_EXISTS, which is what a guest
    // pressing report twice gets. Captured from the live endpoint.
    assert.equal(reportOutcome("REPORT_ALREADY_EXISTS"), "ALREADY");
    assert.equal(wasReported("ALREADY"), true);
  });

  test("too many reports is a failure, not a send", () => {
    assert.equal(reportOutcome("RATE_LIMITED"), "RATE_LIMITED");
    assert.equal(wasReported("RATE_LIMITED"), false);
  });

  test("any other code is a failure, and the answer stays unreported", () => {
    for (const code of ["HTTP_500", "NETWORK_ERROR", "VALIDATION_FAILED"]) {
      assert.equal(reportOutcome(code), "FAILED", code);
      assert.equal(wasReported("FAILED"), false, code);
    }
  });
});
