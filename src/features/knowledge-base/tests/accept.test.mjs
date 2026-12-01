// Unit tests for which files the knowledge base takes. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { ACCEPT_ATTR, ACCEPT_MAP, fileProblem } from "../accept.ts";

// 20 MB, with 1 MB = 1024 × 1024 bytes (MAX_FILE_SIZE_BYTES).
const MAX = 20 * 1024 * 1024;

const file = (name, size = 1_000) => ({ name, size });

describe("fileProblem", () => {
  test("takes the five types in the product rules", () => {
    for (const name of ["a.pdf", "a.docx", "a.txt", "a.md", "a.xlsx"]) {
      assert.equal(fileProblem(file(name), MAX), null, name);
    }
  });

  test("turns away every other type", () => {
    for (const name of ["deck.pptx", "old.doc", "sheet.xls", "photo.png", "archive.zip", "README"]) {
      assert.equal(fileProblem(file(name), MAX), "TYPE", name);
    }
  });

  test("the file ending decides, whatever its case", () => {
    assert.equal(fileProblem(file("Report.PDF"), MAX), null);
    assert.equal(fileProblem(file("Deck.PPTX"), MAX), "TYPE");
  });

  test("a supported type over the size limit is too large", () => {
    assert.equal(fileProblem(file("big.pdf", MAX + 1), MAX), "SIZE");
    assert.equal(fileProblem(file("edge.pdf", MAX), MAX), null);
    // 20,500,000 bytes shows as "19.6 MB", so it must be taken.
    assert.equal(fileProblem(file("almost.pdf", 20_500_000), MAX), null);
  });

  test("the wrong type is reported before the size", () => {
    assert.equal(fileProblem(file("big.pptx", MAX + 1), MAX), "TYPE");
  });
});

describe("what the file pickers are told", () => {
  test("the accept attribute covers both MIME types and endings", () => {
    for (const part of [".pdf", ".docx", ".txt", ".md", ".xlsx", "application/pdf"]) {
      assert.ok(ACCEPT_ATTR.includes(part), part);
    }
    assert.ok(!ACCEPT_ATTR.includes("presentationml"), "no pptx");
  });

  test("react-dropzone gets one ending per MIME type", () => {
    assert.deepEqual(ACCEPT_MAP["application/pdf"], [".pdf"]);
    assert.equal(Object.keys(ACCEPT_MAP).length, 5);
  });
});
