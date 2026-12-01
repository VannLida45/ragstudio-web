// Unit tests for reading the API's channels. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { countsOf, toChatbotChannels, toPublicLink, toWidget } from "../map.ts";

/** One week of per-channel counts, as the analytics service returns them. */
const week = (publicLink, widget, telegram) => ({
  from: "2026-10-30",
  to: "2026-11-05",
  channels: [
    { channel: "PUBLIC_LINK", totals: { messages: publicLink } },
    { channel: "WIDGET", totals: { messages: widget } },
    { channel: "TELEGRAM", totals: { messages: telegram } },
  ],
});

describe("toChatbotChannels", () => {
  test("a chatbot with no channels set up", () => {
    const channels = toChatbotChannels({}, null, null);

    assert.equal(channels.link.status, "NONE");
    assert.equal(channels.widget.status, "NONE");
    assert.equal(channels.telegram.status, "DISCONNECTED");
    assert.equal(channels.link.url, null);
    assert.equal(channels.widget.snippet, null);
    assert.equal(channels.link.messagesThisWeek, 0);
  });

  test("switched off reads as DISABLED, switched on as live", () => {
    const off = toChatbotChannels(
      { publicLink: { enabled: false }, widget: { enabled: false } },
      null,
      null,
    );
    assert.equal(off.link.status, "DISABLED");
    assert.equal(off.widget.status, "DISABLED");

    const on = toChatbotChannels(
      { publicLink: { enabled: true }, widget: { enabled: true } },
      null,
      null,
    );
    assert.equal(on.link.status, "LIVE");
    assert.equal(on.widget.status, "ENABLED");
  });

  test("a Telegram bot in ERROR keeps its reason", () => {
    const channels = toChatbotChannels(
      { telegram: { status: "ERROR", errorReason: "401 Unauthorized" } },
      null,
      null,
    );
    assert.equal(channels.telegram.status, "ERROR");
    assert.equal(channels.telegram.error, "401 Unauthorized");
  });

  test("the url and the embed code come from the API, not from us", () => {
    const channels = toChatbotChannels(
      {
        publicLink: { enabled: true, token: "abc", url: "https://x.test/c/abc" },
        widget: { enabled: true, token: "w1", snippet: "<script></script>" },
      },
      null,
      null,
    );
    assert.equal(channels.link.url, "https://x.test/c/abc");
    assert.equal(channels.link.slug, "abc");
    assert.equal(channels.widget.snippet, "<script></script>");
  });

  test("counts are per channel, with the change on the week before", () => {
    const channels = toChatbotChannels({}, week(200, 50, 0), week(100, 50, 0));

    assert.equal(channels.link.messagesThisWeek, 200);
    assert.equal(channels.link.deltaPercent, 100);
    assert.equal(channels.widget.deltaPercent, 0);
    // 250 against 150 over all three channels.
    assert.equal(channels.deltaPercent, 67);
  });
});

describe("a save reads the API's new answer, not the card's old one", () => {
  // A card holds a whole settings object, which is also a ChannelCounts, so
  // handing it back as the counts compiles. It used to overwrite everything
  // the API had just said: regenerating a link showed the old token, and the
  // link the owner copied was already dead.
  const before = {
    messagesThisWeek: 12,
    deltaPercent: 50,
    status: "LIVE",
    expiresAt: null,
    slug: "old-token",
    url: "https://api.example.com/c/old-token",
    createdAt: "2026-11-01T00:00:00Z",
    lastActivityAt: null,
  };

  test("regenerating shows the new token", () => {
    const fresh = {
      channelId: "c1",
      enabled: true,
      token: "new-token",
      url: "https://api.example.com/c/new-token",
      expiresAt: null,
      createdAt: "2026-11-12T00:00:00Z",
    };

    const after = toPublicLink(fresh, countsOf(before));
    assert.equal(after.slug, "new-token");
    assert.equal(after.url, "https://api.example.com/c/new-token");
    assert.equal(after.createdAt, "2026-11-12T00:00:00Z");
    // The counts the card already had are carried across the save.
    assert.equal(after.messagesThisWeek, 12);
    assert.equal(after.deltaPercent, 50);
  });

  test("the whole old settings object cannot overwrite the new answer", () => {
    const fresh = {
      channelId: "c1",
      enabled: false,
      token: "new-token",
      url: "https://api.example.com/c/new-token",
      expiresAt: null,
      createdAt: "2026-11-12T00:00:00Z",
    };

    // Even passed the old object whole, the API's answer wins.
    const after = toPublicLink(fresh, before);
    assert.equal(after.slug, "new-token");
    assert.equal(after.status, "DISABLED");
  });

  test("the widget keeps the code the API just built", () => {
    const after = toWidget(
      {
        channelId: "w1",
        enabled: true,
        token: "new-widget-key",
        allowedDomains: ["example.com"],
        snippet: "<script src='new'></script>",
      },
      countsOf({ messagesThisWeek: 3, deltaPercent: 0 }),
    );
    assert.equal(after.widgetKey, "new-widget-key");
    assert.equal(after.snippet, "<script src='new'></script>");
    assert.deepEqual(after.domains, ["example.com"]);
  });
});
