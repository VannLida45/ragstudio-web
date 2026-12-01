"use client";

// UI language and text for Client Components.
import { createContext, useContext, useMemo } from "react";
import type { Messages } from "@/messages";
import { DEFAULT_LOCALE, intlLocale, type Locale } from "./locales";
import {
  createTranslator,
  type Namespace,
  type Translator,
} from "./translator";

type I18nValue = {
  locale: Locale;
  translatorFor: ReturnType<typeof createTranslator>;
};

const I18nContext = createContext<I18nValue | null>(null);

/**
 * Gives client components the same language and text as the server.
 * It is in the root layout, so every page has it.
 */
export function I18nProvider({
  locale,
  messages,
  children,
}: {
  locale: Locale;
  messages: Messages;
  children: React.ReactNode;
}) {
  const value = useMemo(
    () => ({
      locale,
      translatorFor: createTranslator(locale, messages, intlLocale(locale)),
    }),
    [locale, messages],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error("I18nProvider is missing above this component.");
  return value;
}

/** `const t = useTranslations("analytics")`, then `t("common.loading")`. */
export function useTranslations<N extends Namespace>(
  namespace: N,
): Translator<N> {
  const { translatorFor } = useI18n();
  return useMemo(() => translatorFor(namespace), [translatorFor, namespace]);
}

/** The UI language, such as "km". */
export function useLocale(): Locale {
  return useContext(I18nContext)?.locale ?? DEFAULT_LOCALE;
}
