import type { NextRequest } from "next/server";
import { askGuestQuestion } from "@/features/guest-chat/routes";

/** Asks a question and streams the answer back. Public: no sign in. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  return askGuestQuestion(slug, await request.json(), null, request.signal);
}
