"use client";

import { intlLocale } from "@/i18n/locales";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useLocale, useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { KnowledgeSource } from "@/types/knowledge-base";
import { formatDocumentDate } from "../format";
import { DocumentTypeBadge, documentBadge } from "./document-type-badge";

/** What the owner decided about one duplicate. */
export type DuplicateChoice = "replace" | "skip";

/** A file or link the owner added that the knowledge base already has. */
export type Duplicate = {
  /** The document already in the list. */
  doc: KnowledgeSource;
  /** The dropped file, when a file is the duplicate. */
  file?: File;
  /** The pasted link, when a web page is the duplicate. */
  url?: string;
};

/**
 * Asks Replace or Skip for one duplicate. The owner can apply the same answer
 * to the duplicates still waiting behind this one.
 */
export function DuplicateDialog({
  duplicate,
  more,
  onDecide,
  onCancel,
}: {
  /** The duplicate being asked about, or null when the dialog is closed. */
  duplicate: Duplicate | null;
  /** How many other duplicates are still waiting. */
  more: number;
  onDecide: (choice: DuplicateChoice, applyToRest: boolean) => void;
  onCancel: () => void;
}) {
  const t = useTranslations("knowledgeBase.duplicate");
  const tCommon = useTranslations("common.actions");
  const locale = useLocale();
  const applyId = useId();
  const [choice, setChoice] = useState<DuplicateChoice>("replace");
  const [applyToRest, setApplyToRest] = useState(false);

  // Each duplicate is a fresh question.
  useEffect(() => {
    if (duplicate) {
      setChoice("replace");
      setApplyToRest(false);
    }
  }, [duplicate]);

  if (!duplicate) return null;

  const { doc, url } = duplicate;
  const isLink = doc.kind === "URL";

  return (
    <Dialog open onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isLink
              ? t("linkTitle")
              : t("fileTitle")}
          </DialogTitle>
          <DialogDescription>
            {isLink
              ? t("linkText", { url: url ?? doc.name })
              : t("fileText")}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-small bg-subtle mt-5 flex items-center gap-3 p-4">
          <DocumentTypeBadge label={documentBadge(doc)} />
          <span className="min-w-0">
            <span className="text-p4 text-ink block truncate font-bold">
              {isLink ? (url ?? doc.name) : doc.name}
            </span>
            <span className="text-c1 text-ink-secondary block">
              {isLink
                ? t("linkCurrent", {
                    imported: formatDocumentDate(doc.uploadedAt, intlLocale(locale)),
                    fetched: doc.lastIndexedAt
                      ? formatDocumentDate(doc.lastIndexedAt, intlLocale(locale))
                      : t("never"),
                  })
                : t("fileCurrent", {
                    date: formatDocumentDate(doc.uploadedAt, intlLocale(locale)),
                  })}
            </span>
          </span>
        </div>

        <RadioGroup
          value={choice}
          onValueChange={(next) => setChoice(next as DuplicateChoice)}
          className="mt-4 gap-3"
        >
          <Choice
            value="replace"
            checked={choice === "replace"}
            label={tCommon("replace")}
            description={
              isLink
                ? t("linkReplace")
                : t("fileReplace")
            }
          />
          <Choice
            value="skip"
            checked={choice === "skip"}
            label={tCommon("skip")}
            description={
              isLink
                ? t("linkSkip")
                : t("fileSkip")
            }
          />
        </RadioGroup>

        {more > 0 && (
          <div className="mt-4 flex items-center gap-3">
            <Checkbox
              id={applyId}
              checked={applyToRest}
              onCheckedChange={(next) => setApplyToRest(next === true)}
            />
            <label htmlFor={applyId} className="text-p4 text-ink-body">
              {isLink
                ? t("linkApply", { more })
                : t("fileApply", { more })}
            </label>
          </div>
        )}

        <DialogFooter className="mt-6">
          <Button
            variant="outline"
            className="rounded-pill"
            onClick={() => onDecide("skip", applyToRest)}
          >
            {tCommon("skip")}
          </Button>
          <Button
            className="rounded-pill"
            onClick={() => onDecide("replace", applyToRest)}
          >
            {tCommon("replace")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Replace or Skip, drawn as a card. The picked one keeps the strong border. */
function Choice({
  value,
  checked,
  label,
  description,
}: {
  value: DuplicateChoice;
  checked: boolean;
  label: string;
  description: string;
}) {
  const id = useId();

  return (
    <label
      htmlFor={id}
      className={cn(
        "rounded-small flex cursor-pointer items-start gap-3 border-2 p-4 transition-colors",
        checked ? "border-line-strong bg-card" : "border-line bg-subtle",
      )}
    >
      <RadioGroupItem id={id} value={value} className="mt-0.5" />
      <span>
        <span className="text-p4 text-ink block font-bold">{label}</span>
        <span className="text-c1 text-ink-secondary mt-1 block">
          {description}
        </span>
      </span>
    </label>
  );
}
