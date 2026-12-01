import { NextResponse, type NextRequest } from "next/server";
import { loadAppealCounts } from "@/features/appeals/load";
import type { AppealCounts } from "@/types/appeal";

/**
 * The three numbers above the appeal table. `from` and `to` are this month in
 * the admin's own time zone, as UTC date-times, worked out in the browser.
 */
export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams;
  const from = new Date(search.get("from") ?? "");
  const to = new Date(search.get("to") ?? "");
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    return NextResponse.json({ errorCode: "VALIDATION_FAILED" }, { status: 400 });
  }
  // Each count fails on its own (null), so this never throws an ApiError.
  return NextResponse.json<AppealCounts>(
    await loadAppealCounts(from.toISOString(), to.toISOString()),
  );
}
