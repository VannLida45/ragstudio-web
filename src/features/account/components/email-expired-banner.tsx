"use client"; // reads the UI text with useTranslations

import { Clock } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { EMAIL_LINK_HOURS } from "@/constants/account";
import { buttonStyles } from "@/features/account/styles";

/** Red banner on the Profile tab, shown when a change-email link has expired. */
export function EmailExpiredBanner({
  newEmail,
  currentEmail,
  resending,
  onUseDifferentEmail,
  onResend,
}: {
  newEmail: string;
  currentEmail: string;
  resending: boolean;
  onUseDifferentEmail: () => void;
  onResend: () => void;
}) {
  const t = useTranslations("account.emailExpired");
  return (
    <div
      role="alert"
      className="bg-danger-tint border-danger-text/30 rounded-card-sm mb-7 flex flex-wrap items-center gap-4 border px-5 py-4"
    >
      <span
        aria-hidden
        className="bg-danger-text/20 text-danger-text rounded-pill flex size-12 shrink-0 items-center justify-center"
      >
        <Clock className="size-5" />
      </span>
      <div className="min-w-0 flex-1 basis-80">
        <p className="text-s2 text-danger-text">{t("title")}</p>
        <p className="text-p3 text-ink-body">
          {t("body", { newEmail, currentEmail, hours: EMAIL_LINK_HOURS })}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={onUseDifferentEmail}
          disabled={resending}
          className={buttonStyles.outline}
        >
          {t("useDifferent")}
        </Button>
        <Button
          type="button"
          onClick={onResend}
          disabled={resending}
          className={buttonStyles.primary}
        >
          {resending ? t("sending") : t("resend")}
        </Button>
      </div>
    </div>
  );
}
