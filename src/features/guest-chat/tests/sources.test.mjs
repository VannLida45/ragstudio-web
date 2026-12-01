// Unit tests for what a reader is shown about a source. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  showsInPage,
  sourceAddress,
  sourceBadge,
  sourceFileAddress,
  sourceLocation,
  sourcePage,
  visibilityOf,
} from "../sources.ts";

const page = {
  markerNo: 4,
  documentId: null,
  documentName: "Cambodia - Wikipedia",
  locationLabel: "Geography, https://en.wikipedia.org/wiki/Cambodia",
  snippet: "",
  url: null,
};
const file = {
  markerNo: 1,
  documentId: "d1",
  documentName: "Refund policy.pdf",
  locationLabel: "Page 4",
  snippet: "Refunds are given within 14 days.",
  url: null,
};

describe("sourceAddress", () => {
  test("finds the page address inside a location", () => {
    assert.equal(sourceAddress(page), "https://en.wikipedia.org/wiki/Cambodia");
  });

  test("a file has no address", () => {
    assert.equal(sourceAddress(file), null);
  });
});

describe("sourceBadge", () => {
  test("a page is WEB, whatever it is called", () => {
    assert.equal(sourceBadge(page), "WEB");
  });

  test("a file is named by its ending", () => {
    assert.equal(sourceBadge(file), "PDF");
    assert.equal(sourceBadge({ ...file, documentName: "Notes.DOCX" }), "DOCX");
  });

  test("a name with no ending is just a document", () => {
    assert.equal(sourceBadge({ ...file, documentName: "Handbook" }), "DOC");
    assert.equal(sourceBadge({ ...file, documentName: "report.backup" }), "DOC");
  });
});

describe("sourceLocation", () => {
  test("a page shows what comes before its address", () => {
    assert.equal(sourceLocation(page), "Geography");
  });

  test("a page with only an address shows the address", () => {
    const only = { ...page, locationLabel: "https://en.wikipedia.org/wiki/Cambodia" };
    assert.equal(sourceLocation(only), "https://en.wikipedia.org/wiki/Cambodia");
  });

  test("a file shows its location as the API wrote it", () => {
    assert.equal(sourceLocation(file), "Page 4");
  });
});

describe("visibilityOf", () => {
  // The API applies the chatbot's setting before it answers, so what arrived
  // says what the reader may see. These are the three settings as they look
  // on the wire.
  test("no citations at all is Hidden", () => {
    assert.equal(visibilityOf([]), "HIDDEN");
  });

  test("names and locations without a passage is Name only", () => {
    assert.equal(visibilityOf([page, { ...page, markerNo: 2 }]), "NAME_ONLY");
  });

  test("a passage means Full document, so the panel can open it", () => {
    assert.equal(visibilityOf([file]), "FULL_DOCUMENT");
  });

  test("one passage among several is enough", () => {
    // Not every matched chunk carries text, so one is enough to know the
    // chatbot shares them.
    assert.equal(visibilityOf([page, file]), "FULL_DOCUMENT");
  });
});

describe("sourceFileAddress", () => {
  test("a PDF opens at the cited page through our route", () => {
    assert.equal(sourcePage(file), 4);
    assert.equal(
      sourceFileAddress("/c/abc/d", file),
      "/c/abc/d/d1?page=4&type=PDF#page=4",
    );
  });

  test("a scraped page has no file address", () => {
    assert.equal(sourceFileAddress("/c/abc/d", page), null);
  });

  test("no documentId, no file address", () => {
    assert.equal(sourceFileAddress("/c/abc/d", { ...file, documentId: null }), null);
  });

  test("a file with no page has no page part", () => {
    assert.equal(
      sourceFileAddress("/w/key/d", { ...file, documentName: "Notes.docx", locationLabel: "" }),
      "/w/key/d/d1?type=DOCX",
    );
  });
});

describe("showsInPage", () => {
  const of = (name) => ({ documentName: name, locationLabel: "", snippet: "" });

  test("draws the types file-preview.tsx can render", () => {
    for (const name of ["a.pdf", "a.txt", "a.md", "a.docx", "a.xlsx"]) {
      assert.equal(showsInPage(of(name)), true, name);
    }
  });

  test("leaves a type nothing can draw to the file itself", () => {
    assert.equal(showsInPage(of("a.zip")), false);
  });
});
