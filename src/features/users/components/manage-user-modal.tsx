"use client";

import { useState } from "react";
import { Modal } from "@heroui/react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { MODERATION_COPY, MODERATION_REASON_MAX } from "@/constants/moderation";
import { USERS_COPY } from "@/constants/users";
import { initials } from "@/features/audit-log/format";
import { cn } from "@/lib/utils";
import type { AdminUser } from "../types";
import { UserStatusPill } from "./user-status-pill";

export type ManageUserAction = "suspend" | "reactivate" | "logout" | "reset-mfa";

type ManageUserModalProps = {
  open: boolean;
  user: AdminUser | null;
  /** Number of signed-in devices. Log out is off when there are none. */
  sessionCount?: number;
  onAction: (action: ManageUserAction, reason: string) => void;
  onCancel: () => void;
};

/** Pop-up with the account actions for one user. One reason box serves every action that needs it. */
export function ManageUserModal({
  open,
  user,
  onCancel,
  ...rest
}: ManageUserModalProps) {
  return (
    <Modal.Backdrop
      variant="blur"
      className="backdrop-blur-xs"
      isOpen={open}
      onOpenChange={(next) => !next && onCancel()}
    >
      <Modal.Container placement="center">
        <Modal.Dialog className="bg-card text-ink rounded-card max-w-xl p-6 sm:w-xl">
          {/* Its own component, so the reason is cleared each time the pop-up opens. */}
          {user && <ManageUserForm user={user} {...rest} />}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

function ManageUserForm({
  user,
  sessionCount,
  onAction,
}: Omit<ManageUserModalProps, "open" | "user" | "onCancel"> & {
  user: AdminUser;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();
  const suspended = user.status === "SUSPENDED";

  function run(action: ManageUserAction, needsReason: boolean) {
    const trimmed = reason.trim();
    if (needsReason && !trimmed) {
      setError(MODERATION_COPY.reasonRequired);
      return;
    }
    onAction(action, trimmed);
  }

  return (
    <div className="flex flex-col gap-5">
      <Modal.CloseTrigger
        aria-label="Close"
        className="border-line text-ink hover:bg-subtle rounded-pill end-6 top-6 size-9 border"
      />

      <Modal.Header className="gap-3 pe-14">
        <Modal.Heading className="text-h5">Manage user</Modal.Heading>
        <div className="flex flex-wrap items-center gap-3">
          <span className="border-line rounded-pill flex items-center gap-2 border py-1 ps-1 pe-3">
            <Avatar>
              <AvatarFallback className="bg-inverse text-on-inverse text-c3 font-bold">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <span className="text-p4 text-ink font-bold">{user.name}</span>
            <span className="text-c1 text-ink-secondary">{user.email}</span>
          </span>
          <UserStatusPill status={user.status} />
        </div>
      </Modal.Header>

      <div className="flex flex-col gap-3">
        {suspended ? (
          <ActionRow
            title="Reactivate account"
            description="Restores sign-in. Chatbots return and the user is emailed."
            label="Reactivate"
            onClick={() => run("reactivate", true)}
          />
        ) : (
          <ActionRow
            title="Suspend account"
            description="Blocks sign-in and takes their published chatbots offline."
            label="Suspend"
            danger
            onClick={() => run("suspend", true)}
          />
        )}
        <ActionRow
          title="Force logout all sessions"
          description="Signs the user out on every device."
          label="Log out"
          disabled={sessionCount === 0}
          onClick={() => run("logout", false)}
        />
        <ActionRow
          title="Reset MFA"
          description="Removes their authenticator app. User sets up again."
          label="Reset"
          onClick={() => run("reset-mfa", true)}
        />
      </div>

      <FormField
        htmlFor="manage-user-reason"
        label="Reason"
        required
        error={error}
        counter={`${reason.length}/${MODERATION_REASON_MAX}`}
        counterOver={reason.length > MODERATION_REASON_MAX}
      >
        <Textarea
          id="manage-user-reason"
          value={reason}
          maxLength={MODERATION_REASON_MAX}
          placeholder={USERS_COPY.manageReasonPlaceholder}
          aria-invalid={Boolean(error)}
          className="text-p4 min-h-24 py-2"
          onChange={(event) => {
            setReason(event.target.value);
            setError(undefined);
          }}
        />
      </FormField>
    </div>
  );
}

function ActionRow({
  title,
  description,
  label,
  danger,
  disabled,
  onClick,
}: {
  title: string;
  description: string;
  label: string;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <div className="border-line rounded-small flex items-center justify-between gap-4 border px-4 py-3">
      <div>
        <p className="text-p4 text-ink font-bold">{title}</p>
        <p className="text-c1 text-ink-secondary">{description}</p>
      </div>
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        className={cn(
          "bg-card rounded-pill text-btn-sm h-9 shrink-0 px-5",
          danger && "text-danger-text hover:bg-danger-tint hover:text-danger-text",
        )}
        onClick={onClick}
      >
        {label}
      </Button>
    </div>
  );
}
