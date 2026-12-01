import type { NextRequest } from "next/server";
import { openGuestSession } from "@/features/guest-chat/routes";

/** Opens a guest chat for this link. Public: no sign in. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const { guestId } = (await request.json().catch(() => ({}))) as {
    guestId?: string;
  };
  return openGuestSession(slug, guestId ?? null);
}
