"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight, Plus, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserBubble } from "@/components/ui/chat-bubble";
import { InitialsAvatar } from "@/components/ui/initials-avatar";
import {
  LocalThemeToggleButton,
  ThemeToggleButton,
} from "@/components/ui/theme-toggle";
import { Toast } from "@/components/ui/toast";
import {
  GUEST_FOOTER,
  GUEST_REPORT,
  GUEST_REPORT_NO_ANSWER,
  type ReportReason,
} from "@/constants/guest-chat";
import type { GuestChatSession, GuestChatbot } from "@/types/guest-chat";
import { reportAnswer } from "@/features/guest-chat/api";
import {
  reportOutcome,
  wasReported,
} from "@/features/guest-chat/report-feedback";
import { useGuestChat, type GuestChatEngine } from "@/features/guest-chat/hooks";
import { GuestComposer } from "./guest-composer";
import { ReportDialog } from "./report-dialog";
import { sourceVisibilityOf } from "../sources";
import { themeStyle } from "../theme";
import { WidgetAnswer } from "./widget-answer";

/**
 * The chat panel shown inside the web widget iframe. The host page sizes the
 * iframe, so the panel simply fills it.
 */
export function WidgetChatView({
  chatbot,
  viewerBasePath,
  basePath,
  session,
  onNewChat,
  engine,
  fill = false,
  onClose,
  preview = false,
}: {
  chatbot: GuestChatbot;
  viewerBasePath: string;
  /** This widget's own path, where its routes live: "/w/<key>". */
  basePath: string;
  /** The open chat. null while it is still being opened. */
  session: GuestChatSession | null;
  /** Opens a new session for "New chat", so the chatbot forgets the old thread. */
  onNewChat?: () => void;
  /**
   * Runs the chat instead of the guest endpoints: the owner's live preview on
   * the Channels screen, which answers through the Playground.
   */
  engine?: GuestChatEngine;
  /** Fills its box instead of the whole window (the preview's small frame). */
  fill?: boolean;
  /** The close button's action when the panel is not in a website's iframe. */
  onClose?: () => void;
  /**
   * The owner's preview: its light/dark button switches this panel only (not
   * the whole app), and answers have no rate or report buttons.
   */
  preview?: boolean;
}) {
  // Always called (a hook cannot be skipped); unused when an engine is given.
  const own = useGuestChat(
    basePath,
    session ?? { sessionId: "", starterQuestions: [] },
  );
  const { messages, pending, send, newChat, rate, markReported, stop } =
    engine ?? own;
  // Preview only: the panel's own theme, starting from the app's.
  const [panelTheme, setPanelTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    if (preview && document.documentElement.dataset.theme === "dark") {
      setPanelTheme("dark");
    }
  }, [preview]);
  const [reportFor, setReportFor] = useState<string | null>(null);
  // What the last report came back with, or null when none is showing.
  const [toast, setToast] = useState<{
    title: string;
    description: string;
  } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages.length, pending]);

  async function submitReport(reason: ReportReason, comment: string) {
    const messageId = reportFor;
    if (!messageId) return;
    setReportFor(null);
    const answer = messages.find(
      (m) => m.id === messageId && m.role === "assistant",
    );
    const apiMessageId =
      answer?.role === "assistant" ? answer.answer.messageId : null;

    // No id means the stream never finished, so the chat service has no
    // answer to attach a report to.
    if (!apiMessageId) {
      setToast(GUEST_REPORT_NO_ANSWER);
      return;
    }

    const { errorCode } = await reportAnswer(basePath, {
      messageId: apiMessageId,
      reason,
      comment,
    });

    const outcome = reportOutcome(errorCode);
    if (wasReported(outcome)) markReported(messageId);
    setToast(GUEST_REPORT[outcome]);
  }

  return (
    // themeStyle: the owner's colour for this widget, set on the whole panel,
    // so the avatar, the question bubble and the send button take it. The
    // default colour sets nothing, which keeps dark mode working.
    <div
      style={themeStyle(chatbot.themeColor)}
      data-theme={preview ? panelTheme : undefined}
      className={`bg-card text-ink-body flex w-full flex-col ${fill ? "h-full" : "h-dvh"}`}
    >
      <header className="border-line flex items-center gap-2.5 border-b px-4 py-3">
        <InitialsAvatar name={chatbot.name} initials={chatbot.initials} />
        <div className="min-w-0 flex-1">
          <p className="text-c2 text-ink truncate">{chatbot.name}</p>
          <p className="text-c3 text-ink-secondary truncate">
            Online · answers from official documents
          </p>
        </div>
        {preview ? (
          <LocalThemeToggleButton
            theme={panelTheme}
            onToggle={() =>
              setPanelTheme((theme) => (theme === "dark" ? "light" : "dark"))
            }
          />
        ) : (
          <ThemeToggleButton />
        )}
        <button
          type="button"
          onClick={() => {
            newChat();
            onNewChat?.();
            setReportFor(null);
          }}
          aria-label="Start a new chat"
          className="rounded-pill bg-muted text-ink-secondary hover:text-ink flex size-8 items-center justify-center transition-colors"
        >
          <Plus aria-hidden className="size-4" />
        </button>
        <CloseButton onClose={onClose} />
      </header>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 && !pending ? (
          <WidgetWelcome chatbot={chatbot} onPick={send} />
        ) : (
          <ol className="space-y-5">
            {messages.map((m) => (
              <li key={m.id} className="motion-message-in">
                {m.role === "user" ? (
                  <UserBubble text={m.text} />
                ) : (
                  <WidgetAnswer
                    viewerBasePath={viewerBasePath}
                    visibility={sourceVisibilityOf(
                      session?.sourceVisibility,
                      m.answer.sources,
                    )}
                    chatbot={chatbot}
                    message={m}
                    onRate={(next) => rate(m.id, next)}
                    onReport={() => setReportFor(m.id)}
                    feedback={!preview}
                  />
                )}
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="px-4 pb-4">
        <GuestComposer
          compact
          onSend={send}
          busy={pending}
          onStop={stop}
          placeholder={`Ask ${chatbot.name}...`}
          footer={GUEST_FOOTER.widget}
        />
      </div>

      <ReportDialog
        open={reportFor !== null}
        compact
        onCancel={() => setReportFor(null)}
        onSubmit={submitReport}
      />

      {toast && (
        <Toast
          // The widget's toast has one look; the title says which it is
          // ("Report sent" or "Report not sent").
          variant="dark"
          placement="bottom"
          dismissible={false}
          title={toast.title}
          description={toast.description}
          onClose={closeToast}
        />
      )}
    </div>
  );
}

/** First screen of the widget: what the bot can do plus a few questions. */
function WidgetWelcome({
  chatbot,
  onPick,
}: {
  chatbot: GuestChatbot;
  onPick: (question: string) => void;
}) {
  return (
    <div className="flex flex-col items-center px-2 pt-6 text-center">
      <span className="bg-accent-tint rounded-small flex size-10 items-center justify-center">
        <Sparkles aria-hidden className="text-accent size-5" />
      </span>
      <h1 className="text-s1 mt-4">How can I help?</h1>
      <p className="text-c1 text-ink-secondary mt-2">{chatbot.welcomeText}</p>

      {chatbot.starterQuestions.length > 0 && (
        <ul className="mt-5 w-full space-y-2.5">
          {chatbot.starterQuestions.map((question) => (
            <li key={question}>
              <button
                type="button"
                onClick={() => onPick(question)}
                className="rounded-small border-line bg-card hover:border-line-strong flex w-full items-center justify-between gap-3 border px-3.5 py-2.5 text-left transition-colors"
              >
                <span className="text-c2 text-ink">{question}</span>
                <ChevronRight
                  aria-hidden
                  className="text-ink-muted size-4 shrink-0"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Closing is the host page's job: the panel only asks for it.
 * The embed script listens for this message and hides the iframe.
 */
function CloseButton({ onClose }: { onClose?: () => void }) {
  function close() {
    if (onClose) {
      onClose();
      return;
    }
    if (window.parent === window) return;
    const origin = document.referrer
      ? new URL(document.referrer).origin
      : undefined;
    window.parent.postMessage(
      { type: "ragstudio:widget:close" },
      origin ?? "*",
    );
  }

  return (
    <button
      type="button"
      onClick={close}
      aria-label="Close chat"
      className="rounded-pill bg-muted text-ink-secondary hover:text-ink flex size-8 items-center justify-center transition-colors"
    >
      <X aria-hidden className="size-4" />
    </button>
  );
}
