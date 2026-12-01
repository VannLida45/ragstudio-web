"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { InitialsAvatar } from "@/components/ui/initials-avatar";
import { Label } from "@/components/ui/label";
import { StatusPill } from "@/components/ui/status-pill";
import { Textarea } from "@/components/ui/textarea";
import {
  ADMIN_APPEAL_COPY,
  ADMIN_APPEAL_SCREEN_COPY,
  APPEAL_DECISION_MAX,
} from "@/constants/appeals";
import { dayInZone } from "@/features/audit-log/dates";
import { formatDay } from "@/features/audit-log/format";
import { CHATBOT_STATUS_PILL_TONE } from "@/features/moderation/format";
import { cn } from "@/lib/utils";
import type { AdminAppeal, AppealDecisionKind } from "@/types/appeal";
import { appealDecisionSchema } from "../../schemas";

type AppealDecisionDialogProps = {
  /** The appeal being decided. The dialog is closed while this is null. */
  appeal: AdminAppeal | null;
  kind: AppealDecisionKind;
  /** The admin's own time zone. */
  timeZone: string;
  onConfirm: (note: string) => void;
  onCancel: () => void;
};

const COPY = {
  approve: {
    title: ADMIN_APPEAL_COPY.approveTitle,
    confirm: ADMIN_APPEAL_COPY.approveConfirm,
    placeholder: ADMIN_APPEAL_COPY.approvePlaceholder,
    marker: ADMIN_APPEAL_COPY.reasonOptional,
  },
  reject: {
    title: ADMIN_APPEAL_COPY.rejectTitle,
    confirm: ADMIN_APPEAL_COPY.rejectConfirm,
    placeholder: ADMIN_APPEAL_COPY.rejectPlaceholder,
    marker: ADMIN_APPEAL_COPY.reasonRequired,
  },
} as const;

/**
 * "Approve appeal" / "Reject appeal" pop-up. Same layout for both: the
 * chatbot and owner, the owner's message, then the admin's reason. The reason
 * is optional on approve and required on reject.
 */
export function AppealDecisionDialog({
  appeal,
  kind,
  onCancel,
  ...rest
}: AppealDecisionDialogProps) {
  return (
    <Dialog open={appeal !== null} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="rounded-card max-w-xl p-8">
        {/* Its own component, so the reason is cleared each time the pop-up opens. */}
        {appeal && (
          <DecisionForm
            appeal={appeal}
            kind={kind}
            onCancel={onCancel}
            {...rest}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function DecisionForm({
  appeal,
  kind,
  timeZone,
  onConfirm,
  onCancel,
}: Omit<AppealDecisionDialogProps, "appeal"> & { appeal: AdminAppeal }) {
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const copy = COPY[kind];

  const parsed = appealDecisionSchema(kind).safeParse({ note });
  const over = note.length > APPEAL_DECISION_MAX;
  // Too long shows at once. An empty reject reason only complains after a try.
  const error =
    (over || submitted) && !parsed.success
      ? parsed.error.issues[0]?.message
      : undefined;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        if (parsed.success) onConfirm(parsed.data.note);
      }}
      className="flex flex-col gap-6"
    >
      <div className="flex flex-col gap-4 pe-10">
        <DialogTitle className="text-h4">{copy.title}</DialogTitle>
        <DialogDescription asChild>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-s2 text-ink">{appeal.chatbot.name}</span>
            <StatusPill
              tone={CHATBOT_STATUS_PILL_TONE[appeal.chatbot.status]}
              className="text-c3 min-w-0 px-2.5 tracking-wider"
            >
              {appeal.chatbot.status}
            </StatusPill>
            <span className="border-line rounded-pill flex items-center gap-2 border py-1 ps-1 pe-4">
              <InitialsAvatar
                name={appeal.owner?.name ?? ADMIN_APPEAL_SCREEN_COPY.unknown}
                size="sm"
              />
              <span className="text-p4 text-ink font-bold">
                {appeal.owner?.name ?? ADMIN_APPEAL_SCREEN_COPY.unknown}
              </span>
              <span className="text-p4 text-ink-secondary">
                {appeal.owner?.email ?? ADMIN_APPEAL_SCREEN_COPY.unknown}
              </span>
            </span>
          </div>
        </DialogDescription>
      </div>

      <section className="bg-subtle border-line rounded-card-sm border p-5">
        <h3 className="text-eyebrow text-ink-muted font-mono uppercase">
          {ADMIN_APPEAL_COPY.message} ·{" "}
          {formatDay(dayInZone(new Date(appeal.submittedAt), timeZone))}
        </h3>
        <p className="text-p3 text-ink-body mt-2">{appeal.message}</p>
      </section>

      <div className="flex flex-col gap-2">
        <Label htmlFor="appeal-decision" className="flex items-baseline gap-2">
          {ADMIN_APPEAL_COPY.reasonLabel}
          <span className="text-eyebrow text-ink-muted font-mono">
            {copy.marker}
          </span>
        </Label>
        <Textarea
          id="appeal-decision"
          rows={4}
          value={note}
          placeholder={copy.placeholder}
          aria-required={kind === "reject"}
          aria-invalid={Boolean(error)}
          aria-describedby="appeal-decision-help"
          onChange={(event) => setNote(event.target.value)}
        />
        <div className="flex items-baseline justify-between gap-4">
          <p
            id="appeal-decision-help"
            className="text-c1 text-danger-text"
            role={error ? "alert" : undefined}
          >
            {error}
          </p>
          <span
            className={cn(
              "text-c1 tabular shrink-0",
              over ? "text-danger-text font-bold" : "text-ink-muted",
            )}
          >
            {note.length} / {APPEAL_DECISION_MAX}
          </span>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          className="rounded-pill text-btn-md h-11 px-6"
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          className="bg-inverse text-on-inverse rounded-pill text-btn-md h-11 px-6"
        >
          {copy.confirm}
        </Button>
      </div>
    </form>
  );
}
