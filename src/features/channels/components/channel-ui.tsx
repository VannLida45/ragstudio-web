"use client";

import { AlertDialog, Button, Card, Chip, Disclosure, Input, Label, TextField } from "@heroui/react";
import { Globe, Link, MessageSquare, Send } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { ChatbotChannel } from "@/types/chatbot";
import type { ChannelState } from "../status";
import { buttonStyles, fieldStyles, labelStyles } from "../styles";
import type { FeedbackMessage } from "../use-feedback";

/** Icons on the Channels screen: the widget is the chat bubble on a website. */
export const CHANNEL_ICON: Record<ChatbotChannel, LucideIcon> = {
  LINK: Link,
  WIDGET: MessageSquare,
  TELEGRAM: Send,
};

/** The chatbot Overview card shows the widget as the website it sits on. */
export const OVERVIEW_CHANNEL_ICON: Record<ChatbotChannel, LucideIcon> = {
  ...CHANNEL_ICON,
  WIDGET: Globe,
};

/**
 * Rounded square with the channel's icon: black on the Channels screen,
 * grey ("subtle") in the smaller rows of the chatbot Overview.
 */
export function ChannelIcon({
  channel,
  tone = "solid",
  iconSet = "channels",
}: {
  channel: ChatbotChannel;
  tone?: "solid" | "subtle";
  /** Which icon set to draw from. A Server Component cannot pass the icon
   * itself, so the place is named instead. */
  iconSet?: "channels" | "overview";
}) {
  const Icon =
    iconSet === "overview"
      ? OVERVIEW_CHANNEL_ICON[channel]
      : CHANNEL_ICON[channel];
  return (
    <span
      aria-hidden
      className={cn(
        "rounded-small flex shrink-0 items-center justify-center",
        tone === "solid"
          ? "bg-inverse text-on-inverse size-12"
          : "bg-subtle text-ink size-10",
      )}
    >
      <Icon className="size-5" />
    </span>
  );
}

export type ChannelTone = "success" | "neutral" | "danger";

const toneClass: Record<ChannelTone, string> = {
  success: "bg-success-tint text-success-text",
  neutral: "bg-neutral-tint text-neutral-text",
  danger: "bg-danger-tint text-danger-text",
};

/** Small "• Live" / "• Off" / "• Error" pill (HeroUI Chip). */
export function ChannelStatus({
  tone,
  children,
}: {
  tone: ChannelTone;
  children: React.ReactNode;
}) {
  return (
    // Classes go in `render` with our cn(): HeroUI's own merge drops text-c1 next to a text color.
    <Chip
      render={(props) => (
        <span
          {...props}
          className={cn(
            props.className,
            "rounded-pill text-c1 gap-1.5 px-2.5 py-0.5 leading-5 whitespace-nowrap",
            toneClass[tone],
          )}
        />
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {children}
    </Chip>
  );
}

/** Pill tone for each channel state. Not live and expired need the owner, so they are not green. */
export const STATE_TONE: Record<ChannelState, ChannelTone> = {
  LIVE: "success",
  OFF: "neutral",
  EXPIRED: "danger",
  BOT_OFFLINE: "neutral",
  ERROR: "danger",
};

/** Status pill for a channel state. `liveLabel` is the card's own word for LIVE. */
export function ChannelStateStatus({
  state,
  liveLabel,
}: {
  state: ChannelState;
  liveLabel?: string;
}) {
  const t = useTranslations("channels.state");
  return (
    <ChannelStatus tone={STATE_TONE[state]}>
      {state === "LIVE" && liveLabel ? liveLabel : t(state)}
    </ChannelStatus>
  );
}

/** A button and the HeroUI AlertDialog that confirms its action (Disconnect, Regenerate). */
export function ConfirmDialog({
  triggerLabel,
  triggerClassName,
  title,
  text,
  confirmLabel,
  onConfirm,
}: {
  triggerLabel: string;
  triggerClassName: string;
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  const t = useTranslations("common.actions");
  return (
    <AlertDialog>
      <Button className={triggerClassName}>{triggerLabel}</Button>
      <AlertDialog.Backdrop variant="blur" className="backdrop-blur-xs">
        <AlertDialog.Container>
          <AlertDialog.Dialog className="rounded-card-sm bg-card shadow-modal max-w-md p-7">
            <AlertDialog.Header className="gap-2">
              <AlertDialog.Heading className="text-s1 text-ink font-bold">{title}</AlertDialog.Heading>
              <p className="text-p3 text-ink-body">{text}</p>
            </AlertDialog.Header>
            <AlertDialog.Footer className="mt-6 justify-end gap-2">
              <Button slot="close" className={cn(buttonStyles.outline, "h-11")}>
                {t("cancel")}
              </Button>
              <Button slot="close" onPress={onConfirm} className={cn(buttonStyles.danger, "h-11")}>
                {confirmLabel}
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}

/**
 * White card for one channel: icon, name, a line under it, the status pill and
 * a chevron that shows or hides the settings (HeroUI Card + Disclosure).
 */
export function ChannelCard({
  channel,
  subtitle,
  status,
  children,
}: {
  channel: ChatbotChannel;
  subtitle: React.ReactNode;
  status: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = useTranslations("channels");
  const name = t(`names.${channel}`);

  return (
    <Card
      id={`channel-${channel.toLowerCase()}`}
      render={(props) => <section {...props} />}
      className="rounded-card-sm border-line bg-card block scroll-mt-6 gap-0 border p-7 shadow-none"
    >
      <Disclosure defaultExpanded>
        <div className="flex items-start gap-4">
          <ChannelIcon channel={channel} />
          <div className="min-w-0 flex-1">
            <Card.Title
              render={(props) => (
                <h3 {...props} className={cn(props.className, "text-s1 text-ink font-bold")} />
              )}
            >
              {name}
            </Card.Title>
            <p className="text-c1 text-ink-secondary mt-0.5">{subtitle}</p>
          </div>
          <div className="flex items-center gap-3">
            {status}
            <Disclosure.Heading>
              <Disclosure.Trigger
                aria-label={t("card.toggleSettings", { name })}
                className="rounded-pill text-ink hover:bg-subtle flex size-8 items-center justify-center"
              >
                {/* ms-0: HeroUI gives the indicator ms-auto, which pushes it off center. */}
                <Disclosure.Indicator className="ms-0 size-5" />
              </Disclosure.Trigger>
            </Disclosure.Heading>
          </div>
        </div>
        <Disclosure.Content>
          <Disclosure.Body className="p-0 pt-6">{children}</Disclosure.Body>
        </Disclosure.Content>
      </Disclosure>
    </Card>
  );
}

/** "LINK SETTINGS", "GUEST LINK", ... */
export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h4 className="text-eyebrow text-ink-secondary mb-4 font-bold tracking-widest uppercase">
      {children}
    </h4>
  );
}

const noticeTone = {
  neutral: "bg-subtle text-ink-body",
  danger: "bg-danger-tint text-danger-text",
  success: "bg-success-tint text-success-text",
  warning: "bg-warning-tint text-warning-text",
} as const;

/** Full-width tinted bar with one line of text. */
export function Notice({
  tone = "neutral",
  children,
  className,
}: {
  tone?: keyof typeof noticeTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      role={tone === "danger" ? "alert" : undefined}
      className={cn("rounded-small text-p3 px-4 py-3", noticeTone[tone], className)}
    >
      {children}
    </p>
  );
}

/**
 * The message after an action ("Link settings saved."), in the same bar style
 * as the Telegram status. The live region stays in the page so screen readers
 * announce each new message.
 */
export function Feedback({
  message,
  className,
}: {
  message: FeedbackMessage | null;
  className?: string;
}) {
  return (
    <div role="status" aria-live="polite">
      {message && (
        <Notice tone={message.tone} className={className}>
          {message.text}
        </Notice>
      )}
    </div>
  );
}

/** Label + text input (HeroUI TextField). */
export function TextSetting({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  isReadOnly,
  isInvalid,
  className,
  inputClassName,
}: {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  type?: "text" | "url" | "datetime-local" | "password";
  isReadOnly?: boolean;
  isInvalid?: boolean;
  className?: string;
  inputClassName?: string;
}) {
  return (
    <TextField
      value={value}
      onChange={onChange}
      type={type}
      isReadOnly={isReadOnly}
      isInvalid={isInvalid}
      className={cn("block", className)}
    >
      <Label className={labelStyles}>{label}</Label>
      <Input placeholder={placeholder} className={cn(fieldStyles, inputClassName)} />
    </TextField>
  );
}
