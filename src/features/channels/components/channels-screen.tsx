"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Chip, EmptyState, Label, ListBox, Select } from "@heroui/react";
import { Share2 } from "lucide-react";
import { CHANNEL_INFO, CHANNEL_ORDER } from "@/constants/channels";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { ChatbotChannel, ChatbotStatus } from "@/types/chatbot";
import { fieldStyles, labelStyles } from "../styles";
import type { ChatbotChannels, ChannelBranding } from "../types";
import { ChannelsOverview } from "./channels-overview";
import { PublicLinkCard } from "./public-link-card";
import { useNow } from "../use-now";
import { TelegramCard } from "./telegram-card";
import { WebWidgetCard } from "./web-widget-card";

type ChatbotOption = { id: string; name: string };

/**
 * The Channels page. The address holds what is shown:
 * /channels                          no chatbot picked yet
 * /channels?chatbot=bot_x            overview of that chatbot's channels
 * /channels?chatbot=bot_x&channel=…  the settings of all three channels, scrolled to one
 */
export function ChannelsScreen({
  chatbots,
  selected,
  channel,
  now: serverNow,
}: {
  chatbots: ChatbotOption[];
  selected: {
    id: string;
    name: string;
    status: ChatbotStatus;
    channels: ChatbotChannels;
    /** Title and color saved for the public link, or null when none is. */
    branding: ChannelBranding | null;
    /** The same, saved for the web widget under its own token. */
    widgetBranding: ChannelBranding | null;
  } | null;
  channel: ChatbotChannel | null;
  now: number;
}) {
  const t = useTranslations("channels");
  const router = useRouter();
  // Ticks, so a link that expires while the page is open shows "Expired".
  const now = useNow(serverNow);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-h3 text-ink">{t("title")}</h1>
        <p className="text-p2 text-ink-body mt-1">{t("description")}</p>
      </div>

      <Select
        placeholder={t("picker.placeholder")}
        selectedKey={selected?.id ?? null}
        onSelectionChange={(key) => {
          if (key) router.replace(`/channels?chatbot=${key}`);
        }}
        className="block w-full max-w-md"
      >
        <Label className={labelStyles}>{t("picker.label")}</Label>
        <Select.Trigger className={cn(fieldStyles, "flex items-center justify-between gap-2 text-left")}>
          <Select.Value className="text-p3 text-ink data-[placeholder]:text-ink-muted truncate" />
          <Select.Indicator className="text-ink-secondary size-4" />
        </Select.Trigger>
        <Select.Popover className="rounded-small border-line bg-card shadow-elevated border p-1">
          <ListBox>
            {chatbots.map((bot) => (
              <ListBox.Item
                key={bot.id}
                id={bot.id}
                textValue={bot.name}
                className="rounded-xs text-p3 text-ink data-[focused]:bg-subtle px-3 py-2"
              >
                {bot.name}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </Select.Popover>
      </Select>

      {!selected ? (
        <NoChatbotSelected />
      ) : (
        <section className="flex flex-col gap-6">
          <div>
            <h2 className="text-s1 text-ink font-bold">{t("title")}</h2>
            <p className="text-p3 text-ink-body mt-1">
              {channel ? t("manageText") : t("overviewText")}
            </p>
          </div>

          {channel ? (
            // `key`: a new chatbot starts each card from its own saved settings.
            <ChannelSettings
              key={selected.id}
              chatbotId={selected.id}
              channels={selected.channels}
              focus={channel}
              chatbotName={selected.name}
              chatbotStatus={selected.status}
              branding={selected.branding}
              widgetBranding={selected.widgetBranding}
              now={now}
            />
          ) : (
            <ChannelsOverview
              channels={selected.channels}
              chatbotStatus={selected.status}
              now={now}
              onOpen={(next) =>
                router.push(`/channels?chatbot=${selected.id}&channel=${next.toLowerCase()}`)
              }
            />
          )}
        </section>
      )}
    </div>
  );
}

/** The three channel cards, scrolled to the one the owner picked. */
function ChannelSettings({
  chatbotId,
  channels,
  focus,
  chatbotName,
  chatbotStatus,
  branding,
  widgetBranding,
  now,
}: {
  chatbotId: string;
  channels: ChatbotChannels;
  focus: ChatbotChannel;
  chatbotName: string;
  chatbotStatus: ChatbotStatus;
  branding: ChannelBranding | null;
  widgetBranding: ChannelBranding | null;
  now: number;
}) {
  useEffect(() => {
    document
      .getElementById(`channel-${focus.toLowerCase()}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [focus]);

  return (
    <div className="flex flex-col gap-6">
      <PublicLinkCard
        chatbotId={chatbotId}
        initial={channels.link}
        chatbotName={chatbotName}
        chatbotStatus={chatbotStatus}
        branding={branding}
        now={now}
      />
      <WebWidgetCard
        chatbotId={chatbotId}
        initial={channels.widget}
        chatbotName={chatbotName}
        branding={widgetBranding}
        chatbotStatus={chatbotStatus}
      />
      <TelegramCard chatbotId={chatbotId} initial={channels.telegram} chatbotStatus={chatbotStatus} />
    </div>
  );
}

/** Dashed box shown before a chatbot is picked (HeroUI EmptyState + Chip). */
function NoChatbotSelected() {
  const t = useTranslations("channels");
  return (
    <EmptyState className="rounded-card-sm border-line-dashed bg-card flex flex-col items-center border border-dashed px-6 py-16 text-center">
      <span
        aria-hidden
        className="rounded-small bg-inverse text-on-inverse flex size-16 items-center justify-center"
      >
        <Share2 className="size-6" />
      </span>
      <h2 className="text-s1 text-ink mt-6 font-bold">{t("empty.title")}</h2>
      <p className="text-p3 text-ink-body mt-2 max-w-md">{t("empty.text")}</p>
      <ul className="mt-6 flex flex-wrap justify-center gap-2">
        {CHANNEL_ORDER.map((channel) => (
          <li key={channel}>
            <Chip
              render={(props) => (
                <span
                  {...props}
                  className={cn(
                    props.className,
                    "rounded-pill bg-inverse text-on-inverse text-c2 gap-2 py-1.5 pr-3.5 pl-1.5 font-bold",
                  )}
                />
              )}
            >
              <span className="bg-card text-ink-secondary text-c3 flex size-6 items-center justify-center rounded-full">
                {CHANNEL_INFO[channel].initials}
              </span>
              {t(`names.${channel}`)}
            </Chip>
          </li>
        ))}
      </ul>
    </EmptyState>
  );
}
