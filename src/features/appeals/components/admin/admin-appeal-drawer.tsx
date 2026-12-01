"use client";

import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InitialsAvatar } from "@/components/ui/initials-avatar";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { StatusPill } from "@/components/ui/status-pill";
import {
  ADMIN_APPEAL_COPY,
  ADMIN_APPEAL_SCREEN_COPY,
  APPEAL_STATUS_TONE,
} from "@/constants/appeals";
import { dayInZone, utcOffsetLabel } from "@/features/audit-log/dates";
import { formatDateTimeInZone, formatDay } from "@/features/audit-log/format";
import type { AdminAppeal, AppealDecisionKind } from "@/types/appeal";
import { adminChatbotLine } from "../../format";

/** One labelled block of the drawer: mono eyebrow, then the value. */
function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <dt className="text-eyebrow text-ink-muted font-mono uppercase">
        {label}
      </dt>
      <dd className="text-p3 text-ink">{children}</dd>
    </div>
  );
}

/**
 * "Appeal detail" panel that slides in from the right. A PENDING appeal ends
 * with Reject / Approve; a decided one shows the decision instead.
 */
export function AdminAppealDrawer({
  appeal,
  timeZone,
  onDecide,
  onClose,
}: {
  /** The drawer is closed while this is null. */
  appeal: AdminAppeal | null;
  /** The admin's own time zone. */
  timeZone: string;
  onDecide: (kind: AppealDecisionKind) => void;
  onClose: () => void;
}) {
  return (
    <Sheet open={appeal !== null} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        side="right"
        showCloseButton={false}
        aria-describedby={undefined}
        className="bg-card border-line rounded-l-card-sm w-full gap-0 overflow-y-auto p-8 sm:max-w-xl"
      >
        {appeal && (
          <>
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col items-start gap-3">
                <SheetTitle className="text-h4 text-ink">
                  {ADMIN_APPEAL_COPY.detailTitle}
                </SheetTitle>
                <StatusPill
                  tone={APPEAL_STATUS_TONE[appeal.status]}
                  className="text-c3 min-w-0 px-2.5 tracking-wider"
                >
                  {appeal.status}
                </StatusPill>
              </div>
              <SheetClose asChild>
                <Button
                  variant="outline"
                  size="icon-lg"
                  className="rounded-pill"
                  aria-label="Close"
                >
                  <XIcon className="size-5" aria-hidden />
                </Button>
              </SheetClose>
            </div>

            <dl className="mt-8 flex flex-col gap-6">
              <Field label={ADMIN_APPEAL_COPY.owner}>
                <span className="flex items-center gap-3">
                  <InitialsAvatar
                    name={appeal.owner?.name ?? ADMIN_APPEAL_SCREEN_COPY.unknown}
                    muted
                  />
                  <span className="flex flex-col">
                    <span className="text-p4 font-bold">
                      {appeal.owner?.name ?? ADMIN_APPEAL_SCREEN_COPY.unknown}
                    </span>
                    <span className="text-c1 text-ink-secondary">
                      {appeal.owner?.email ?? ADMIN_APPEAL_SCREEN_COPY.unknown}
                    </span>
                  </span>
                </span>
              </Field>
              <Field label={ADMIN_APPEAL_COPY.chatbot}>
                {adminChatbotLine(appeal)}
              </Field>
              <Field label={ADMIN_APPEAL_COPY.submitted}>
                {formatDateTimeInZone(appeal.submittedAt, timeZone)} (
                {utcOffsetLabel(new Date(appeal.submittedAt), timeZone)})
              </Field>
              <Field label={ADMIN_APPEAL_COPY.disableReason}>
                {appeal.disableReason ?? ADMIN_APPEAL_SCREEN_COPY.unknown}
              </Field>
              <Field label={ADMIN_APPEAL_COPY.message}>{appeal.message}</Field>
              {appeal.decision && (
                <Field
                  label={`${ADMIN_APPEAL_COPY.decision} · ${appeal.decision.by ?? ADMIN_APPEAL_SCREEN_COPY.unknownAdmin} · ${formatDay(dayInZone(new Date(appeal.decision.at), timeZone))}`}
                >
                  {appeal.decision.note || ADMIN_APPEAL_COPY.noNote}
                </Field>
              )}
            </dl>

            {appeal.status === "PENDING" && (
              <div className="mt-auto flex justify-end gap-3 pt-8">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-pill text-btn-sm h-10 px-5"
                  onClick={() => onDecide("reject")}
                >
                  Reject
                </Button>
                <Button
                  type="button"
                  className="bg-inverse text-on-inverse rounded-pill text-btn-sm h-10 px-5"
                  onClick={() => onDecide("approve")}
                >
                  Approve
                </Button>
              </div>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
