"use client";

import { useEffect, useId, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  IMPORT_URL_PLACEHOLDER,
  MAX_IMPORT_URLS,
  MIN_IMPORT_URLS,
} from "@/constants/knowledge-base";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { checkLinks, failedLinks, type LinkCheck } from "../import-links";

/** The links the owner typed, one per line, without the empty lines. */
export function readLinks(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/** Paste 1–10 links. Each one becomes a page in the knowledge base. */
export function ImportLinksDialog({
  open,
  onCancel,
  onFetch,
}: {
  open: boolean;
  onCancel: () => void;
  onFetch: (links: string[], skipped: number) => void;
}) {
  const t = useTranslations("knowledgeBase.import");
  const tCommon = useTranslations("common.actions");
  const linksId = useId();
  const [text, setText] = useState("");
  /** Set when a fetch found nothing to import, which swaps the dialog over. */
  const [failed, setFailed] = useState<LinkCheck[] | null>(null);
  /** Set when only some links worked: the owner picks what to do. */
  const [partial, setPartial] = useState<LinkCheck[] | null>(null);
  // Start empty every time the dialog opens.
  useEffect(() => {
    if (open) {
      setText("");
      setFailed(null);
      setPartial(null);
    }
  }, [open]);

  const links = readLinks(text);
  const tooMany = links.length > MAX_IMPORT_URLS;
  const canFetch = links.length >= MIN_IMPORT_URLS && !tooMany;

  // Only checks that each line is a web address. Reading the pages is the
  // knowledge service's job, and the screen shows that progress afterwards.
  function fetchLinks() {
    const checks = checkLinks(links);
    const problems = failedLinks(checks);
    // Nothing worked, some worked, or all worked: three different endings.
    if (problems.length === checks.length) {
      setFailed(problems);
      return;
    }
    if (problems.length > 0) {
      setPartial(checks);
      return;
    }
    onFetch(
      checks.map((check) => check.url),
      0,
    );
  }

  if (partial) {
    const problems = failedLinks(partial);
    const valid = partial.length - problems.length;
    return (
      <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("someFailedTitle", { count: problems.length })}
            </DialogTitle>
            <DialogDescription>
              {t("someFailedText", { valid, total: partial.length })}
            </DialogDescription>
          </DialogHeader>

          <FailedLinks checks={problems} />

          <p className="text-c1 text-ink-secondary mt-4">
            {t("someFailedNote")}
          </p>

          <DialogFooter className="mt-6">
            <Button
              variant="outline"
              className="rounded-pill"
              onClick={() => setPartial(null)}
            >
              {t("editLinks")}
            </Button>
            <Button
              className="rounded-pill"
              onClick={() =>
                onFetch(
                  partial
                    .filter((check) => check.problem === null)
                    .map((check) => check.url),
                  problems.length,
                )
              }
            >
              {t("continue", { count: valid })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  if (failed) {
    return (
      <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("allFailedTitle")}
            </DialogTitle>
            <DialogDescription>
              {t("allFailedText")}
            </DialogDescription>
          </DialogHeader>

          <FailedLinks checks={failed} />

          <p className="text-c1 text-ink-secondary mt-4">
            {t("tip")}
          </p>

          <DialogFooter className="mt-6">
            <Button className="rounded-pill" onClick={() => setFailed(null)}>
              {t("editLinks")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>
            {t("text")}
          </DialogDescription>
        </DialogHeader>

        <label htmlFor={linksId} className="text-p4 text-ink mt-5 block">
          {t("label")}
        </label>
        <Textarea
          id={linksId}
          rows={6}
          value={text}
          aria-invalid={tooMany}
          placeholder={IMPORT_URL_PLACEHOLDER}
          onChange={(event) => setText(event.target.value)}
          className="mt-2"
        />
        <p
          className={cn(
            "text-c1 mt-2",
            tooMany ? "text-danger-text" : "text-ink-secondary",
          )}
        >
          {t("rules", { min: MIN_IMPORT_URLS, max: MAX_IMPORT_URLS })}{" "}
          {t("counter", { used: links.length, max: MAX_IMPORT_URLS })}
        </p>

        <DialogFooter className="mt-6">
          <Button variant="outline" className="rounded-pill" onClick={onCancel}>
            {tCommon("cancel")}
          </Button>
          <Button
            className="rounded-pill"
            disabled={!canFetch}
            onClick={fetchLinks}
          >
            {t("fetch")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The red box listing every link that could not be fetched. */
function FailedLinks({ checks }: { checks: LinkCheck[] }) {
  const t = useTranslations("knowledgeBase.linkProblem");

  return (
    <div
      role="alert"
      className="rounded-small border-danger-text/20 bg-danger-tint mt-5 flex gap-3 border p-4"
    >
      <TriangleAlert
        aria-hidden
        className="text-danger-text mt-0.5 size-4 shrink-0"
      />
      <ul className="min-w-0 space-y-1">
        {checks.map((check) => (
          <li key={check.url} className="text-c1 text-danger-text font-bold">
            {check.url} — {t(check.problem!)}
          </li>
        ))}
      </ul>
    </div>
  );
}
