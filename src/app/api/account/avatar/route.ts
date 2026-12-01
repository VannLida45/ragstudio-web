import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { PHOTO_ERROR_MESSAGES, avatarUrl } from "@/constants/account";
import { ApiError } from "@/lib/api";
import { getMyAvatar, uploadMyAvatar } from "@/services/account.service";

// My profile photo. The API needs the sign-in token, so an <img> cannot load
// it straight from the Gateway: it loads it from here, and this route calls
// the one endpoint it knows.

/** Shows my photo. 404 when I have none (the screen shows initials). */
export async function GET() {
  try {
    const file = await getMyAvatar();
    return new NextResponse(file.body, {
      headers: {
        "Content-Type": file.headers.get("content-type") ?? "image/png",
        // The address holds ?v=<avatarKey>, which changes with every upload,
        // so the browser may keep this one. Only for this person.
        "Cache-Control": "private, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return new NextResponse(null, { status: error.status });
    }
    console.error("[avatar] could not be read:", error);
    return new NextResponse(null, { status: 500 });
  }
}

/**
 * Uploads or replaces my photo. A file goes through a route, not a server
 * action, which takes 1 MB by default. Answers with the new photo address.
 */
export async function PUT(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ errorCode: "VALIDATION_FAILED" }, { status: 400 });
  }

  // A new FormData, so only the field the API expects is sent on.
  const upload = new FormData();
  upload.append("file", file);

  try {
    const account = await uploadMyAvatar(upload);
    return NextResponse.json({ photoUrl: avatarUrl(account.avatarKey) });
  } catch (error) {
    // Always JSON with an error code: the dialog reads it to pick a message.
    if (error instanceof ApiError) {
      const errorCode =
        error.errorCode === "UNAUTHENTICATED" || error.errorCode in PHOTO_ERROR_MESSAGES
          ? error.errorCode
          : "PHOTO_SAVE_FAILED";
      return NextResponse.json({ errorCode }, { status: error.status });
    }
    console.error("[avatar] upload failed:", error);
    return NextResponse.json({ errorCode: "PHOTO_SAVE_FAILED" }, { status: 500 });
  }
}
