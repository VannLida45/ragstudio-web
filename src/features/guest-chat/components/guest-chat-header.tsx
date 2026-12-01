"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { TelegramIcon } from "@/components/icons/telegram-icon";
import { InitialsAvatar } from "@/components/ui/initials-avatar";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { GUEST_TELEGRAM } from "@/constants/guest-chat";
import { telegramBotLink, telegramHandle } from "../telegram";
import { TelegramQrDialog } from "./telegram-qr-dialog";
import type { GuestChannel, GuestChatbot } from "@/types/guest-chat";

type GuestChatHeaderProps = {
  chatbot: GuestChatbot;
  channel: GuestChannel;
  /** Left out on the notice screens, where there is no chat to clear. */
  onNewChat?: () => void;
};

export function GuestChatHeader({
  chatbot,
  channel,
  onNewChat,
}: GuestChatHeaderProps) {
  const [telegramOpen, setTelegramOpen] = useState(false);

  // Only a public link offers Telegram: inside the web widget the reader is
  // already on someone else's website, and a chat they cannot leave.
  //
  // The link is null when no bot is connected, so the button is simply not
  // there for a chatbot that has no Telegram.
  const telegramLink =
    channel === "LINK" ? telegramBotLink(chatbot.telegramBotUsername) : null;
  const telegramName = telegramHandle(chatbot.telegramBotUsername);

  return (
    <header className="border-line bg-card flex items-center gap-3 border-b px-6 py-3">
      <InitialsAvatar name={chatbot.name} initials={chatbot.initials} />
      <div className="min-w-0">
        <p className="text-s2 text-ink truncate">{chatbot.name}</p>
        <p className="text-c1 text-ink-secondary">
          {channel === "LINK" ? "Public chat · " : ""}Answers come only from
          official documents
        </p>
      </div>
      <div className="ml-auto flex items-center gap-3">
        <ThemeToggle />

        {telegramLink && telegramName && (
          <Button
            variant="outline"
            size="lg"
            className="rounded-pill"
            aria-label={GUEST_TELEGRAM.buttonLabel}
            onClick={() => setTelegramOpen(true)}
          >
            <TelegramIcon className="size-4" />
            {/* The word is dropped on a narrow screen; aria-label still says it. */}
            <span className="hidden sm:inline">{GUEST_TELEGRAM.button}</span>
          </Button>
        )}

        {onNewChat && (
          <Button size="lg" className="rounded-pill" onClick={onNewChat}>
            <Plus aria-hidden className="size-4" />
            Add new chat
          </Button>
        )}
      </div>

      {telegramLink && telegramName && (
        <TelegramQrDialog
          open={telegramOpen}
          onOpenChange={setTelegramOpen}
          link={telegramLink}
          handle={telegramName}
        />
      )}
    </header>
  );
}
