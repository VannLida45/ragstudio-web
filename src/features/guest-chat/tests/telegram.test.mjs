import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { telegramBotLink, telegramHandle } from "../telegram.ts";

describe("telegramBotLink", () => {
  test("builds the bot address", () => {
    assert.equal(telegramBotLink("RagStudioBot"), "https://t.me/RagStudioBot");
  });

  test("takes the name written with an @, and with spaces around it", () => {
    assert.equal(telegramBotLink("@RagStudioBot"), "https://t.me/RagStudioBot");
    assert.equal(telegramBotLink("  @RagStudioBot "), "https://t.me/RagStudioBot");
  });

  test("no bot connected means no link", () => {
    for (const value of [null, undefined, ""]) {
      assert.equal(telegramBotLink(value), null);
    }
  });

  test("a name Telegram would not allow is refused", () => {
    // Too short, too long, or characters a username cannot hold.
    assert.equal(telegramBotLink("bot"), null);
    assert.equal(telegramBotLink("b".repeat(33)), null);
    assert.equal(telegramBotLink("rag studio"), null);
    assert.equal(telegramBotLink("rag.studio"), null);
  });

  test("refuses anything that tries to be another address", () => {
    // The value reaches an href and a QR code, so these must never pass.
    assert.equal(telegramBotLink("javascript:alert(1)"), null);
    assert.equal(telegramBotLink("evil.com/path"), null);
    assert.equal(telegramBotLink("../../admin"), null);
    assert.equal(telegramBotLink("https://evil.com"), null);
  });
});

describe("telegramHandle", () => {
  test("writes the name the way Telegram does", () => {
    assert.equal(telegramHandle("RagStudioBot"), "@RagStudioBot");
    assert.equal(telegramHandle("@RagStudioBot"), "@RagStudioBot");
  });

  test("nothing to show when there is no bot", () => {
    assert.equal(telegramHandle(null), null);
    assert.equal(telegramHandle("rag studio"), null);
  });
});
