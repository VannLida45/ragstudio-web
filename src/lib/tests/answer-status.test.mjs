// Unit tests for the status line before an answer, the HIDDEN marker clean-up
// and unanswered sources. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  ANSWER_STATUS_LABELS,
  answerStatusText,
  readAnswerStatus,
} from "../answer-status.ts";
import { stripCitations } from "../citations.ts";
import { readAnswerSources } from "../answer-sources.ts";

describe("answer status", () => {
  test("reads a step and its source count", () => {
    assert.deepEqual(readAnswerStatus('{"step":"READING","sources":4}'), {
      step: "READING",
      sources: 4,
    });
    assert.equal(
      answerStatusText({ step: "READING", sources: 4 }, ANSWER_STATUS_LABELS),
      "Reading 4 sources…",
    );
    assert.equal(
      answerStatusText({ step: "READING", sources: 1 }, ANSWER_STATUS_LABELS),
      "Reading 1 source…",
    );
  });

  test("an unknown step or bad JSON is skipped", () => {
    assert.equal(readAnswerStatus('{"step":"DANCING"}'), null);
    assert.equal(readAnswerStatus("not json"), null);
  });

  test("before any event it shows the first step", () => {
    assert.equal(
      answerStatusText(null, ANSWER_STATUS_LABELS),
      "Understanding your question…",
    );
  });
});

describe("hidden sources", () => {
  test("strips markers that end a sentence or line", () => {
    assert.equal(
      stripCitations("Refunds take 14 days (1). Ask HR [2]\nDone (1, 3)"),
      "Refunds take 14 days. Ask HR\nDone",
    );
  });

  test("keeps ordinary numbers in brackets", () => {
    assert.equal(
      stripCitations("Option (2) is cheaper.\n(2) Bring your ID"),
      "Option (2) is cheaper.\n(2) Bring your ID",
    );
  });
});

describe("unanswered", () => {
  test("an unanswered done shows no sources", () => {
    const done = {
      unanswered: true,
      retrievedChunks: [{ markerNo: 1, documentName: "Policy.pdf" }],
    };
    assert.deepEqual(readAnswerSources(done), []);
  });
});
