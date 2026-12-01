"use client";

// Asking in the Playground. The answer arrives as server-sent events through
// our own route: `status` events say what it is doing, `token` events carry
// the text, then `done` or `error`.

import type { AnswerDetails } from "@/types/answer-details";
import { readAnswerDetails } from "@/lib/answer-details";
import type { RetrievedSource } from "@/types/playground";
import { readAnswerSources } from "@/lib/answer-sources";
import { readAnswerStatus } from "@/lib/answer-status";
import type { AnswerStatus } from "@/types/answer-status";
import { readEvents, readField, readJson, readToken } from "@/lib/sse";

/** What the stream ended with. */
export type AskResult = {
  /** Kept for the next question, so the chatbot remembers the conversation. */
  sessionId: string | null;
  /** The passages behind the answer, from the `done` event. */
  sources: RetrievedSource[];
  /** Timings, model and tokens for the "…" under the answer; null when not sent. */
  details: AnswerDetails | null;
  /** Set when the stream ended with an error event. */
  errorCode?: string;
  /** True when Stop ended it: keep the text that arrived, show no error. */
  stopped?: boolean;
};

export type AskInput = {
  chatbotId: string;
  /** Left out for the first question of a session. */
  sessionId: string | null;
  question: string;
};

/**
 * Asks one question and calls `onToken` with each piece of the answer.
 *
 * The `done` event ends it: it carries the session id and the citations, which
 * `readSources` turns into the list the sources panel shows.
 */
export async function askPlayground(
  input: AskInput,
  onToken: (text: string) => void,
  /** Each step before the first word (searching, reading 4 sources…). */
  onStatus?: (status: AnswerStatus) => void,
  /** Aborted by Stop. */
  signal?: AbortSignal,
): Promise<AskResult> {
  try {
    return await read(input, onToken, onStatus, signal);
  } catch (error) {
    if (signal?.aborted) {
      return {
        sessionId: input.sessionId,
        sources: [],
        details: null,
        stopped: true,
      };
    }
    throw error;
  }
}

async function read(
  input: AskInput,
  onToken: (text: string) => void,
  onStatus: ((status: AnswerStatus) => void) | undefined,
  signal: AbortSignal | undefined,
): Promise<AskResult> {
  const response = await fetch("/api/chat/playground", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal,
  });

  if (!response.ok || !response.body) {
    const problem = await response.json().catch(() => null);
    return {
      sessionId: input.sessionId,
      sources: [],
      details: null,
      errorCode: problem?.errorCode ?? `HTTP_${response.status}`,
    };
  }

  let sessionId = input.sessionId;
  let sources: RetrievedSource[] = [];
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
      const id = readField(payload, "sessionId");
      if (id) sessionId = id;
      sources = readAnswerSources(payload);
      details = readAnswerDetails(payload);
      break;
    }
    if (event === "error") {
      return {
        sessionId,
        sources: [],
        details: null,
        errorCode: readField(readJson(data), "code") ?? "INTERNAL_ERROR",
      };
    }
  }

  return { sessionId, sources, details };
}
