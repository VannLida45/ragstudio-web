// What the guest route handlers do. The public link and the widget call the
// same guest endpoints, so both sets of routes are thin wrappers around this.
//
// Guests are not signed in: /public/... paths need no token, and the client
// in lib/ sends none for them.

import { NextResponse } from "next/server";
import type { SourceVisibility } from "@/constants/guest-chat";
import { getChannelBranding } from "@/features/channels/store";
import { api, ApiError, streamPost } from "@/lib/api";
import { DOCUMENT_ID, sendFile } from "@/lib/file-proxy";
import { getGuestSourceAddress } from "@/services/guest-chat.service";

/** The session a guest chats in: GuestSessionResponse. */
export type GuestSession = {
  sessionId: string;
  /** Stable across visits, so the backend can tell one guest from another. */
  guestId: string;
  starterQuestions: string[];
  /** The chatbot's name (chat-service GuestSessionResponse.chatbotName). */
  chatbotName?: string | null;
  /**
   * The chatbot's "Source visibility" setting.
   *
   * NO-API: waiting for GuestSessionResponse.sourceVisibility. The guest
   * endpoints do not send it yet, so it arrives undefined and the guest pages
   * read the answer instead. Passed straight through when it does arrive.
   */
  sourceVisibility?: SourceVisibility;
  /**
   * What the owner set on the Channels screen for this link.
   *
   * NO-API: the public-link endpoints have no field for either, so they come
   * from the mock store in features/channels/store.ts. When the API carries
   * them, read them from the session the Gateway sends and drop the store.
   */
  pageTitle?: string;
  themeColor?: string;
  /**
   * The @username of the Telegram bot connected to this chatbot, which the
   * chat header turns into a button and a QR code.
   *
   * NO-API: waiting for GuestSessionResponse.telegramBotUsername. The owner's
   * side already reads it (TelegramResponse.botUsername), but no guest
   * endpoint sends it, so it arrives undefined and the button is not shown.
   * Passed straight through when it does arrive.
   */
  telegramBotUsername?: string;
};

function problem(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { errorCode: error.errorCode },
      { status: error.status },
    );
  }
  throw error;
}

function base(publicToken: string) {
  return `/public/chat/${encodeURIComponent(publicToken)}`;
}

/**
 * What the Gateway is told about the website a widget sits on.
 *
 * Only the browser knows it, so the guest page sends it to us and we pass it
 * on as the `Origin` header the API reads. The API matches it against the
 * chatbot's allowed domains and answers ORIGIN_NOT_ALLOWED when it does not
 * match. Nothing is sent for the public link, which has no such list.
 */
function embedHeaders(embedOrigin: string | null) {
  return embedOrigin ? { headers: { Origin: embedOrigin } } : undefined;
}

/** Opens a chat. `guestId` is sent back when this browser has chatted before. */
export async function openGuestSession(
  publicToken: string,
  guestId: string | null,
  embedOrigin: string | null = null,
) {
  try {
    const session = await api.post<GuestSession>(
      `${base(publicToken)}/sessions`,
      guestId ? { guestId } : {},
      embedHeaders(embedOrigin),
    );

    // The owner's title and color for this link, which the guest endpoints
    // do not carry (see the type above).
    const branding = await getChannelBranding(publicToken);

    // The last characters only: the token is what the link keeps private.
    // This says which link was opened and which chatbot answered it.
    // The embedding website is named in full: the API matches it against the
    // allowed domains, so when a widget is refused this line is what says
    // which address was checked. It is a public website, not a secret.
    console.log(
      `[guest] session for …${publicToken.slice(-6)}` +
        ` · returning guest: ${guestId ? "yes" : "no"}` +
        ` · embedded on: ${embedOrigin ?? "(not embedded)"}` +
        ` · starter questions: ${session.starterQuestions?.length ?? 0}`,
    );

    return NextResponse.json<GuestSession>({ ...session, ...(branding ?? {}) });
  } catch (error) {
    // The one failure the owner can fix themselves: the website the widget
    // is on is not in its allowed domains. Saying which address was sent is
    // the difference between a five-minute fix and a long hunt.
    if (error instanceof ApiError && error.errorCode === "ORIGIN_NOT_ALLOWED") {
      console.warn(
        `[guest] widget refused: ${embedOrigin ?? "(no website sent)"}` +
          ` is not in the allowed domains of …${publicToken.slice(-6)}`,
      );
    }
    return problem(error);
  }
}

/** Asks a question. The answer is streamed straight back to the browser. */
export async function askGuestQuestion(
  publicToken: string,
  body: { sessionId?: string; question?: string },
  embedOrigin: string | null = null,
  /** The browser's request: Stop aborts it, and the abort is passed on. */
  signal?: AbortSignal,
) {
  if (!body.sessionId || !body.question) {
    return NextResponse.json(
      { errorCode: "VALIDATION_FAILED" },
      { status: 400 },
    );
  }

  try {
    const answer = await streamPost(
      `${base(publicToken)}/messages`,
      { sessionId: body.sessionId, question: body.question },
      { ...embedHeaders(embedOrigin), signal },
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
    return problem(error);
  }
}

/** Helpful or not helpful, once per answer. */
export async function rateGuestAnswer(
  publicToken: string,
  messageId: string,
  helpful: boolean,
  embedOrigin: string | null = null,
) {
  try {
    await api.post(
      `${base(publicToken)}/messages/${encodeURIComponent(messageId)}/feedback`,
      { helpful },
      embedHeaders(embedOrigin),
    );
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return problem(error);
  }
}

/**
 * Sends the file of one cited document to the reader.
 *
 * The Gateway answers with the file's own address, which is on a private
 * network the reader's browser cannot reach. `sendFile` reads it on our
 * server and passes it on, so the reader only ever sees our address.
 *
 * `typeHint` is the type the page read from the document name, used only when
 * the file itself does not say.
 */
export async function openGuestSource(
  publicToken: string,
  documentId: string,
  page: number | null,
  typeHint: string | null,
) {
  if (!DOCUMENT_ID.test(documentId)) {
    return NextResponse.json(
      { errorCode: "VALIDATION_FAILED" },
      { status: 400 },
    );
  }

  try {
    const address = await getGuestSourceAddress(publicToken, documentId, page);
    return sendFile(
      address,
      typeHint,
      `guest source for …${publicToken.slice(-6)}`,
    );
  } catch (error) {
    return problem(error);
  }
}

/** Reports one answer as inaccurate or unhelpful. */
export async function reportGuestAnswer(
  publicToken: string,
  messageId: string,
  body: { type?: string; comment?: string },
  embedOrigin: string | null = null,
) {
  if (body.type !== "INACCURATE" && body.type !== "UNHELPFUL") {
    return NextResponse.json(
      { errorCode: "VALIDATION_FAILED" },
      { status: 400 },
    );
  }

  try {
    return NextResponse.json(
      await api.post(
        `${base(publicToken)}/messages/${encodeURIComponent(messageId)}/reports`,
        { type: body.type, ...(body.comment ? { comment: body.comment } : {}) },
        embedHeaders(embedOrigin),
      ),
    );
  } catch (error) {
    return problem(error);
  }
}
