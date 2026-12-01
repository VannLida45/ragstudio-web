// Unit tests for the "Max context must hold Top K × Chunk size" rule. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { contextNeeded, contextTooSmall } from "../context-fit.ts";

describe("contextTooSmall", () => {
  test("5 × 500 = 2500 fits in 6000", () => {
    assert.equal(contextTooSmall({ topK: 5, chunkSize: 500, maxContextTokens: 6000 }), false);
  });

  test("exactly Top K × Chunk size fits", () => {
    assert.equal(contextTooSmall({ topK: 5, chunkSize: 500, maxContextTokens: 2500 }), false);
  });

  test("one token less does not fit", () => {
    assert.equal(contextTooSmall({ topK: 5, chunkSize: 500, maxContextTokens: 2499 }), true);
  });

  test("the largest values cannot fit the 20000 maximum", () => {
    assert.equal(contextNeeded({ topK: 20, chunkSize: 1500 }), 30000);
    assert.equal(contextTooSmall({ topK: 20, chunkSize: 1500, maxContextTokens: 20000 }), true);
  });
});
