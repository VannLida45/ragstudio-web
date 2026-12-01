// Which website a widget says it is embedded on. Run with: npm test
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { embedderOrigin } from "../embedder.ts";

const OURS = "https://app.ragstudio.example";

/** Stands in for a browser. `top` differs from `self` when the page is framed. */
function browser({ framed = true, ancestorOrigins, referrer = "", search = "" } = {}) {
  const self = { name: "self" };
  globalThis.window = {
    self,
    top: framed ? { name: "top" } : self,
    location: { origin: OURS, ancestorOrigins, search },
  };
  globalThis.document = { referrer };
}

describe("embedderOrigin", () => {
  it("reads the parent website from ancestorOrigins", () => {
    browser({ ancestorOrigins: ["https://shop.example.com"] });
    assert.equal(embedderOrigin(), "https://shop.example.com");
  });

  it("falls back to the referrer where there is no ancestorOrigins", () => {
    browser({ referrer: "https://shop.example.com/pricing?x=1" });
    assert.equal(embedderOrigin(), "https://shop.example.com");
  });

  it("is empty when the page is not framed", () => {
    browser({ framed: false, ancestorOrigins: ["https://shop.example.com"] });
    assert.equal(embedderOrigin(), "");
  });

  it("is empty when the page frames itself and asks for no preview domain", () => {
    browser({ ancestorOrigins: [OURS] });
    assert.equal(embedderOrigin(), "");
  });

  it("is empty when the browser says nothing, so no origin is claimed", () => {
    browser({ ancestorOrigins: undefined, referrer: "" });
    assert.equal(embedderOrigin(), "");
  });

  it("is empty when the referrer is not a URL", () => {
    browser({ referrer: "not a url" });
    assert.equal(embedderOrigin(), "");
  });
});

describe("the owner's preview on the Channels screen", () => {
  it("stands in for the allowed domain the preview asks for", () => {
    browser({ ancestorOrigins: [OURS], search: "?preview=shop.example.com" });
    assert.equal(embedderOrigin(), "https://shop.example.com");
  });

  it("accepts a full address as well as a bare domain", () => {
    browser({ ancestorOrigins: [OURS], search: "?preview=https://shop.example.com/x" });
    assert.equal(embedderOrigin(), "https://shop.example.com");
  });

  // The guard: only our own app may ask for a preview domain.
  it("ignores ?preview= on someone else's website", () => {
    browser({
      ancestorOrigins: ["https://evil.example"],
      search: "?preview=shop.example.com",
    });
    assert.equal(embedderOrigin(), "https://evil.example");
  });

  it("ignores ?preview= on a page opened on its own", () => {
    browser({ framed: false, search: "?preview=shop.example.com" });
    assert.equal(embedderOrigin(), "");
  });

  it("ignores a preview value that is not a domain", () => {
    browser({ ancestorOrigins: [OURS], search: "?preview=%20" });
    assert.equal(embedderOrigin(), "");
  });
});
