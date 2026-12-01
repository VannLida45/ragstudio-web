"use client";

import { useEffect, useState } from "react";
import { Ban, CircleOff, Link2Off, Pause, ShieldAlert } from "lucide-react";
import {
  GUEST_CHATBOT_FALLBACK,
  WIDGET_DOMAIN_NOT_ALLOWED,
  WIDGET_NOT_EMBEDDED,
  WIDGET_UNAVAILABLE,
} from "@/constants/guest-chat";
import { GUEST_MESSAGES } from "@/constants/messages";
import type { GuestChatSession, GuestChatbot } from "@/types/guest-chat";
import { openGuestChat } from "@/features/guest-chat/api";
import { embedderOrigin } from "@/features/guest-chat/embedder";
import { WidgetChatView } from "./widget-chat-view";

/**
 * Everything served inside the web widget iframe for one widget key:
 * the chat, or a short message when it cannot be used.
 *
 * Which websites may embed this page is decided by the `frame-ancestors`
 * header, set per request in src/proxy.ts. The API refuses a question from a
 * website that is not allowed with ORIGIN_NOT_ALLOWED.
 */
export function WidgetScreen({
  widgetKey,
  viewerBasePath,
}: {
  widgetKey: string;
  viewerBasePath: string;
}) {
  const basePath = `/w/${widgetKey}`;
  const [session, setSession] = useState<GuestChatSession | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  useEffect(() => {
    let current = true;

    openGuestChat(basePath)
      .then((result) => {
        if (!current) return;
        if (result.session) setSession(result.session);
        else setErrorCode(result.errorCode ?? "CHATBOT_UNAVAILABLE");
      })
      // A thrown fetch (the visitor went offline, the server did not answer)
      // used to leave `session` and `errorCode` both null, which is the
      // "still opening" state: the panel kept showing a chat that could
      // never send a question. It says so instead.
      .catch(() => {
        if (current) setErrorCode("NETWORK_ERROR");
      });

    return () => {
      current = false;
    };
  }, [basePath]);

  // "New chat" opens a new session too, so the chatbot also forgets the old
  // thread (the server keeps one per session). If opening fails, the old
  // session is kept so the guest can still chat.
  async function newSession() {
    const previous = session;
    setSession(null);
    const result = await openGuestChat(basePath);
    setSession(result.session ?? previous);
  }

  if (errorCode) return <WidgetUnavailable errorCode={errorCode} />;

  // The owner names and colours the widget on the Channels screen. Until the
  // API carries that, it comes with the session (see routes.ts); without it,
  // every widget reads the same way. The starter questions are real.
  // The chatbot's own name first, then the owner's page title, then "Assistant".
  const name = session?.chatbotName?.trim() || session?.pageTitle?.trim();
  const chatbot: GuestChatbot = {
    id: widgetKey,
    ...GUEST_CHATBOT_FALLBACK,
    name: name || GUEST_CHATBOT_FALLBACK.name,
    // "AI" belongs to the fallback name. A name of its own gives the avatar
    // its own letters.
    initials: name ? undefined : GUEST_CHATBOT_FALLBACK.initials,
    themeColor: session?.themeColor,
    status: "ACTIVE",
    starterQuestions: session?.starterQuestions ?? [],
  };

  return (
    <WidgetChatView
      chatbot={chatbot}
      viewerBasePath={viewerBasePath}
      basePath={basePath}
      session={session}
      onNewChat={newSession}
    />
  );
}

/** The chat cannot run: one short message filling the panel. */
function WidgetUnavailable({ errorCode }: { errorCode: string }) {
  if (errorCode === "CHATBOT_PAUSED") {
    return (
      <WidgetNotice
        icon={<Pause aria-hidden className="size-5" />}
        title={GUEST_MESSAGES.paused}
        description="Please check back later."
      />
    );
  }
  if (errorCode === "CHATBOT_DISABLED") {
    return (
      <WidgetNotice
        icon={<Ban aria-hidden className="size-5" />}
        title={GUEST_MESSAGES.disabled}
      />
    );
  }
  // Not the same thing as the widget being switched off: this website is not
  // on the chatbot's allowed-domains list, and only the owner can change that.
  if (errorCode === "ORIGIN_NOT_ALLOWED") {
    // No embedding website at all: the page was opened on its own, which the
    // API always refuses. That is a different thing to say than "this website
    // is not on the list".
    const notice = embedderOrigin()
      ? WIDGET_DOMAIN_NOT_ALLOWED
      : WIDGET_NOT_EMBEDDED;
    return (
      <WidgetNotice
        icon={<ShieldAlert aria-hidden className="size-5" />}
        title={notice.title}
        description={notice.description}
      />
    );
  }
  // The call never reached us. Nothing is wrong with the chatbot, so this
  // says the same thing as a widget that is switched off: try later.
  if (errorCode === "CHANNEL_UNAVAILABLE" || errorCode === "NETWORK_ERROR") {
    return (
      <WidgetNotice
        icon={<Link2Off aria-hidden className="size-5" />}
        title={WIDGET_UNAVAILABLE.title}
        description={WIDGET_UNAVAILABLE.description}
      />
    );
  }
  return (
    <WidgetNotice
      icon={<CircleOff aria-hidden className="size-5" />}
      title={GUEST_MESSAGES.deleted}
    />
  );
}

/** Short message filling the widget panel. */
function WidgetNotice({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div className="bg-card flex h-dvh flex-col items-center justify-center px-6 text-center">
      <span className="bg-danger-tint text-danger-text rounded-pill flex size-12 items-center justify-center">
        {icon}
      </span>
      <h1 className="text-s2 mt-4">{title}</h1>
      {description && (
        <p className="text-c1 text-ink-secondary mt-2">{description}</p>
      )}
    </div>
  );
}
