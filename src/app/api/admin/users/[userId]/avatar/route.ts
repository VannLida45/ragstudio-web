import { NextResponse } from "next/server";
import { ApiError } from "@/lib/api";
import { getUserAvatar } from "@/services/admin-user.service";

// A user's profile photo for the admin screens. The API needs the sign-in
// token, so an <img> cannot load it straight from the Gateway: it loads it
// from here. The Gateway checks that the caller is an admin.

/** Shows the user's photo. 404 when there is none (the screen shows initials). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const { userId } = await params;
  try {
    const file = await getUserAvatar(userId);
    return new NextResponse(file.body, {
      headers: {
        "Content-Type": file.headers.get("content-type") ?? "image/png",
        // The address holds ?v=<avatarKey>, which changes with every upload,
        // so the browser may keep this one. Only for this admin.
        "Cache-Control": "private, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return new NextResponse(null, { status: error.status });
    }
    console.error("[admin avatar] could not be read:", error);
    return new NextResponse(null, { status: 500 });
  }
}
