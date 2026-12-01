// Unit tests for the names of USER and CHATBOT targets. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { fillTargetNames, unnamedTargets } from "../target-names.ts";

const row = (extra) => ({
  auditLogId: "a",
  targetType: "USER",
  targetName: null,
  targetUserId: null,
  targetChatbotId: null,
  ...extra,
});

describe("target names", () => {
  test("only rows of that type with no name, each id once", () => {
    const items = [
      row({ targetUserId: "u1" }),
      row({ targetUserId: "u1" }),
      row({ targetUserId: "u2", targetName: "Sok" }),
      row({ targetType: "CHATBOT", targetChatbotId: "c1" }),
    ];
    assert.deepEqual(unnamedTargets(items, "USER"), ["u1"]);
    assert.deepEqual(unnamedTargets(items, "CHATBOT"), ["c1"]);
  });

  test("fills known names, a deleted target keeps no name", () => {
    const items = [
      row({ targetType: "CHATBOT", targetChatbotId: "c1" }),
      row({ targetType: "CHATBOT", targetChatbotId: "gone" }),
      row({ targetUserId: "u1" }),
    ];
    const filled = fillTargetNames(items, "CHATBOT", new Map([["c1", "HR Helper"]]));
    assert.deepEqual(filled.map((e) => e.targetName), ["HR Helper", null, null]);
  });
});
