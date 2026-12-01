// Unit tests for the moderation days and cited sources. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { citedSources, formatDayInZone } from "../dates.ts";

describe("formatDayInZone", () => {
  test("the day as it falls in the time zone", () => {
    assert.equal(formatDayInZone("2026-10-11T20:00:00Z", "Asia/Phnom_Penh"), "12 Oct 2026");
    assert.equal(formatDayInZone("2026-10-11T20:00:00Z", "UTC"), "11 Oct 2026");
  });
});

const source = (documentId, documentName, locationLabel) => ({
  markerNo: 1,
  documentId,
  documentName,
  snippet: "",
  locationLabel,
  chunkId: "c",
});

describe("citedSources", () => {
  test("one entry per document, counted once per report, most cited first", () => {
    const sources = citedSources([
      { sources: [source("d1", "Fees.pdf", "Page 2"), source("d1", "Fees.pdf", "Page 4")] },
      { sources: [source("d2", "Dates.docx", null), source("d1", "Fees.pdf", "Page 2")] },
      { sources: null },
    ]);
    assert.deepEqual(sources, [
      { documentId: "d1", documentName: "Fees.pdf", locations: ["Page 2", "Page 4"], citedIn: 2 },
      { documentId: "d2", documentName: "Dates.docx", locations: [], citedIn: 1 },
    ]);
  });
});
