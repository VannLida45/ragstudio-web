"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/ui/status-pill";
import { CHATBOT_STATUS_TONE } from "@/constants/chatbot";
import { useTranslations } from "@/i18n/client";
import type { ChatbotStatus } from "@/types/chatbot";
import { chatbotInitials } from "../format";

type WizardAsideProps = {
  name: string;
  description: string;
  /** Status the chatbot will have once it is created. */
  status: ChatbotStatus;
  /** Checklist items, each already resolved to done or not done. */
  checklist: { label: string; hint: string; done: boolean }[];
  /** Extra rows under the preview, shown once the chatbot is created. */
  details?: { label: string; value: string }[];
};

/** Right column of the wizard: a live preview and the publish checklist. */
export function WizardAside({
  name,
  description,
  status,
  checklist,
  details,
}: WizardAsideProps) {
  const t = useTranslations("chatbots");
  const trimmed = name.trim();

  return (
    <aside className="flex flex-col gap-6">
      <section className="rounded-card-sm border-line bg-card border p-6">
        <h2 className="text-eyebrow text-ink-muted font-mono uppercase">
          {t("wizard.aside.preview")}
        </h2>

        <div className="mt-4 flex items-start gap-4">
          {/* The name is right next to it, so the tile is decoration only. */}
          <span
            aria-hidden
            className="bg-inverse text-on-inverse rounded-card-sm text-h5 flex size-16 shrink-0 items-center justify-center"
          >
            {trimmed ? chatbotInitials(trimmed) : "?"}
          </span>
          <div className="min-w-0">
            <p className="text-h5 text-ink truncate">
              {trimmed || t("wizard.aside.untitled")}
            </p>
            <StatusPill
              plain
              tone={CHATBOT_STATUS_TONE[status]}
              className="text-p4 mt-3 gap-2 px-3 py-1"
            >
              <span className="rounded-pill size-1.5 bg-current" aria-hidden />
              {t(`statusLabel.${status}`)}
            </StatusPill>
          </div>
        </div>

        <p className="text-p1 text-ink-body mt-4">
          {description.trim() || t("wizard.aside.noDescription")}
        </p>

        {details && (
          <dl className="divide-line border-line mt-4 divide-y border-t">
            {details.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-4 py-2.5"
              >
                <dt className="text-c1 text-ink-secondary">{row.label}</dt>
                <dd className="text-c1 text-ink font-bold">{row.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section className="rounded-card-sm border-line bg-card flex flex-col gap-5 border p-6">
        <h2 className="text-eyebrow text-ink-muted font-mono uppercase">
          {t("wizard.aside.checklistTitle")}
        </h2>

        <ul className="flex flex-col gap-5">
          {checklist.map((item) => (
            <li key={item.label} className="flex items-center gap-4">
              {item.done ? (
                <span className="rounded-pill bg-success-tint text-success-text flex size-7 shrink-0 items-center justify-center">
                  <Check className="size-4" aria-hidden />
                </span>
              ) : (
                <span
                  className="rounded-pill border-ink-disabled size-7 shrink-0 border-2"
                  aria-hidden
                />
              )}
              <span
                className={`text-p2 flex-1 ${item.done ? "text-ink" : "text-ink-body"}`}
              >
                {item.label}
                <span className="sr-only">
                  {" "}
                  {item.done ? t("wizard.aside.done") : t("wizard.aside.notDone")}
                </span>
              </span>
              <span className="text-p2 text-ink-muted shrink-0">{item.hint}</span>
            </li>
          ))}
        </ul>

        {/* A new chatbot is always a Draft and has no channel yet, so it can
            never be published from the wizard. */}
        <Button
          type="button"
          variant="outline"
          disabled
          className="rounded-card-sm border-line bg-card text-s1 text-ink-disabled h-14 w-full disabled:opacity-100"
        >
          {t("wizard.aside.publishDisabled")}
        </Button>
      </section>
    </aside>
  );
}
