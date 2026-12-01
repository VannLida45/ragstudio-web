import Link from "next/link";
import { CircleArrowLeft } from "lucide-react";
import { getTranslations } from "@/i18n/server";

/** "← Chatbots / <name>" above the chatbot header. */
export async function ChatbotBreadcrumb({ name }: { name: string }) {
  const t = await getTranslations("chatbots");

  return (
    <nav aria-label={t("breadcrumb.label")} className="text-p4 flex items-center gap-2">
      <Link
        href="/chatbots"
        className="text-ink-secondary hover:text-ink flex items-center gap-2 transition-colors"
      >
        <CircleArrowLeft aria-hidden className="size-4" />
        {t("page.title")}
      </Link>
      <span aria-hidden className="text-ink-muted">
        /
      </span>
      <span className="text-ink font-bold">{name}</span>
    </nav>
  );
}
