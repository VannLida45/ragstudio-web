"use client";

import { useState } from "react";
import { Modal } from "@heroui/react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { MODERATION_COPY, MODERATION_REASON_MAX } from "@/constants/moderation";

type ModerationModalProps = {
  open: boolean;
  title: string;
  /** Line under the title (a text or a row of items). */
  subtitle?: React.ReactNode;
  /** Content between the title and the reason box. */
  children?: React.ReactNode;
  /** Content under the reason box. */
  footerNote?: React.ReactNode;
  reasonPlaceholder: string;
  confirmLabel: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
};

/**
 * Pop-up (HeroUI Modal) that asks the admin for a required reason before an action.
 * The moderation pop-ups (Force disable, Suspend user, Re-enable chatbot) are built on it.
 */
export function ModerationModal({
  open,
  onCancel,
  ...rest
}: ModerationModalProps) {
  return (
    <Modal.Backdrop
      variant="blur"
      className="backdrop-blur-xs"
      isOpen={open}
      onOpenChange={(next) => !next && onCancel()}
    >
      <Modal.Container placement="center">
        {/* HeroUI's own colors are replaced with our tokens. */}
        <Modal.Dialog className="bg-card text-ink rounded-card max-w-xl p-6 sm:w-xl">
          {/* Its own component, so the reason is cleared each time the pop-up opens. */}
          <ModalForm onCancel={onCancel} {...rest} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

function ModalForm({
  title,
  subtitle,
  children,
  footerNote,
  reasonPlaceholder,
  confirmLabel,
  onConfirm,
  onCancel,
}: Omit<ModerationModalProps, "open">) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError(MODERATION_COPY.reasonRequired);
      return;
    }
    onConfirm(trimmed);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Modal.CloseTrigger
        aria-label="Close"
        className="border-line text-ink hover:bg-subtle rounded-pill end-6 top-6 size-9 border"
      />

      <Modal.Header className="gap-1 pe-14">
        {/* Only the size class here: HeroUI's class merge would drop it next to a color class. */}
        <Modal.Heading className="text-h5">{title}</Modal.Heading>
        {subtitle && (
          <div className="text-p4 text-ink-secondary">{subtitle}</div>
        )}
      </Modal.Header>

      {children}

      <FormField
        htmlFor="moderation-reason"
        label="Reason"
        required
        error={error}
        counter={`${reason.length}/${MODERATION_REASON_MAX}`}
        counterOver={reason.length > MODERATION_REASON_MAX}
      >
        <Textarea
          id="moderation-reason"
          value={reason}
          maxLength={MODERATION_REASON_MAX}
          placeholder={reasonPlaceholder}
          aria-invalid={Boolean(error)}
          className="text-p4 min-h-16 py-2"
          onChange={(event) => {
            setReason(event.target.value);
            setError(undefined);
          }}
        />
      </FormField>

      {footerNote}

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          className="rounded-pill text-btn-sm h-11 px-5"
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          className="bg-inverse text-on-inverse rounded-pill text-btn-sm h-11 px-5"
        >
          {confirmLabel}
        </Button>
      </div>
    </form>
  );
}
