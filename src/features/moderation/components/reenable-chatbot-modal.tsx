"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { StatusPill } from "@/components/ui/status-pill";
import { MODERATION_COPY, REENABLE_EFFECTS } from "@/constants/moderation";
import { initials } from "@/features/audit-log/format";
import type { ChatbotOwner } from "../types";
import { ModerationModal } from "./moderation-modal";

/** Pop-up to re-enable a disabled chatbot: what happens, then the required reason. */
export function ReenableChatbotModal({
  open,
  chatbotName,
  owner,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  chatbotName: string;
  owner: ChatbotOwner;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}) {
  return (
    <ModerationModal
      open={open}
      title="Re-enable chatbot"
      subtitle={
        <div className="flex flex-col items-start gap-2">
          <span className="flex flex-wrap items-center gap-3">
            <span className="text-p3 text-ink font-bold">{chatbotName}</span>
            <StatusPill tone="danger" className="text-c3 min-w-0 px-2.5">
              DISABLED
            </StatusPill>
          </span>
          <span className="border-line rounded-pill flex max-w-full items-center gap-2 border py-1 ps-1 pe-4">
            <Avatar>
              <AvatarFallback className="bg-inverse text-on-inverse text-c3 font-bold">
                {initials(owner.name)}
              </AvatarFallback>
            </Avatar>
            <span className="text-p4 text-ink font-bold">{owner.name}</span>
            <span className="text-c1 text-ink-secondary truncate">
              {owner.email}
            </span>
          </span>
        </div>
      }
      reasonPlaceholder="Explain why this chatbot is being re-enabled…"
      confirmLabel="Re-enable chatbot"
      onConfirm={onConfirm}
      onCancel={onCancel}
      
    >
      <section className="bg-success-tint border-success-line rounded-small border p-4">
        <h3 className="text-p3 text-success-text font-bold">
          {MODERATION_COPY.reenableEffectsTitle}
        </h3>
        <ul className="text-c1 text-ink-body mt-2 flex list-disc flex-col gap-1 ps-4">
          {REENABLE_EFFECTS.map((effect) => (
            <li key={effect}>{effect}</li>
          ))}
        </ul>
      </section>
    </ModerationModal>
  );
}
