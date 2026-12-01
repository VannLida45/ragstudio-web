// Unit tests for reading citation markers in an answer. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { splitCitations } from "../citations.ts";

describe("splitCitations", () => {
  test("an answer with no marker is one piece of text", () => {
    assert.deepEqual(splitCitations("Refunds take 14 days."), [
      { text: "Refunds take 14 days." },
    ]);
  });

  test("splits the text around one marker", () => {
    assert.deepEqual(splitCitations("Refunds take 14 days [1]."), [
      { text: "Refunds take 14 days " },
      { citation: 1 },
      { text: "." },
    ]);
  });

  test("two markers in a row become two citations", () => {
    assert.deepEqual(splitCitations("Both agree [1][2]."), [
      { text: "Both agree " },
      { citation: 1 },
      { citation: 2 },
      { text: "." },
    ]);
  });

  test("one marker listing two sources becomes two citations", () => {
    assert.deepEqual(splitCitations("Both agree [1, 2]."), [
      { text: "Both agree " },
      { citation: 1 },
      { citation: 2 },
      { text: "." },
    ]);
  });

  test("keeps every source of a two-source answer, in order", () => {
    const parts = splitCitations("A [2] and B [1].");
    assert.deepEqual(
      parts.filter((part) => "citation" in part),
      [{ citation: 2 }, { citation: 1 }],
    );
  });

  test("a marker at the very start or end is not lost", () => {
    assert.deepEqual(splitCitations("[1] says so"), [
      { citation: 1 },
      { text: " says so" },
    ]);
    assert.deepEqual(splitCitations("says so [1]"), [
      { text: "says so " },
      { citation: 1 },
    ]);
  });

  test("a half written marker stays text while the answer streams", () => {
    assert.deepEqual(splitCitations("Refunds take 14 days [1"), [
      { text: "Refunds take 14 days [1" },
    ]);
  });

  test("brackets that are not markers stay text", () => {
    assert.deepEqual(splitCitations("See [the policy] and [a]."), [
      { text: "See [the policy] and [a]." },
    ]);
  });

  test("round brackets are citations when the answer has those sources", () => {
    // What the engine really writes: "… Southeast Asia (2) … southwest (2, 4)."
    assert.deepEqual(splitCitations("Asia (2) and south (2, 4).", [2, 4]), [
      { text: "Asia " },
      { citation: 2 },
      { text: " and south " },
      { citation: 2 },
      { citation: 4 },
      { text: "." },
    ]);
  });

  test("round brackets stay text when they point at no source", () => {
    assert.deepEqual(splitCitations("It costs (2) dollars.", [1]), [
      { text: "It costs (2) dollars." },
    ]);
    // Partly known is not enough: all or nothing, so prose is left alone.
    assert.deepEqual(splitCitations("See (2, 9).", [2]), [{ text: "See (2, 9)." }]);
  });

  test("square brackets are citations even with no sources to match", () => {
    assert.deepEqual(splitCitations("Asia [2]."), [
      { text: "Asia " },
      { citation: 2 },
      { text: "." },
    ]);
  });

  test("[0] is not a source", () => {
    assert.deepEqual(splitCitations("Nothing [0] here"), [
      { text: "Nothing [0] here" },
    ]);
  });

  test("an empty answer has no pieces", () => {
    assert.deepEqual(splitCitations(""), []);
  });
});
