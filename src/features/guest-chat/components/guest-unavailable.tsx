import { Ban, Link2Off, Pause, CircleOff } from "lucide-react";
import { LINK_UNAVAILABLE } from "@/constants/guest-chat";
import { GUEST_MESSAGES } from "@/constants/messages";
import type { GuestChannel, GuestChatbot } from "@/types/guest-chat";
import { GuestChatHeader } from "./guest-chat-header";
import { GuestNotice } from "./guest-notice";

/** Why the guest cannot chat right now. */
export type UnavailableReason = "LINK_OFF" | "PAUSED" | "DISABLED" | "GONE";

const NOTICE = {
  LINK_OFF: {
    icon: <Link2Off aria-hidden className="size-7" />,
    tone: "danger" as const,
    title: LINK_UNAVAILABLE.title,
    description: LINK_UNAVAILABLE.description,
  },
  PAUSED: {
    icon: <Pause aria-hidden className="size-7" />,
    tone: "warning" as const,
    title: GUEST_MESSAGES.paused,
    description: "Please check back later.",
  },
  DISABLED: {
    icon: <Ban aria-hidden className="size-7" />,
    tone: "danger" as const,
    title: GUEST_MESSAGES.disabled,
    description: undefined,
  },
  GONE: {
    icon: <CircleOff aria-hidden className="size-7" />,
    tone: "neutral" as const,
    title: GUEST_MESSAGES.deleted,
    description: undefined,
  },
};

/** Full screen shown instead of the chat: header plus one message. */
export function GuestUnavailable({
  chatbot,
  channel,
  reason,
}: {
  chatbot: GuestChatbot;
  channel: GuestChannel;
  reason: UnavailableReason;
}) {
  const notice = NOTICE[reason];

  return (
    <div className="flex h-dvh flex-col">
      <GuestChatHeader chatbot={chatbot} channel={channel} />
      <main className="min-h-0 flex-1 overflow-y-auto">
        <GuestNotice
          icon={notice.icon}
          tone={notice.tone}
          title={notice.title}
          description={notice.description}
        />
      </main>
    </div>
  );
}
