// Ids for messages in one open page. Run with: npm test
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { localId } from "../local-id.ts";

/** globalThis.crypto is getter-only in Node, so it is replaced, not assigned. */
function withCrypto(value) {
  Object.defineProperty(globalThis, "crypto", {
    value,
    configurable: true,
    writable: true,
  });
}

describe("localId", () => {
  it("uses crypto.randomUUID where the browser has it", () => {
    withCrypto({ randomUUID: () => "from-crypto" });
    assert.equal(localId(), "from-crypto");
  });

  it("still returns an id where randomUUID is missing", () => {
    // A widget embedded on an http:// website: not a secure context, so the
    // browser hides randomUUID. Asking a question must still work.
    withCrypto({});
    const id = localId();
    assert.equal(typeof id, "string");
    assert.ok(id.length > 0);
  });

  it("gives a different id every time, so React keys do not clash", () => {
    withCrypto({});
    const ids = new Set(Array.from({ length: 50 }, () => localId()));
    assert.equal(ids.size, 50);
  });
});
