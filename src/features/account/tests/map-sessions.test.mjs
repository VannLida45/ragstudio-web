// Unit tests for turning the Keycloak device list into session rows. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { formatLastActive, toAccountSessions } from "../map-sessions.ts";

const NOW = Date.UTC(2026, 10, 6, 12, 0, 0);
const secondsAgo = (s) => Math.floor(NOW / 1000) - s;

const DEVICES = [
  {
    id: "d1",
    os: "Windows",
    osVersion: "10",
    device: "Other",
    mobile: false,
    sessions: [
      { id: "old", ipAddress: "36.37.210.4", started: 0, lastAccess: secondsAgo(3 * 3600), browser: "Edge/131.0" },
    ],
  },
  {
    id: "d2",
    os: "Mac OS X",
    osVersion: "10.15",
    device: "Mac",
    mobile: false,
    sessions: [
      { id: "here", ipAddress: "103.197.104.12", started: 0, lastAccess: secondsAgo(5), browser: "Chrome/131.0.0", current: true },
    ],
  },
  {
    id: "d3",
    os: "iOS",
    osVersion: "18",
    device: "iPhone",
    mobile: true,
    sessions: [
      { id: "phone", ipAddress: "10.0.0.2", started: 0, lastAccess: secondsAgo(12 * 60), browser: "Mobile Safari/18" },
    ],
  },
];

describe("toAccountSessions", () => {
  const rows = toAccountSessions(DEVICES, NOW);

  test("puts this device first, then the most recent", () => {
    assert.deepEqual(rows.map((r) => r.id), ["here", "phone", "old"]);
  });

  test("shows the IP as the location", () => {
    assert.equal(rows[0].location, "103.197.104.12");
    assert.equal(rows[0].ip, "");
  });

  test("builds names and device kinds", () => {
    // No OS version: browsers no longer send the real one.
    assert.equal(rows[0].name, "Chrome on Mac OS X");
    assert.equal(rows[2].name, "Edge on Windows");
    assert.equal(rows[0].device, "Mac");
    assert.equal(rows[1].kind, "mobile");
    // Keycloak says "Other" for most computers.
    assert.equal(rows[2].device, "Computer");
  });

  test("marks only the current session", () => {
    assert.deepEqual(rows.map((r) => r.current), [true, false, false]);
    assert.equal(rows[0].lastActive, "Active now");
  });
});

describe("formatLastActive", () => {
  test("relative times", () => {
    assert.equal(formatLastActive(secondsAgo(20), false, NOW), "Just now");
    assert.equal(formatLastActive(secondsAgo(12 * 60), false, NOW), "12 min ago");
    assert.equal(formatLastActive(secondsAgo(3 * 3600), false, NOW), "3 h ago");
  });

  test("older than a day shows the date", () => {
    assert.match(formatLastActive(secondsAgo(3 * 86400), false, NOW), /Nov 3, 2026/);
  });
});
