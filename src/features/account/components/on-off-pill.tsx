"use client"; // OnOffPill reads the UI text with useTranslations

import { Chip } from "@heroui/react";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { pillStyles } from "@/features/account/styles";

type PillTone = "neutral" | "success" | "warning" | "danger" | "info";

const toneClass: Record<PillTone, string> = {
  neutral: "bg-neutral-tint text-neutral-text",
  success: "bg-success-tint text-success-text",
  warning: "bg-warning-tint text-warning-text",
  danger: "bg-danger-tint text-danger-text",
  info: "bg-info-tint text-info-text",
};

/** Small uppercase pill (HeroUI Chip): ON, OFF, VERIFIED, ACTIVE, CONNECTED, CURRENT. */
export function AccountPill({
  tone,
  children,
  className,
}: {
  tone: PillTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    // Classes go in `render` with our cn(). HeroUI's own className merge does not
    // know our tokens and drops text-c3 when a text color is also set.
    <Chip
      render={(props) => (
        <span
          {...props}
          className={cn(
            props.className,
            // leading-none overrides the Chip's 20px line height, which made pills tall.
            "rounded-pill text-c3 gap-1 px-1.5 py-0.5 leading-none whitespace-nowrap",
            toneClass[tone],
            pillStyles,
            className,
          )}
        />
      )}
    >
      {children}
    </Chip>
  );
}

/** Only for pages inside the user and admin layouts (it needs their UI text). */
export function OnOffPill({ on }: { on: boolean }) {
  const t = useTranslations("common.state");
  return <AccountPill tone={on ? "success" : "neutral"}>{on ? t("on") : t("off")}</AccountPill>;
}
