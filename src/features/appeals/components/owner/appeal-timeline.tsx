"use client";

import { useLocale, useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { Appeal } from "@/types/appeal";
import { formatAppealDate } from "../../format";

/**
 * Color of one dot. Each step carries its own: a done step is green, the step
 * an admin is on is amber, a rejection is red, and a step that has not
 * happened yet is an empty circle.
 */
type DotTone = "success" | "warning" | "danger" | "todo";

type Step = { title: string; detail: string; tone: DotTone };

const DOT_CLASS: Record<DotTone, string> = {
  success: "border-success bg-success",
  warning: "border-warning bg-warning",
  danger: "border-danger bg-danger",
  todo: "border-line bg-card",
};

/** The three steps of a review: submitted, reviewed, decision. */
export function AppealTimeline({ appeal }: { appeal: Appeal }) {
  const t = useTranslations("appeals.timeline");
  const locale = useLocale();

  /** Step two: an admin is reading it, or already read it. */
  const reviewStep: Step =
    appeal.status === "PENDING" || !appeal.reviewedAt
      ? { title: t("underReview"), detail: t("inProgress"), tone: "warning" }
      : {
          title: t("reviewed"),
          detail: formatAppealDate(appeal.reviewedAt, locale),
          tone: "success",
        };

  /** Step three: what the admin decided, and what it did to the chatbot. */
  const decisionStep: Step =
    appeal.status === "APPROVED"
      ? { title: t("approved"), detail: t("approvedDetail"), tone: "success" }
      : appeal.status === "REJECTED"
        ? { title: t("rejected"), detail: t("rejectedDetail"), tone: "danger" }
        : { title: t("decision"), detail: t("decisionPending"), tone: "todo" };

  const steps: Step[] = [
    {
      title: t("submitted"),
      detail: formatAppealDate(appeal.submittedAt, locale),
      tone: "success",
    },
    reviewStep,
    decisionStep,
  ];

  return (
    <ol className="flex flex-col">
      {steps.map((step, index) => (
        <li key={step.title} className="flex gap-4">
          <span className="flex flex-col items-center" aria-hidden>
            <span
              className={cn(
                "mt-1 size-3.5 shrink-0 rounded-full border-2",
                DOT_CLASS[step.tone],
              )}
            />
            {index < steps.length - 1 && (
              <span className="bg-line my-1 w-0.5 flex-1" />
            )}
          </span>

          <span
            className={cn(
              "flex flex-col",
              index < steps.length - 1 && "pb-6",
            )}
          >
            <span
              className={cn(
                "text-p4 font-bold",
                step.tone === "todo" ? "text-ink-muted" : "text-ink",
              )}
            >
              {step.title}
            </span>
            <span className="text-c1 text-ink-secondary">{step.detail}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
