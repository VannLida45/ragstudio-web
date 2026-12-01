"use client";

// Guest chat calls. They go to this app's own /c/... and /w/... routes, which
// forward to the guest endpoints: the browser never calls the API itself.

import { readAnswerStatus } from "@/lib/answer-status";
import type { AnswerStatus } from "@/types/answer-status";
import type { AnswerDetails } from "@/types/answer-details";
import { readAnswerDetails } from "@/lib/answer-details";
import { readAnswerSources } from "@/lib/answer-sources";
import { readEvents, readField, readJson, readToken } from "@/lib/sse";
import { EMBED_ORIGIN_HEADER, embedderOrigin } from "./embedder";
import type { GuestSession } from "./routes";
import type {
  AnswerReport,
  GuestFeedback,
  GuestSource,
} from "@/types/guest-chat";

/** The id this browser chats under, so the backend sees one returning guest. */
const GUEST_ID_KEY = "ragstudio:guestId";

/**
 * The headers every guest call sends.
 *
 * A widget must say which website it is embedded on: the API checks that
 * against the chatbot's allowed domains and refuses anything else with
 * ORIGIN_NOT_ALLOWED. Our own server is the one that talks to the API, so the
 * browser hands it the origin here and the route handler passes it on.
 *
 * The public link page is not in an iframe, so it sends nothing, which is
 * what that channel expects.
 */
function guestHeaders(): Record<string, string> {
  const origin = embedderOrigin();
  return {
    "Content-Type": "application/json",
    ...(origin ? { [EMBED_ORIGIN_HEADER]: origin } : {}),
  };
}

function savedGuestId(): string | null {
  try {
    return window.localStorage.getItem(GUEST_ID_KEY);
  } catch {
    return null;
  }
}

function rememberGuestId(guestId: string) {
  try {
    window.localStorage.setItem(GUEST_ID_KEY, guestId);
  } catch {
    // Private window: the next visit simply counts as a new guest.
  }
}

export type OpenChatResult = {
  session?: GuestSession;
  /** Why the chat cannot be opened, e.g. CHATBOT_PAUSED. */
  errorCode?: string;
};

/**
 * Opens the chat behind a public link or a widget key.
 *
 * `basePath` is this guest page's own path, "/c/<slug>" or "/w/<key>", which
 * is also where its routes live.
 */
export async function openGuestChat(basePath: string): Promise<OpenChatResult> {
  const response = await fetch(`${basePath}/session`, {
    method: "POST",
    headers: guestHeaders(),
    body: JSON.stringify({ guestId: savedGuestId() }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    return { errorCode: payload?.errorCode ?? `HTTP_${response.status}` };
  }

  const session = payload as GuestSession;
  if (session.guestId) rememberGuestId(session.guestId);
  return { session };
}

export type AskGuestResult = {
  /** The id of this answer, for feedback and reports. */
  messageId: string | null;
  /** The sources behind the answer, as far as the chatbot shares them. */
  sources: GuestSource[];
  /** How fast the answer came, for the "…" under it; null when not sent. */
  details: AnswerDetails | null;
  errorCode?: string;
  /** True when Stop ended it: keep the text that arrived, show no error. */
  stopped?: boolean;
};

/** Asks one question and calls `onToken` with each piece of the answer. */
export async function askGuest(
  basePath: string,
  sessionId: string,
  question: string,
  onToken: (text: string) => void,
  /** Each step before the first word (searching, reading 4 sources…). */
  onStatus?: (status: AnswerStatus) => void,
  /** Aborted by Stop. */
  signal?: AbortSignal,
): Promise<AskGuestResult> {
  try {
    return await readGuest(
      basePath,
      sessionId,
      question,
      onToken,
      onStatus,
      signal,
    );
  } catch (error) {
    if (signal?.aborted) {
      return { messageId: null, sources: [], details: null, stopped: true };
    }
    throw error;
  }
}

async function readGuest(
  basePath: string,
  sessionId: string,
  question: string,
  onToken: (text: string) => void,
  onStatus: ((status: AnswerStatus) => void) | undefined,
  signal: AbortSignal | undefined,
): Promise<AskGuestResult> {
  const response = await fetch(`${basePath}/messages`, {
    method: "POST",
    headers: guestHeaders(),
    body: JSON.stringify({ sessionId, question }),
    signal,
  });

  if (!response.ok || !response.body) {
    const payload = await response.json().catch(() => null);
    return {
      messageId: null,
      sources: [],
      details: null,
      errorCode: payload?.errorCode ?? `HTTP_${response.status}`,
    };
  }

  let messageId: string | null = null;
  let sources: GuestSource[] = [];
  let details: AnswerDetails | null = null;

  for await (const { event, data } of readEvents(response.body)) {
    if (event === "token") {
      onToken(readToken(data));
      continue;
    }
    if (event === "status") {
      const status = readAnswerStatus(data);
      if (status) onStatus?.(status);
      continue;
    }
    if (event === "done") {
      const payload = readJson(data);
      messageId = readField(payload, "messageId");
      sources = readAnswerSources(payload);
      details = readAnswerDetails(payload);
      break;
    }
    if (event === "error") {
      return {
        messageId,
        sources: [],
        details: null,
        errorCode: readField(readJson(data), "code") ?? "INTERNAL_ERROR",
      };
    }
  }

  return { messageId, sources, details };
}

/** Helpful or not helpful. Once per answer: a second one is refused. */
export async function sendAnswerFeedback(
  basePath: string,
  messageId: string,
  feedback: GuestFeedback,
) {
  if (!feedback) return;
  await fetch(
    `${basePath}/messages/${encodeURIComponent(messageId)}/feedback`,
    {
      method: "POST",
      headers: guestHeaders(),
      body: JSON.stringify({ helpful: feedback === "HELPFUL" }),
    },
  );
}

/** Reports one answer as inaccurate or unhelpful. */
export async function reportAnswer(
  basePath: string,
  report: AnswerReport,
): Promise<{ errorCode?: string }> {
  const response = await fetch(
    `${basePath}/messages/${encodeURIComponent(report.messageId)}/reports`,
    {
      method: "POST",
      headers: guestHeaders(),
      body: JSON.stringify({
        type: report.reason,
        ...(report.comment ? { comment: report.comment } : {}),
      }),
    },
  );

  if (response.ok) return {};
  const payload = await response.json().catch(() => null);
  return { errorCode: payload?.errorCode ?? `HTTP_${response.status}` };
}
