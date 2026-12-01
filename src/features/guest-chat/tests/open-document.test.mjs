// The whole chain a guest answer goes through, from the raw `done` event to
// whether the sources panel draws an "Open" control. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { readAnswerSources } from "../../../lib/answer-sources.ts";
import { canOpenSources, sourceVisibilityOf, visibilityOf } from "../sources.ts";

/** The `done` event of a chatbot that shares names only. Captured live. */
const nameOnly = {
  messageId: "d2a4d196-8c9b-4951-b30c-930bac679426",
  sessionId: "cada368f-6846-47ef-98ae-ab01e0879f5b",
  unanswered: false,
  citations: [
    {
      markerNo: 1,
      documentName: "Korea Software HRD Center | www.kshrd.com.kh",
      locationLabel: "What Our Alumni Say, https://www.kshrd.com.kh/",
      url: "http://172.31.15.134:9000/ragstudio-documents/a/b/page.txt?X-Amz-Expires=300",
    },
    {
      markerNo: 4,
      documentName: "Korea Software HRD Center | www.kshrd.com.kh",
      locationLabel:
        "KSHRD, Connects You to Various Opportunities in the IT Field., https://www.kshrd.com.kh/",
      url: "http://172.31.15.134:9000/ragstudio-documents/a/b/page.txt?X-Amz-Expires=300",
    },
  ],
};

/** The same answer from a chatbot set to "Full document": each passage too. */
const fullDocument = {
  ...nameOnly,
  citations: nameOnly.citations.map((citation, index) => ({
    ...citation,
    snippet:
      index === 0
        ? "What Our Alumni Say Hear how we've supported students like you…"
        : "KSHRD connects you to various opportunities in the IT field.",
  })),
};

describe("a guest answer, from the stream to the panel", () => {
  test("Name only: both sources listed, nothing to open", () => {
    const sources = readAnswerSources(nameOnly);

    assert.equal(sources.length, 2);
    assert.deepEqual(sources.map((s) => s.markerNo), [1, 4]);
    assert.equal(visibilityOf(sources), "NAME_ONLY");
    // This is what the screenshots show: names and locations, no "Open".
    assert.equal(canOpenSources(sourceVisibilityOf(undefined, sources)), false);
    assert.equal(sources[0].snippet, "");
  });

  test("Full document: the passages arrive and the panel can open them", () => {
    const sources = readAnswerSources(fullDocument);

    assert.equal(sources.length, 2);
    assert.equal(visibilityOf(sources), "FULL_DOCUMENT");
    assert.equal(canOpenSources(sourceVisibilityOf(undefined, sources)), true);
    assert.match(sources[0].snippet, /What Our Alumni Say/);
    assert.match(sources[1].snippet, /opportunities in the IT field/);
  });

  test("the passage field is read whatever the API calls it", () => {
    // Swagger types the stream as an untyped object, so the reader takes the
    // spellings the services use. If none matched, "Full document" would look
    // exactly like "Name only" and the Open control would never appear.
    for (const field of ["snippet", "passage", "content", "text"]) {
      const sources = readAnswerSources({
        citations: [{ markerNo: 1, documentName: "A.pdf", [field]: "the matched text" }],
      });
      assert.equal(sources[0].snippet, "the matched text", `field: ${field}`);
      assert.equal(
        canOpenSources(sourceVisibilityOf(undefined, sources)),
        true,
        `field: ${field}`,
      );
    }
  });

  test("the chatbot's own setting wins over what the answer shows", () => {
    // "Full document" in the Configuration tab, but this answer came back
    // without passages. The documents still open.
    const withoutPassages = readAnswerSources(nameOnly);
    const full = sourceVisibilityOf("FULL_DOCUMENT", withoutPassages);
    assert.equal(full, "FULL_DOCUMENT");
    assert.equal(canOpenSources(full), true);

    // And the other way round: "Name only" shares nothing to open, whatever
    // the answer happens to carry.
    const withPassages = readAnswerSources(fullDocument);
    const nameOnlySetting = sourceVisibilityOf("NAME_ONLY", withPassages);
    assert.equal(nameOnlySetting, "NAME_ONLY");
    assert.equal(canOpenSources(nameOnlySetting), false);
  });

  test("a scraped page is openable at its own address", () => {
    const sources = readAnswerSources(fullDocument);
    // Both sources are web pages, so each has somewhere real to go.
    for (const source of sources) {
      assert.match(source.locationLabel, /https:\/\/www\.kshrd\.com\.kh\//);
    }
  });
});
