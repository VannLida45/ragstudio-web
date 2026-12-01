"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/features/account/styles";
import { AccountDialogClose } from "./account-dialog-close";

/** Asks before a risky action (remove, log out, disconnect). The confirm button is red. */
export function DangerConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  disabled = false,
  onConfirm,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  /** Leave out to show only the confirm button. */
  cancelLabel?: string;
  disabled?: boolean;
  onConfirm: () => Promise<void>;
  onClose: () => void;
  /** Extra details between the description and the buttons. */
  children?: React.ReactNode;
}) {
  const t = useTranslations("account.shared");
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && onClose()}>
      <DialogContent showCloseButton={false} className="rounded-card max-w-xl p-9">
        <DialogHeader className="pr-10">
          <DialogTitle className="text-h5">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {children}

        <div className="mt-8 flex justify-end gap-3">
          {cancelLabel && (
            <Button
              type="button"
              onClick={onClose}
              disabled={busy}
              className={cn(buttonStyles.outline, "text-btn-md h-11 px-7")}
            >
              {cancelLabel}
            </Button>
          )}
          <Button
            type="button"
            onClick={confirm}
            disabled={busy || disabled}
            className={cn(buttonStyles.danger, "text-btn-md h-11 px-7")}
          >
            {busy ? t("pleaseWait") : confirmLabel}
          </Button>
        </div>
        <AccountDialogClose />
      </DialogContent>
    </Dialog>
  );
}

/** Label / value list used inside confirm dialogs. */
export function ConfirmDetails({
  rows,
}: {
  rows: { label: string; value: React.ReactNode }[];
}) {
  return (
    <dl className="mt-6">
      {rows.map((row) => (
        <div
          key={row.label}
          className="border-line flex items-center justify-between gap-4 border-t py-4"
        >
          <dt className="text-p4 text-ink">{row.label}</dt>
          <dd className="text-p3 text-ink-secondary text-right">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
