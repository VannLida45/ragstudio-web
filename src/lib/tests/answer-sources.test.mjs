// Unit tests for reading the sources of an answer. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { readAnswerSources } from "../answer-sources.ts";

describe("readSources", () => {
  test("reads the shape the backend documented in Q10", () => {
    const done = {
      sessionId: "s1",
      citations: [
        {
          markerNo: 1,
          documentId: "doc-1",
          documentName: "Refund policy.pdf",
          snippet: "Refunds are given within 14 days.",
          locationLabel: "Page 4",
          chunkId: "chunk-9",
        },
      ],
    };

    assert.deepEqual(readAnswerSources(done), [
      {
        markerNo: 1,
        documentId: "doc-1",
        documentName: "Refund policy.pdf",
        locationLabel: "Page 4",
        snippet: "Refunds are given within 14 days.",
        location: null,
        url: null,
      },
    ]);
  });

  test("reads the location and the link a guest citation now carries", () => {
    // The shape the chat service sends, from the backend's handoff note.
    const [source] = readAnswerSources({
      citations: [
        {
          markerNo: 1,
          documentName: "hours.pdf",
          locationLabel: "page 3",
          location: {
            pageNumber: 3,
            sectionTitle: null,
            sheetName: null,
            rowStart: null,
            rowEnd: null,
            lineStart: null,
            lineEnd: null,
            sourceUrl: null,
          },
          url: "https://api.example.com/public/chat/tok/sources/doc-1?page=3",
        },
      ],
    });

    assert.equal(source.location?.pageNumber, 3);
    assert.equal(source.location?.sectionTitle, null);
    assert.equal(
      source.url,
      "https://api.example.com/public/chat/tok/sources/doc-1?page=3",
    );
  });

  test("a scraped page keeps the address of the page it came from", () => {
    const [source] = readAnswerSources({
      citations: [
        {
          markerNo: 1,
          documentName: "Korea Software HRD Center",
          locationLabel: "What Our Alumni Say, https://www.kshrd.com.kh/",
          location: {
            pageNumber: null,
            sectionTitle: "What Our Alumni Say",
            sourceUrl: "https://www.kshrd.com.kh/",
          },
          url: "https://api.example.com/public/chat/tok/sources/doc-2",
        },
      ],
    });

    assert.equal(source.location?.sourceUrl, "https://www.kshrd.com.kh/");
    assert.equal(source.location?.sectionTitle, "What Our Alumni Say");
  });

  test("a citation with no location of its own reads as null", () => {
    const [source] = readAnswerSources({
      citations: [
        {
          markerNo: 1,
          documentName: "A.pdf",
          // Every field empty is the same as nothing at all.
          location: { pageNumber: null, sectionTitle: null },
        },
      ],
    });
    assert.equal(source.location, null);
  });

  test("puts the sources in citation order", () => {
    const sources = readAnswerSources({
      citations: [
        { markerNo: 2, documentName: "B.pdf" },
        { markerNo: 1, documentName: "A.pdf" },
      ],
    });
    assert.deepEqual(
      sources.map((source) => source.documentName),
      ["A.pdf", "B.pdf"],
    );
  });

  test("numbers the sources itself when the payload does not", () => {
    const sources = readAnswerSources({
      citations: [{ documentName: "A.pdf" }, { documentName: "B.pdf" }],
    });
    assert.deepEqual(
      sources.map((source) => source.markerNo),
      [1, 2],
    );
  });

  test("also reads `sources` and `retrievedChunks`", () => {
    assert.equal(readAnswerSources({ sources: [{ documentName: "A.pdf" }] }).length, 1);
    assert.equal(
      readAnswerSources({ retrievedChunks: [{ documentName: "A.pdf" }] }).length,
      1,
    );
  });

  test("reads a real guest answer, as the chat service sends it", () => {
    // Captured from POST /public/chat/{publicToken}/messages. A chatbot set
    // to "Name only" sends no snippet, so the reader must not need one.
    const sources = readAnswerSources({
      messageId: "d2a4d196-8c9b-4951-b30c-930bac679426",
      sessionId: "cada368f-6846-47ef-98ae-ab01e0879f5b",
      citations: [
        {
          markerNo: 2,
          documentName: "Cambodia - Wikipedia",
          locationLabel: "https://en.wikipedia.org/wiki/Cambodia",
          url: "http://172.31.15.134:9000/ragstudio-documents/a/b/page.txt?X-Amz-Expires=300",
        },
        {
          markerNo: 4,
          documentName: "Cambodia - Wikipedia",
          locationLabel: "Geography, https://en.wikipedia.org/wiki/Cambodia",
          url: "http://172.31.15.134:9000/ragstudio-documents/a/b/page.txt?X-Amz-Expires=300",
        },
      ],
      unanswered: false,
    });

    assert.equal(sources.length, 2);
    assert.deepEqual(
      sources.map((source) => source.markerNo),
      [2, 4],
    );
    // Two passages of one document are two sources, told apart by location.
    assert.equal(sources[0].locationLabel, "https://en.wikipedia.org/wiki/Cambodia");
    assert.equal(
      sources[1].locationLabel,
      "Geography, https://en.wikipedia.org/wiki/Cambodia",
    );
    assert.equal(sources[0].snippet, "");
    assert.equal(sources[0].documentId, null);
    assert.ok(sources[0].url.startsWith("http://172.31.15.134:9000/"));
  });

  test("merges every list, so a quoted source does not hide the rest", () => {
    // What the engine really sends: one quoted citation plus the whole list
    // of passages it matched. All four must reach the panel.
    const sources = readAnswerSources({
      citations: [
        { markerNo: 2, chunkId: "c2", documentName: "Cambodia - Wikipedia" },
      ],
      retrievedChunks: [
        { chunkId: "c1", documentName: "A.pdf" },
        { chunkId: "c2", documentName: "Cambodia - Wikipedia" },
        { chunkId: "c3", documentName: "C.pdf" },
        { chunkId: "c4", documentName: "D.pdf" },
      ],
    });

    assert.equal(sources.length, 4);
    assert.deepEqual(
      sources.map((source) => source.markerNo),
      [1, 2, 3, 4],
    );
    // The quoted one keeps the number the answer used.
    assert.equal(
      sources.find((source) => source.markerNo === 2).documentName,
      "Cambodia - Wikipedia",
    );
  });

  test("lists a passage that is in two lists only once", () => {
    const sources = readAnswerSources({
      citations: [{ chunkId: "c1", documentName: "A.pdf", snippet: "Hello" }],
      retrievedChunks: [{ chunkId: "c1", documentName: "A.pdf" }],
    });
    assert.equal(sources.length, 1);
    // The fuller copy wins: the snippet is not lost by the empty one.
    assert.equal(sources[0].snippet, "Hello");
  });

  test("never gives two sources the same number", () => {
    const sources = readAnswerSources({
      citations: [{ markerNo: 1, chunkId: "c9", documentName: "Quoted.pdf" }],
      retrievedChunks: [
        { chunkId: "c1", documentName: "A.pdf" },
        { chunkId: "c2", documentName: "B.pdf" },
      ],
    });
    const numbers = sources.map((source) => source.markerNo);
    assert.equal(new Set(numbers).size, numbers.length);
  });

  test("reads a web page's address as its location", () => {
    const [source] = readAnswerSources({
      citations: [
        {
          documentName: "Cambodia - Wikipedia",
          sourceUrl: "https://en.wikipedia.org/wiki/Cambodia",
        },
      ],
    });
    assert.equal(source.locationLabel, "https://en.wikipedia.org/wiki/Cambodia");
  });

  test("accepts the other spellings of a passage and a location", () => {
    const [source] = readAnswerSources({
      citations: [
        { documentName: "A.pdf", passage: "Hello", location: "Section 2" },
      ],
    });
    assert.equal(source.snippet, "Hello");
    assert.equal(source.locationLabel, "Section 2");
  });

  test("skips an entry with no document name", () => {
    const sources = readAnswerSources({
      citations: [{ snippet: "orphan" }, { documentName: "A.pdf" }],
    });
    assert.deepEqual(
      sources.map((source) => source.documentName),
      ["A.pdf"],
    );
  });

  test("a payload it cannot read is an empty list, not an error", () => {
    assert.deepEqual(readAnswerSources(null), []);
    assert.deepEqual(readAnswerSources("done"), []);
    assert.deepEqual(readAnswerSources({ sessionId: "s1" }), []);
    assert.deepEqual(readAnswerSources({ citations: "none" }), []);
    assert.deepEqual(readAnswerSources({ citations: [null, 7] }), []);
  });

  test("a missing location or passage reads as empty text", () => {
    const [source] = readAnswerSources({ citations: [{ documentName: "A.pdf" }] });
    assert.equal(source.locationLabel, "");
    assert.equal(source.snippet, "");
    assert.equal(source.documentId, null);
  });
});

describe("the document id of a guest citation", () => {
  // A real `done` event from the public link: there is no documentId field,
  // only the address the chat service built.
  const guestCitation = {
    markerNo: 2,
    documentName: "ZLeerk_Collection.xlsx",
    locationLabel: "sheet Collection, rows 2-22",
    url: "https://api.example.com/public/chat/tok/sources/d5cb4509-6a7a-4fd3-80c2-02d8cda2fb6e",
  };

  test("is read out of the url when the field is missing", () => {
    const [source] = readAnswerSources({ citations: [guestCitation] });
    assert.equal(source.documentId, "d5cb4509-6a7a-4fd3-80c2-02d8cda2fb6e");
  });

  test("prefers the field where the API sends one", () => {
    const [source] = readAnswerSources({
      citations: [{ ...guestCitation, documentId: "from-the-field" }],
    });
    assert.equal(source.documentId, "from-the-field");
  });

  test("is null for a scraped page, whose url is a website", () => {
    const [source] = readAnswerSources({
      citations: [
        {
          markerNo: 1,
          documentName: "Korea Software HRD Center",
          url: "https://www.kshrd.com.kh/about",
        },
      ],
    });
    assert.equal(source.documentId, null);
  });
});
