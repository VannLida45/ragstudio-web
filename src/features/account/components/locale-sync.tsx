"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/i18n/client";
import { syncUiLanguage } from "@/actions/account.action";
import type { Locale } from "@/i18n/locales";

/**
 * The language saved on the account wins over the cookie in this browser
 * (for example, after signing in on a new computer). Renders nothing.
 */
export function LocaleSync({ saved }: { saved?: Locale }) {
  const locale = useLocale();
  const router = useRouter();

  useEffect(() => {
    if (!saved || saved === locale) return;
    syncUiLanguage(saved).then(() => router.refresh());
  }, [saved, locale, router]);

  return null;
}
