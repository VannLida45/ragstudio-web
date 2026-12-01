"use client";

import { useEffect, useState } from "react";
import { GUEST_CHATBOT_FALLBACK } from "@/constants/guest-chat";
import type {
  GuestChannel,
  GuestChatSession,
  GuestChatbot,
} from "@/types/guest-chat";
import { openGuestChat } from "@/features/guest-chat/api";
import { GuestChatView } from "./guest-chat-view";
import { GuestUnavailable, type UnavailableReason } from "./guest-unavailable";

/**
 * Whole guest chat for one link or widget key.
 *
 * Opening the chat is the first call: it says whether guests may chat at all
 * and brings back the starter questions. It runs in the browser, not on the
 * server, so a page prefetch does not start a session and the same visitor
 * keeps the guest id saved in this browser.
 */
export function GuestChatScreen({
  slug,
  channel,
  viewerBasePath,
}: {
  slug: string;
  channel: GuestChannel;
  viewerBasePath: string;
}) {
  const basePath = channel === "WIDGET" ? `/w/${slug}` : `/c/${slug}`;
  const [session, setSession] = useState<GuestChatSession | null>(null);
  const [reason, setReason] = useState<UnavailableReason | null>(null);

  useEffect(() => {
    let current = true;

    openGuestChat(basePath).then((result) => {
      if (!current) return;
      if (result.session) {
        setSession(result.session);
        return;
      }
      setReason(unavailableReason(result.errorCode));
    });

    return () => {
      current = false;
    };
  }, [basePath]);

  // The owner names and colours this page on the Channels screen. Until the
  // API carries that, it comes with the session (see routes.ts); without it,
  // every public chat reads the same way. The starter questions are real.
  // The chatbot's own name first, then the owner's page title, then "Assistant".
  const name = session?.chatbotName?.trim() || session?.pageTitle?.trim();

  // Browser tab: the server only knows the owner's page title (or
  // "Assistant"); the chatbot's name arrives with the session, so the tab
  // takes it then. An owner's page title still wins.
  const tabTitle = session?.pageTitle?.trim() || session?.chatbotName?.trim();
  useEffect(() => {
    if (tabTitle) document.title = tabTitle;
  }, [tabTitle]);
  const chatbot: GuestChatbot = {
    id: slug,
    ...GUEST_CHATBOT_FALLBACK,
    name: name || GUEST_CHATBOT_FALLBACK.name,
    // "AI" belongs to the fallback name. A name of its own gives the avatar
    // its own letters.
    initials: name ? undefined : GUEST_CHATBOT_FALLBACK.initials,
    themeColor: session?.themeColor,
    status: "ACTIVE",
    starterQuestions: session?.starterQuestions ?? [],
    // NO-API: waiting for GuestSessionResponse.telegramBotUsername. Undefined
    // until then, which keeps the Telegram button out of the header.
    telegramBotUsername: session?.telegramBotUsername,
  };

  // "New chat" opens a new session too, so the chatbot also forgets the old
  // thread (the server keeps one per session). If opening fails, the old
  // session is kept so the guest can still chat.
  async function newSession() {
    const previous = session;
    setSession(null);
    const result = await openGuestChat(basePath);
    setSession(result.session ?? previous);
  }

  if (reason) {
    return (
      <GuestUnavailable chatbot={chatbot} channel={channel} reason={reason} />
    );
  }

  return (
    <GuestChatView
      chatbot={chatbot}
      channel={channel}
      viewerBasePath={viewerBasePath}
      basePath={basePath}
      session={session}
      onNewChat={newSession}
    />
  );
}

/** Why the chat cannot be opened, from the code the API answered with. */
function unavailableReason(errorCode: string | undefined): UnavailableReason {
  switch (errorCode) {
    case "CHATBOT_PAUSED":
      return "PAUSED";
    case "CHATBOT_DISABLED":
      return "DISABLED";
    case "CHANNEL_UNAVAILABLE":
      return "LINK_OFF";
    // CHATBOT_UNAVAILABLE, an unknown token, or anything else: for a guest
    // they all mean the same thing.
    default:
      return "GONE";
  }
}
