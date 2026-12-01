// Calendar days in a time zone. No imports, so the tests can load this file directly.

/** True when `timeZone` is a name the browser and the server know, such as "Asia/Phnom_Penh". */
export function isTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Today in `timeZone`, as a Date at 00:00 UTC of that calendar day. Day math
 * written for UTC days (`setUTCDate`, `toISOString().slice(0, 10)`) then gives
 * the days of that time zone.
 *
 *   zoneToday(2026-11-16T20:00Z, "Asia/Phnom_Penh") → 2026-11-17T00:00Z
 */
export function zoneToday(now: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return new Date(`${parts}T00:00:00Z`);
}
