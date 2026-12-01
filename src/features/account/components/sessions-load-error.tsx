"use client"; // reads the UI text with useTranslations

import { Card } from "@heroui/react";
import { useTranslations } from "@/i18n/client";
import { cardStyles } from "@/features/account/styles";
import { cn } from "@/lib/utils";

/** Shown instead of the sessions table when Keycloak could not be reached. */
export function SessionsLoadError() {
  const t = useTranslations("account");
  return (
    <Card render={(props) => <section {...props} />} className={cn(cardStyles, "px-6 py-6")}>
      <h2 className="text-s1 text-ink">{t("sessions.title")}</h2>
      <p role="alert" className="text-p3 text-danger-text mt-1">
        {t("errors.session.SESSIONS_LOAD_FAILED")}
      </p>
    </Card>
  );
}
