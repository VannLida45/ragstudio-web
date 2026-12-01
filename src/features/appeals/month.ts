// "This month" for the appeal counts, in the admin's own time zone.

import { dayInZone, startOfDayInZone } from "@/features/audit-log/dates";

/**
 * This month in the time zone, as UTC date-times: the start of the 1st
 * (inclusive) and the start of the 1st of next month (exclusive).
 */
export function monthRange(now: Date, timeZone: string) {
  const today = dayInZone(now, timeZone);
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  const next =
    month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, "0")}-01`;
  return {
    from: startOfDayInZone(`${today.slice(0, 8)}01`, timeZone),
    to: startOfDayInZone(next, timeZone),
  };
}
