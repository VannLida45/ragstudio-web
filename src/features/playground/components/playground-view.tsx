"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, MessageSquare, SquarePen } from "lucide-react";
import { AppBreadcrumb } from "@/components/layout/app-breadcrumb";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PLAYGROUND_BLOCKED_STATUSES } from "@/constants/chatbot";
import { useTranslations } from "@/i18n/client";
import type { ChatbotStatus } from "@/constants/chatbot";
import type {
  PlaygroundChatbot,
  PlaygroundChatbotSummary,
} from "@/types/playground";
import {
  AccountToast,
  useAccountToast,
} from "@/features/account/components/account-toast";
import { usePlaygroundChat } from "@/features/playground/hooks";
import { ChatComposer } from "./chat-composer";
import { AssistantAnswer, UserBubble } from "./chat-message";
import { ChatbotPicker } from "./chatbot-picker";
import { RecentChatbots } from "./recent-chatbots";
import { GuestSourcesPanel } from "@/features/guest-chat/components/guest-sources-panel";
import { GuestDocumentPreview } from "@/features/guest-chat/components/guest-document-preview";
import { canOpenSources } from "@/features/guest-chat/sources";
import type { AnswerSource } from "@/types/answer-source";

type PlaygroundViewProps = {
  /** Every chatbot the owner has, for the picker. */
  chatbots: PlaygroundChatbotSummary[];
  recentIds: string[];
  /** The chatbot the page opened with, already loaded. */
  initialChatbot: PlaygroundChatbot | null;
};

/** The open sources panel: whose answer, and the citation that opened it. */
type OpenSources = { messageId: string; citation: number | null };

/** The document open in the viewer, and the citation it was opened from. */
type OpenDocument = { source: AnswerSource; citation: number };

const isBlocked = (bot: PlaygroundChatbotSummary) =>
  PLAYGROUND_BLOCKED_STATUSES.includes(bot.status);

export function PlaygroundView({
  chatbots,
  recentIds,
  initialChatbot,
}: PlaygroundViewProps) {
  const router = useRouter();
  const t = useTranslations("playground");
  const tCommon = useTranslations("common");
  // The chatbot being tested, with its model and starter questions. Only this
  // one is loaded, so the page does not fetch every chatbot's settings.
  const [chatbot, setChatbot] = useState<PlaygroundChatbot | null>(
    initialChatbot,
  );
  const chatbotId = chatbot?.id ?? null;

  const { messages, pending, send, reset, stop } = usePlaygroundChat(chatbot);
  // Which answer's sources are open, and which citation the owner came from.
  const [sourcesFor, setSourcesFor] = useState<OpenSources | null>(null);
  // The same as on the public link: a document opens in the viewer beside the
  // chat, the panel steps aside, and closing the document brings it back.
  const [reading, setReading] = useState<OpenDocument | null>(null);
  const [panelBehind, setPanelBehind] = useState<OpenSources | null>(null);
  // The owner's own file route serves the cited file (signed in, own chatbot).
  const viewerBasePath = chatbot
    ? `/chatbots/${chatbot.id}/knowledge-base/files`
    : "";
  // "Full document" is the only setting that lets a source be opened.
  const canOpen = chatbot ? canOpenSources(chatbot.sourceVisibility) : false;

  function openDocument(source: AnswerSource, citation: number) {
    setPanelBehind(sourcesFor);
    setSourcesFor(null);
    setReading({ source, citation });
  }

  function closeDocument() {
    setReading(null);
    if (panelBehind) setSourcesFor(panelBehind);
    setPanelBehind(null);
  }

  /** Forgets the open panel and document (new chat, another chatbot). */
  function clearSources() {
    setSourcesFor(null);
    setReading(null);
    setPanelBehind(null);
  }
  const [confirmReset, setConfirmReset] = useState(false);
  const toast = useAccountToast();

  // The page itself never scrolls here, only the chat list inside its box.
  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, []);

  // Keep the newest message in view.
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages.length, pending]);

  async function selectChatbot(id: string) {
    if (id === chatbotId) return;
    reset();
    clearSources();
    router.replace(`/playground?chatbot=${encodeURIComponent(id)}`, {
      scroll: false,
    });

    // Its model and starter questions come from our own route.
    // Only the name and status are known until the fetch below answers with
    // the model, the starter questions and the saved source visibility.
    const summary = chatbots.find((bot) => bot.id === id);
    if (summary) {
      setChatbot({
        ...summary,
        model: "",
        starterQuestions: [],
        sourceVisibility: "NAME_ONLY",
      });
    }

    const response = await fetch(`/api/chatbots/${id}`);
    if (!response.ok) return;
    setChatbot((await response.json()) as PlaygroundChatbot);
  }

  function confirmAndReset() {
    reset();
    clearSources();
    setConfirmReset(false);
    toast.show({
      tone: "success",
      title: t("toast.clearedTitle"),
      description: t("toast.clearedDescription"),
    });
  }

  const openSources = messages.find(
    (m) => m.id === sourcesFor?.messageId && m.role === "assistant",
  );

  const breadcrumb = [
    { label: t("breadcrumb.chatbots"), href: "/chatbots" },
    { label: t("breadcrumb.playground"), href: "/playground" },
    ...(chatbot ? [{ label: chatbot.name }] : []),
  ];

  const recent = recentIds
    .map((id) => chatbots.find((b) => b.id === id))
    .filter((b): b is PlaygroundChatbotSummary => Boolean(b));

  // The chatbot picker sits in the bar under the question box.
  const picker = (
    <ChatbotPicker
      chatbots={chatbots}
      value={chatbotId}
      onChange={selectChatbot}
    />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-hidden pt-8">
      <div className="flex items-center justify-between gap-4">
        <AppBreadcrumb items={breadcrumb} />
        {chatbot && !isBlocked(chatbot) && (
          <Button
            variant="outline"
            className="rounded-pill border-line text-btn-md h-10 shrink-0 px-4 shadow-none"
            disabled={messages.length === 0 && !pending}
            onClick={() => setConfirmReset(true)}
          >
            <SquarePen aria-hidden className="size-4" />
            {t("bot.newChat")}
          </Button>
        )}
      </div>

      {!chatbot ? (
        <section className="rounded-card-sm border-line bg-card flex min-h-0 flex-1 flex-col border">
          <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto p-8 text-center">
            <span className="rounded-small border-line bg-subtle flex size-16 items-center justify-center border">
              <MessageSquare aria-hidden className="text-ink size-6" />
            </span>
            <h2 className="text-h5 mt-5">{t("empty.title")}</h2>
            <p className="text-p2 text-ink-body mt-2 font-normal">
              {t("empty.description")}
            </p>
            <RecentChatbots chatbots={recent} onPick={selectChatbot} />
          </div>
          <div className="p-5 pt-0">
            <ChatComposer
              disabled
              placeholder={t("composer.placeholderNoChatbot")}
              onSend={() => {}}
              toolbar={picker}
            />
          </div>
        </section>
      ) : (
        <>
          {isBlocked(chatbot) ? (
            <PlaygroundUnavailable status={chatbot.status} picker={picker} />
          ) : (
            <div className="flex min-h-0 flex-1 gap-6">
              <section
                aria-label={t("chat.label")}
                className="rounded-card-sm border-line bg-card flex min-h-0 min-w-0 flex-1 flex-col border"
              >
                <div ref={scrollRef} className="flex-1 overflow-y-auto p-7">
                  {messages.length === 0 && !pending ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                      <h3 className="text-h5">{t("chat.startTitle")}</h3>
                      <p className="text-p2 text-ink-secondary mt-2 font-normal">
                        {t("chat.startDescription")}
                      </p>
                      {chatbot.starterQuestions.length > 0 && (
                        <div className="mt-5 flex flex-wrap justify-center gap-3">
                          {chatbot.starterQuestions.map((q) => (
                            <Button
                              key={q}
                              variant="outline"
                              size="sm"
                              className="rounded-pill border-line bg-card text-p4 h-10 px-5 shadow-none"
                              onClick={() => send(q)}
                            >
                              {q}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <ol className="space-y-8">
                      {messages.map((m) => (
                        <li key={m.id} className="motion-message-in">
                          {m.role === "user" ? (
                            <UserBubble text={m.text} />
                          ) : (
                            <AssistantAnswer
                              botName={chatbot.name}
                              answer={m.answer}
                              visibility={chatbot.sourceVisibility}
                              contextLimit={chatbot.maxContextTokens}
                              sourcesOpen={sourcesFor?.messageId === m.id}
                              activeCitation={
                                sourcesFor?.messageId === m.id
                                  ? sourcesFor.citation
                                  : null
                              }
                              onToggleSources={() =>
                                setSourcesFor((s) =>
                                  s?.messageId === m.id
                                    ? null
                                    : { messageId: m.id, citation: null },
                                )
                              }
                              // Like the public link: a chip opens its
                              // document when the chatbot shares documents,
                              // otherwise the panel at that source.
                              onOpenCitation={(citation) => {
                                const source = m.answer.sources.find(
                                  (s) => s.markerNo === citation,
                                );
                                if (canOpen && source) {
                                  openDocument(source, citation);
                                  return;
                                }
                                setSourcesFor({ messageId: m.id, citation });
                              }}
                            />
                          )}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
                <div className="p-5 pt-0">
                  <ChatComposer
                    onSend={send}
                    busy={pending}
                    onStop={stop}
                    toolbar={picker}
                  />
                </div>
              </section>

              {openSources?.role === "assistant" &&
                chatbot.sourceVisibility !== "HIDDEN" && (
                  <GuestSourcesPanel
                    sources={openSources.answer.sources}
                    visibility={chatbot.sourceVisibility}
                    channel="LINK"
                    viewerBasePath={viewerBasePath}
                    activeCitation={sourcesFor?.citation ?? null}
                    onClose={() => setSourcesFor(null)}
                    onOpenDocument={canOpen ? openDocument : undefined}
                    className="max-h-full"
                    resizable={false}
                  />
                )}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmReset}
        title={t("resetDialog.title")}
        description={t("resetDialog.description")}
        confirmLabel={tCommon("actions.reset")}
        cancelLabel={tCommon("actions.cancel")}
        tone="danger"
        onConfirm={confirmAndReset}
        onCancel={() => setConfirmReset(false)}
      />

      <GuestDocumentPreview
        source={reading?.source ?? null}
        citation={reading?.citation ?? null}
        viewerBasePath={viewerBasePath}
        onClose={closeDocument}
      />

      <AccountToast toast={toast.toast} onClose={toast.close} />
    </div>
  );
}

/** Shown instead of the chat: the playground is closed for these statuses. */
function PlaygroundUnavailable({
  status,
  picker,
}: {
  status: ChatbotStatus;
  /** Kept on screen, so the owner can switch to another chatbot. */
  picker: React.ReactNode;
}) {
  const t = useTranslations("playground.unavailable");
  const tComposer = useTranslations("playground.composer");
  const draft = status === "DRAFT";

  return (
    <section className="rounded-card-sm border-line bg-card flex min-h-0 flex-1 flex-col border">
      <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
        <span className="rounded-small bg-subtle border-line flex size-16 items-center justify-center border">
          <Lock aria-hidden className="text-ink-secondary size-6" />
        </span>
        <h3 className="text-h5 mt-5">
          {t(draft ? "draftTitle" : "disabledTitle")}
        </h3>
        <p className="text-p2 text-ink-body mt-2 font-normal">
          {t(draft ? "draftReason" : "disabledReason")}
        </p>
      </div>
      <div className="p-5 pt-0">
        <ChatComposer
          disabled
          placeholder={tComposer("placeholderNoChatbot")}
          onSend={() => {}}
          toolbar={picker}
        />
      </div>
    </section>
  );
}
