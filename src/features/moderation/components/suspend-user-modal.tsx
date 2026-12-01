"use client";

import { ChevronRight, Lock, Mail, MessageSquare } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SUSPEND_EFFECTS } from "@/constants/moderation";
import { initials } from "@/features/audit-log/format";
import type { ChatbotOwner } from "../types";
import { ModerationModal } from "./moderation-modal";
import { StatusDotPill } from "./status-dot-pill";

const effectIcon = {
  lock: Lock,
  chat: MessageSquare,
  mail: Mail,
} as const;

/** Pop-up to suspend a user: who, the required reason, then what a suspension does. */
export function SuspendUserModal({
  open,
  owner,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  owner: ChatbotOwner;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}) {
  return (
    <ModerationModal
      open={open}
      title="Suspend user"
      subtitle="Blocks sign-in and takes their published chatbots offline until you reactivate them."
      reasonPlaceholder="Explain why this user is being suspended…"
      confirmLabel="Suspend user"
      onConfirm={onConfirm}
      onCancel={onCancel}
      footerNote={
        <ul className="flex flex-col gap-2">
          {SUSPEND_EFFECTS.map((effect) => {
            const Icon = effectIcon[effect.icon];
            return (
              <li
                key={effect.text}
                className="text-p4 text-ink flex items-center gap-3"
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                {effect.text}
              </li>
            );
          })}
        </ul>
      }
    >
      <div className="bg-subtle rounded-card-sm flex flex-wrap items-center justify-between gap-4 p-3">
        <div className="flex items-center gap-4">
          <Avatar size="lg">
            <AvatarFallback className="bg-inverse text-on-inverse text-c2 font-bold">
              {initials(owner.name)}
            </AvatarFallback>
          </Avatar>
          <span className="flex flex-col">
            <span className="text-p3 text-ink font-bold">{owner.name}</span>
            <span className="text-c1 text-ink-secondary">{owner.email}</span>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <StatusDotPill tone="success">Active</StatusDotPill>
          <ChevronRight className="text-ink-secondary size-4" aria-hidden />
          <StatusDotPill tone="danger">Suspended</StatusDotPill>
        </div>
      </div>
    </ModerationModal>
  );
}
