// Turns the filters on screen into the query for GET /api/admin/audit-logs,
// and reads that query back from the URL of our own route.

import {
  AUDIT_ACTIONS,
  AUDIT_FILTER_ALL,
  AUDIT_PAGE_SIZE,
  AUDIT_TARGET_TYPES,
  type AuditAction,
  type AuditDateRange,
  type AuditTargetType,
} from "@/constants/audit-log";
import { addDays, dayInZone, startOfDayInZone } from "./dates";
import type { AuditLogQuery } from "./types";

export type AuditFilters = {
  adminId: string;
  action: string;
  target: string;
  range: AuditDateRange;
  /** Only used when range is "custom". "YYYY-MM-DD", both days included. Empty = no limit. */
  from: string;
  to: string;
};

export const DEFAULT_AUDIT_FILTERS: AuditFilters = {
  adminId: AUDIT_FILTER_ALL,
  action: AUDIT_FILTER_ALL,
  target: AUDIT_FILTER_ALL,
  range: "30d",
  from: "",
  to: "",
};

/**
 * The API query for the filters. Days start at midnight in `timeZone`.
 * `from` is inclusive and `to` is exclusive, so a custom range ends at the
 * midnight after its last day.
 */
export function buildAuditQuery(
  filters: AuditFilters,
  page: number,
  timeZone: string,
  now: Date,
): AuditLogQuery {
  const today = dayInZone(now, timeZone);
  let fromDay = "";
  let toDay = "";
  if (filters.range === "today") fromDay = today;
  if (filters.range === "7d") fromDay = addDays(today, -6);
  if (filters.range === "30d") fromDay = addDays(today, -29);
  if (filters.range === "custom") {
    fromDay = filters.from;
    toDay = filters.to ? addDays(filters.to, 1) : "";
  }

  const query: AuditLogQuery = { page, size: AUDIT_PAGE_SIZE };
  if (filters.adminId !== AUDIT_FILTER_ALL) query.adminId = filters.adminId;
  if (filters.action !== AUDIT_FILTER_ALL) query.action = filters.action as AuditAction;
  if (filters.target !== AUDIT_FILTER_ALL) query.targetType = filters.target as AuditTargetType;
  if (fromDay) query.from = startOfDayInZone(fromDay, timeZone);
  if (toDay) query.to = startOfDayInZone(toDay, timeZone);
  return query;
}

/** The query as URL text, for our own route. */
export function auditQueryToSearch(query: AuditLogQuery) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  return search.toString();
}

/** True when both queries ask for the same rows. */
export function sameAuditQuery(a: AuditLogQuery, b: AuditLogQuery) {
  return auditQueryToSearch(a) === auditQueryToSearch(b);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Reads the query from our route's URL. Only known fields with valid values
 * are kept, and the page size is always ours. Returns null for a bad value.
 */
export function parseAuditQuery(search: URLSearchParams): AuditLogQuery | null {
  const page = Number(search.get("page") ?? "0");
  if (!Number.isInteger(page) || page < 0) return null;
  const query: AuditLogQuery = { page, size: AUDIT_PAGE_SIZE };

  const adminId = search.get("adminId");
  if (adminId) {
    if (!UUID.test(adminId)) return null;
    query.adminId = adminId;
  }

  const action = search.get("action");
  if (action) {
    if (!(AUDIT_ACTIONS as readonly string[]).includes(action)) return null;
    query.action = action as AuditAction;
  }

  const targetType = search.get("targetType");
  if (targetType) {
    if (!(AUDIT_TARGET_TYPES as readonly string[]).includes(targetType)) return null;
    query.targetType = targetType as AuditTargetType;
  }

  for (const key of ["from", "to"] as const) {
    const value = search.get(key);
    if (!value) continue;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    query[key] = date.toISOString();
  }

  return query;
}
