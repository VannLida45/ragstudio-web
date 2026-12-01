// The page title and color of a public link follow the link when its token is
// regenerated, and the dead token is dropped. Run with: npm test
import assert from "node:assert/strict";
import { describe, test, before, after } from "node:test";
import { promises as fs } from "node:fs";
import path from "node:path";

const FILE = path.join(process.cwd(), ".data", "public-link-branding.json");
let backup = null;

before(async () => {
  backup = await fs.readFile(FILE, "utf8").catch(() => null);
});

after(async () => {
  // Leave the owner's real settings exactly as they were.
  if (backup === null) await fs.rm(FILE, { force: true });
  else await fs.writeFile(FILE, backup, "utf8");
});

const { getChannelBranding, saveChannelBranding } = await import(
  "../store.ts"
);

describe("public link branding", () => {
  test("is read back under the token it was saved for", async () => {
    await saveChannelBranding("token-a", {
      pageTitle: "Helpdesk",
      themeColor: "#420505",
    });
    assert.deepEqual(await getChannelBranding("token-a"), {
      pageTitle: "Helpdesk",
      themeColor: "#420505",
    });
  });

  test("moves to the new token when the link is regenerated", async () => {
    await saveChannelBranding(
      "token-b",
      { pageTitle: "Helpdesk", themeColor: "#420505" },
      "token-a",
    );

    // The new link keeps the title and color the owner set.
    assert.deepEqual(await getChannelBranding("token-b"), {
      pageTitle: "Helpdesk",
      themeColor: "#420505",
    });
    // The old link stopped working, so nothing is left behind for it.
    assert.equal(await getChannelBranding("token-a"), null);
  });

  test("a link nobody branded reads as null", async () => {
    assert.equal(await getChannelBranding("token-c"), null);
    assert.equal(await getChannelBranding(""), null);
  });
});
