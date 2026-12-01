import { NextResponse, type NextRequest } from "next/server";
import {
  MODERATION_FILTER_ALL,
  MODERATION_SORTS,
  MODERATION_STATUSES,
  type ModerationSort,
} from "@/constants/moderation";
import { loadReportedChatbots } from "@/features/moderation/load";
import type {
  ModerationStatusFilter,
  ReportedChatbotsData,
} from "@/features/moderation/types";
import { ApiError } from "@/lib/api";

const SORT_VALUES = MODERATION_SORTS.map((option) => option.value as string);
const STATUS_VALUES: string[] = [MODERATION_FILTER_ALL, ...MODERATION_STATUSES];

/**
 * One page of the Moderation table, for the list when its status, sort or page change.
 * It lives under /admin, so the route guard only lets admins in.
 */
export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams;
  const sort = search.get("sort") ?? MODERATION_SORTS[0].value;
  const status = search.get("status") ?? MODERATION_FILTER_ALL;
  const page = Number(search.get("page") ?? "0");
  if (
    !SORT_VALUES.includes(sort) ||
    !STATUS_VALUES.includes(status) ||
    !Number.isInteger(page) ||
    page < 0
  ) {
    return NextResponse.json({ errorCode: "VALIDATION_FAILED" }, { status: 400 });
  }

  try {
    return NextResponse.json<ReportedChatbotsData>(
      await loadReportedChatbots({
        sort: sort as ModerationSort,
        status: status as ModerationStatusFilter,
        page,
      }),
    );
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        { errorCode: error.errorCode },
        { status: error.status },
      );
    }
    console.error("[moderation] failed:", (error as Error).message);
    return NextResponse.json({ errorCode: "INTERNAL_ERROR" }, { status: 500 });
  }
}
