// Reads for the admin audit log. Server side only.
import { AUDIT_ADMINS_PAGE_SIZE } from "@/constants/audit-log";
import type {
  AdminUserPage,
  AuditAdmin,
  AuditLogPage,
  AuditLogQuery,
} from "@/features/audit-log/types";
import { api } from "@/lib/api";

/** One page of the audit log, newest first. */
export function getAuditLogs(query: AuditLogQuery) {
  return api.get<AuditLogPage>("/api/admin/audit-logs", { params: query });
}

/** Every admin, for the "Admin" filter. One page of up to 100. */
export async function getAuditAdmins() {
  const page = await api.get<AdminUserPage>("/api/admin/users", {
    params: { role: "ADMIN", size: AUDIT_ADMINS_PAGE_SIZE },
  });
  return page.items;
}

/** Users by id, for the names of USER targets. A deleted user is not in the list. */
export async function getUsersByIds(userIds: string[]) {
  const page = await api.get<{ items: AuditAdmin[] }>("/api/admin/users", {
    params: { ids: userIds.join(","), size: userIds.length },
  });
  return page.items;
}
