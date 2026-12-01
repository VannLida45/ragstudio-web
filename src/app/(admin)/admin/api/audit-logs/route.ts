import { NextResponse, type NextRequest } from "next/server";
import { parseAuditQuery } from "@/features/audit-log/filters";
import type { AuditLogPage } from "@/features/audit-log/types";
import { loadAuditLogs } from "@/features/audit-log/load";
import { ApiError } from "@/lib/api";

/**
 * One page of the audit log, for the list when its filters or page change.
 * It lives under /admin, so the route guard only lets admins in.
 */
export async function GET(request: NextRequest) {
  const query = parseAuditQuery(request.nextUrl.searchParams);
  if (!query) {
    return NextResponse.json({ errorCode: "VALIDATION_FAILED" }, { status: 400 });
  }

  try {
    return NextResponse.json<AuditLogPage>(await loadAuditLogs(query));
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        { errorCode: error.errorCode },
        { status: error.status },
      );
    }
    console.error("[audit-logs] failed:", (error as Error).message);
    return NextResponse.json({ errorCode: "INTERNAL_ERROR" }, { status: 500 });
  }
}
