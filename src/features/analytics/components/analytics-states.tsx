"use client";

// Pieces shared by the connected analytics tabs: chatbot filter, error and empty states.

import { useTranslations } from "@/i18n/client";
import { Button } from "@/components/ui/button";
import { ALL_CHATBOTS } from "@/constants/analytics";
import { RETURN_TO_PARAM, SIGN_IN_URL, USER_HOME_URL } from "@/constants/auth";
import { ModerationSelect } from "@/features/moderation/components/moderation-select";
import type { ChatbotOption, OverviewLoadError } from "../types";

/** The chatbot filter, with a note on the right such as "Showing data for all 2 chatbots". */
export function ChatbotFilter({
  chatbots,
  chatbotId,
  onChange,
  noteKey,
  noteExtra,
}: {
  chatbots: ChatbotOption[];
  chatbotId: string;
  onChange: (chatbotId: string) => void;
  /** Message key of the note, such as "Showing data for {scope}". */
  noteKey: "showingData" | "showingReports";
  /** Shown after the note, such as "Updated 5 min ago". */
  noteExtra?: React.ReactNode;
}) {
  const t = useTranslations("analytics");
  const scope =
    chatbotId === ALL_CHATBOTS
      ? t("filter.allScope", { count: chatbots.length })
      : (chatbots.find((bot) => bot.id === chatbotId)?.name ?? "");

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <ModerationSelect
        label={t("common.chatbot")}
        valuePrefix={t("common.chatbotPrefix")}
        options={[
          { value: ALL_CHATBOTS, label: t("common.allChatbots") },
          ...chatbots.map((bot) => ({ value: bot.id, label: bot.name })),
        ]}
        value={chatbotId}
        onChange={onChange}
        className="w-80 max-w-full"
      />
      <p className="text-c1 text-ink-secondary">
        {t(`filter.${noteKey}`, { scope })}
        {noteExtra}
      </p>
    </div>
  );
}

/** Reads why a TanStack Query hook failed (see hooks.ts). */
export function loadErrorOf(error: Error): OverviewLoadError {
  return error.message === "sign-in" ? "sign-in" : "failed";
}

/** Shown in place of a whole tab when nothing could load. */
export function AnalyticsError({
  reason,
  onRetry,
}: {
  reason: OverviewLoadError;
  onRetry: () => void;
}) {
  const t = useTranslations("analytics.common");
  return (
    <section
      role="alert"
      className="bg-card rounded-card-sm border-line shadow-subtle flex flex-col items-start gap-4 border p-6"
    >
      {reason === "sign-in" ? (
        <>
          <p className="text-p3 text-ink-body">{t("signInAgain")}</p>
          {/* A plain link: sign in is a server route, not a page. */}
          <a
            href={`${SIGN_IN_URL}?${RETURN_TO_PARAM}=${USER_HOME_URL}`}
            className="text-p4 text-accent font-bold hover:underline"
          >
            {t("signIn")}
          </a>
        </>
      ) : (
        <>
          <p className="text-p3 text-ink-body">{t("loadFailed")}</p>
          <Button onClick={onRetry}>{t("retry")}</Button>
        </>
      )}
    </section>
  );
}

/** Card with a title, for a part that has no numbers to show. */
export function PartCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle h-full border p-6">
      <h2 className="text-p2 text-ink mb-4">{title}</h2>
      {children}
    </section>
  );
}

/** Small message in place of a part that failed. The rest of the tab stays on screen. */
export function PartFailed({
  retrying,
  onRetry,
}: {
  retrying: boolean;
  onRetry: () => void;
}) {
  const t = useTranslations("analytics.common");
  return (
    <div role="alert" className="flex flex-col items-start gap-1">
      <p className="text-p3 text-ink-secondary">{t("sectionFailed")}</p>
      <Button
        variant="link"
        className="text-accent px-0"
        disabled={retrying}
        onClick={onRetry}
      >
        {t("retry")}
      </Button>
    </div>
  );
}
