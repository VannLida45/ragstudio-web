"use client"; // reads the UI text with useTranslations

import { X } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { DialogClose } from "@/components/ui/dialog";
import { closeButtonStyles } from "@/features/account/styles";

/** Round X for account pop-ups. Use with <DialogContent showCloseButton={false}>. */
export function AccountDialogClose() {
  const t = useTranslations("common.actions");
  return (
    <DialogClose asChild>
      <button
        type="button"
        aria-label={t("close")}
        className={`${closeButtonStyles} absolute flex items-center justify-center`}
      >
        <X aria-hidden className="size-4" />
      </button>
    </DialogClose>
  );
}
