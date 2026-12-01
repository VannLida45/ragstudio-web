"use client";

import { ChevronRight, Lock, Mail, MessageSquare } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  FORCE_LOGOUT_EFFECTS,
  REACTIVATE_EFFECTS,
  RESET_MFA_EFFECTS,
  USERS_SCREEN_COPY,
} from "@/constants/users";
import { initials } from "@/features/audit-log/format";
import { ModerationModal } from "@/features/moderation/components/moderation-modal";
import { StatusDotPill } from "@/features/moderation/components/status-dot-pill";
import type { AdminUser } from "../types";

const effectIcon = {
  lock: Lock,
  chat: MessageSquare,
  mail: Mail,
} as const;

/** The user shown in a pop-up. photoUrl is null when there is no photo (initials are shown). */
type UserBoxUser = Pick<AdminUser, "name" | "email"> & { photoUrl?: string | null };

type ActionModalProps = {
  open: boolean;
  user: UserBoxUser;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
};

/** Grey box with the user, and optional content on the right (e.g. the status change). */
function UserBox({
  user,
  children,
}: {
  user: UserBoxUser;
  children?: React.ReactNode;
}) {
  return (
    <div className="bg-subtle rounded-card-sm flex flex-wrap items-center justify-between gap-4 p-3">
      <div className="flex items-center gap-4">
        <Avatar size="lg">
          {user.photoUrl && <AvatarImage src={user.photoUrl} alt="" />}
          <AvatarFallback className="bg-inverse text-on-inverse text-c2 font-bold">
            {initials(user.name)}
          </AvatarFallback>
        </Avatar>
        <span className="flex flex-col">
          <span className="text-p3 text-ink font-bold">{user.name}</span>
          <span className="text-c1 text-ink-secondary">{user.email}</span>
        </span>
      </div>
      {children}
    </div>
  );
}

/** List of what the action does, under the reason box. */
function Effects({
  effects,
}: {
  effects: readonly { icon: keyof typeof effectIcon; text: string }[];
}) {
  return (
    <ul className="flex flex-col gap-2">
      {effects.map((effect) => {
        const Icon = effectIcon[effect.icon];
        return (
          <li key={effect.text} className="text-p4 text-ink flex items-center gap-3">
            <Icon className="size-4 shrink-0" aria-hidden />
            {effect.text}
          </li>
        );
      })}
    </ul>
  );
}

/** Pop-up to reactivate a suspended user. The reason is required. */
export function ReactivateUserModal({ user, ...rest }: ActionModalProps) {
  return (
    <ModerationModal
      {...rest}
      title="Reactivate user"
      subtitle="Restores sign-in and brings their published chatbots back online."
      reasonPlaceholder="Explain why you are reactivating this user…"
      confirmLabel="Reactivate user"
      footerNote={<Effects effects={REACTIVATE_EFFECTS} />}
    >
      <UserBox user={user}>
        <div className="flex items-center gap-3">
          <StatusDotPill tone="danger">Suspended</StatusDotPill>
          <ChevronRight className="text-ink-secondary size-4" aria-hidden />
          <StatusDotPill tone="success">Active</StatusDotPill>
        </div>
      </UserBox>
    </ModerationModal>
  );
}

/** Pop-up to reset a user's MFA (TOTP). The reason is required. */
export function ResetMfaModal({ user, ...rest }: ActionModalProps) {
  return (
    <ModerationModal
      {...rest}
      title="Reset MFA"
      subtitle="Removes their authenticator app. They set up MFA again the next time they sign in."
      reasonPlaceholder="Explain why you are resetting MFA for this user…"
      confirmLabel="Reset MFA"
      footerNote={<Effects effects={RESET_MFA_EFFECTS} />}
    >
      <UserBox user={user} />
    </ModerationModal>
  );
}

type ForceLogoutModalProps = {
  open: boolean;
  user: UserBoxUser;
  /** Open sessions, or null when the list could not be loaded. */
  sessionCount: number | null;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
};

/** Pop-up to sign a user out everywhere. The reason is required and saved in the audit log. */
export function ForceLogoutModal({
  user,
  sessionCount,
  ...rest
}: ForceLogoutModalProps) {
  const effects = [
    {
      icon: "lock" as const,
      text:
        sessionCount === null
          ? "Every open session is signed out."
          : `${sessionCount} open ${sessionCount === 1 ? "session is" : "sessions are"} signed out.`,
    },
    ...FORCE_LOGOUT_EFFECTS,
  ];

  return (
    <ModerationModal
      {...rest}
      title="Force logout all sessions?"
      subtitle={`${user.name} is signed out right away on every device.`}
      reasonPlaceholder={USERS_SCREEN_COPY.forceLogoutReasonPlaceholder}
      confirmLabel="Force logout all"
      footerNote={<Effects effects={effects} />}
    >
      <UserBox user={user} />
    </ModerationModal>
  );
}
