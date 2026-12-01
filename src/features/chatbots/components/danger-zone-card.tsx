"use client";

import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { ChatbotDetail } from "../types";
import { DeleteChatbotButton } from "./delete-chatbot-button";

/**
 * Red card at the end of a chatbot screen. Used by the Overview and the
 * Configuration tab, so deleting looks and behaves the same in both.
 */
export function DangerZoneCard({
  chatbot,
  className,
}: {
  chatbot: ChatbotDetail;
  className?: string;
}) {
  const t = useTranslations("chatbots.dangerZone");

  return (
    <section
      className={cn(
        "rounded-card border-danger-text/20 bg-danger-tint border p-7",
        className,
      )}
    >
      <h2 className="text-s1 text-danger-text">{t("title")}</h2>
      <p className="text-p4 text-ink-body mt-3 leading-6">
        {t("text", { name: chatbot.name })}
      </p>
      <DeleteChatbotButton chatbot={chatbot} />
    </section>
  );
}
