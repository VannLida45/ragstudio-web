import { NextResponse, type NextRequest } from "next/server";
import { APPEAL_STATUSES } from "@/constants/appeals";
import { loadAppealPage } from "@/features/appeals/load";
import { ApiError } from "@/lib/api";
import type { AdminAppealPage, AppealStatus } from "@/types/appeal";

/**
 * One page of the admin appeal table, for the list when its filter or page change.
 * It lives under /admin, so the route guard only lets admins in.
 */
export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams;
  const status = search.get("status") || undefined;
  const page = Number(search.get("page") ?? "0");
  if (
    (status && !(APPEAL_STATUSES as readonly string[]).includes(status)) ||
    !Number.isInteger(page) ||
    page < 0
  ) {
    return NextResponse.json({ errorCode: "VALIDATION_FAILED" }, { status: 400 });
  }

  try {
    return NextResponse.json<AdminAppealPage>(
      await loadAppealPage(status as AppealStatus | undefined, page),
    );
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        { errorCode: error.errorCode },
        { status: error.status },
      );
    }
    console.error("[appeals] failed:", (error as Error).message);
    return NextResponse.json({ errorCode: "INTERNAL_ERROR" }, { status: 500 });
  }
}
