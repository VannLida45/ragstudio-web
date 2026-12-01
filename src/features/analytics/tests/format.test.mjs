// Unit tests for the analytics number formats. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { formatStorage, timeAgo } from "../format.ts";

describe("formatStorage", () => {
  test("bytes, kilobytes, megabytes and gigabytes, in decimal units", () => {
    assert.equal(formatStorage(0), "0 B");
    assert.equal(formatStorage(300), "300 B");
    assert.equal(formatStorage(2_000), "2 KB");
    assert.equal(formatStorage(1_500), "1.5 KB");
    assert.equal(formatStorage(1_500_000), "1.5 MB");
    assert.equal(formatStorage(1_800_000_000), "1.8 GB");
  });

  test("the default 5 GB quota shows as 5 GB, not 4.7 GB", () => {
    assert.equal(formatStorage(5_000_000_000), "5 GB");
  });

  test("small rows and their total add up on screen", () => {
    // Before, each row showed "1 KB" and the total also showed "1 KB".
    assert.equal(formatStorage(400), "400 B");
    assert.equal(formatStorage(450), "450 B");
    assert.equal(formatStorage(400 + 450), "850 B");
  });
});

describe("timeAgo", () => {
  const NOW = new Date("2026-11-05T10:00:00Z").getTime();
  const before = (ms) => new Date(NOW - ms).toISOString();

  test("under a minute is null, then minutes, hours and days", () => {
    assert.equal(timeAgo(before(30_000), NOW), null);
    assert.equal(timeAgo(before(5 * 60_000), NOW), "5 min ago");
    assert.equal(timeAgo(before(2 * 3_600_000), NOW), "2 hr ago");
    assert.equal(timeAgo(before(24 * 3_600_000), NOW), "1 day ago");
    assert.equal(timeAgo(before(3 * 24 * 3_600_000), NOW), "3 days ago");
  });
});

describe("the quota cards' storage line", () => {
  // The card used to divide by a gigabyte and round to one decimal, so every
  // account under about 50 MB read as a flat "0" while the table beside it
  // showed the real size.
  test("a few megabytes is not shown as nothing", () => {
    const used = 1_400_000;
    assert.equal(formatStorage(used), "1.4 MB");
    assert.notEqual(formatStorage(used), "0");
  });

  test("the quota keeps its own unit", () => {
    assert.equal(formatStorage(5_000_000_000), "5 GB");
  });

  test("free space is the difference, in its own unit", () => {
    const free = 5_000_000_000 - 1_400_000;
    assert.equal(formatStorage(free), "5 GB");
  });
});
