import { intlLocale } from "@/i18n/locales";
// Text shown in the chatbot list.

/** "CS" for "Customer Support". Used in the avatar. */
export function chatbotInitials(name: string) {
  return name
    .split(" ")
    .map((word) => word[0])
    .filter(Boolean)
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * ISO date to a short "time ago" label.
 * `now` is a parameter so the server and the browser render the same text.
 */
export function formatLastActivity(iso: string | null, now: number) {
  if (!iso) return "Never";

  const passed = now - new Date(iso).getTime();
  if (passed < HOUR) {
    const minutes = Math.max(1, Math.floor(passed / MINUTE));
    return `${minutes} min ago`;
  }
  if (passed < DAY) {
    const hours = Math.floor(passed / HOUR);
    return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  }

  const days = Math.floor(passed / DAY);
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;

  return new Date(iso).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * ISO date to the list's short date, e.g. "Oct 9, 2026".
 * `locale` is the UI language (useLocale() or getLocale()). English without it.
 */
export function formatShortDate(iso: string, locale: string = "en-US") {
  return new Date(iso).toLocaleDateString(intlLocale(locale) === "en" ? "en-US" : locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
