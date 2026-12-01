"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { TELEGRAM_TOKEN_PATTERN } from "@/constants/channels";
import { useLocale, useTranslations } from "@/i18n/client";
import { TelegramIcon } from "@/components/icons/telegram-icon";
// The same two checks the guest chat header uses before it puts a Telegram
// address in front of anyone, so one bad username cannot reach a QR code.
import { telegramBotLink, telegramHandle } from "@/features/guest-chat/telegram";
import { NO_API_DATA } from "@/constants/no-api";
import { cn } from "@/lib/utils";
import type { ChatbotStatus } from "@/types/chatbot";
import { connectTelegram, disconnectTelegram } from "@/actions/channel.action";
import { formatDateTime, maskToken } from "../format";
import { countsOf, toTelegram } from "../map";
import { telegramState } from "../status";
import { buttonStyles, readOnlyFieldStyles } from "../styles";
// The dialog the public link chat opens, so the owner sees the same thing
// a visitor does rather than a second design of the same code.
import { TelegramQrDialog } from "@/features/guest-chat/components/telegram-qr-dialog";
import type { TelegramSettings } from "../types";
import { useActionError } from "../use-action-error";
import {
  ChannelCard,
  ChannelStateStatus,
  ConfirmDialog,
  Notice,
  SectionLabel,
  TextSetting,
} from "./channel-ui";

/** Steps in the "How to connect" box. Their text is in the messages. */
const CONNECT_STEPS = ["create", "copy", "paste", "webhook"] as const;

/** Telegram: paste a bot token to connect, see the status, disconnect. */
export function TelegramCard({
  chatbotId,
  initial,
  chatbotStatus,
}: {
  chatbotId: string;
  initial: TelegramSettings;
  chatbotStatus: ChatbotStatus;
}) {
  const t = useTranslations("channels");
  const tCommon = useTranslations("common.actions");
  const locale = useLocale();
  const [telegram, setTelegram] = useState(initial);
  const [token, setToken] = useState("");
  const [tokenError, setTokenError] = useState<string | null>(null);

  const { status } = telegram;
  // Only a connected bot with a real username can be put in a QR code.
  const botLink =
    status === "CONNECTED" ? telegramBotLink(telegram.botUsername) : null;
  const botHandle = telegramHandle(telegram.botUsername);
  const [qrOpen, setQrOpen] = useState(false);
  const state = telegramState(telegram, chatbotStatus);

  /** Why a call failed, in words. */
  const reason = useActionError();

  async function connect() {
    // A typo is not a Telegram error: show it on the field and keep the saved
    // status. The API checks the token with Telegram itself.
    if (!TELEGRAM_TOKEN_PATTERN.test(token.trim())) {
      setTokenError(t("errors.tokenFormat"));
      return;
    }

    const result = await connectTelegram(chatbotId, token);
    if (!result.data) {
      setTokenError(reason(result.errorCode));
      return;
    }

    // The token itself is never kept here: only what the API sends back.
    setTelegram(toTelegram(result.data, countsOf(telegram)));
    setToken("");
    setTokenError(null);
  }

  async function disconnect() {
    const result = await disconnectTelegram(chatbotId);
    if (result.errorCode) {
      setTokenError(reason(result.errorCode));
      return;
    }
    setTelegram(toTelegram(null, countsOf(telegram)));
  }

  return (
    <ChannelCard
      channel="TELEGRAM"
      subtitle={
        status === "CONNECTED"
          ? [
              t("card.inboundMessages", { count: telegram.messagesThisWeek }),
              // The API may connect a bot before Telegram has told it the
              // username, so neither part is assumed to be there.
              telegram.botUsername,
              telegram.connectedAt
                ? t("card.connected", {
                    date: formatDateTime(telegram.connectedAt, locale),
                  })
                : null,
            ]
              .filter(Boolean)
              .join(" · ")
          : t("summary.TELEGRAM")
      }
      status={<ChannelStateStatus state={state} liveLabel={t("state.CONNECTED")} />}
    >
      <div className="grid gap-6 @5xl:grid-cols-3">
        <div className="min-w-0 @5xl:col-span-2">
          <SectionLabel>{t("telegram.settings")}</SectionLabel>

          {status === "CONNECTED" && (
            <Notice tone="success">{t("telegram.statusConnected")}</Notice>
          )}
          {status === "ERROR" && (
            <Notice tone="danger">
              {t("telegram.statusError", { error: telegram.error ?? "" })}
            </Notice>
          )}
          {status === "DISCONNECTED" && <Notice>{t("telegram.statusDisconnected")}</Notice>}

          {/* Connected: the field is read-only, because the token cannot be
              changed without disconnecting first. The API never sends it back,
              not even masked, so the last characters are all that could be
              shown and there are none.
              NO-API: waiting for TelegramResponse.tokenHint. */}
          {status === "CONNECTED" ? (
            <TextSetting
              label={t("telegram.token")}
              value={telegram.tokenHint ? maskToken(telegram.tokenHint) : NO_API_DATA}
              isReadOnly
              className="mt-5"
              inputClassName={cn(readOnlyFieldStyles, "font-mono")}
            />
          ) : (
            <TextSetting
              label={t("telegram.token")}
              type="password"
              value={token}
              onChange={(value) => {
                setToken(value);
                setTokenError(null);
              }}
              placeholder={t("telegram.tokenPlaceholder")}
              isInvalid={status === "ERROR" || tokenError !== null}
              className="mt-5"
              inputClassName={cn(token && "font-mono")}
            />
          )}
          {tokenError && <p className="text-c1 text-danger-text mt-2">{tokenError}</p>}

          <div className="mt-5 flex flex-wrap gap-2">
            {status !== "CONNECTED" && (
              <Button
                onPress={connect}
                isDisabled={token.trim() === ""}
                className={cn(buttonStyles.primary, "h-12 px-6")}
              >
                {status === "ERROR" ? tCommon("retry") : t("telegram.connect")}
              </Button>
            )}
            {status !== "DISCONNECTED" && (
              <ConfirmDialog
                triggerLabel={t("telegram.disconnect")}
                triggerClassName={cn(buttonStyles.dangerSoft, "h-12 px-6")}
                title={t("telegram.disconnectTitle")}
                text={t("telegram.disconnectText")}
                confirmLabel={t("telegram.disconnect")}
                onConfirm={disconnect}
              />
            )}
            {/* Only a connected bot with a real username reaches a QR code. */}
            {botLink && botHandle && (
              <Button
                onPress={() => setQrOpen(true)}
                className={cn(buttonStyles.ghost, "h-12 gap-2 px-6")}
              >
                <TelegramIcon className="size-4" />
                {t("telegram.showQr")}
              </Button>
            )}
          </div>
        </div>

        <aside className="rounded-small border-line self-start border p-4">
          <h4 className="text-p4 text-ink font-bold">{t("telegram.howToConnect")}</h4>
          <ol className="text-c1 text-ink-body mt-2 flex flex-col gap-1.5">
            {CONNECT_STEPS.map((step, index) => (
              <li key={step}>
                {index + 1}. {t(`telegram.steps.${step}`)}
              </li>
            ))}
          </ol>
        </aside>
      </div>

      {botLink && botHandle && (
        <TelegramQrDialog
          open={qrOpen}
          onOpenChange={setQrOpen}
          link={botLink}
          handle={botHandle}
        />
      )}
    </ChannelCard>
  );
}
