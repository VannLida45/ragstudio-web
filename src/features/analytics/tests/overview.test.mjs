// Unit tests for the Overview tab numbers. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  buildOverview,
  changePercent,
  overviewRanges,
  splitRange,
} from "../overview.ts";

const TODAY = new Date("2026-11-05T10:00:00Z");
// messageWeeks 2 = 14 days, the same as the chart, so the tests below stay short.
const PERIODS = { days: 14, weeks: 8, months: 6, messageWeeks: 2 };
const NAMES = {
  "public-link": "Public link",
  "web-widget": "Web widget",
  telegram: "Telegram",
  playground: "Playground",
};

function point(from, messages, unanswered = 0, sessions = 0, guests = 0) {
  return { from, to: from, totals: { messages, unanswered, sessions, guests } };
}

function input(overrides = {}) {
  return {
    today: TODAY,
    periods: PERIODS,
    channelNames: NAMES,
    daily: [],
    weekly: [],
    monthly: [],
    channels: [],
    sessionTotals: null,
    allTime: null,
    documents: 0,
    storage: null,
    summaries: null,
    ...overrides,
  };
}

describe("overviewRanges", () => {
  test("asks for twice the days, and whole months", () => {
    const ranges = overviewRanges(TODAY, PERIODS);
    assert.deepEqual(ranges.daily, { from: "2026-10-09", to: "2026-11-05" });
    assert.deepEqual(ranges.channels, { from: "2026-10-23", to: "2026-11-05" });
    assert.deepEqual(ranges.weekly, { from: "2026-09-11", to: "2026-11-05" });
    assert.deepEqual(ranges.monthly, { from: "2026-06-01", to: "2026-11-05" });
  });

  test("12 message weeks ask for 24 weeks of days", () => {
    const ranges = overviewRanges(TODAY, { ...PERIODS, messageWeeks: 12 });
    assert.deepEqual(ranges.daily, { from: "2026-05-22", to: "2026-11-05" });
  });
});

describe("buildOverview with 12 message weeks", () => {
  test("the card counts 12 weeks, the chart still shows 14 days", () => {
    const overview = buildOverview(
      input({
        periods: { ...PERIODS, messageWeeks: 12 },
        daily: [
          {
            points: [
              point("2026-06-01", 50), // previous 12 weeks
              point("2026-08-14", 30, 3), // first day of the current 12 weeks
              point("2026-10-01", 40, 2), // current, but older than the chart
              point("2026-11-05", 30, 1), // today
            ],
          },
        ],
      }),
    );

    assert.equal(overview.messages.total, 100);
    assert.equal(overview.messages.unanswered, 6);
    assert.equal(overview.messages.changePercent, 100);
    assert.equal(overview.trend.daily.length, 14);
    assert.equal(overview.trend.daily[13].messages, 30);
    assert.equal(
      overview.trend.daily.reduce((sum, p) => sum + p.messages, 0),
      30,
    );
  });
});

describe("splitRange", () => {
  test("six months become pieces of 30 days or less, with no gaps", () => {
    const pieces = splitRange({ from: "2026-06-01", to: "2026-11-06" }, 30);
    assert.equal(pieces.length, 6);
    assert.deepEqual(pieces[0], { from: "2026-06-01", to: "2026-06-30" });
    assert.deepEqual(pieces[1], { from: "2026-07-01", to: "2026-07-30" });
    assert.deepEqual(pieces[5], { from: "2026-10-29", to: "2026-11-06" });
  });

  test("a short range stays one piece", () => {
    assert.deepEqual(splitRange({ from: "2026-11-01", to: "2026-11-06" }, 30), [
      { from: "2026-11-01", to: "2026-11-06" },
    ]);
  });
});

describe("changePercent", () => {
  test("up, down and nothing to compare with", () => {
    assert.equal(changePercent(110, 100), 10);
    assert.equal(changePercent(75, 100), -25);
    assert.equal(changePercent(50, 0), null);
  });
});

describe("buildOverview", () => {
  test("adds up chatbots and splits the current and previous days", () => {
    const overview = buildOverview(
      input({
        daily: [
          // Older half: only used for the % change
          { points: [point("2026-10-09", 100)] },
          {
            points: [
              point("2026-11-05", 60, 5, 10, 4),
              point("2026-10-23", 40, 1, 2, 1),
            ],
          },
          { points: [point("2026-11-05", 20, 2, 3, 2)] },
        ],
      }),
    );

    assert.equal(overview.messages.total, 120);
    assert.equal(overview.messages.unanswered, 8);
    assert.equal(overview.messages.answered, 112);
    assert.equal(overview.messages.changePercent, 20);
  });

  test("chat sessions come from the overview totals, added up per chatbot", () => {
    const totals = (sessions, guests) => ({
      period: "MONTH",
      from: "2026-11-01",
      to: "2026-11-30",
      totals: { sessions, guests },
    });
    const overview = buildOverview(
      input({
        // Daily sessions are only used for the chart, not for the card
        daily: [{ points: [point("2026-11-05", 1, 0, 99, 99)] }],
        sessionTotals: [totals(10, 4), totals(5, 3)],
        // Every piece since each chatbot was created, older than the 6-month chart
        allTime: [
          { points: [point("2025-01-01", 0, 0, 100)] },
          { points: [point("2026-10-01", 0, 0, 20), point("2026-11-01", 0, 0, 15)] },
        ],
        active: { activeSessions: 6, windowMinutes: 5, asOf: "2026-11-05T10:00:00Z" },
      }),
    );

    // Guests: this month from overview. Total: every session since creation.
    assert.deepEqual(overview.sessions, { activeNow: 6, guests: 7, total: 135 });
    assert.equal(overview.trend.daily[13].sessions, 99);
  });

  test("when the all-time and active numbers fail, only those boxes are null", () => {
    const overview = buildOverview(
      input({
        allTime: null,
        active: null,
        sessionTotals: [
          { totals: { sessions: 3, guests: 2 } },
        ],
      }),
    );
    assert.deepEqual(overview.sessions, { activeNow: null, guests: 2, total: null });
  });

  test("when the overview totals fail, only the sessions card is null", () => {
    const overview = buildOverview(
      input({ daily: [{ points: [point("2026-11-05", 1)] }] }),
    );
    assert.equal(overview.sessions, null);
    assert.equal(overview.messages.total, 1);
  });

  test("the daily chart has every day, with zero for missing ones", () => {
    const { daily } = buildOverview(
      input({ daily: [{ points: [point("2026-11-05", 7, 0, 3)] }] }),
    ).trend;

    assert.equal(daily.length, 14);
    assert.deepEqual(daily[0], { label: "Oct 23", messages: 0, sessions: 0 });
    assert.deepEqual(daily[13], { label: "Nov 5", messages: 7, sessions: 3 });
  });

  test("weekly and monthly keep only the latest points, oldest first", () => {
    const { monthly } = buildOverview(
      input({
        periods: { ...PERIODS, months: 2 },
        monthly: [
          {
            points: [
              point("2026-11-01", 3),
              point("2026-09-01", 1),
              point("2026-10-01", 2),
            ],
          },
          { points: [point("2026-11-01", 4)] },
        ],
      }),
    ).trend;

    assert.deepEqual(
      monthly.map((m) => [m.label, m.messages]),
      [
        ["Oct", 2],
        ["Nov", 7],
      ],
    );
  });

  test("two parts of one month are joined into one point", () => {
    // What the API sends back for the pieces 2026-09-29..10-28 and 10-29..11-06
    const { monthly } = buildOverview(
      input({
        monthly: [
          { points: [point("2026-09-29", 1), point("2026-10-01", 4)] },
          { points: [point("2026-10-29", 2), point("2026-11-01", 5)] },
        ],
      }),
    ).trend;

    assert.deepEqual(
      monthly.map((m) => [m.label, m.messages]),
      [
        ["Sep", 1],
        ["Oct", 6],
        ["Nov", 5],
      ],
    );
  });

  const summary = (documentCount, readyCount, indexSize = 0) => ({
    documentCount,
    readyCount,
    indexSize,
  });

  test("index size adds up every chatbot", () => {
    const overview = buildOverview(
      input({
        summaries: [summary(1, 1, 1024), summary(1, 1, 2048), summary(0, 0, 0)],
      }),
    );
    assert.equal(overview.knowledgeBase.indexSizeBytes, 3072);
  });

  test("indexed only when every document of every chatbot is ready", () => {
    const indexed = (summaries) =>
      buildOverview(input({ summaries })).knowledgeBase.allIndexed;

    assert.equal(indexed([summary(3, 3), summary(0, 0)]), true);
    assert.equal(indexed([summary(3, 3), summary(2, 1)]), false);
    // No documents at all, or the summary failed to load
    assert.equal(indexed([summary(0, 0)]), false);
    assert.equal(indexed(null), false);
  });

  test("updatedAt is the time the numbers were built", () => {
    assert.equal(buildOverview(input()).updatedAt, TODAY.toISOString());
  });

  test("a part that failed stays null, and the others still show", () => {
    const overview = buildOverview(
      input({
        weekly: null,
        channels: null,
        documents: 3,
        daily: [{ points: [point("2026-11-05", 7)] }],
      }),
    );

    assert.equal(overview.trend.weekly, null);
    assert.equal(overview.channels, null);
    assert.equal(overview.knowledgeBase.storage, null);
    assert.equal(overview.knowledgeBase.documents, 3);
    assert.equal(overview.knowledgeBase.indexSizeBytes, null);
    assert.equal(overview.messages.total, 7);
    assert.equal(overview.trend.daily.length, 14);
    assert.deepEqual(overview.trend.monthly, []);
  });

  test("when the daily numbers fail, the parts that use them are null", () => {
    const overview = buildOverview(input({ daily: null }));

    assert.equal(overview.messages, null);
    assert.equal(overview.trend.daily, null);
  });

  test("always lists all four channels", () => {
    const { channels } = buildOverview(
      input({
        channels: [
          {
            channels: [
              { channel: "WIDGET", totals: { messages: 5, sessions: 2 } },
            ],
          },
          {
            channels: [
              { channel: "WIDGET", totals: { messages: 1, sessions: 1 } },
            ],
          },
        ],
      }),
    );

    assert.deepEqual(
      channels.map((c) => c.key),
      ["public-link", "web-widget", "telegram", "playground"],
    );
    assert.deepEqual(channels[1], {
      key: "web-widget",
      name: "Web widget",
      messages: 6,
      sessions: 3,
    });
    assert.equal(channels[0].messages, 0);
  });
});

describe("buildLanguages", () => {
  test("adds up every chatbot, always Khmer, English, Korean", async () => {
    const { buildLanguages } = await import("../overview.ts");
    const one = { from: "2026-11-01", to: "2026-11-14", totalMessages: 5, languages: [
      { language: "km", messages: 3, percent: 60 },
      { language: "en", messages: 2, percent: 40 },
      { language: "ko", messages: 0, percent: 0 },
    ] };
    const two = { from: "2026-11-01", to: "2026-11-14", totalMessages: 4, languages: [
      { language: "ko", messages: 4, percent: 100 },
    ] };
    assert.deepEqual(buildLanguages([one, two]), [
      { key: "km", messages: 3 },
      { key: "en", messages: 2 },
      { key: "ko", messages: 4 },
    ]);
  });

  test("no chatbots or no messages: every language at 0", async () => {
    const { buildLanguages } = await import("../overview.ts");
    assert.deepEqual(
      buildLanguages([]).map((l) => l.messages),
      [0, 0, 0],
    );
  });
});
