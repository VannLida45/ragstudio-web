import { NextResponse, type NextRequest } from "next/server";
import { parseUsersQuery } from "@/features/users/filters";
import { loadUsersPage } from "@/features/users/load";
import type { UsersPageData } from "@/features/users/types";
import { ApiError } from "@/lib/api";

/**
 * One page of the Users table, for the list when its filters or page change.
 * It lives under /admin, so the route guard only lets admins in.
 */
export async function GET(request: NextRequest) {
  const query = parseUsersQuery(request.nextUrl.searchParams);
  if (!query) {
    return NextResponse.json({ errorCode: "VALIDATION_FAILED" }, { status: 400 });
  }

  try {
    return NextResponse.json<UsersPageData>(await loadUsersPage(query, new Date()));
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        { errorCode: error.errorCode },
        { status: error.status },
      );
    }
    console.error("[users] failed:", (error as Error).message);
    return NextResponse.json({ errorCode: "INTERNAL_ERROR" }, { status: 500 });
  }
}
