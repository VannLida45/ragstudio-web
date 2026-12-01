"use client";

import { useEffect, useState } from "react";
import { ArrowUp, Plus, Sparkles, X } from "lucide-react";
import { RagStudioIcon } from "@/components/icons/ragstudio-icon";
import { InitialsAvatar } from "@/components/ui/initials-avatar";
import { GUEST_CHATBOT_FALLBACK } from "@/constants/guest-chat";
import { PLAYGROUND_BLOCKED_STATUSES } from "@/constants/chatbot";
import { useTranslations } from "@/i18n/client";
import { WidgetChatView } from "@/features/guest-chat/components/widget-chat-view";
import { themeStyle } from "@/features/guest-chat/theme";
import type { ChatbotStatus } from "@/types/chatbot";
import type { GuestChatbot } from "@/types/guest-chat";
import type { PlaygroundChatbot } from "@/types/playground";
import { isLightColor } from "../format";
import { usePreviewChat } from "../use-preview-chat";

type WidgetLivePreviewProps = {
  chatbotId: string;
  chatbotStatus: ChatbotStatus;
  /** The color being edited, before it is saved. */
  color: string;
  /** The title being edited (or the chatbot's name), before it is saved. */
  title: string;
  /** Shown in the fake address bar. */
  domain: string;
};

/**
 * The web widget as a visitor sees it, inside a small browser window, and it
 * answers. It is the real widget panel (WidgetChatView) running on the
 * owner's Playground, so it works before the widget has its code, a domain or
 * is switched on: the owner tries it here until they like it, then copies the
 * code. The title and color being edited show at once.
 */
export function WidgetLivePreview({
  chatbotId,
  chatbotStatus,
  color,
  title,
  domain,
}: WidgetLivePreviewProps) {
  const t = useTranslations("channels.widget.preview");
  const [open, setOpen] = useState(true);
  // The chatbot's starter questions and source visibility, as the Playground
  // reads them (our own route, signed in).
  const [details, setDetails] = useState<PlaygroundChatbot | null>(null);
  const [failed, setFailed] = useState(false);
  const blocked = PLAYGROUND_BLOCKED_STATUSES.includes(chatbotStatus);

  useEffect(() => {
    if (blocked) return;
    let current = true;
    fetch(`/api/chatbots/${chatbotId}`)
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((data: PlaygroundChatbot) => {
        if (current) setDetails(data);
      })
      .catch(() => {
        if (current) setFailed(true);
      });
    return () => {
      current = false;
    };
  }, [chatbotId, blocked]);

  const engine = usePreviewChat(details);
  const note = blocked ? t("notReady") : failed ? t("loadFailed") : null;

  const chatbot: GuestChatbot = {
    id: chatbotId,
    ...GUEST_CHATBOT_FALLBACK,
    name: title || GUEST_CHATBOT_FALLBACK.name,
    initials: undefined,
    themeColor: color,
    status: "ACTIVE",
    starterQuestions: details?.starterQuestions ?? [],
  };

  return (
    <div>
      <p className="text-p4 text-ink font-bold">{t("title")}</p>
      <p className="text-c1 text-ink-secondary">{t("textTry")}</p>

      <div className="rounded-small border-line bg-subtle relative mt-3 h-[46rem] overflow-hidden border">
        {/* The visitor's website: an address bar and a few grey lines. */}
        <div
          aria-hidden
          className="border-line bg-card flex items-center gap-2 border-b px-3 py-2"
        >
          <span className="flex gap-1">
            {[0, 1, 2].map((dot) => (
              <span key={dot} className="bg-muted size-2 rounded-full" />
            ))}
          </span>
          <span className="rounded-pill border-line text-c3 text-ink-secondary flex-1 truncate border px-3 py-1">
            {domain}
          </span>
        </div>
        <div aria-hidden className="flex flex-col gap-2 p-4">
          <span className="bg-skeleton h-3 w-1/3 rounded-xs" />
          <span className="bg-skeleton h-2 w-5/6 rounded-xs" />
          <span className="bg-skeleton h-2 w-3/4 rounded-xs" />
        </div>

        {/* Kept mounted while closed, so the conversation is still there. */}
        <div
          className={`rounded-small border-line shadow-elevated absolute top-12 right-4 bottom-20 left-4 z-10 overflow-hidden border transition-all duration-200 ${
            open
              ? "translate-y-0 opacity-100"
              : "pointer-events-none translate-y-2 opacity-0"
          }`}
          aria-hidden={!open}
        >
          {note || !details ? (
            <PanelLook
              title={chatbot.name}
              color={color}
              note={note ?? t("loading")}
            />
          ) : (
            <WidgetChatView
              chatbot={chatbot}
              // The owner's own file route serves a cited document.
              viewerBasePath={`/chatbots/${chatbotId}/knowledge-base/files`}
              basePath={`/w/preview-${chatbotId}`}
              session={{
                sessionId: "preview",
                starterQuestions: details.starterQuestions,
                sourceVisibility: details.sourceVisibility,
              }}
              engine={engine}
              preview
              fill
              onClose={() => setOpen(false)}
            />
          )}
        </div>

        {/* The owner's own color, so it is set inline, not with a token class. */}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label={open ? t("close") : t("open")}
          className="rounded-pill shadow-elevated absolute right-4 bottom-4 z-20 flex size-12 items-center justify-center transition-transform hover:scale-105 active:scale-95"
          style={{
            backgroundColor: color,
            color: isLightColor(color) ? "black" : "white",
          }}
        >
          {open ? (
            <X aria-hidden className="size-6" />
          ) : (
            // The same mark, at the same size, that widget.js draws in the
            // real bubble, so the preview is not a different icon.
            <RagStudioIcon className="h-7 w-auto" />
          )}
        </button>
      </div>

      <p className="text-c1 text-ink-secondary mt-2 flex items-center gap-2">
        <span
          aria-hidden
          className="border-line size-2.5 rounded-full border"
          style={{ backgroundColor: color }}
        />
        {/* The position is not editable yet: the bubble is always bottom right. */}
        {t("note", { color, position: t("bottomRight") })}
      </p>
    </div>
  );
}

/**
 * The widget panel drawn the way the real one looks, while it loads or when
 * the chatbot cannot answer yet (`note` says why).
 */
function PanelLook({
  title,
  color,
  note,
}: {
  title: string;
  color: string;
  note: string;
}) {
  return (
    <div
      aria-hidden
      style={themeStyle(color)}
      className="bg-card flex size-full flex-col"
    >
      <header className="border-line flex items-center gap-2.5 border-b px-4 py-3">
        <InitialsAvatar name={title} />
        <div className="min-w-0 flex-1">
          <p className="text-c2 text-ink truncate">{title}</p>
          <p className="text-c3 text-ink-secondary truncate">
            Online · answers from official documents
          </p>
        </div>
        <span className="rounded-pill bg-muted text-ink-secondary flex size-8 items-center justify-center">
          <Plus className="size-4" />
        </span>
      </header>
      <div className="flex min-h-0 flex-1 flex-col items-center px-4 pt-6 text-center">
        <span className="bg-accent-tint rounded-small flex size-10 items-center justify-center">
          <Sparkles className="text-accent size-5" />
        </span>
        <p className="text-s1 mt-4">How can I help?</p>
        <p className="text-c1 text-ink-secondary mt-2 max-w-60">{note}</p>
      </div>
      <div className="px-4 pb-4">
        <div className="rounded-input border-line bg-card flex items-center gap-2 border py-2 pr-2 pl-4">
          <span className="text-c2 text-ink-muted min-w-0 flex-1 truncate">
            Ask {title}…
          </span>
          <span className="bg-inverse text-on-inverse rounded-pill flex size-8 items-center justify-center opacity-60">
            <ArrowUp className="size-4" />
          </span>
        </div>
      </div>
    </div>
  );
}
