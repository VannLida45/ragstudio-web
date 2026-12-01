import { ChannelActivityCard } from "@/features/platform-overview/components/channel-activity-card";
import { PageHeader } from "@/components/layout/page-header";
import { LlmStatusCard } from "@/features/platform-overview/components/llm-status-card";
import { SessionsCard } from "@/features/platform-overview/components/sessions-card";
import { getLlmCardModels } from "@/features/platform-overview/llm-card-models";
import { getMonitoring } from "@/features/platform-overview/monitoring";
import { ApiError } from "@/lib/api";
import { getAuditAdmins } from "@/services/admin-audit-log.service";
import { currentTimeZone } from "../dates";
import { buildAuditQuery, DEFAULT_AUDIT_FILTERS } from "../filters";
import { loadAuditLogs } from "../load";
import type { AuditLogInitial } from "../types";
import { AuditLogList } from "./audit-log-list";

function errorCodeOf(error: unknown) {
  return error instanceof ApiError ? error.errorCode : "INTERNAL_ERROR";
}

/** Admin "Audit log and monitoring": service health on top, then every admin action. */
export async function AuditLog() {
  // The 3 monitoring cards: the same data as on the Overview.
  const [monitoring, { models, defaults }] = await Promise.all([
    getMonitoring(),
    getLlmCardModels(),
  ]);

  // First page of the log, with the default filters. The server's time zone is
  // used here; the list asks again if the admin's browser is in another one.
  const timeZone = currentTimeZone();
  const query = buildAuditQuery(DEFAULT_AUDIT_FILTERS, 0, timeZone, new Date());
  const [logs, admins] = await Promise.allSettled([
    loadAuditLogs(query),
    getAuditAdmins(),
  ]);
  const initial: AuditLogInitial = {
    timeZone,
    query,
    logs: logs.status === "fulfilled" ? logs.value : null,
    errorCode: logs.status === "rejected" ? errorCodeOf(logs.reason) : null,
    // Without the admin list, the "Admin" filter only shows "All".
    admins: admins.status === "fulfilled" ? admins.value : [],
  };

  return (
    <div>
      <PageHeader
        title="Audit log and monitoring"
        description="Every admin action with its reason. Logs are read-only."
      />

      <div className="mt-8 flex flex-col gap-5">
        <div className="grid gap-5 xl:grid-cols-3">
          <SessionsCard sessions={monitoring.sessions} />
          <ChannelActivityCard today={monitoring.today} week={monitoring.week} />
          <LlmStatusCard llm={monitoring.llm} models={models} defaults={defaults} />
        </div>

        <AuditLogList initial={initial} />
      </div>
    </div>
  );
}
