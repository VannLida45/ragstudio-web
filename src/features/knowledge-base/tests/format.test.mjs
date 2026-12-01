// Unit tests for the sizes and cell refs in the preview. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { cellPosition, formatFileSize } from "../format.ts";

describe("formatFileSize", () => {
  test("bytes, kilobytes and megabytes", () => {
    assert.equal(formatFileSize(820), "820 B");
    assert.equal(formatFileSize(356_000), "348 KB");
    assert.equal(formatFileSize(12_288), "12 KB");
    assert.equal(formatFileSize(1_240_000), "1.2 MB");
    assert.equal(formatFileSize(2_400_000), "2.3 MB");
  });

  test("1 KB is 1024 bytes, like the account storage", () => {
    // storageUsedBytes from GET /api/account/me shows as "152 KB" there too.
    assert.equal(formatFileSize(155_332), "152 KB");
  });

  test("a web page has no size", () => {
    assert.equal(formatFileSize(null), "—");
  });
});

describe("cellPosition", () => {
  test("letter is the column, number is the row", () => {
    assert.deepEqual(cellPosition("A1"), { column: 0, row: 0 });
    assert.deepEqual(cellPosition("C4"), { column: 2, row: 3 });
    assert.deepEqual(cellPosition("AA12"), { column: 26, row: 11 });
  });

  test("anything else points at no cell", () => {
    assert.deepEqual(cellPosition("4C"), { column: -1, row: -1 });
  });
});
