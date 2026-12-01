// Unit tests for the connected channels of a chatbot. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { connectedChannelsOf } from "../channels.ts";

describe("connectedChannelsOf", () => {
  test("a chatbot with no channels has none", () => {
    assert.deepEqual(connectedChannelsOf({}), []);
    assert.deepEqual(connectedChannelsOf(null), []);
  });

  test("a link or a widget counts only while it is enabled", () => {
    assert.deepEqual(connectedChannelsOf({ publicLink: { enabled: true } }), [
      "LINK",
    ]);
    assert.deepEqual(connectedChannelsOf({ publicLink: { enabled: false } }), []);
    assert.deepEqual(connectedChannelsOf({ widget: { enabled: true } }), [
      "WIDGET",
    ]);
    assert.deepEqual(connectedChannelsOf({ widget: { enabled: false } }), []);
  });

  test("a Telegram bot in ERROR answers nobody", () => {
    assert.deepEqual(
      connectedChannelsOf({ telegram: { status: "CONNECTED" } }),
      ["TELEGRAM"],
    );
    assert.deepEqual(connectedChannelsOf({ telegram: { status: "ERROR" } }), []);
  });

  test("all three, in the order the header shows them", () => {
    assert.deepEqual(
      connectedChannelsOf({
        publicLink: { enabled: true },
        widget: { enabled: true },
        telegram: { status: "CONNECTED" },
      }),
      ["LINK", "WIDGET", "TELEGRAM"],
    );
  });
});
