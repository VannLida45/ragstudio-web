// Unit tests for the Answer quality tab data. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  askedWithin,
  buildAnswerQuality,
  toUnansweredEntries,
} from "../answer-quality.ts";

function page(items, totalItems = items.length) {
  return { items, page: 0, size: 100, totalItems };
}

function question(questionText, unansweredCount) {
  return { questionText, askCount: unansweredCount, unansweredCount, lastAskedAt: "" };
}

function report(reportId, createdAt, overrides = {}) {
  return {
    reportId,
    chatbotId: "bot-1",
    messageId: "m",
    type: "INACCURATE",
    status: "OPEN",
    channelType: "WIDGET",
    question: "Q",
    answer: "A",
    comment: null,
    createdAt,
    resolvedAt: null,
    ...overrides,
  };
}

function input(overrides = {}) {
  return { feedback: [], unanswered: [], reports: [], topCount: 5, ...overrides };
}

describe("buildAnswerQuality", () => {
  test("adds up helpful and not helpful for every chatbot and day", () => {
    const totals = (helpful, notHelpful) => ({
      from: "2026-11-05",
      to: "2026-11-05",
      totals: { helpful, notHelpful },
    });
    const { feedback } = buildAnswerQuality(
      input({
        feedback: [
          { points: [totals(3, 1), totals(2, 0)] },
          { points: [totals(5, 4)] },
        ],
      }),
    );
    assert.deepEqual(feedback, { helpful: 10, notHelpful: 5 });
  });

  test("top unanswered: joins chatbots, most often first, only topCount", () => {
    const { unanswered } = buildAnswerQuality(
      input({
        topCount: 2,
        unanswered: [
          page([question("Refunds?", 2), question("Hours?", 5)], 7),
          page([question("Refunds?", 4), question("Parking?", 1)], 3),
        ],
      }),
    );
    assert.equal(unanswered.total, 10);
    assert.deepEqual(unanswered.top, [
      { question: "Refunds?", count: 6 },
      { question: "Hours?", count: 5 },
    ]);
  });

  test("reports: newest first, with the screen's names", () => {
    const { reports } = buildAnswerQuality(
      input({
        reports: [
          page([report("old", "2026-10-01T09:00:00Z")]),
          page([
            report("new", "2026-11-05T09:00:00Z", {
              type: "UNHELPFUL",
              channelType: "PUBLIC_LINK",
              comment: "Too short",
            }),
          ]),
        ],
      }),
    );
    assert.deepEqual(
      reports.map((r) => r.id),
      ["new", "old"],
    );
    assert.deepEqual(reports[0], {
      id: "new",
      chatbotId: "bot-1",
      question: "Q",
      botAnswer: "A",
      comment: "Too short",
      reason: "UNHELPFUL",
      channel: "public-link",
      dateLabel: "Nov 5",
      status: "OPEN",
    });
    assert.equal(reports[1].comment, "");
  });

  test("a part that failed stays null, and the others still show", () => {
    const quality = buildAnswerQuality(
      input({ feedback: null, reports: null }),
    );
    assert.equal(quality.feedback, null);
    assert.equal(quality.reports, null);
    assert.deepEqual(quality.unanswered, { total: 0, top: [] });
  });
});

describe("toUnansweredEntries", () => {
  const asked = (questionText, unansweredCount, lastAskedAt) => ({
    questionText,
    askCount: unansweredCount,
    unansweredCount,
    lastAskedAt,
  });

  test("one row per chatbot and question, last asked first", () => {
    const rows = toUnansweredEntries([
      { chatbotId: "a", page: page([asked("Hours?", 3, "2026-10-01T08:00:00Z")]) },
      {
        chatbotId: "b",
        page: page([
          asked("Hours?", 1, "2026-11-05T08:00:00Z"),
          asked("Parking?", 2, "2026-10-20T08:00:00Z"),
        ]),
      },
    ]);

    assert.deepEqual(
      rows.map((r) => [r.chatbotId, r.question, r.times, r.dateLabel]),
      [
        ["b", "Hours?", 1, "Nov 5"],
        ["b", "Parking?", 2, "Oct 20"],
        ["a", "Hours?", 3, "Oct 1"],
      ],
    );
    assert.equal(rows[0].id, "b:Hours?");
  });

  test("channel and last bot reply are passed on, or null when missing", () => {
    const rows = toUnansweredEntries([
      {
        chatbotId: "a",
        page: page([
          {
            ...asked("Hours?", 1, "2026-11-05T08:00:00Z"),
            channel: "WIDGET",
            lastBotReply: "Sorry, I couldn't find that in my knowledge base.",
          },
          asked("Parking?", 1, "2026-11-04T08:00:00Z"),
        ]),
      },
    ]);

    assert.equal(rows[0].channel, "web-widget");
    assert.equal(
      rows[0].lastBotReply,
      "Sorry, I couldn't find that in my knowledge base.",
    );
    assert.equal(rows[1].channel, null);
    assert.equal(rows[1].lastBotReply, null);
  });
});

describe("askedWithin", () => {
  const now = new Date("2026-11-06T12:00:00Z");
  const entry = (lastAskedAt) => ({ lastAskedAt });

  test("inside and outside the range", () => {
    assert.equal(askedWithin(entry("2026-10-31T12:00:00Z"), 7, now), true);
    assert.equal(askedWithin(entry("2026-10-30T11:00:00Z"), 7, now), false);
  });
});
