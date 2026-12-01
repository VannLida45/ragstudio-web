"use client";

import { useEffect, useRef, useState } from "react";
import { UserBubble } from "@/components/ui/chat-bubble";
import {
  GUEST_FOOTER,
  GUEST_REPORT,
  GUEST_REPORT_NO_ANSWER,
  type ReportReason,
} from "@/constants/guest-chat";
import type {
  GuestChannel,
  GuestChatSession,
  GuestChatbot,
  GuestSource,
} from "@/types/guest-chat";
import {
  AccountToast,
  useAccountToast,
} from "@/features/account/components/account-toast";
import { reportAnswer } from "@/features/guest-chat/api";
import {
  reportOutcome,
  wasReported,
} from "@/features/guest-chat/report-feedback";
import { useGuestChat } from "@/features/guest-chat/hooks";
import { GuestAnswer } from "./guest-answer";
import { GuestChatHeader } from "./guest-chat-header";
import { GuestComposer } from "./guest-composer";
import { GuestDocumentPreview } from "./guest-document-preview";
import { canOpenSources, sourceVisibilityOf } from "../sources";
import { themeStyle } from "../theme";
import { GuestSourcesPanel } from "./guest-sources-panel";
import { GuestWelcome } from "./guest-welcome";
import { ReportDialog } from "./report-dialog";

type GuestChatViewProps = {
  chatbot: GuestChatbot;
  channel: GuestChannel;
  /** Base path of the built-in document viewer, e.g. "/c/kshrd/d". */
  viewerBasePath: string;
  /** This guest page's own path, where its routes live: "/c/<slug>". */
  basePath: string;
  /** The open chat. null while it is still being opened. */
  session: GuestChatSession | null;
  /** Opens a new session for "New chat", so the chatbot forgets the old thread. */
  onNewChat?: () => void;
};

type OpenSources = { messageId: string; citation: number | null };
/** The document being read beside the chat, and the citation it came from. */
type OpenDocument = { source: GuestSource; citation: number };

export function GuestChatView({
  chatbot,
  channel,
  viewerBasePath,
  basePath,
  session,
  onNewChat,
}: GuestChatViewProps) {
  const { messages, pending, send, newChat, rate, markReported, stop } =
    useGuestChat(
      basePath,
      // The composer is disabled until the chat is open, so nothing is sent
      // with this stand-in session id.
      session ?? { sessionId: "", starterQuestions: [] },
    );
  const [sources, setSources] = useState<OpenSources | null>(null);
  const [reading, setReading] = useState<OpenDocument | null>(null);
  // The panel that was open when a document was opened, so closing the
  // document brings it back where the guest left it.
  const [panelBehind, setPanelBehind] = useState<OpenSources | null>(null);

  /** The document takes the panel's place while it is open. */
  function openDocument(source: GuestSource, citation: number) {
    setPanelBehind(sources);
    setSources(null);
    setReading({ source, citation });
  }

  function closeDocument() {
    setReading(null);
    if (panelBehind) setSources(panelBehind);
    setPanelBehind(null);
  }
  const [reportFor, setReportFor] = useState<string | null>(null);
  const toast = useAccountToast();

  // Keep the newest message in view.
  const scrollRef = useRef<HTMLElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages.length, pending]);

  function startNewChat() {
    newChat();
    onNewChat?.();
    setSources(null);
    setReading(null);
    setPanelBehind(null);
    setReportFor(null);
  }

  async function submitReport(reason: ReportReason, comment: string) {
    const messageId = reportFor;
    if (!messageId) return;
    setReportFor(null);
    // The API knows the answer by its own id, which came with the stream.
    const answer = messages.find(
      (m) => m.id === messageId && m.role === "assistant",
    );
    const apiMessageId =
      answer?.role === "assistant" ? answer.answer.messageId : null;

    // No id means the stream never finished, so the chat service has no
    // answer to attach a report to.
    if (!apiMessageId) {
      toast.show({ tone: "danger", ...GUEST_REPORT_NO_ANSWER });
      return;
    }

    const { errorCode } = await reportAnswer(basePath, {
      messageId: apiMessageId,
      reason,
      comment,
    });

    const outcome = reportOutcome(errorCode);
    if (wasReported(outcome)) markReported(messageId);
    toast.show({
      tone: wasReported(outcome) ? "success" : "danger",
      ...GUEST_REPORT[outcome],
    });
  }

  const openPanelFor = messages.find(
    (m) => m.id === sources?.messageId && m.role === "assistant",
  );

  /**
   * What the chatbot shares, for one answer: its "Source visibility" setting
   * when the session sends it, and otherwise what the answer itself shows.
   */
  const visibilityOfAnswer = (answerSources: GuestSource[]) =>
    sourceVisibilityOf(session?.sourceVisibility, answerSources);

  const openVisibility =
    openPanelFor?.role === "assistant"
      ? visibilityOfAnswer(openPanelFor.answer.sources)
      : "HIDDEN";

  /**
   * Whether a document can be read beside the chat, for one answer.
   *
   * Only the public link does this: the widget is in an iframe, where a
   * slide-over would be trapped in a small frame. Asked per answer, because
   * the open panel may belong to a different one.
   *
   * "Name only" opens nothing, whatever a source happens to carry: that is
   * the owner's setting in the Configuration tab.
   */
  const canPreviewOf = (sources: GuestSource[]) =>
    channel !== "WIDGET" && canOpenSources(visibilityOfAnswer(sources));

  const canPreview = canPreviewOf(
    openPanelFor?.role === "assistant" ? openPanelFor.answer.sources : [],
  );

  return (
    // Fixed to the window, not h-dvh: the chat is the whole page, the list
    // inside it is the only thing that scrolls, and the question box stays on
    // the bottom edge. With h-dvh a browser that kept an old viewport height
    // (after a resize, or while the page is pinch-zoomed) left the box
    // sitting in the middle of the window with the page scrolling behind it.
    // themeStyle: the owner's color for this link, set on the whole chat, so
    // the avatar, the question bubble and the send button take it. The default
    // color sets nothing, which keeps dark mode working.
    <div
      style={themeStyle(chatbot.themeColor)}
      className="fixed inset-0 flex flex-col"
    >
      <GuestChatHeader
        chatbot={chatbot}
        channel={channel}
        onNewChat={startNewChat}
      />

      {/* The chat and the sources stand side by side, each scrolling on its
          own. The panel used to sit inside the scrolling chat, so reading a
          long answer carried the sources up and out of sight. */}
      <div className="flex min-h-0 flex-1">
        <div className="flex min-h-0 flex-1 flex-col">
          <main ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
            {messages.length === 0 && !pending ? (
              <GuestWelcome chatbot={chatbot} onPick={send} />
            ) : (
              <div className="mx-auto w-full max-w-content px-6 py-8">
                <ol className="space-y-8">
                  {messages.map((m) => (
                    <li key={m.id} className="motion-message-in">
                      {m.role === "user" ? (
                        <UserBubble text={m.text} />
                      ) : (
                        <GuestAnswer
                          chatbot={chatbot}
                          message={m}
                          channel={channel}
                          sourcesOpen={sources?.messageId === m.id}
                          activeCitation={
                            sources?.messageId === m.id
                              ? sources.citation
                              : null
                          }
                          onToggleSources={() =>
                            setSources((s) =>
                              s?.messageId === m.id
                                ? null
                                : { messageId: m.id, citation: null },
                            )
                          }
                          // Clicking the marker reads the document it points at.
                          // When the document cannot be opened, it falls back to
                          // the sources panel, highlighted on that citation.
                          onOpenCitation={(citation) => {
                            // By its number: an answer can cite (2) and (4)
                            // without ever citing (1) or (3).
                            const source = m.answer.sources.find(
                              (s) => s.markerNo === citation,
                            );
                            if (canPreviewOf(m.answer.sources) && source) {
                              openDocument(source, citation);
                              return;
                            }
                            setSources({ messageId: m.id, citation });
                          }}
                          onOpenDocument={
                            canPreviewOf(m.answer.sources)
                              ? openDocument
                              : undefined
                          }
                          documentOpen={reading !== null}
                          visibility={visibilityOfAnswer(m.answer.sources)}
                          viewerBasePath={viewerBasePath}
                          onRate={(next) => rate(m.id, next)}
                          onReport={() => setReportFor(m.id)}
                        />
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </main>

          <div className="px-6 pb-4">
            <div className="mx-auto w-full max-w-4xl">
              <GuestComposer
                onSend={send}
                busy={pending}
                onStop={stop}
                placeholder={`Ask ${chatbot.name} or search official documents...`}
                footer={
                  <>
                    {GUEST_FOOTER.grounding}
                    <span aria-hidden>·</span>
                    {GUEST_FOOTER.poweredBy}
                  </>
                }
              />
            </div>
          </div>
        </div>

        {/* "Hidden" has no panel: the answer offers no way to open one,
            and a panel left open from an earlier answer closes with it. */}
        {openPanelFor?.role === "assistant" && openVisibility !== "HIDDEN" && (
          <GuestSourcesPanel
            sources={openPanelFor.answer.sources}
            viewerBasePath={viewerBasePath}
            visibility={openVisibility}
            channel={channel}
            activeCitation={sources?.citation ?? null}
            onClose={() => setSources(null)}
            // The widget sits in an iframe, where a slide-over would be
            // trapped in a small frame, so it keeps opening a browser tab.
            onOpenDocument={canPreview ? openDocument : undefined}
          />
        )}
      </div>

      <GuestDocumentPreview
        source={reading?.source ?? null}
        citation={reading?.citation ?? null}
        viewerBasePath={viewerBasePath}
        onClose={closeDocument}
      />

      <ReportDialog
        open={reportFor !== null}
        onCancel={() => setReportFor(null)}
        onSubmit={submitReport}
      />

      <AccountToast toast={toast.toast} onClose={toast.close} />
    </div>
  );
}
