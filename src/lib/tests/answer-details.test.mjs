// Unit tests for the "…" under a reply: what the done event says about the answer. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  estimateTokens,
  formatSeconds,
  readAnswerDetails,
} from "../answer-details.ts";

describe("readAnswerDetails", () => {
  test("reads the Playground done event", () => {
    const done = {
      sessionId: "s1",
      model: "google/gemma-4-31b-it",
      promptTokens: 1820,
      completionTokens: 140,
      timings: { firstTokenMs: 820, totalMs: 2400, retrievalMs: 410 },
    };
    assert.deepEqual(readAnswerDetails(done), {
      firstTokenMs: 820,
      totalMs: 2400,
      retrievalMs: 410,
      model: "google/gemma-4-31b-it",
      promptTokens: 1820,
      completionTokens: 140,
    });
  });

  test("a guest done event has only the timings", () => {
    const details = readAnswerDetails({
      messageId: "m1",
      timings: { firstTokenMs: 900, totalMs: 1500 },
    });
    assert.equal(details.totalMs, 1500);
    assert.equal(details.model, undefined);
  });

  test("an older service without timings shows nothing", () => {
    assert.equal(readAnswerDetails({ messageId: "m1", citations: [] }), null);
    assert.equal(readAnswerDetails(null), null);
    assert.equal(readAnswerDetails("not json"), null);
  });

  test("a step that did not run is left out", () => {
    const details = readAnswerDetails({
      timings: { firstTokenMs: null, totalMs: 1200, retrievalMs: -1 },
    });
    assert.equal(details.firstTokenMs, undefined);
    assert.equal(details.retrievalMs, undefined);
    assert.equal(details.totalMs, 1200);
  });

  test("seconds have one decimal", () => {
    assert.equal(formatSeconds(2400), "2.4 s");
    assert.equal(formatSeconds(350), "0.3 s");
  });
});

describe("estimateTokens", () => {
  test("about 4 Latin characters a token, at least 1", () => {
    assert.equal(estimateTokens("What is RAG Studio?"), 5);
    assert.equal(estimateTokens("Hi"), 1);
    assert.equal(estimateTokens("   "), 0);
  });

  test("other scripts count about 2 characters a token", () => {
    assert.equal(estimateTokens("សួស្តី"), 3);
  });
});
