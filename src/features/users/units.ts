// Storage units, UTC month ranges and sign-in times for the admin Users screens.
// No imports, so the tests can load this file directly.

/** Storage is shown in decimal GB, as on the other screens (1 GB = 1,000,000,000 bytes). */
export const BYTES_PER_GB = 1_000_000_000;

export function bytesToGb(bytes: number) {
  return bytes / BYTES_PER_GB;
}

export function gbToBytes(gb: number) {
  return Math.round(gb * BYTES_PER_GB);
}

/** Bytes in the largest unit they fill, one decimal: 45_000 → "45 KB", 2_340_000 → "2.3 MB", 0 → "0 GB". */
export function formatBytes(bytes: number) {
  if (bytes <= 0) return "0 GB";
  const units: [string, number][] = [
    ["TB", 1e12],
    ["GB", 1e9],
    ["MB", 1e6],
    ["KB", 1e3],
  ];
  const [label, size] = units.find(([, unitSize]) => bytes >= unitSize) ?? ["B", 1];
  return `${Number((bytes / size).toFixed(1))} ${label}`;
}

/** This month so far, as UTC days: the 1st and today ("2026-11-01", "2026-11-06"). */
export function monthToDate(now: Date) {
  const to = now.toISOString().slice(0, 10);
  return { from: `${to.slice(0, 8)}01`, to };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Day and time of a moment in a time zone. */
function partsInZone(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return {
    day: `${get("year")}-${get("month").padStart(2, "0")}-${get("day").padStart(2, "0")}`,
    time: `${get("hour")}:${get("minute")}`,
  };
}

/** "2026-03-12T02:00:00Z" → "12 Mar 2026", as the day falls in the time zone. */
export function formatDayInZone(iso: string, timeZone: string) {
  const [year, month, day] = partsInZone(new Date(iso), timeZone).day.split("-");
  return `${day} ${MONTHS[Number(month) - 1]} ${year}`;
}

/** "Today 09:12", "Yesterday", "08 Oct 2026" or "Never", in the viewer's time zone. */
export function formatLastLogin(iso: string | null, timeZone: string, now: Date) {
  if (!iso) return "Never";
  const login = partsInZone(new Date(iso), timeZone);
  const today = partsInZone(now, timeZone).day;
  const yesterday = partsInZone(new Date(now.getTime() - 86_400_000), timeZone).day;
  if (login.day === today) return `Today ${login.time}`;
  if (login.day === yesterday) return "Yesterday";
  return formatDayInZone(iso, timeZone);
}

/** "12 Mar 2026 · 09:42" in the time zone. */
export function formatDateTimeInZone(iso: string, timeZone: string) {
  const { time } = partsInZone(new Date(iso), timeZone);
  return `${formatDayInZone(iso, timeZone)} · ${time}`;
}
