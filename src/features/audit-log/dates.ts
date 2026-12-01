// Days in the admin's own time zone, for the date filter of the audit log.
// No imports, so the tests can load this file directly.

/** Time zone of this browser (or of the server, when run there). */
export function currentTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** The calendar parts of a moment, as seen in a time zone. */
function partsInZone(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(date);
  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

/** How far the time zone is ahead of UTC at this moment, in milliseconds. */
function zoneOffsetMs(utcMs: number, timeZone: string) {
  const p = partsInZone(new Date(utcMs), timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/** "YYYY-MM-DD" of a moment in a time zone. */
export function dayInZone(date: Date, timeZone: string) {
  const p = partsInZone(date, timeZone);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** Moves a "YYYY-MM-DD" day forward or back. */
export function addDays(day: string, days: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Midnight at the start of a "YYYY-MM-DD" day in a time zone, as a UTC ISO string. */
export function startOfDayInZone(day: string, timeZone: string) {
  const [year, month, date] = day.split("-").map(Number);
  const guess = Date.UTC(year, month - 1, date);
  let result = guess - zoneOffsetMs(guess, timeZone);
  // Daylight saving: the offset at the real midnight can differ from the guess.
  result = guess - zoneOffsetMs(result, timeZone);
  return new Date(result).toISOString();
}

/** "UTC+7", "UTC+5:30" or "UTC" for a time zone at a moment. */
export function utcOffsetLabel(date: Date, timeZone: string) {
  const minutes = Math.round(zoneOffsetMs(date.getTime(), timeZone) / 60_000);
  if (minutes === 0) return "UTC";
  const sign = minutes > 0 ? "+" : "-";
  const hours = Math.floor(Math.abs(minutes) / 60);
  const rest = Math.abs(minutes) % 60;
  return `UTC${sign}${hours}${rest ? `:${String(rest).padStart(2, "0")}` : ""}`;
}
