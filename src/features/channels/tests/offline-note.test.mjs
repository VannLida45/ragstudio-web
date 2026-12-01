// What the Channels card tells an owner whose chatbot is not ACTIVE.
// The sentences live in the messages, so the English file is checked here.
// Run with: npm test
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

const { offline } = JSON.parse(
  readFileSync(new URL("../../../messages/en/channels.json", import.meta.url)),
);

describe("channels offline notes", () => {
  test("every status an owner can be in names its own next step", () => {
    // A channel only answers while the chatbot is ACTIVE, so the card has to
    // say which status is in the way, not just "not live".
    assert.match(offline.DRAFT, /draft/i);
    assert.match(offline.DRAFT, /publish/i);
    assert.match(offline.PENDING, /publish/i);
    assert.match(offline.PAUSED, /resume/i);
    assert.match(offline.DISABLED, /admin/i);
  });

  test("each status reads differently, so the note is never generic", () => {
    const notes = ["DRAFT", "PENDING", "PAUSED", "DISABLED"].map(
      (status) => offline[status],
    );
    assert.equal(new Set(notes).size, notes.length);
  });
});
