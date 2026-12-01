// Unit tests for turning an answer with citations into Markdown. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { splitCitations } from "../citations.ts";

// The same rule as toAnswerMarkdown in components/ui/answer-markdown.tsx.
// That file imports react-markdown, which the test runner cannot load.
const toMarkdown = (parts) =>
  parts.map((p) => ("text" in p ? p.text : `[${p.citation}](#cite-${p.citation})`)).join("");

describe("answer markdown", () => {
  test("citations become #cite links, Markdown stays as it is", () => {
    const parts = splitCitations("**Upload** files (1).\n\n- PDF (2)\n- DOCX", [1, 2]);
    assert.equal(toMarkdown(parts), "**Upload** files [1](#cite-1).\n\n- PDF [2](#cite-2)\n- DOCX");
  });

  test("an ordinary (3) that is not a source stays text", () => {
    assert.equal(toMarkdown(splitCitations("Step (3) is last (1)", [1])), "Step (3) is last [1](#cite-1)");
  });
});
