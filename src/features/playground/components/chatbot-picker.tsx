"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { InitialsAvatar } from "@/components/ui/initials-avatar";
import {
  CHATBOT_STATUS_TONE,
  PLAYGROUND_BLOCKED_STATUSES,
} from "@/constants/chatbot";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { PlaygroundChatbotSummary } from "@/types/playground";

/** A search box shows once there are more chatbots than this. */
const SEARCH_FROM = 6;

const dotTone: Record<string, string> = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger-text",
  alert: "bg-alert",
  neutral: "bg-ink-muted",
  info: "bg-info-text",
};

/**
 * Which chatbot to test, picked from the bar under the question box, the way
 * a model is picked in ChatGPT or Claude: a small pill that opens a wider
 * list above it, each chatbot with its avatar, name and status, a check on
 * the one in use, and a search box when there are many. Draft and disabled
 * chatbots are listed with their status but cannot be picked.
 */
export function ChatbotPicker({
  chatbots,
  value,
  onChange,
}: {
  chatbots: PlaygroundChatbotSummary[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  const t = useTranslations("playground.picker");
  const tCommon = useTranslations("common");
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const selected = chatbots.find((bot) => bot.id === value);

  // Closes on a click outside or Escape, like any menu.
  useEffect(() => {
    if (!open) return;
    function onDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const shown = query.trim()
    ? chatbots.filter((bot) =>
        bot.name.toLowerCase().includes(query.trim().toLowerCase()),
      )
    : chatbots;

  function pick(id: string) {
    setOpen(false);
    setQuery("");
    onChange(id);
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={t("label")}
        onClick={() => setOpen(!open)}
        className={cn(
          "text-p4 text-ink rounded-pill flex h-8 max-w-72 items-center gap-2 border py-1 ps-1 pe-2.5 font-medium transition-colors",
          open
            ? "bg-muted border-accent"
            : "bg-subtle hover:bg-muted border-transparent",
        )}
      >
        {selected ? (
          <InitialsAvatar name={selected.name} size="xs" />
        ) : (
          <span className="w-1" />
        )}
        <span className={cn("truncate", !selected && "text-ink-muted")}>
          {selected?.name ?? t("placeholder")}
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            "text-ink-muted size-4 shrink-0 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div className="motion-pop-in bg-card border-line shadow-elevated rounded-small absolute bottom-full left-0 z-30 mb-2 w-80 max-w-[calc(100vw-3rem)] overflow-hidden border">
          <div className="border-line border-b px-3 pt-3 pb-2">
            <p className="text-c1 text-ink-secondary font-bold">{t("label")}</p>
            {chatbots.length > SEARCH_FROM && (
              <label className="border-line bg-page rounded-input mt-2 flex items-center gap-2 border px-3">
                <Search aria-hidden className="text-ink-muted size-4" />
                <input
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t("search")}
                  className="text-p4 text-ink min-w-0 flex-1 bg-transparent py-2 outline-none"
                />
              </label>
            )}
          </div>

          <ul
            id={listId}
            role="listbox"
            aria-label={t("label")}
            className="max-h-80 overflow-y-auto p-1.5"
          >
            {shown.length === 0 && (
              <li className="text-c1 text-ink-muted px-3 py-4 text-center">
                {t("noMatch")}
              </li>
            )}
            {shown.map((bot) => {
              const blocked = PLAYGROUND_BLOCKED_STATUSES.includes(bot.status);
              const isSelected = bot.id === value;
              return (
                <li key={bot.id} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={blocked}
                    disabled={blocked}
                    onClick={() => pick(bot.id)}
                    className={cn(
                      "rounded-tag flex w-full items-center gap-3 px-2.5 py-2 text-left transition-colors",
                      blocked
                        ? "cursor-not-allowed opacity-50"
                        : isSelected
                          ? "bg-accent-tint"
                          : "hover:bg-subtle",
                    )}
                  >
                    <InitialsAvatar name={bot.name} muted={blocked} />
                    <span className="min-w-0 flex-1">
                      <span className="text-p4 text-ink block truncate font-bold">
                        {bot.name}
                      </span>
                      <span className="text-c1 text-ink-secondary flex items-center gap-1.5">
                        <span
                          aria-hidden
                          className={cn(
                            "rounded-pill size-1.5",
                            dotTone[CHATBOT_STATUS_TONE[bot.status]] ??
                              "bg-ink-muted",
                          )}
                        />
                        {tCommon(`chatbotStatus.${bot.status}`)}
                      </span>
                    </span>
                    {isSelected && (
                      <Check
                        aria-hidden
                        className="text-accent size-4 shrink-0"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
