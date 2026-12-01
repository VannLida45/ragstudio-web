// Unit tests for the Overview number helpers. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { formatLatency, percentChange, timeInZone, utcDay, weeklyChange } from "../format.ts";

describe("percentChange", () => {
  test("up, down and one decimal", () => {
    assert.equal(percentChange(110, 100), 10);
    assert.equal(percentChange(90, 100), -10);
    assert.equal(percentChange(1064, 1000), 6.4);
  });

  test("nothing to compare with", () => {
    assert.equal(percentChange(5, 0), null);
  });
});

describe("weeklyChange", () => {
  test("the busiest channel this week, against last week", () => {
    const current = [
      { channel: "WIDGET", messages: 120 },
      { channel: "TELEGRAM", messages: 40 },
    ];
    const previous = [{ channel: "WIDGET", messages: 100 }];
    assert.deepEqual(weeklyChange(current, previous), { channel: "WIDGET", percent: 20 });
  });

  test("no message last week gives no percent", () => {
    assert.deepEqual(weeklyChange([{ channel: "TELEGRAM", messages: 3 }], []), {
      channel: "TELEGRAM",
      percent: null,
    });
  });

  test("no message this week", () => {
    assert.equal(weeklyChange([{ channel: "WIDGET", messages: 0 }], []), null);
  });
});

describe("utcDay", () => {
  test("UTC day, and days before it across a month", () => {
    const moment = new Date("2026-11-06T20:00:00Z");
    assert.equal(utcDay(moment), "2026-11-06");
    assert.equal(utcDay(moment, 6), "2026-10-31");
  });
});

describe("formatLatency", () => {
  test("ms under a second, seconds above", () => {
    assert.equal(formatLatency(820), "820 ms");
    assert.equal(formatLatency(1240), "1.2 s");
  });
});

describe("timeInZone", () => {
  test("a UTC hour in Phnom Penh (UTC+7)", () => {
    assert.equal(timeInZone("2026-11-16T07:00:00Z", "Asia/Phnom_Penh"), "14:00");
  });
});
