// Unit tests for UI language codes. Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_LOCALE, toLocale } from "./locales.ts";

test("keeps supported codes", () => {
  assert.equal(toLocale("en"), "en");
  assert.equal(toLocale("km"), "km");
  assert.equal(toLocale("ko"), "ko");
});

test("reads region and upper-case codes", () => {
  assert.equal(toLocale("km-KH"), "km");
  assert.equal(toLocale("ko_KR"), "ko");
  assert.equal(toLocale("KO"), "ko");
});

test("falls back to English for unknown or empty values", () => {
  assert.equal(toLocale("fr"), DEFAULT_LOCALE);
  assert.equal(toLocale(""), DEFAULT_LOCALE);
  assert.equal(toLocale(undefined), DEFAULT_LOCALE);
  assert.equal(toLocale(null), DEFAULT_LOCALE);
});
