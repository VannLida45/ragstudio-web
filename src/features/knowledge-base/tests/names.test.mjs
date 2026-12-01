// Unit tests for document names. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  findDuplicateFile,
  findDuplicateLink,
  isBaseNameTaken,
  pageName,
  isNameTaken,
  joinExtension,
  splitExtension,
} from "../names.ts";

describe("splitExtension", () => {
  test("splits the last dot off", () => {
    assert.deepEqual(splitExtension("Refund policy 2026.pdf"), [
      "Refund policy 2026",
      ".pdf",
    ]);
    assert.deepEqual(splitExtension("notes.v2.docx"), ["notes.v2", ".docx"]);
  });

  test("keeps a name that has no extension", () => {
    assert.deepEqual(splitExtension("help.acme.com/billing"), [
      "help.acme.com/billing",
      "",
    ]);
    assert.deepEqual(splitExtension("README"), ["README", ""]);
    assert.deepEqual(splitExtension(".hidden"), [".hidden", ""]);
  });
});

describe("joinExtension", () => {
  test("trims the name and keeps the extension", () => {
    assert.equal(joinExtension("  Refunds 2027 ", ".pdf"), "Refunds 2027.pdf");
    assert.equal(joinExtension("Plain", ""), "Plain");
  });
});

describe("isNameTaken", () => {
  const others = ["Billing FAQ.docx", "Pricing tiers.xlsx"];

  test("matches whatever the capitals are", () => {
    assert.equal(isNameTaken("billing faq.docx", others), true);
    assert.equal(isNameTaken("  Billing FAQ.docx  ", others), true);
  });

  test("a free name is not taken", () => {
    assert.equal(isNameTaken("Refund policy 2026.pdf", others), false);
  });
});

describe("isBaseNameTaken", () => {
  const others = ["Billing FAQ.docx", "Pricing tiers.xlsx", "help.acme.com/x"];

  test("ignores the file ending, so the list never shows one name twice", () => {
    assert.equal(isBaseNameTaken("Billing FAQ", others), true);
    assert.equal(isBaseNameTaken("billing faq", others), true);
  });

  test("a free name is not taken", () => {
    assert.equal(isBaseNameTaken("Refund policy 2026", others), false);
  });

  test("a web address keeps its dots", () => {
    assert.equal(isBaseNameTaken("help.acme.com/x", others), true);
  });
});

describe("pageName", () => {
  test("drops the scheme and a trailing slash", () => {
    assert.equal(pageName("https://help.acme.com/billing"), "help.acme.com/billing");
    assert.equal(pageName("http://help.acme.com/billing/"), "help.acme.com/billing");
    assert.equal(pageName("  https://help.acme.com/  "), "help.acme.com");
  });
});

const documents = [
  { name: "Refund policy 2026.pdf", kind: "FILE" },
  { name: "help.acme.com/refunds", kind: "URL" },
];

describe("findDuplicateFile", () => {
  test("matches the file name, ignoring case", () => {
    assert.equal(
      findDuplicateFile("refund POLICY 2026.pdf", documents)?.name,
      "Refund policy 2026.pdf",
    );
  });

  test("a new file has no duplicate", () => {
    assert.equal(findDuplicateFile("Refund policy 2027.pdf", documents), null);
  });

  test("a page is never a file duplicate", () => {
    assert.equal(findDuplicateFile("help.acme.com/refunds", documents), null);
  });
});

describe("findDuplicateLink", () => {
  test("the scheme and a trailing slash do not matter", () => {
    assert.equal(
      findDuplicateLink("https://help.acme.com/refunds/", documents)?.name,
      "help.acme.com/refunds",
    );
  });

  test("another page is not a duplicate", () => {
    assert.equal(findDuplicateLink("https://help.acme.com/billing", documents), null);
  });
});
