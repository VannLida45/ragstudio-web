// Number formats used on the analytics screens.

export function formatNumber(value: number) {
  return value.toLocaleString("en-US");
}

/** 540 → "540 MB", 1100 → "1.1 GB". */
export function formatMegabytes(mb: number) {
  return mb >= 1000 ? `${formatGigabytes(mb / 1000)} GB` : `${mb} MB`;
}

/** 1.8 → "1.8", 2 → "2". */
export function formatGigabytes(gb: number) {
  return String(Math.round(gb * 10) / 10);
}

/**
 * Storage from the API, in bytes, in decimal units (1 GB = 1,000,000,000 bytes),
 * the same as the admin screens and the product's "5 GB" quota:
 * 0 → "0 B", 300 → "300 B", 1_500 → "1.5 KB", 1_500_000 → "1.5 MB",
 * 5_000_000_000 → "5 GB".
 * Small sizes are not rounded up to "1 KB", so rows and their total add up on screen.
 */
export function formatStorage(bytes: number) {
  const KB = 1000;
  const MB = KB * 1000;
  const GB = MB * 1000;
  if (bytes < KB) return `${Math.round(bytes)} B`;
  if (bytes < MB) return `${Math.round((bytes / KB) * 10) / 10} KB`;
  if (bytes < GB) return `${Math.round((bytes / MB) * 10) / 10} MB`;
  return `${formatGigabytes(bytes / GB)} GB`;
}

const MINUTE_MS = 60_000;

/**
 * How long ago the numbers were loaded: under a minute → null (show "just now"),
 * 5 min → "5 min ago", 2 hours → "2 hr ago", 3 days → "3 days ago".
 */
export function timeAgo(updatedAt: string, now: number) {
  const parts = timeAgoParts(updatedAt, now);
  if (!parts) return null;
  if (parts.unit === "minutes") return `${parts.count} min ago`;
  if (parts.unit === "hours") return `${parts.count} hr ago`;
  return `${parts.count} ${parts.count === 1 ? "day" : "days"} ago`;
}

/**
 * The same as timeAgo, as a number and a unit, so a translated screen can
 * write its own text (analytics.overview.ago.<unit>). Under a minute → null.
 */
export function timeAgoParts(
  updatedAt: string,
  now: number,
): { unit: "minutes" | "hours" | "days"; count: number } | null {
  const minutes = Math.floor((now - new Date(updatedAt).getTime()) / MINUTE_MS);
  if (minutes < 1) return null;
  if (minutes < 60) return { unit: "minutes", count: minutes };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { unit: "hours", count: hours };
  return { unit: "days", count: Math.floor(hours / 24) };
}

export function percentOf(part: number, whole: number) {
  return whole ? Math.round((part / whole) * 100) : 0;
}
