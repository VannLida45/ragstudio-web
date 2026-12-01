// Unit tests for calendar days in a time zone. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { isTimeZone, zoneToday } from "../zone-day.ts";

describe("zoneToday", () => {
  test("Phnom Penh is already the next day at 20:00 UTC", () => {
    const now = new Date("2026-11-16T20:00:00Z");
    assert.equal(zoneToday(now, "Asia/Phnom_Penh").toISOString(), "2026-11-17T00:00:00.000Z");
    assert.equal(zoneToday(now, "UTC").toISOString(), "2026-11-16T00:00:00.000Z");
  });
});

describe("isTimeZone", () => {
  test("known names only", () => {
    assert.equal(isTimeZone("Asia/Phnom_Penh"), true);
    assert.equal(isTimeZone("Mars/Base"), false);
  });
});
