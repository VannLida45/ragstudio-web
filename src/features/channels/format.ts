// Dates shown on the channels screen.
// `locale` is the UI language ("en", "km", "ko"), from useLocale().

import { intlLocale } from "@/i18n/locales";
import { DISPLAY_TIME_ZONE } from "@/features/appeals/format";

/** "2026-10-08T08:42:00Z" -> "Oct 8, 2026, 03:42 PM". Pinned timezone, so server and browser agree. */
export function formatDateTime(iso: string, locale: string = "en-US") {
  return new Date(iso).toLocaleString(intlLocale(locale), {
    timeZone: DISPLAY_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "2026-10-06T10:02:00Z" -> "Oct 6, 2026". */
export function formatDay(iso: string, locale: string = "en-US") {
  return new Date(iso).toLocaleDateString(intlLocale(locale), {
    timeZone: DISPLAY_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** "Oct 14" — used for "Stopped receiving Oct 14". */
export function formatDayMonth(iso: string, locale: string = "en-US") {
  return new Date(iso).toLocaleDateString(intlLocale(locale), {
    timeZone: DISPLAY_TIME_ZONE,
    day: "numeric",
    month: "short",
  });
}

/** "Oct 31, 2026". */
export function formatDate(iso: string, locale: string = "en-US") {
  return new Date(iso).toLocaleDateString(intlLocale(locale), {
    timeZone: DISPLAY_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Value of <input type="datetime-local"> -> ISO date. The input is read in DISPLAY_TIME_ZONE (UTC+7, no summer time). */
export function fromDateTimeInput(value: string) {
  return value ? new Date(`${value}:00+07:00`).toISOString() : null;
}

/** ISO date -> value for <input type="datetime-local"> ("2026-10-31T23:59"). */
export function toDateTimeInput(iso: string | null) {
  if (!iso) return "";
  // sv-SE prints "2026-10-31 23:59", which is the input format with a space.
  return new Date(iso)
    .toLocaleString("sv-SE", {
      timeZone: DISPLAY_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
    .replace(" ", "T");
}

/** True for a light color, so text on top of it should be dark. `hex` is "#rrggbb". */
export function isLightColor(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}


/** "7482910355:AAF…" -> "7482••••…••Qx4". Shows only the ends of a saved token. */
export function maskToken(hint: string) {
  const [start, end] = hint.split("…");
  return `${start}${"•".repeat(28)}${end ?? ""}`;
}
