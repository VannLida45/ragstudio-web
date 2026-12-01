// Unit tests for the UI text (i18next). Run with: npm test
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { createTranslator } from "./translator.ts";

const LOCALES = ["en", "km", "ko"];
// Every message file: analytics, layout, common, account, ...
const FILES = readdirSync(new URL("../messages/en/", import.meta.url))
  .filter((name) => name.endsWith(".json"))
  .map((name) => name.replace(".json", ""));
const PLURAL = /_(zero|one|two|few|many|other)$/;

const read = (locale, file) =>
  JSON.parse(
    readFileSync(new URL(`../messages/${locale}/${file}.json`, import.meta.url)),
  );

const messages = Object.fromEntries(
  LOCALES.map((locale) => [
    locale,
    Object.fromEntries(FILES.map((file) => [file, read(locale, file)])),
  ]),
);

/** Every key as "analytics.common.loading". */
function keysOf(tree, prefix = "") {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string"
      ? [`${prefix}${key}`]
      : keysOf(value, `${prefix}${key}.`),
  );
}

const t = (locale, namespace) =>
  createTranslator(locale, messages[locale])(namespace);

describe("createTranslator", () => {
  test("reads a text, with or without a group in the namespace", () => {
    assert.equal(t("en", "analytics")("common.loading"), "Loading analytics");
    assert.equal(t("en", "analytics.common")("loading"), "Loading analytics");
    assert.equal(t("en", "layout.account")("signOut"), "Sign out");
  });

  test("puts values into the text", () => {
    assert.equal(
      t("en", "layout.account")("menu", { name: "Dara" }),
      "Account menu: Dara",
    );
    // Not escaped: React escapes text itself.
    assert.equal(
      t("en", "layout.account")("menu", { name: "<b>" }),
      "Account menu: <b>",
    );
  });

  test("English picks one or other from `count`, and groups big numbers", () => {
    const filter = t("en", "analytics.filter");
    assert.equal(filter("allScope", { count: 1 }), "all 1 chatbot");
    assert.equal(filter("allScope", { count: 2 }), "all 2 chatbots");
    assert.equal(
      t("en", "analytics.channelBreakdown")("messagesShare", {
        count: 12345,
        percent: 40,
      }),
      "12,345 messages · 40%",
    );
  });

  test("Khmer and Korean have one plural form", () => {
    assert.equal(
      t("km", "analytics.filter")("allScope", { count: 1 }),
      "Chatbot ទាំង 1",
    );
    assert.equal(
      t("ko", "analytics.filter")("allScope", { count: 3 }),
      "챗봇 3개 전체",
    );
  });
});

describe("message files", () => {
  const english = new Set(keysOf(messages.en));

  for (const locale of ["km", "ko"]) {
    test(`${locale}: every key also exists in English`, () => {
      const extra = keysOf(messages[locale]).filter(
        (key) => !english.has(key) && !english.has(key.replace(PLURAL, "_other")),
      );
      assert.deepEqual(extra, []);
    });

    test(`${locale}: a text that is plural in English ends with _other`, () => {
      const own = new Set(keysOf(messages[locale]));
      const wrong = [...english]
        .filter((key) => key.endsWith("_other"))
        .filter((key) => own.has(key.replace(PLURAL, "")));
      assert.deepEqual(wrong, []);
    });
  }

  test("no text still uses the old {name} or ICU plural format", () => {
    for (const locale of LOCALES) {
      for (const file of FILES) {
        const text = JSON.stringify(messages[locale][file]);
        assert.doesNotMatch(text, /(^|[^{])\{\w+\}([^}]|$)/, `${locale}/${file}`);
        assert.doesNotMatch(text, /, plural,/, `${locale}/${file}`);
      }
    }
  });
});
