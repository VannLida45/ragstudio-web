"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MAX_FILE_SIZE_MB } from "@/constants/knowledge-base";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { KnowledgeSource } from "@/types/knowledge-base";
import { renameDocument } from "@/actions/document.action";
import { documentErrorKey } from "../errors";
import { isBaseNameTaken, joinExtension, splitExtension } from "../names";

/** Rename one document. The extension is kept, so only the name is edited. */
export function RenameDocumentDialog({
  chatbotId,
  document,
  otherNames,
  onClose,
  onRenamed,
}: {
  chatbotId: string;
  /** The document being renamed, or null when the dialog is closed. */
  document: KnowledgeSource | null;
  /** Names of the other documents, so a clash can be caught before saving. */
  otherNames: string[];
  onClose: () => void;
  onRenamed: (from: string, to: string) => void;
}) {
  const t = useTranslations("knowledgeBase");
  const tCommon = useTranslations("common.actions");
  const nameId = useId();
  const [base, setBase] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  const [currentBase, extension] =
    document && document.kind === "FILE"
      ? splitExtension(document.name)
      : [document?.name ?? "", ""];

  // Start from the saved name every time the dialog opens.
  useEffect(() => {
    if (document) {
      setBase(
        document.kind === "FILE" ? splitExtension(document.name)[0] : document.name,
      );
      setError(null);
    }
  }, [document]);

  if (!document) return null;

  const nextName = joinExtension(base, extension);
  const empty = base.trim().length === 0;
  const taken = !empty && isBaseNameTaken(base, otherNames);
  const unchanged = base.trim() === currentBase.trim();

  function save() {
    setError(null);
    startSaving(async () => {
      const result = await renameDocument(chatbotId, document!.id, nextName);
      if (result.errorCode) {
        setError(
          t(documentErrorKey(result.errorCode), { max: MAX_FILE_SIZE_MB }),
        );
        return;
      }
      onRenamed(document!.name, nextName);
    });
  }

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("rename.title")}</DialogTitle>
          <DialogDescription>
            {t("rename.text")}
          </DialogDescription>
        </DialogHeader>

        <label htmlFor={nameId} className="text-p4 text-ink mt-5 block">
          {t("rename.label")}
        </label>
        <div
          className={cn(
            "rounded-input bg-card mt-2 flex h-12 items-center gap-2 border px-4",
            taken
              ? "border-danger"
              : "border-line focus-within:border-line-strong",
          )}
        >
          <Input
            id={nameId}
            value={base}
            autoComplete="off"
            aria-invalid={taken}
            onChange={(event) => setBase(event.target.value)}
            className="text-p3 text-ink h-full min-w-0 flex-1 border-0 bg-transparent p-0 focus-visible:ring-0"
          />
          {extension && (
            <span className="text-p3 text-ink-muted shrink-0">{extension}</span>
          )}
        </div>
        {taken || error ? (
          <p
            role="alert"
            className="text-c1 text-danger-text mt-2 flex items-start gap-2"
          >
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {error ?? t("rename.taken", { name: base.trim() })}
          </p>
        ) : (
          <p className="text-c1 text-ink-secondary mt-2">
            {t("rename.keepsExtension")}
          </p>
        )}

        <DialogFooter className="mt-6">
          <Button variant="outline" className="rounded-pill" onClick={onClose}>
            {tCommon("cancel")}
          </Button>
          <Button
            className="rounded-pill"
            disabled={empty || taken || unchanged || saving}
            onClick={save}
          >
            {saving ? tCommon("saving") : t("rename.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
