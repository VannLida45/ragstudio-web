import type { NextRequest } from "next/server";
import { reportGuestAnswer } from "@/features/guest-chat/routes";

/** Reports one answer. Public: no sign in. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; messageId: string }> },
) {
  const { slug, messageId } = await params;
  return reportGuestAnswer(slug, messageId, await request.json());
}
