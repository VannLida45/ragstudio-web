// Dates and small text helpers shown on the appeal screens.

import type { Locale } from "@/i18n/locales";
import type { AdminAppeal } from "@/types/appeal";

/**
 * Timezone used to print every appeal date.
 *
 * It is pinned on purpose. `toLocaleString` without a timezone uses the
 * runtime's own zone, so the server and the browser would print different
 * text for the same date and hydration would fail.
 *
 * TODO: use the signed-in user's timezone once the account profile has one.
 */
export const DISPLAY_TIME_ZONE = "Asia/Phnom_Penh";

/** The language tag used to print dates for each UI language. */
const DATE_LOCALE: Record<Locale, string> = {
  en: "en-US",
  // English date format: Chrome cannot write Khmer dates (see intlLocale).
  km: "en-US",
  ko: "ko-KR",
};

/**
 * "2026-10-19T09:15:00Z" -> "Oct 19, 2026 · 16:15".
 *
 * The admin screens stay English, so English is the default. The owner
 * screens pass the viewer's language ("2026년 10월 19일 · 16:15" in Korean).
 */
export function formatAppealDate(iso: string, locale: Locale = "en") {
  const date = new Date(iso);
  const tag = DATE_LOCALE[locale];
  const day = date.toLocaleDateString(tag, {
    timeZone: DISPLAY_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const time = date.toLocaleTimeString(tag, {
    timeZone: DISPLAY_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${day} · ${time}`;
}

/**
 * The chatbot line of the admin drawer: where the chatbot stands now, in the
 * admin's words. "Clinic FAQ · currently DISABLED" while the appeal waits,
 * "Shop Helper · now PAUSED (owner can resume it)" once it is approved.
 */
export function adminChatbotLine({ chatbot, status }: AdminAppeal) {
  if (status === "APPROVED") {
    return `${chatbot.name} · now ${chatbot.status} (owner can resume it)`;
  }
  if (status === "REJECTED") return `${chatbot.name} · still ${chatbot.status}`;
  return `${chatbot.name} · currently ${chatbot.status}`;
}
