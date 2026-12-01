// Unit tests for reading a server-sent event stream. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { parseFrame, readToken } from "../sse.ts";

describe("parseFrame", () => {
  test("reads the event name and its data", () => {
    assert.deepEqual(parseFrame("event: token\ndata: Hello"), {
      event: "token",
      data: "Hello",
    });
  });

  test("joins data lines, keeping the line breaks", () => {
    assert.deepEqual(parseFrame("event: token\ndata: one\ndata: two"), {
      event: "token",
      data: "one\ntwo",
    });
  });

  test("a keep-alive comment is not an event", () => {
    assert.equal(parseFrame(": heartbeat"), null);
    assert.equal(parseFrame(""), null);
  });

  test("data with no event name is a plain message", () => {
    assert.deepEqual(parseFrame('data: {"sessionId":"abc"}'), {
      event: "message",
      data: '{"sessionId":"abc"}',
    });
  });
});

describe("readToken", () => {
  test("plain text, a JSON string, and the two object shapes", () => {
    assert.equal(readToken("Hello"), "Hello");
    assert.equal(readToken('"Hello"'), "Hello");
    assert.equal(readToken('{"text":"Hello"}'), "Hello");
    assert.equal(readToken('{"token":"Hello"}'), "Hello");
  });
});
