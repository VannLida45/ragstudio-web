import { intlLocale } from "@/i18n/locales";
/** "2026-09-02" → "Sep 2, 2026", written the way the UI language (`locale`) writes dates. */
export function formatDate(iso: string, locale: string = "en-US") {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(intlLocale(locale), {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** "Chann Sreypich" → "CS" */
export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

/** 1468006 → "1.4 MB" */
export function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
