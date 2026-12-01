// App UI languages. Codes match the account API (`language` field).
// The chosen language is kept in a cookie so the server can render in it.

export const LOCALES = ["en", "km", "ko"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** Cookie that holds the UI language. */
export const LOCALE_COOKIE = "NEXT_LOCALE";

/** One year, in seconds. */
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** "km-KH" or "KM" → "km". Anything we do not support → the default. */
export function toLocale(value: string | null | undefined): Locale {
  const code = value?.split(/[-_]/)[0]?.toLowerCase();
  return LOCALES.find((locale) => locale === code) ?? DEFAULT_LOCALE;
}

/**
 * The language to give to `Intl` and `toLocaleString` for dates, numbers and lists.
 *
 * Khmer uses the English formats ("Nov 18, 2026", "1,234"). Node.js can write
 * Khmer dates but Chrome cannot, so the server and the browser would print
 * different text for the same date and hydration would fail.
 */
export function intlLocale(locale: string): string {
  return toLocale(locale) === "km" ? "en-US" : locale;
}

/** "PDF, DOCX or XLSX", with the UI language's word for "or". */
export function formatOrList(locale: string, items: readonly string[]): string {
  if (toLocale(locale) !== "km") {
    return new Intl.ListFormat(locale, { type: "disjunction" }).format(items);
  }
  // Written by hand for Khmer, for the same reason as intlLocale().
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} ឬ ${items[items.length - 1]}`;
}
