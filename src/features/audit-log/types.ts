// Shapes of the data on the admin "Audit log and monitoring" page.
// They follow GET /api/admin/audit-logs and GET /api/admin/users (account Swagger).

import type { AuditAction, AuditTargetType } from "@/constants/audit-log";

/** One row of GET /api/admin/audit-logs. */
export type AuditEntry = {
  auditLogId: string;
  action: AuditAction;
  /** Not every action needs a reason. */
  reason: string | null;
  /** Free JSON object. Its keys differ by action. */
  details: Record<string, unknown> | null;
  /** UTC date and time, e.g. "2026-10-13T02:42:00Z". */
  createdAt: string;
  adminId: string;
  adminName: string | null;
  adminEmail: string | null;
  /** Null for SET_DEFAULT_QUOTA, which changes a platform setting. */
  targetType: AuditTargetType | null;
  targetName: string | null;
  targetUserId: string | null;
  targetChatbotId: string | null;
  targetAppealId: string | null;
  targetModelId: string | null;
};

export type AuditLogPage = {
  items: AuditEntry[];
  page: number;
  size: number;
  totalItems: number;
};

/** The fields of one row of GET /api/admin/users that the "Admin" filter uses. */
export type AuditAdmin = {
  userId: string;
  email: string;
  fullName: string | null;
};

export type AdminUserPage = {
  items: AuditAdmin[];
  page: number;
  size: number;
  totalItems: number;
};

/** Query sent to GET /api/admin/audit-logs. Empty fields are not sent. */
export type AuditLogQuery = {
  adminId?: string;
  action?: AuditAction;
  targetType?: AuditTargetType;
  /** UTC date and time, inclusive. */
  from?: string;
  /** UTC date and time, exclusive. */
  to?: string;
  /** Starts at 0. */
  page: number;
  size: number;
};

/** What the server loaded for the first page, handed to the list. */
export type AuditLogInitial = {
  /** Time zone the server used for the date filter. The browser may differ. */
  timeZone: string;
  query: AuditLogQuery;
  /** Null when the first load failed. */
  logs: AuditLogPage | null;
  errorCode: string | null;
  admins: AuditAdmin[];
};
