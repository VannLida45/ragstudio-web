// Unit tests for the audit log's time zone days and text helpers. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { addDays, dayInZone, startOfDayInZone, utcOffsetLabel } from "../dates.ts";
import { detailLabel, detailRows, detailValue, formatDateTimeInZone } from "../format.ts";

describe("dayInZone", () => {
  test("the same moment is a different day in another time zone", () => {
    const moment = new Date("2026-10-13T20:00:00Z");
    assert.equal(dayInZone(moment, "UTC"), "2026-10-13");
    assert.equal(dayInZone(moment, "Asia/Phnom_Penh"), "2026-10-14");
    assert.equal(dayInZone(moment, "America/New_York"), "2026-10-13");
  });
});

describe("startOfDayInZone", () => {
  test("midnight in Phnom Penh is 17:00 UTC the day before", () => {
    assert.equal(startOfDayInZone("2026-10-13", "Asia/Phnom_Penh"), "2026-10-12T17:00:00.000Z");
  });

  test("Seoul and UTC", () => {
    assert.equal(startOfDayInZone("2026-10-13", "Asia/Seoul"), "2026-10-12T15:00:00.000Z");
    assert.equal(startOfDayInZone("2026-10-13", "UTC"), "2026-10-13T00:00:00.000Z");
  });

  test("daylight saving days use the offset of that midnight", () => {
    // New York: summer time ends on 1 Nov 2026, so midnight is still UTC-4.
    assert.equal(startOfDayInZone("2026-11-01", "America/New_York"), "2026-11-01T04:00:00.000Z");
    assert.equal(startOfDayInZone("2026-11-02", "America/New_York"), "2026-11-02T05:00:00.000Z");
  });
});

describe("addDays", () => {
  test("crosses months and years", () => {
    assert.equal(addDays("2026-10-01", -1), "2026-09-30");
    assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  });
});

describe("utcOffsetLabel", () => {
  test("whole and half hours", () => {
    const moment = new Date("2026-10-13T00:00:00Z");
    assert.equal(utcOffsetLabel(moment, "Asia/Phnom_Penh"), "UTC+7");
    assert.equal(utcOffsetLabel(moment, "Asia/Kolkata"), "UTC+5:30");
    assert.equal(utcOffsetLabel(moment, "UTC"), "UTC");
    assert.equal(utcOffsetLabel(moment, "America/New_York"), "UTC-4");
  });
});

describe("formatDateTimeInZone", () => {
  test("shows the time in the given time zone", () => {
    assert.equal(formatDateTimeInZone("2026-10-13T02:42:00Z", "Asia/Phnom_Penh"), "13 Oct 2026 · 09:42");
    assert.equal(formatDateTimeInZone("2026-10-13T20:05:00Z", "Asia/Phnom_Penh"), "14 Oct 2026 · 03:05");
    assert.equal(formatDateTimeInZone("2026-10-13T00:00:00Z", "UTC"), "13 Oct 2026 · 00:00");
  });
});

describe("detailLabel", () => {
  test("camelCase and snake_case keys become plain words", () => {
    assert.equal(detailLabel("previousStatus"), "Previous status");
    assert.equal(detailLabel("new_quota"), "New quota");
    assert.equal(detailLabel("storageQuotaMB"), "Storage quota mb");
    assert.equal(detailLabel("status"), "Status");
  });
});

describe("detailValue", () => {
  test("plain values, empty values and nested values", () => {
    assert.equal(detailValue("ACTIVE"), "ACTIVE");
    assert.equal(detailValue(5), "5");
    assert.equal(detailValue(false), "false");
    assert.equal(detailValue(null), "—");
    assert.equal(detailValue({ chatbots: 5, storageGb: 10 }), '{"chatbots":5,"storageGb":10}');
    assert.equal(detailValue(["WEB", "TELEGRAM"]), '["WEB","TELEGRAM"]');
  });
});

describe("detailRows", () => {
  test("a from/to pair becomes one row per field, bytes as GB", () => {
    assert.deepEqual(
      detailRows({
        from: { maxBots: 30, maxStorageBytes: 5368709120 },
        to: { maxBots: 111, maxStorageBytes: 55500000000 },
      }),
      [
        { label: "Max bots", value: "30 → 111" },
        { label: "Max storage", value: "5.4 GB → 55.5 GB" },
      ],
    );
  });

  test("plain values stay, other objects open one level", () => {
    assert.deepEqual(detailRows({ status: "ACTIVE", quota: { maxBots: 5 } }), [
      { label: "Status", value: "ACTIVE" },
      { label: "Quota · Max bots", value: "5" },
    ]);
    assert.deepEqual(detailRows(null), []);
  });
});
