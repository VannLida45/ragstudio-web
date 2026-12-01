"use client";

import { useCallback, useRef, useState } from "react";
import { GUEST_ERROR_FALLBACK, GUEST_ERRORS } from "@/constants/guest-chat";
import type {
  GuestChatSession,
  GuestFeedback,
  GuestMessage,
} from "@/types/guest-chat";
import { askGuest, sendAnswerFeedback } from "@/features/guest-chat/api";
import { localId } from "@/lib/local-id";

/**
 * Messages of one guest chat.
 *
 * Nothing is stored in the browser: "Add new chat" clears the thread and the
 * session keeps running, so the backend still counts one visitor.
 */
export function useGuestChat(basePath: string, session: GuestChatSession) {
  const [messages, setMessages] = useState<GuestMessage[]>([]);
  const [pending, setPending] = useState(false);
  // The answer being streamed, so Stop can end it.
  const controller = useRef<AbortController | null>(null);
  // Answers from a cleared chat are ignored.
  const thread = useRef(0);

  const send = useCallback(
    async (question: string) => {
      const text = question.trim();
      if (!text || pending) return;

      const current = thread.current;
      const answerId = localId();

      setMessages((m) => [
        ...m,
        { id: localId(), role: "user", text },
        {
          id: answerId,
          role: "assistant",
          answer: { text: "", streaming: true, sources: [], messageId: null },
          feedback: null,
          reported: false,
        },
      ]);
      setPending(true);
      const abort = new AbortController();
      controller.current = abort;

      /** Writes into the answer being streamed, and nothing else. */
      const update = (change: (message: GuestMessage) => GuestMessage) =>
        setMessages((m) =>
          m.map((message) =>
            message.id === answerId ? change(message) : message,
          ),
        );

      try {
        const result = await askGuest(
          basePath,
          session.sessionId,
          text,
          (token) => {
            if (thread.current !== current) return;
            update((message) =>
              message.role === "assistant"
                ? {
                    ...message,
                    answer: {
                      ...message.answer,
                      text: message.answer.text + token,
                    },
                  }
                : message,
            );
          },
          (status) => {
            if (thread.current !== current) return;
            update((message) =>
              message.role === "assistant"
                ? { ...message, answer: { ...message.answer, status } }
                : message,
            );
          },
          abort.signal,
        );

        if (thread.current !== current) return;
        if (result.stopped) {
          update((message) =>
            message.role === "assistant"
              ? {
                  ...message,
                  answer: {
                    ...message.answer,
                    streaming: false,
                    stopped: true,
                  },
                }
              : message,
          );
          return;
        }
        // The guest sees a friendly sentence; the real reason stays visible
        // in the browser console (F12) for whoever is testing.
        if (result.errorCode) console.warn("Answer failed:", result.errorCode);

        update((message) =>
          message.role === "assistant"
            ? {
                ...message,
                answer: {
                  ...message.answer,
                  streaming: false,
                  messageId: result.messageId,
                  sources: result.sources,
                  details: result.details,
                  errorCode: result.errorCode,
                  text: result.errorCode
                    ? (GUEST_ERRORS[result.errorCode] ?? GUEST_ERROR_FALLBACK)
                    : message.answer.text,
                },
              }
            : message,
        );
      } finally {
        if (controller.current === abort) controller.current = null;
        if (thread.current === current) setPending(false);
      }
    },
    [basePath, pending, session.sessionId],
  );

  /** Ends the answer being written; what arrived so far stays. */
  const stop = useCallback(() => controller.current?.abort(), []);

  const newChat = useCallback(() => {
    controller.current?.abort();
    thread.current++;
    setMessages([]);
    setPending(false);
  }, []);

  /**
   * Helpful or not helpful. The API takes one rating per answer.
   *
   * The answer is read from `messages` here, not from inside the setMessages
   * updater. React runs that updater while it renders, not while this runs,
   * so an id taken out of it was still empty by the time the rating was to be
   * sent and the thumb lit up without anything leaving the browser. Reporting
   * an answer always read `messages` this way, which is why reports reached
   * the API and ratings did not.
   */
  const rate = useCallback(
    (messageId: string, next: GuestFeedback) => {
      const rated = messages.find(
        (message) => message.id === messageId && message.role === "assistant",
      );
      if (!rated || rated.role !== "assistant") return;

      // Clicking the same thumb again removes it here. The API keeps the
      // first rating, which is why it is only sent once.
      setMessages((m) =>
        m.map((message) =>
          message.id === messageId && message.role === "assistant"
            ? { ...message, feedback: message.feedback === next ? null : next }
            : message,
        ),
      );

      // No id means the stream never finished, so the chat service has no
      // answer to attach a rating to.
      const apiMessageId = rated.answer.messageId;
      if (apiMessageId) void sendAnswerFeedback(basePath, apiMessageId, next);
    },
    [basePath, messages],
  );

  const markReported = useCallback((messageId: string) => {
    setMessages((m) =>
      m.map((message) =>
        message.id === messageId && message.role === "assistant"
          ? { ...message, reported: true }
          : message,
      ),
    );
  }, []);

  return { messages, pending, send, newChat, rate, markReported, stop };
}

/**
 * What a chat panel needs to run: the messages and the actions on them. The
 * widget panel normally makes its own from the guest endpoints; the owner's
 * live preview hands it one that runs on the Playground instead.
 */
export type GuestChatEngine = ReturnType<typeof useGuestChat>;
