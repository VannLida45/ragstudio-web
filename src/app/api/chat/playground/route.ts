import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ApiError, streamPost } from "@/lib/api";

/**
 * The Playground question, and the answer streamed back.
 *
 * Streaming cannot go through a server action, so it goes through here: the
 * browser posts to this route, this route makes the one call it knows, and
 * the events are passed straight back.
 */
export async function POST(request: NextRequest) {
  const { chatbotId, sessionId, question } = (await request.json()) as {
    chatbotId?: string;
    sessionId?: string | null;
    question?: string;
  };

  if (!chatbotId || !question) {
    return NextResponse.json(
      { errorCode: "VALIDATION_FAILED" },
      { status: 400 },
    );
  }

  try {
    const answer = await streamPost(
      "/api/chat/playground",
      {
        chatbotId,
        question,
        // A new session starts when this is left out.
        ...(sessionId ? { sessionId } : {}),
      },
      {
        // Stop in the browser closes this request; passing it on closes the
        // call to chat-service too, which stops the model.
        signal: request.signal,
      },
    );

    return new Response(answer.body, {
      status: answer.status,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        { errorCode: error.errorCode },
        { status: error.status },
      );
    }
    throw error;
  }
}
