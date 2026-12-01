"use client";

import { intlLocale } from "@/i18n/locales";
import Link from "next/link";
import {
  ArrowRight,
  CircleCheck,
  Clock,
  CircleSlash,
  Pause,
  Pencil,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatusPill } from "@/components/ui/status-pill";
import { CHATBOT_STATUS_TONE } from "@/constants/chatbot";
import { useLocale, useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { ChatbotStatus } from "@/types/chatbot";
import { chatbotInitials, formatShortDate } from "../format";
import type { ChatbotSummary } from "../types";

/** The card fades from white into the colour of its status. */
const cardTint: Record<ChatbotStatus, string> = {
  DRAFT: "to-subtle",
  PENDING: "to-info-tint",
  ACTIVE: "to-success-tint",
  PAUSED: "to-warning-tint",
  DISABLED: "to-danger-tint",
};

const badgeIcon: Record<ChatbotStatus, LucideIcon> = {
  DRAFT: Pencil,
  PENDING: Clock,
  ACTIVE: CircleCheck,
  PAUSED: Pause,
  DISABLED: CircleSlash,
};

/** Second date in the footer. A paused or disabled bot says so. */
function changeKey(status: ChatbotStatus) {
  if (status === "PAUSED") return "dates.paused";
  if (status === "DISABLED") return "dates.disabled";
  return "dates.updated";
}

/** One chatbot in the card view. */
export function ChatbotCard({ bot }: { bot: ChatbotSummary }) {
  // The API's own status: the screens never show one it does not have, or
  // the owner is offered actions it will refuse.
  const { status } = bot;
  const t = useTranslations("chatbots");
  const locale = useLocale();

  return (
    <Card
      className={cn(
        "from-card group relative gap-0 border-0 bg-gradient-to-br py-6",
        "shadow-card ring-transparent transition-all duration-200 ring-1",
        "hover:ring-line-strong hover:shadow-elevated hover:-translate-y-0.5",
        cardTint[status],
      )}
    >
      <CardHeader className="flex items-center gap-3 px-6">
        <span className="bg-card rounded-small text-s2 text-ink border flex size-12 shrink-0 items-center justify-center">
          {chatbotInitials(bot.name)}
        </span>
        <div className="min-w-0 flex-1">
          <CardTitle className="truncate">{bot.name}</CardTitle>
          <CardDescription className="truncate">
            {bot.description}
          </CardDescription>
        </div>
      </CardHeader>

      {/* A grid so the two columns share the width instead of overflowing. */}
      <CardContent className="mt-5 grid grid-cols-[1.4fr_1fr] gap-3 px-6">
        <div className="bg-card/70 rounded-small min-w-0 p-4">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="text-c1 text-ink-secondary">
              {t("card.messages")}
            </span>
            <StatusBadge status={status} />
          </div>
          <p className="text-h2 text-ink tabular mt-3">
            {bot.messageCount.toLocaleString(intlLocale(locale))}
          </p>
        </div>

        <MiniStat
          label={t("card.documentsReady")}
          value={bot.readyDocumentCount.toLocaleString(intlLocale(locale))}
        />
      </CardContent>

      <CardFooter className="mt-5 items-end justify-between gap-3 px-6">
        <div className="text-c1 text-ink-secondary">
          <p>
            {t("dates.created", {
              date: formatShortDate(bot.createdAt, locale),
            })}
          </p>
          <p>
            {t(changeKey(status), {
              date: formatShortDate(bot.updatedAt, locale),
            })}
          </p>
        </div>

        {/* The link's ::after covers the card, so a click anywhere opens it. */}
        <Button
          asChild
          className="bg-inverse text-on-inverse rounded-pill after:rounded-card h-11 gap-3 py-0 pr-2 pl-5 after:absolute after:inset-0"
        >
          <Link href={`/chatbots/${bot.id}`}>
            {t("card.viewDetails")}
            <span className="sr-only">
              {" "}
              {t("card.ofName", { name: bot.name })}
            </span>
            <span className="bg-card text-ink rounded-pill flex size-7 items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
              <ArrowRight className="size-4" aria-hidden />
            </span>
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

/** Status as a small badge with its own icon. Same pill as the list view. */
function StatusBadge({ status }: { status: ChatbotStatus }) {
  const t = useTranslations("chatbots.statusLabel");

  return (
    <StatusPill
      plain
      tone={CHATBOT_STATUS_TONE[status]}
      icon={badgeIcon[status]}
      className="shrink-0"
    >
      {t(status)}
    </StatusPill>
  );
}

/** The small box on the right. */
function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <dl className="bg-card/70 rounded-small min-w-0 px-4 py-3">
      <dt className="text-c1 text-ink-secondary">{label}</dt>
      <dd className="text-s2 text-ink tabular mt-0.5">{value}</dd>
    </dl>
  );
}
