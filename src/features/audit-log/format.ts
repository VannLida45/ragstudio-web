// Text helpers for the audit log screens. No imports, so the tests can load this file directly.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-10-13T09:42:00+07:00" → "13 Oct 2026 · 09:42". Shows the time as written, in any time zone. */
export function formatDateTime(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year} · ${iso.slice(11, 16)}`;
}

/** "2026-10-13T09:42:00+07:00" → "UTC+7". "+05:30" → "UTC+5:30". No offset → "". */
export function formatUtcOffset(iso: string) {
  const match = iso.slice(19).match(/^([+-])(\d{2}):(\d{2})$/);
  if (!match) return "";
  const [, sign, hours, minutes] = match;
  return `UTC${sign}${Number(hours)}${minutes === "00" ? "" : `:${minutes}`}`;
}

/** "2026-10-13T02:42:00Z" in "Asia/Phnom_Penh" → "13 Oct 2026 · 09:42". */
export function formatDateTimeInZone(iso: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${Number(get("day"))} ${MONTHS[Number(get("month")) - 1]} ${get("year")} · ${get("hour")}:${get("minute")}`;
}

/** "2026-10-01" → "01 Oct 2026". */
export function formatDay(day: string) {
  const [year, month, date] = day.split("-");
  return `${date} ${MONTHS[Number(month) - 1]} ${year}`;
}

/** "Lyda Admin" → "LA". */
export function initials(name: string) {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** A details key in plain words: "previousStatus" → "Previous status", "new_quota" → "New quota". */
export function detailLabel(key: string) {
  const words = key
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** A details value as plain text. Lists and objects are shown as JSON text. */
export function detailValue(value: unknown) {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

type Details = Record<string, unknown>;

function isObject(value: unknown): value is Details {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** 55_500_000_000 → "55.5 GB", 2_340_000 → "2.3 MB" (decimal, as on the other admin screens). */
function formatBytes(bytes: number) {
  const units: [string, number][] = [["TB", 1e12], ["GB", 1e9], ["MB", 1e6], ["KB", 1e3]];
  const [label, size] = units.find(([, unitSize]) => bytes >= unitSize) ?? ["B", 1];
  return `${Number((bytes / size).toFixed(1))} ${label}`;
}

/** One value, with sizes in bytes ("maxStorageBytes") shown as GB or MB. */
function rowValue(key: string, value: unknown) {
  return /bytes$/i.test(key) && typeof value === "number" ? formatBytes(value) : detailValue(value);
}

/** The label without a "Bytes" ending, which the value already shows: "maxStorageBytes" → "Max storage". */
function rowLabel(key: string) {
  return detailLabel(key.replace(/_?bytes$/i, "") || key);
}

/**
 * The rows of "Full details". A `from` and `to` pair becomes one row per
 * field ("Max bots: 30 → 111"). Other objects are opened one level
 * ("Quota · Max bots"). Sizes in bytes show as GB or MB.
 */
export function detailRows(details: Details | null): { label: string; value: string }[] {
  if (!details) return [];
  const rows: { label: string; value: string }[] = [];
  const { from, to, ...rest } = details;
  const entries = Object.entries(details);

  if (isObject(from) && isObject(to)) {
    for (const key of new Set([...Object.keys(from), ...Object.keys(to)])) {
      rows.push({
        label: rowLabel(key),
        value: `${rowValue(key, from[key])} → ${rowValue(key, to[key])}`,
      });
    }
  }

  for (const [key, value] of isObject(from) && isObject(to) ? Object.entries(rest) : entries) {
    if (isObject(value)) {
      for (const [subKey, subValue] of Object.entries(value)) {
        rows.push({ label: `${detailLabel(key)} · ${rowLabel(subKey)}`, value: rowValue(subKey, subValue) });
      }
    } else {
      rows.push({ label: rowLabel(key), value: rowValue(key, value) });
    }
  }
  return rows;
}
