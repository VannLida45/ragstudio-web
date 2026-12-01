// Unit tests for the web import link check. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { checkLink, checkLinks, failedLinks } from "../import-links.ts";

describe("checkLink", () => {
  test("accepts a full web address", () => {
    assert.equal(checkLink("https://help.acme.com/refunds").problem, null);
    assert.equal(checkLink("http://help.acme.com/shipping").problem, null);
  });

  test("trims the line first", () => {
    assert.deepEqual(checkLink("  https://help.acme.com/a  "), {
      url: "https://help.acme.com/a",
      problem: null,
    });
  });

  test("rejects anything that is not a full address", () => {
    for (const raw of [
      "help acme billing",
      "help.acme.com/refunds",
      "ftp://help.acme.com/a",
      "https://localhost/a",
      "",
    ]) {
      assert.equal(checkLink(raw).problem, "INVALID_URL", raw);
    }
  });

  test("a real address passes: whether the page can be read is the scrape's answer", () => {
    assert.equal(checkLink("https://help.acme.com/refunds").problem, null);
  });
});

describe("checkLinks", () => {
  test("keeps the order and reports only the broken ones", () => {
    const checks = checkLinks([
      "https://help.acme.com/refunds",
      "help acme billing",
      "https://help.acme.com/pricing",
    ]);
    assert.equal(checks.length, 3);
    assert.deepEqual(
      failedLinks(checks).map((check) => check.problem),
      ["INVALID_URL"],
    );
  });
});
