// UI language and text for Server Components, server actions and services.
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { loadMessages, type Messages } from "@/messages";
import {
  LOCALES,
  LOCALE_COOKIE,
  intlLocale,
  toLocale,
  type Locale,
} from "./locales";
import {
  createTranslator,
  type Namespace,
  type Translator,
} from "./translator";

/** First supported language in the browser's Accept-Language list, if any. */
function fromBrowser(acceptLanguage: string | null): Locale | undefined {
  if (!acceptLanguage) return undefined;
  for (const part of acceptLanguage.split(",")) {
    const code = part.split(";")[0].trim().split("-")[0].toLowerCase();
    const match = LOCALES.find((locale) => locale === code);
    if (match) return match;
  }
  return undefined;
}

/**
 * The UI language of this request. We do not put the language in the URL.
 * Order: the cookie (the user's choice), then the browser's language, then English.
 */
export const getLocale = cache(async (): Promise<Locale> => {
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()]);
  const saved = cookieStore.get(LOCALE_COOKIE)?.value;
  return saved
    ? toLocale(saved)
    : (fromBrowser(headerList.get("accept-language")) ?? toLocale(undefined));
});

/** All UI text in the language of this request. */
export async function getMessages(): Promise<Messages> {
  return loadMessages(await getLocale());
}

// The texts never change while the server runs, so each language is set up once.
const translators = new Map<Locale, Promise<ReturnType<typeof createTranslator>>>();

function translatorOf(locale: Locale) {
  let translator = translators.get(locale);
  if (!translator) {
    translator = loadMessages(locale).then((messages) =>
      createTranslator(locale, messages, intlLocale(locale)),
    );
    translators.set(locale, translator);
  }
  return translator;
}

/** `const t = await getTranslations("analytics")` in async server code. */
export async function getTranslations<N extends Namespace>(
  namespace: N,
): Promise<Translator<N>> {
  const translatorFor = await translatorOf(await getLocale());
  return translatorFor(namespace);
}
