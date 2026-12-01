// Unit tests for the Overview tab's numbers. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  isoDaysBefore,
  messageRange,
  unansweredPercent,
} from "../overview.ts";

/** Daily points, oldest first, one message count each. */
function points(counts) {
  return counts.map((messages, index) => ({
    label: `Day ${index}`,
    dateLabel: `Day ${index}, 2026`,
    messages,
  }));
}

describe("isoDaysBefore", () => {
  test("counts back over a month end", () => {
    assert.equal(isoDaysBefore(new Date("2026-11-05T10:00:00Z"), 6), "2026-10-30");
  });
});

describe("messageRange", () => {
  test("totals, averages and the peak of the last days only", () => {
    // 10 days: the last 3 are 10, 30, 20.
    const range = messageRange(points([1, 1, 1, 1, 1, 1, 1, 10, 30, 20]), 3);

    assert.equal(range.total, 60);
    assert.equal(range.averagePerDay, 20);
    assert.equal(range.peak, 30);
    assert.equal(range.peakLabel, "Day 8");
    assert.equal(range.today, 20);
    assert.equal(range.points.length, 3);
  });

  test("the change is against the range before it", () => {
    // Before: 10 + 10 = 20. Now: 15 + 15 = 30. Half as much again.
    assert.equal(messageRange(points([10, 10, 15, 15]), 2).deltaPercent, 50);
  });

  test("nothing before means no change to report", () => {
    assert.equal(messageRange(points([5, 5]), 2).deltaPercent, 0);
  });

  test("a chatbot with no history is all zeros", () => {
    const range = messageRange([], 7);
    assert.equal(range.total, 0);
    assert.equal(range.averagePerDay, 0);
    assert.equal(range.peak, 0);
    assert.equal(range.today, 0);
  });
});

describe("unansweredPercent", () => {
  test("one decimal, and zero when nothing was asked", () => {
    assert.equal(unansweredPercent({ messages: 1000, unanswered: 4 }), 0.4);
    assert.equal(unansweredPercent({ messages: 0, unanswered: 0 }), 0);
  });
});
