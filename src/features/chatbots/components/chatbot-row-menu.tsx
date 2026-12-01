"use client";

import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslations } from "@/i18n/client";
import type { Chatbot } from "@/types/chatbot";

/** Row actions. Delete needs its own confirm dialog and is not built yet. */
export function ChatbotRowMenu({ bot }: { bot: Chatbot }) {
  const t = useTranslations("chatbots");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t("rowMenu.actionsFor", { name: bot.name })}
          className="rounded-small text-ink-muted hover:bg-subtle hover:text-ink inline-flex size-9 items-center justify-center transition-colors"
        >
          <MoreHorizontal className="size-4" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="rounded-small border-line bg-card shadow-elevated w-48"
      >
        {[
          { href: `/chatbots/${bot.id}`, label: t("tabs.overview") },
          { href: `/chatbots/${bot.id}/knowledge-base`, label: t("tabs.knowledgeBase") },
          { href: `/chatbots/${bot.id}/configuration`, label: t("tabs.configuration") },
          { href: `/chatbots/${bot.id}/analytics`, label: t("tabs.analytics") },
        ].map((item) => (
          <DropdownMenuItem
            key={item.href}
            asChild
            className="rounded-xs text-p3 text-ink-body focus:bg-subtle focus:text-ink"
          >
            <Link href={item.href}>{item.label}</Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
