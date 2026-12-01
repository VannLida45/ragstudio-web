import { CircleOff } from "lucide-react";
import { GUEST_MESSAGES } from "@/constants/messages";
import { GuestNotice } from "@/features/guest-chat/components/guest-notice";

// Shown when the link is wrong, expired or the chatbot was deleted.
export default function NotFound() {
  return (
    <div className="h-dvh">
      <GuestNotice
        icon={<CircleOff aria-hidden className="size-7" />}
        title={GUEST_MESSAGES.deleted}
        description="Check the link or ask the organization that shared it with you."
      />
    </div>
  );
}
