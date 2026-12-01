// Turns message keys into text, with i18next.
// Used by both sides: `server.ts` (Server Components) and `client.tsx`.
import { createInstance } from "i18next";
import type { Messages } from "@/messages";
import type { Locale } from "./locales";

/** "analytics.common.loading" for every text in the English messages. */
type LeafPath<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string
    ? `${P}${K}`
    : LeafPath<T[K], `${P}${K}.`>;
}[keyof T & string];

/** "analytics" and "analytics.common": every group of texts. */
type GroupPath<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string
    ? never
    : `${P}${K}` | GroupPath<T[K], `${P}${K}.`>;
}[keyof T & string];

/** i18next keeps plural texts as "key_one" and "key_other". Code asks for "key". */
type WithoutPlural<K> = K extends `${infer Base}_${
  | "zero"
  | "one"
  | "two"
  | "few"
  | "many"
  | "other"}`
  ? Base
  : K;

type MessagePath = WithoutPlural<LeafPath<Messages>>;

/** What useTranslations() and getTranslations() take, such as "analytics.trend". */
export type Namespace = GroupPath<Messages>;

/** The keys inside one namespace. TypeScript checks every t("...") against them. */
export type MessageKey<N extends Namespace> = MessagePath extends infer Path
  ? Path extends `${N}.${infer Key}`
    ? Key
    : never
  : never;

/** Values put into the text, such as { count: 3 }. `count` also picks the plural. */
export type MessageValues = Record<string, string | number>;

export type Translator<N extends Namespace> = (
  key: MessageKey<N>,
  values?: MessageValues,
) => string;

/**
 * Makes the `t` functions for one language.
 * The first part of a namespace is the message file ("analytics"), the rest is
 * a group inside that file ("trend").
 */
export function createTranslator(
  locale: Locale,
  messages: Messages,
  /** Language for {{count, number}}. Pass intlLocale(locale), see locales.ts. */
  numberLocale: string = locale,
) {
  const i18n = createInstance();
  // The texts are given here, so this finishes at once (nothing is loaded later).
  void i18n.init({
    lng: locale,
    resources: { [locale]: messages },
    initAsync: false,
    // React already escapes text, so i18next must not escape it again.
    interpolation: { escapeValue: false },
  });
  i18n.services.formatter?.add("number", (value, _lng, options) =>
    new Intl.NumberFormat(numberLocale, options).format(value),
  );

  return function translatorFor<N extends Namespace>(namespace: N): Translator<N> {
    const [file, ...group] = namespace.split(".");
    // Our own types above already check the key, so i18next gets plain strings.
    const t = i18n.getFixedT(locale, file, group.join(".") || undefined) as (
      key: string,
      values: MessageValues,
    ) => string;
    return (key, values) => t(key, values ?? {});
  };
}
