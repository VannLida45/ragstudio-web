"use client";

import { ArrowUp, ChevronDown, MessageSquare, SquarePen } from "lucide-react";
import { AppBreadcrumb } from "@/components/layout/app-breadcrumb";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { SkeletonBlock } from "@/components/ui/skeleton-block";
import { useTranslations } from "@/i18n/client";
import { RECENT_CARD, RECENT_CARD_GRID } from "./recent-chatbots";

// Loading screen for the Playground. Same layout as PlaygroundView: the
// breadcrumb row (with New chat once a chatbot is named in the address), then
// either "Select a chatbot" with the recent chatbots loading, or the chat of
// the chatbot in ?chatbot=. The question box and its chatbot pill look real
// but are `inert`; data from the API is grey. Same height as the page, so
// nothing jumps when it arrives.

export function PlaygroundSkeleton({ hasChatbot }: { hasChatbot: boolean }) {
  const t = useTranslations("playground");

  return (
    <div
      role="status"
      aria-label={t("loading")}
      aria-busy="true"
      className="flex h-[calc(100svh-6.75rem)] min-h-0 flex-col md:h-[calc(100svh-4rem)]"
    >
      <PageHeader title={t("title")} description={t("description")} />

      <div className="flex min-h-0 flex-1 flex-col gap-6 pt-8">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <AppBreadcrumb
              items={[
                { label: t("breadcrumb.chatbots"), href: "/chatbots" },
                { label: t("breadcrumb.playground"), href: "/playground" },
              ]}
            />
            {hasChatbot && <SkeletonBlock className="h-4 w-32" />}
          </div>
          {hasChatbot && (
            <div inert>
              <Button
                variant="outline"
                disabled
                className="rounded-pill border-line text-btn-md h-10 shrink-0 px-4 shadow-none"
              >
                <SquarePen aria-hidden className="size-4" />
                {t("bot.newChat")}
              </Button>
            </div>
          )}
        </div>

        {hasChatbot ? <ChatSkeleton /> : <PickSkeleton />}
      </div>
    </div>
  );
}

/** "Select a chatbot to start testing", with the recent chatbots loading. */
function PickSkeleton() {
  const t = useTranslations("playground");

  return (
    <section className="rounded-card-sm border-line bg-card flex min-h-0 flex-1 flex-col border">
      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto p-8 text-center">
        <span className="rounded-small border-line bg-subtle flex size-16 items-center justify-center border">
          <MessageSquare aria-hidden className="text-ink size-6" />
        </span>
        <h2 className="text-h5 mt-5">{t("empty.title")}</h2>
        <p className="text-p2 text-ink-body mt-2 font-normal">
          {t("empty.description")}
        </p>

        {/* Same as RecentChatbots */}
        <div className="mt-10 w-full">
          <p className="text-c1 text-ink-secondary text-center">
            {t("empty.recent")}
          </p>
          <ul className={RECENT_CARD_GRID}>
            {[0, 1, 2].map((card) => (
              <li key={card} className={RECENT_CARD}>
                <span className="bg-subtle absolute inset-x-0 top-0 block h-16" />
                <SkeletonBlock className="rounded-pill absolute top-5 right-5 h-6 w-16" />
                <span className="relative block">
                  <SkeletonBlock className="rounded-small ring-card size-12 ring-4" />
                  <SkeletonBlock className="mt-3 h-4 w-32" />
                  <span className="mt-1 block h-5" />
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div inert className="p-5 pt-0">
        <ComposerLook
          disabled
          placeholder={t("composer.placeholderNoChatbot")}
          pill={
            <span className="text-ink-muted truncate">
              {t("picker.placeholder")}
            </span>
          }
        />
      </div>
    </section>
  );
}

/** An empty conversation, with the chatbot's details loading. */
function ChatSkeleton() {
  const t = useTranslations("playground");

  return (
    <section className="rounded-card-sm border-line bg-card flex min-h-0 min-w-0 flex-1 flex-col border">
      <div className="flex flex-1 flex-col items-center justify-center p-7 text-center">
        <h3 className="text-h5">{t("chat.startTitle")}</h3>
        <p className="text-p2 text-ink-secondary mt-2 font-normal">
          {t("chat.startDescription")}
        </p>
        {/* The starter questions come from the chatbot */}
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {["w-48", "w-40", "w-52"].map((width) => (
            <SkeletonBlock
              key={width}
              className={`rounded-pill h-10 ${width}`}
            />
          ))}
        </div>
      </div>
      <div inert className="p-5 pt-0">
        <ComposerLook
          placeholder={t("composer.placeholder")}
          pill={
            <>
              <SkeletonBlock className="rounded-small size-6 shrink-0" />
              <SkeletonBlock className="h-3.5 w-28" />
            </>
          }
        />
      </div>
    </section>
  );
}

/**
 * Same look as ChatComposer while it is empty: the text on top, then the
 * chatbot pill on the left and Send on the right.
 */
function ComposerLook({
  placeholder,
  pill,
  disabled = false,
}: {
  placeholder: string;
  /** Inside the chatbot pill: grey while loading, or "Select a chatbot". */
  pill: React.ReactNode;
  disabled?: boolean;
}) {
  const t = useTranslations("playground.composer");

  return (
    <div className="rounded-card-sm border-line bg-page flex flex-col gap-2 border px-4 pt-3 pb-2.5">
      <label htmlFor="playground-question-loading" className="sr-only">
        {t("label")}
      </label>
      <input
        id="playground-question-loading"
        disabled={disabled}
        placeholder={placeholder}
        autoComplete="off"
        className="text-p3 text-ink min-w-0 bg-transparent px-1 py-1 leading-6 outline-none disabled:cursor-not-allowed"
      />
      <div className="flex items-center gap-2">
        <div className="text-p4 rounded-pill border-line bg-card flex h-9 max-w-64 items-center gap-2 border px-3">
          {pill}
          <ChevronDown aria-hidden className="text-ink-muted size-4 shrink-0" />
        </div>
        <span className="flex-1" />
        {/* The send button starts disabled: nothing is typed yet */}
        <Button
          type="button"
          size="icon"
          aria-label={t("send")}
          disabled
          className="rounded-pill"
        >
          <ArrowUp aria-hidden className="size-5" />
        </Button>
      </div>
    </div>
  );
}
