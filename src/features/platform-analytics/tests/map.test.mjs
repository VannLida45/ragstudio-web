// Unit tests for the Platform analytics mapping. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  pointLabel,
  rangeDays,
  toChatbotGroups,
  toModelTokens,
  toTopUsers,
  toTrendPoints,
} from "../map.ts";

const now = new Date("2026-11-06T20:00:00Z");

describe("rangeDays", () => {
  test("daily: last 14 UTC days and the 14 before", () => {
    assert.deepEqual(rangeDays("daily", now), {
      granularity: "DAY",
      current: { from: "2026-10-24", to: "2026-11-06" },
      previous: { from: "2026-10-10", to: "2026-10-23" },
    });
  });

  test("weekly: last 56 days and the 56 before", () => {
    const { granularity, current, previous } = rangeDays("weekly", now);
    assert.equal(granularity, "WEEK");
    assert.deepEqual(current, { from: "2026-09-12", to: "2026-11-06" });
    assert.deepEqual(previous, { from: "2026-07-18", to: "2026-09-11" });
  });

  test("monthly: this month and the 5 before, then the 6 before that", () => {
    assert.deepEqual(rangeDays("monthly", now), {
      granularity: "MONTH",
      current: { from: "2026-06-01", to: "2026-11-06" },
      previous: { from: "2025-12-01", to: "2026-05-31" },
    });
  });
});

describe("pointLabel", () => {
  test("day and month labels", () => {
    assert.equal(pointLabel("2026-10-06", "daily"), "Oct 6");
    assert.equal(pointLabel("2026-10-01", "monthly"), "Oct");
  });
});

const point = (from, extra = {}) => ({
  from,
  to: from,
  newUsers: 3,
  activeUsers: 10,
  chatbots: 5,
  chatbotsCreated: 2,
  publishedChatbots: 2,
  messages: 7,
  storageUsedBytes: 2_340_000_000,
  tokens: 100,
  messagesByChannel: { WIDGET: 4, TELEGRAM: 3 },
  ...extra,
});

describe("toTrendPoints", () => {
  test("channels, storage in GB and the period before lined up from the end", () => {
    const [first, second] = toTrendPoints(
      [point("2026-11-05"), point("2026-11-06", { activeUsers: 12 })],
      [point("2026-11-02", { activeUsers: 1 }), point("2026-11-03", { activeUsers: 8 }), point("2026-11-04", { activeUsers: 9 })],
      "daily",
    );
    assert.equal(first.label, "Nov 5");
    assert.equal(first["web-widget"], 4);
    assert.equal(first["public-link"], 0);
    assert.equal(first.storageBytes, 2_340_000_000);
    assert.equal(first.activeUsersPrevious, 8);
    assert.equal(second.activeUsersPrevious, 9);
    assert.equal(first.chatbotsCreated, 2);
  });

  test("no period before gives null", () => {
    const [only] = toTrendPoints([point("2026-11-06", { messagesByChannel: null })], null, "daily");
    assert.equal(only.activeUsersPrevious, null);
    assert.equal(only.playground, 0);
  });
});

describe("toChatbotGroups", () => {
  test("one group per chatbot status, missing ones count 0", () => {
    const groups = toChatbotGroups({ ACTIVE: 4, DRAFT: 2 });
    assert.deepEqual(groups.map((g) => [g.key, g.count]), [
      ["ACTIVE", 4],
      ["PAUSED", 0],
      ["PENDING", 0],
      ["DRAFT", 2],
      ["DISABLED", 0],
    ]);
  });
});

describe("toModelTokens", () => {
  test("sums points, drops empty models, most first, keeps unknown ids", () => {
    const usage = {
      from: "",
      to: "",
      models: [
        { modelId: "a", points: [{ tokens: 5 }, { tokens: 5 }] },
        { modelId: "b", points: [{ tokens: 30 }] },
        { modelId: "c", points: [{ tokens: 0 }] },
      ],
    };
    assert.deepEqual(toModelTokens(usage, new Map([["b", "Qwen"]])), [
      { id: "b", name: "Qwen", tokens: 30 },
      { id: "a", name: "a", tokens: 10 },
    ]);
  });
});

describe("toTopUsers", () => {
  const top = {
    from: "",
    to: "",
    users: [{ userId: "u1", tokens: 90, inputTokens: 60, outputTokens: 30, messages: 4 }],
  };

  test("joins names and chatbot counts", () => {
    const [user] = toTopUsers(top, [
      { userId: "u1", email: "a@b.c", fullName: null, quota: { botCount: 2 } },
    ]);
    assert.deepEqual(user, {
      id: "u1",
      name: "a@b.c",
      email: "a@b.c",
      chatbots: 2,
      messages: 4,
      tokens: 90,
      inputTokens: 60,
      outputTokens: 30,
    });
  });

  test("names not loaded", () => {
    const [user] = toTopUsers(top, null);
    assert.equal(user.name, null);
    assert.equal(user.chatbots, null);
  });
});

describe("formatStorage", () => {
  test("picks KB, MB or GB from the value, 0 stays 0", async () => {
    const { formatStorage, storageUnit } = await import("../chart-theme.ts");
    assert.equal(formatStorage(0), "0");
    assert.equal(formatStorage(45_000), "45 KB");
    assert.equal(formatStorage(2_340_000), "2.3 MB");
    assert.equal(formatStorage(2_340_000_000), "2.3 GB");
    // The axis keeps the unit of the largest point.
    assert.equal(formatStorage(500_000, storageUnit(2_340_000)), "0.5 MB");
  });
});
