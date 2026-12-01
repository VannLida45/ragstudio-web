"use client";

import { Drawer } from "@heroui/react";
import { StatusPill } from "@/components/ui/status-pill";
import {
  AUDIT_ACTION_LABEL,
  AUDIT_ACTION_TONE,
  AUDIT_LOG_COPY,
  AUDIT_UNKNOWN,
} from "@/constants/audit-log";
import { utcOffsetLabel } from "../dates";
import { detailRows, formatDateTimeInZone, initials } from "../format";
import { targetText } from "../target-text";
import type { AuditEntry } from "../types";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-eyebrow text-ink-secondary font-mono uppercase">
        {label}
      </dt>
      <dd className="text-p3 text-ink mt-2">{children}</dd>
    </div>
  );
}

/** Right-hand drawer (HeroUI) with everything about one log entry. */
export function AuditLogDetail({
  entry,
  timeZone,
  open,
  onOpenChange,
}: {
  entry: AuditEntry | null;
  /** The admin's own time zone. */
  timeZone: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!entry) return null;

  const offset = utcOffsetLabel(new Date(entry.createdAt), timeZone);
  const details = detailRows(entry.details);

  return (
    <Drawer.Backdrop
      variant="blur"
      className="backdrop-blur-xs"
      isOpen={open}
      onOpenChange={onOpenChange}
    >
      <Drawer.Content placement="right" className="audit-drawer">
        {/* HeroUI's own colors are replaced with our tokens, and the width is set to match the design. */}
        <Drawer.Dialog className="bg-card text-ink p-8 sm:w-md rounded-l-card-sm">
          <Drawer.CloseTrigger
            aria-label="Close"
            className="border-line text-ink hover:bg-subtle rounded-pill inset-e-8 top-8 size-10 border"
          />

          <Drawer.Header className="gap-3">
            {/* Only the size class here: HeroUI's class merge would drop it next to a color class. */}
            <Drawer.Heading className="text-h5">Log detail</Drawer.Heading>
            <div>
              <StatusPill
                tone={AUDIT_ACTION_TONE[entry.action] ?? "neutral"}
                className="text-c3 min-w-0 px-2.5 tracking-wider"
              >
                {AUDIT_ACTION_LABEL[entry.action] ?? entry.action}
              </StatusPill>
            </div>
          </Drawer.Header>

          <Drawer.Body className="text-ink mt-8">
            <dl className="flex flex-col gap-6">
              <Field label="Admin">
                <span className="flex items-center gap-3">
                  <span className="bg-subtle border-line text-c2 text-ink rounded-small flex size-10 shrink-0 items-center justify-center border font-bold">
                    {entry.adminName ? initials(entry.adminName) : "?"}
                  </span>
                  <span className="flex flex-col">
                    <span className="text-p4 text-ink font-bold">
                      {entry.adminName ?? AUDIT_UNKNOWN}
                    </span>
                    <span className="text-c1 text-ink-secondary">
                      {entry.adminEmail ?? AUDIT_UNKNOWN}
                    </span>
                  </span>
                </span>
              </Field>

              <Field label="Target">{targetText(entry)}</Field>

              <Field label="Date">
                {formatDateTimeInZone(entry.createdAt, timeZone)} ({offset})
              </Field>

              <Field label="Reason">{entry.reason ?? AUDIT_LOG_COPY.noReason}</Field>
            </dl>

            {details.length > 0 && (
              <section className="border-line rounded-small bg-page mt-6 border p-5">
                <h4 className="text-p4 text-ink font-bold">Full details</h4>
                <dl className="mt-3 flex flex-col gap-3">
                  {details.map(({ label, value }) => (
                    <div
                      key={label}
                      className="text-p3 flex items-baseline justify-between gap-4"
                    >
                      <dt className="text-ink-secondary shrink-0">{label}</dt>
                      <dd className="text-ink min-w-0 text-right font-medium break-words">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </Drawer.Body>
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  );
}
