"use client";

import { InitialsAvatar } from "@/components/ui/initials-avatar";
import { StatusPill } from "@/components/ui/status-pill";
import {
  CHATBOT_STATUS_TONE,
  PLAYGROUND_BLOCKED_STATUSES,
  type ChatbotStatus,
} from "@/constants/chatbot";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { PlaygroundChatbotSummary } from "@/types/playground";

/**
 * The cards in one centred row, whether there are 1, 2 or 5 (they wrap only
 * on a narrow screen). The skeleton uses it too.
 */
export const RECENT_CARD_GRID = "mt-4 flex flex-wrap justify-center gap-4";

/** One card: fixed width, so a row of them stays even. */
export const RECENT_CARD =
  "rounded-card-sm border-line bg-card relative w-64 overflow-hidden border p-5 text-left";

/** The band across the top of a card, tinted by the chatbot's status. */
const bandTint: Record<ChatbotStatus, string> = {
  DRAFT: "from-subtle",
  PENDING: "from-info-tint",
  ACTIVE: "from-success-tint",
  PAUSED: "from-warning-tint",
  DISABLED: "from-danger-tint",
};

/** Quick-pick cards on the "Select a chatbot" screen. */
export function RecentChatbots({
  chatbots,
  onPick,
}: {
  chatbots: PlaygroundChatbotSummary[];
  onPick: (id: string) => void;
}) {
  const t = useTranslations("playground");
  const tCommon = useTranslations("common");
  if (chatbots.length === 0) return null;

  return (
    <div className="mt-10 w-full">
      <p className="text-c1 text-ink-secondary text-center">
        {t("empty.recent")}
      </p>
      <ul className={cn("motion-stagger", RECENT_CARD_GRID)}>
        {chatbots.map((bot) => {
          const blocked = PLAYGROUND_BLOCKED_STATUSES.includes(bot.status);
          return (
            <li key={bot.id}>
              {/* Draft and disabled chatbots can be picked too. The playground
                  itself then explains why it cannot be used. */}
              <button
                type="button"
                onClick={() => onPick(bot.id)}
                title={
                  blocked
                    ? t(
                        bot.status === "DRAFT"
                          ? "unavailable.draftTitle"
                          : "unavailable.disabledTitle",
                      )
                    : bot.name
                }
                className={cn(
                  "group",
                  RECENT_CARD,
                  "hover:border-accent hover:shadow-elevated transition-all duration-200 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-x-0 top-0 block h-16 bg-gradient-to-br to-transparent",
                    bandTint[bot.status],
                  )}
                />
                {/* The status in the top right corner, over the band. */}
                <StatusPill
                  tone={CHATBOT_STATUS_TONE[bot.status]}
                  className="absolute top-5 right-5"
                >
                  {tCommon(`chatbotStatus.${bot.status}`)}
                </StatusPill>
                <span className="relative block">
                  <InitialsAvatar
                    name={bot.name}
                    muted={blocked}
                    size="lg"
                    className="ring-card ring-4"
                  />
                  <span className="text-p3 text-ink mt-3 block truncate font-bold">
                    {bot.name}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
