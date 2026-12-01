"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CircleCheck,
  FileText,
  Link as LinkIcon,
  PlayCircle,
  Send,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusPill, type PillTone } from "@/components/ui/status-pill";
import { CHATBOT_STATUS_TONE } from "@/constants/chatbot";
import { useDocuments } from "@/features/knowledge-base/hooks";
import { useTranslations } from "@/i18n/client";
import type { ChatbotStatus } from "@/types/chatbot";
import type { KnowledgeSource } from "@/types/knowledge-base";

type CreatedSummaryProps = {
  chatbotId: string;
  name: string;
  /** The status the API gave the new chatbot. */
  status: ChatbotStatus;
  /** Documents added in step 3 that reached the knowledge base. */
  documentCount?: number;
  /** The uploaded files as the API answered them. The list grows from here. */
  initialDocuments?: KnowledgeSource[];
  /** What did not happen: unsaved settings, files that failed to upload. */
  warnings?: string[];
};

/** Colors of the small icon tile in front of each next step. */
const TILE_CLASS = {
  warning: "bg-warning-tint text-warning-text",
  success: "bg-success-tint text-success-text",
  info: "bg-info-tint text-info-text",
  accent: "bg-accent-tint text-accent",
} as const;

type NextStep = {
  label: string;
  hint?: string;
  icon: LucideIcon;
  tile: keyof typeof TILE_CLASS;
  /** Ready count shown as a bar under the label. */
  progress?: { done: number; total: number };
  /** Either a link on the right, or a small badge. */
  link?: { href: string; label: string };
  badge?: { label: string; tone: PillTone };
};

/** Shown after the wizard finishes. The chatbot is not published yet. */
export function CreatedSummary({
  chatbotId,
  name,
  status,
  documentCount: addedCount = 0,
  initialDocuments = [],
  warnings = [],
}: CreatedSummaryProps) {
  const t = useTranslations("chatbots");
  const base = `/chatbots/${chatbotId}`;
  const statusLabel = t(`statusLabel.${status}`);

  // The list is not shown here, only counted. It keeps asking while a document
  // is QUEUED or PROCESSING, so the "ready" bar fills up without a reload.
  const { documents, refresh } = useDocuments(chatbotId, initialDocuments);

  // Ask once straight away: scraped pages are not in the first list, because
  // an import answers with counts and not with the documents it made.
  useEffect(() => {
    refresh();
    // Only when the summary opens. `refresh` is a new function every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatbotId]);

  const documentCount = documents.length || addedCount;
  const hasDocuments = documentCount > 0;
  const readyCount = documents.filter(
    (document) => document.status === "READY",
  ).length;
  const indexing = documents.some(
    (document) =>
      document.status === "QUEUED" || document.status === "PROCESSING",
  );

  const intro = !hasDocuments
    ? t("created.introNoDocuments", { name, status: statusLabel })
    : indexing || documents.length === 0
      ? t("created.introIndexing", {
          name,
          status: statusLabel,
          count: documentCount,
        })
      : t("created.introReady", { ready: readyCount, count: documentCount });

  const steps: NextStep[] = [
    hasDocuments
      ? {
          label: t("created.documentsAdded"),
          hint: t("created.documentsAddedHint", { count: documentCount }),
          // The bar needs the list. Until it has loaded, the hint stands in.
          progress:
            documents.length > 0
              ? { done: readyCount, total: documents.length }
              : undefined,
          icon: FileText,
          tile: "success",
          link: { href: `${base}/knowledge-base`, label: t("created.view") },
        }
      : {
          label: t("created.addDocuments"),
          hint: t("created.addDocumentsHint"),
          icon: FileText,
          tile: "warning",
          link: { href: `${base}/knowledge-base`, label: t("created.add") },
        },
    {
      label: t("created.channel"),
      hint: t("created.channelHint"),
      icon: LinkIcon,
      tile: "success",
      link: { href: `${base}/channels`, label: t("created.setUp") },
    },
    {
      label: t("created.playground"),
      hint: t("created.playgroundHint"),
      icon: PlayCircle,
      tile: "info",
      // The playground is not available for a DRAFT chatbot.
      badge:
        status === "DRAFT"
          ? { label: t("created.afterDocuments"), tone: "neutral" }
          : { label: t("created.optional"), tone: "neutral" },
    },
    {
      label: t("created.publish"),
      hint: t("created.publishHint"),
      icon: Send,
      tile: "accent",
      badge: { label: t("created.afterSetup"), tone: "neutral" },
    },
  ];

  return (
    <section className="rounded-card border-line bg-card shadow-subtle border p-7 text-center">
      <span className="bg-success-tint border-success-line text-success-text rounded-small mx-auto flex size-14 items-center justify-center border">
        <CircleCheck className="size-7" aria-hidden />
      </span>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <h1 className="text-h5 text-ink">{t("created.title", { name })}</h1>
        <StatusPill plain tone={CHATBOT_STATUS_TONE[status]}>
          <span className="rounded-pill size-1.5 bg-current" aria-hidden />
          {statusLabel}
        </StatusPill>
      </div>

      <p className="text-p3 text-ink-body mx-auto mt-4 max-w-xl">{intro}</p>

      {warnings.length > 0 && (
        <div
          role="alert"
          className="rounded-small border-warning-text/25 bg-warning-tint mx-auto mt-5 max-w-xl border p-4 text-left"
        >
          {/* The list is built once and never reordered, so the index is a
              stable key, and it stays unique even if two texts match. */}
          {warnings.map((warning, index) => (
            <p key={index} className="text-c1 text-ink-body leading-5">
              {warning}
            </p>
          ))}
        </div>
      )}

      <div className="mx-auto mt-8 max-w-xl text-left">
        <h2 className="text-eyebrow text-ink-muted font-mono uppercase">
          {t("created.nextSteps")}
        </h2>

        <ol className="border-line rounded-card-sm divide-line mt-3 divide-y border">
          {steps.map((step) => (
            <li key={step.label} className="flex items-center gap-4 px-4 py-3">
              <span
                className={`rounded-small flex size-9 shrink-0 items-center justify-center ${TILE_CLASS[step.tile]}`}
              >
                <step.icon className="size-4" aria-hidden />
              </span>

              <span className="min-w-0 flex-1">
                <span className="text-p4 text-ink block">{step.label}</span>
                {step.progress ? (
                  <span className="mt-1 flex items-center gap-2">
                    <span className="bg-muted rounded-pill h-1 w-24 overflow-hidden">
                      <span
                        className="bg-success-text rounded-pill block h-full"
                        style={{
                          width: `${(step.progress.done / step.progress.total) * 100}%`,
                        }}
                      />
                    </span>
                    <span className="text-c1 text-ink-secondary">
                      {t("created.readyProgress", {
                        done: step.progress.done,
                        total: step.progress.total,
                      })}
                    </span>
                  </span>
                ) : (
                  step.hint && (
                    <span className="text-c1 text-ink-secondary block">
                      {step.hint}
                    </span>
                  )
                )}
              </span>

              {step.link && (
                <Link
                  href={step.link.href}
                  className="text-btn-sm text-ink inline-flex shrink-0 items-center gap-1 transition-opacity hover:opacity-70"
                >
                  {step.link.label}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              )}
              {step.badge && (
                <StatusPill tone={step.badge.tone} className="min-w-0 shrink-0">
                  {step.badge.label}
                </StatusPill>
              )}
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button
          asChild
          variant="outline"
          className="rounded-input border-line text-btn-md h-12 px-5"
        >
          <Link href="/chatbots">{t("created.backToList")}</Link>
        </Button>
        <Button
          asChild
          variant="outline"
          className="rounded-input border-line text-btn-md h-12 px-5"
        >
          <Link href={`${base}/channels`}>
            <LinkIcon className="size-4" aria-hidden />
            {t("created.setUpChannel")}
          </Link>
        </Button>
        <Button
          asChild
          className="rounded-input bg-inverse text-on-inverse text-btn-md h-12 px-6 transition-opacity hover:opacity-90"
        >
          <Link href={base}>{t("created.open")}</Link>
        </Button>
      </div>
    </section>
  );
}
