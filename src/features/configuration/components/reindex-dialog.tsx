"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslations } from "@/i18n/client";

type ReindexDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What changed, e.g. "Chunk size 512 → 768". */
  changes: string[];
  /** Left out when the screen does not know the number yet. */
  documentCount?: number;
  onConfirm: () => void;
};

/** Asked before saving a chunk size or overlap change, because it re-indexes everything. */
export function ReindexDialog({
  open,
  onOpenChange,
  changes,
  documentCount,
  onConfirm,
}: ReindexDialogProps) {
  const t = useTranslations("configuration.reindex");
  const tCommon = useTranslations("common");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <span className="bg-warning-tint rounded-small mb-5 flex size-12 items-center justify-center">
          <AlertTriangle className="text-warning-text size-6" aria-hidden />
        </span>

        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("warning")}</DialogDescription>

        <ul className="bg-subtle rounded-small mt-5 flex flex-col gap-2 px-4 py-3">
          {changes.map((change) => (
            <li key={change} className="text-p4 text-ink-body">
              {change}
            </li>
          ))}
        </ul>

        <p className="text-c1 text-ink-secondary mt-3">
          {documentCount === undefined
            ? t("allDocuments")
            : t("documents", { count: documentCount })}
        </p>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-input border-line text-btn-md h-11 px-5"
          >
            {tCommon("actions.cancel")}
          </Button>
          <Button
            onClick={onConfirm}
            className="rounded-input bg-inverse text-on-inverse text-btn-md h-11 px-5 transition-opacity hover:opacity-90"
          >
            {t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
