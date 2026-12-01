import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  guestLinkPath,
  guestUrl,
  widgetPagePath,
  widgetSnippet,
} from "../links.ts";

describe("guestUrl", () => {
  it("joins the origin and the link token", () => {
    assert.equal(
      guestUrl("https://app.example.com", "cs-8f3k2x"),
      "https://app.example.com/c/cs-8f3k2x",
    );
  });

  it("drops a trailing slash on the origin", () => {
    assert.equal(
      guestUrl("https://app.example.com/", "cs-8f3k2x"),
      "https://app.example.com/c/cs-8f3k2x",
    );
  });

  it("escapes a token with URL characters", () => {
    assert.equal(guestLinkPath("a/b?c"), "/c/a%2Fb%3Fc");
  });
});

describe("widgetSnippet", () => {
  it("points the script and the token at this app", () => {
    assert.equal(
      widgetSnippet("https://app.example.com", "wk-8f3k2x"),
      '<script src="https://app.example.com/widget.js" data-ragstudio-token="wk-8f3k2x" async></script>',
    );
  });

  it("drops a trailing slash on the origin", () => {
    assert.equal(
      widgetSnippet("http://localhost:3000/", "wk-1"),
      '<script src="http://localhost:3000/widget.js" data-ragstudio-token="wk-1" async></script>',
    );
  });

  it("the chat page path matches the token in the snippet", () => {
    assert.equal(widgetPagePath("wk-8f3k2x"), "/w/wk-8f3k2x");
  });
});
