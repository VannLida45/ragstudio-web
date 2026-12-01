"use client";

import { intlLocale } from "@/i18n/locales";
import { Cpu, CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { CountUp } from "@/components/ui/count-up";
import { useLocale, useTranslations } from "@/i18n/client";
import type { ChatbotStats } from "../query";

type Tone = "accent" | "success" | "warning" | "danger";

const cardTone: Record<Tone, string> = {
  accent: "bg-accent-tint",
  success: "bg-success-tint",
  warning: "bg-warning-tint",
  danger: "bg-danger-tint",
};

const iconTone: Record<Tone, string> = {
  accent: "text-accent",
  success: "text-success-text",
  warning: "text-warning-text",
  danger: "text-danger-text",
};

type Card = {
  title: string;
  hint: string;
  icon: LucideIcon;
  tone: Tone;
  value: number;
};

/** The four count cards above the chatbot list. */
export function ChatbotStats({ stats }: { stats: ChatbotStats }) {
  const t = useTranslations("chatbots.stats");
  const locale = useLocale();
  const activePercent =
    stats.total === 0 ? 0 : Math.round((stats.active / stats.total) * 100);

  const cards: Card[] = [
    {
      title: t("total"),
      hint: t("totalHint"),
      icon: Cpu,
      tone: "accent",
      value: stats.total,
    },
    {
      title: t("active"),
      hint: t("activeHint", { percent: activePercent }),
      icon: CircleCheck,
      tone: "success",
      value: stats.active,
    },
    {
      title: t("notLive"),
      hint: t("notLiveHint"),
      icon: CircleAlert,
      tone: "warning",
      value: stats.notLive,
    },
    {
      title: t("disabled"),
      hint: t("disabledHint"),
      icon: TriangleAlert,
      tone: "danger",
      value: stats.disabled,
    },
  ];

  return (
    <dl className="motion-stagger @xl:grid-cols-2 @5xl:grid-cols-4 grid grid-cols-1 gap-4">
      {cards.map(({ title, hint, icon: Icon, tone, value }) => (
        <Card
          key={title}
          // Flat tinted card: no border or shadow, and the padding is its own.
          className={`rounded-card-sm border-0 py-0 p-6 shadow-none ${cardTone[tone]}`}
        >
          <div className="flex items-center gap-3">
            <Icon className={`size-6 shrink-0 ${iconTone[tone]}`} aria-hidden />
            <dt className="text-p2 text-ink">{title}</dt>
          </div>
          <dd className="text-h2 text-ink tabular mt-5">
            <CountUp value={value.toLocaleString(intlLocale(locale))} />
          </dd>
          <p className="text-c1 text-ink-secondary mt-1">{hint}</p>
        </Card>
      ))}
    </dl>
  );
}
