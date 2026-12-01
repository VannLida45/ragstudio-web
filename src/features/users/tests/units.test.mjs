// Unit tests for the admin Users units and dates. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  bytesToGb,
  formatBytes,
  formatDateTimeInZone,
  formatDayInZone,
  formatLastLogin,
  gbToBytes,
  monthToDate,
} from "../units.ts";

describe("storage units", () => {
  test("decimal GB both ways", () => {
    assert.equal(bytesToGb(5_000_000_000), 5);
    assert.equal(gbToBytes(2.5), 2_500_000_000);
  });

  test("formatBytes picks the unit from the size", () => {
    assert.equal(formatBytes(0), "0 GB");
    assert.equal(formatBytes(512), "512 B");
    assert.equal(formatBytes(45_000), "45 KB");
    assert.equal(formatBytes(2_340_000), "2.3 MB");
    assert.equal(formatBytes(1_900_000_000), "1.9 GB");
  });
});

describe("monthToDate", () => {
  test("the 1st of the UTC month to today", () => {
    assert.deepEqual(monthToDate(new Date("2026-11-06T20:00:00Z")), {
      from: "2026-11-01",
      to: "2026-11-06",
    });
  });
});

describe("formatLastLogin", () => {
  const now = new Date("2026-11-06T05:00:00Z"); // 12:00 in Phnom Penh
  const zone = "Asia/Phnom_Penh";

  test("never, today, yesterday and an older day", () => {
    assert.equal(formatLastLogin(null, zone, now), "Never");
    assert.equal(formatLastLogin("2026-11-06T02:12:00Z", zone, now), "Today 09:12");
    assert.equal(formatLastLogin("2026-11-05T02:12:00Z", zone, now), "Yesterday");
    assert.equal(formatLastLogin("2026-10-08T02:12:00Z", zone, now), "08 Oct 2026");
  });

  test("the day follows the time zone, not UTC", () => {
    // 18:00 UTC on 5 Nov is 01:00 on 6 Nov in Phnom Penh.
    assert.equal(formatLastLogin("2026-11-05T18:00:00Z", zone, now), "Today 01:00");
  });
});

describe("formatDayInZone and formatDateTimeInZone", () => {
  test("in the given time zone", () => {
    assert.equal(formatDayInZone("2026-03-11T20:00:00Z", "Asia/Phnom_Penh"), "12 Mar 2026");
    assert.equal(formatDateTimeInZone("2026-03-11T20:05:00Z", "Asia/Phnom_Penh"), "12 Mar 2026 · 03:05");
  });
});
