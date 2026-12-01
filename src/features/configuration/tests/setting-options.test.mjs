// Unit tests for the Advanced settings ranges. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { ADVANCED_DEFAULTS, ADVANCED_RANGES } from "../../../constants/chatbot.ts";
import { contextTooSmall } from "../context-fit.ts";

describe("setting ranges", () => {
  test("min and max are powers of two (overlap starts at 0)", () => {
    const powerOfTwo = (n) => n > 0 && (n & (n - 1)) === 0;
    for (const key of ["maxResponseTokens", "maxContextTokens", "chunkSize"]) {
      assert.ok(powerOfTwo(ADVANCED_RANGES[key].min), `${key} min`);
      assert.ok(powerOfTwo(ADVANCED_RANGES[key].max), `${key} max`);
    }
    assert.equal(ADVANCED_RANGES.chunkOverlap.min, 0);
    assert.ok(powerOfTwo(ADVANCED_RANGES.chunkOverlap.max));
  });

  test("any whole number in range is allowed (step 1)", () => {
    for (const key of ["maxResponseTokens", "maxContextTokens", "chunkSize", "chunkOverlap"]) {
      assert.equal(ADVANCED_RANGES[key].step, 1, key);
    }
  });

  test("every default is inside its range", () => {
    for (const [key, { min, max }] of Object.entries(ADVANCED_RANGES)) {
      assert.ok(ADVANCED_DEFAULTS[key] >= min && ADVANCED_DEFAULTS[key] <= max, key);
    }
  });

  test("the defaults hold Top K passages (5 x 512 = 2560 <= 4096)", () => {
    assert.equal(contextTooSmall(ADVANCED_DEFAULTS), false);
  });
});
