"use client";

import { Trash2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslations } from "@/i18n/client";
import { fallsBackToDraft, isLive } from "@/features/chatbots/status";
import type { ChatbotStatus } from "@/types/chatbot";
import type { KnowledgeSource } from "@/types/knowledge-base";

/**
 * Confirms deleting one document. Deleting the last one also takes the
 * chatbot back to DRAFT, so that case says so before it happens.
 */
export function DeleteDocumentDialog({
  document,
  status,
  isLast,
  busy = false,
  onConfirm,
  onCancel,
}: {
  /** The document being deleted, or null when the dialog is closed. */
  document: KnowledgeSource | null;
  /** The chatbot's status, which the last document can change. */
  status: ChatbotStatus;
  /** True when this is the only document left. */
  isLast: boolean;
  /** True while the document is being deleted. */
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations("knowledgeBase.delete");
  const tCommon = useTranslations("common.actions");

  if (!document) return null;

  const backToDraft = isLast && fallsBackToDraft(status);

  return (
    <Dialog open onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isLast
              ? t("lastTitle")
              : t("title")}
          </DialogTitle>
          <DialogDescription>
            {isLast
              ? t("lastText", { name: document.name })
              : t("text", { name: document.name })}
          </DialogDescription>
        </DialogHeader>

        {backToDraft && (
          <p className="rounded-small border-warning/40 bg-warning-tint text-p4 text-warning-text mt-5 flex items-start gap-3 border p-4 leading-5">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {isLive(status)
              ? t("liveWarning")
              : t("draftWarning")}
          </p>
        )}

        <DialogFooter className="mt-6">
          <Button
            variant="outline"
            className="rounded-pill h-11"
            onClick={onCancel}
          >
            {tCommon("cancel")}
          </Button>
          <Button
            variant="destructive"
            className="rounded-pill h-11 gap-2"
            disabled={busy}
            onClick={onConfirm}
          >
            <Trash2 aria-hidden className="size-4" />
            {busy
              ? tCommon("deleting")
              : backToDraft
                ? t("draftAction")
                : t("action")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
