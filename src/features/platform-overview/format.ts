// Number helpers for the Overview and the monitoring cards. No imports, so the tests can load this file.

type ChannelCount = { channel: string; messages: number };

/** Change from `previous` to `current` in percent, one decimal. Null when `previous` is 0. */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

/**
 * The busiest channel of this week, and its change against last week.
 * Null when no channel had a message this week. `percent` is null when that
 * channel had no message last week.
 */
export function weeklyChange(
  current: ChannelCount[],
  previous: ChannelCount[],
): { channel: string; percent: number | null } | null {
  const busiest = [...current]
    .filter((item) => item.messages > 0)
    .sort((a, b) => b.messages - a.messages)[0];
  if (!busiest) return null;
  const before =
    previous.find((item) => item.channel === busiest.channel)?.messages ?? 0;
  const percent = percentChange(busiest.messages, before);
  return {
    channel: busiest.channel,
    percent: percent === null ? null : Math.round(percent),
  };
}

/** The UTC day of `date`, and the UTC day `days` before it, as "2026-11-06". */
export function utcDay(date: Date, daysBefore = 0) {
  const day = new Date(date);
  day.setUTCDate(day.getUTCDate() - daysBefore);
  return day.toISOString().slice(0, 10);
}

/** 820 → "820 ms", 1240 → "1.2 s". */
export function formatLatency(ms: number) {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
}

/** "2026-11-16T07:00:00Z" → "14:00" in the time zone. */
export function timeInZone(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}
