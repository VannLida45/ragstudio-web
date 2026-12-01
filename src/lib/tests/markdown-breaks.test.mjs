// Unit tests for <br> in answers. Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { replaceBreaks } from "../markdown-breaks.ts";

test("<br> tags become breaks, other HTML stays", () => {
  const tree = {
    type: "root",
    children: [
      {
        type: "tableCell",
        children: [
          { type: "text", value: "a" },
          { type: "html", value: "<br>" },
          { type: "html", value: "<BR />" },
          { type: "html", value: "<script>" },
        ],
      },
    ],
  };
  replaceBreaks(tree);
  assert.deepEqual(
    tree.children[0].children.map((n) => n.type),
    ["text", "break", "break", "html"],
  );
});
