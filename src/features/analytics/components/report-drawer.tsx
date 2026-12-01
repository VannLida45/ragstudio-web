"use client";

import { XIcon } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { StatusPill } from "@/components/ui/status-pill";
import { REPORT_REASON_COLOR, REPORT_STATUS_TONE } from "@/constants/reports";
import type { ReportedAnswer } from "../types";

/** One labelled block of the drawer: mono eyebrow, then the value. */
function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <dt className="text-eyebrow text-ink-muted font-mono uppercase">
        {label}
      </dt>
      <dd className="text-p3 text-ink whitespace-pre-wrap">{children}</dd>
    </div>
  );
}

/** "Reported answer" panel that slides in from the right, with the full question, answer and comment. */
export function ReportDrawer({
  report,
  onClose,
}: {
  /** The drawer is closed while this is null. */
  report: ReportedAnswer | null;
  onClose: () => void;
}) {
  const t = useTranslations("analytics");
  return (
    <Sheet open={report !== null} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        side="right"
        showCloseButton={false}
        aria-describedby={undefined}
        className="bg-card border-line rounded-l-card-sm w-full gap-0 overflow-y-auto p-8 sm:max-w-xl"
      >
        {report && (
          <>
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col items-start gap-3">
                <SheetTitle className="text-h4 text-ink">
                  {t("reportDrawer.title")}
                </SheetTitle>
                <StatusPill tone={REPORT_STATUS_TONE[report.status]}>
                  {t(`reportStatus.${report.status}`)}
                </StatusPill>
              </div>
              <SheetClose asChild>
                <Button
                  variant="outline"
                  size="icon-lg"
                  className="rounded-pill"
                  aria-label={t("common.close")}
                >
                  <XIcon className="size-5" aria-hidden />
                </Button>
              </SheetClose>
            </div>

            <dl className="mt-8 flex flex-col gap-6">
              <Field label={t("answerQuality.columns.question")}>{report.question}</Field>
              <Field label={t("answerQuality.columns.botAnswer")}>{report.botAnswer}</Field>
              <Field label={t("answerQuality.columns.comment")}>
                {report.comment || (
                  <span className="text-ink-muted">{t("reportDrawer.noComment")}</span>
                )}
              </Field>
              <Field label={t("answerQuality.columns.reason")}>
                <span
                  className={`text-c2 font-mono tracking-widest uppercase ${REPORT_REASON_COLOR[report.reason]}`}
                >
                  {t(`reportReason.${report.reason}`)}
                </span>
              </Field>
              <Field label={t("answerQuality.columns.channel")}>
                {t(`channels.${report.channel}`)}
              </Field>
              <Field label={t("answerQuality.columns.date")}>{report.dateLabel}</Field>
            </dl>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
