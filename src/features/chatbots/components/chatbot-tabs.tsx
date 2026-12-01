"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "@/i18n/client";

const tabs = [
  { slug: "", label: "overview" },
  { slug: "knowledge-base", label: "knowledgeBase" },
  { slug: "configuration", label: "configuration" },
] as const;

/** Underlined tab bar under the chatbot header. */
export function ChatbotTabs({ chatbotId }: { chatbotId: string }) {
  const t = useTranslations("chatbots.tabs");
  const pathname = usePathname();
  const base = `/chatbots/${chatbotId}`;

  return (
    <nav
      aria-label={t("label")}
      className="border-line flex gap-8 overflow-x-auto border-b"
    >
      {tabs.map(({ slug, label }) => {
        const href = slug ? `${base}/${slug}` : base;
        const active = slug
          ? pathname.startsWith(href)
          : pathname === base;

        return (
          <Link
            key={label}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`text-p1 -mb-px shrink-0 border-b-2 pb-3 transition-colors ${
              active
                ? "border-line-strong text-ink font-bold"
                : "text-ink-secondary hover:text-ink border-transparent"
            }`}
          >
            {t(label)}
          </Link>
        );
      })}
    </nav>
  );
}
