"use client";

import { useRef, useState } from "react";
import { Button, Modal } from "@heroui/react";
import { ReactQRCode, type ReactQRCodeRef } from "@lglab/react-qr-code";
import {
  generatePublicLink,
  setPublicLinkEnabled,
} from "@/actions/channel.action";
import {
  DEFAULT_CHANNEL_COLOR,
  PAGE_TITLE_INVALID_CHARS,
  PAGE_TITLE_MAX,
} from "@/constants/channels";
import { useLocale, useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { ChatbotStatus } from "@/types/chatbot";
import {
  formatDateTime,
  fromDateTimeInput,
  toDateTimeInput,
} from "../format";
import { guestUrl } from "../links";
import { countsOf, toPublicLink } from "../map";
import {
  firstErrorCode,
  pageTitleSchema,
  publicLinkSettingsSchema,
} from "../schemas";
import { isExpired, linkState } from "../status";
import { buttonStyles, fieldStyles, readOnlyFieldStyles } from "../styles";
import { chatbotOfflineNote } from "../text";
import type { ChannelBranding, PublicLinkSettings } from "../types";
import { useActionError } from "../use-action-error";
import { useAppOrigin } from "../use-app-origin";
import { useCopy } from "../use-copy";
import { useFeedback } from "../use-feedback";
import { ColorSetting } from "./color-setting";
import { saveChannelBrandingAction } from "../actions";
import { DateSetting } from "./date-setting";
import {
  ChannelCard,
  ChannelStateStatus,
  ConfirmDialog,
  Feedback,
  Notice,
  SectionLabel,
  TextSetting,
} from "./channel-ui";

/** Public Share Link: page settings, then the guest URL and its actions. */
export function PublicLinkCard({
  chatbotId,
  initial,
  chatbotName,
  chatbotStatus,
  branding,
  now,
}: {
  chatbotId: string;
  initial: PublicLinkSettings;
  chatbotName: string;
  chatbotStatus: ChatbotStatus;
  /** The title and color saved for this link, or null when none was saved. */
  branding: ChannelBranding | null;
  now: number;
}) {
  const t = useTranslations("channels");
  const tCommon = useTranslations("common.actions");
  const locale = useLocale();
  // `link` is the saved channel. `expires` is the owner's edit until Save.
  const [link, setLink] = useState(initial);
  const [expires, setExpires] = useState(toDateTimeInput(initial.expiresAt));
  const [expiresInvalid, setExpiresInvalid] = useState(false);
  // These two are what a guest sees on the link page. The API has no field
  // for them yet, so Save writes them to the mock store on our own server
  // (features/channels/store.ts), which the guest page reads.
  const [pageTitle, setPageTitle] = useState(branding?.pageTitle ?? chatbotName);
  const [themeColor, setThemeColor] = useState(
    branding?.themeColor ?? DEFAULT_CHANNEL_COLOR,
  );
  const [titleInvalid, setTitleInvalid] = useState(false);
  const origin = useAppOrigin();
  const { copied, copy } = useCopy();
  const settingsFeedback = useFeedback();
  const linkFeedback = useFeedback();

  // Whether this chatbot has a link at all. Asked separately from the URL
  // below, which is not ready on the very first render.
  const hasLink = Boolean(link.slug ?? link.url);

  // The guest page is a page of this app, so the URL is built from this
  // app's origin and the token. The API also sends a `url`, but it builds it
  // from the gateway's host, where /c/<token> does not exist: that one 404s.
  //
  // Without NEXT_PUBLIC_APP_URL the origin is the browser's own, which the
  // server does not have, so it is empty until the page is in the browser.
  // The address is held back until then: half of it, with no host, is not a
  // link anyone can open, copy or put in a QR code.
  const url = link.slug
    ? origin
      ? guestUrl(origin, link.slug)
      : null
    : link.url;
  // `live`: switched on by the owner. `state`: what guests really get.
  const live = link.status === "LIVE";
  const state = linkState(link, chatbotStatus, now);
  const unsaved = expires !== toDateTimeInput(link.expiresAt);

  /** Why a call failed, in words. */
  const reason = useActionError();

  /**
   * Saves the expiry date. With no link yet this generates one, which is how
   * the owner connects this channel.
   */
  async function save() {
    // The title is checked the same way, so a bad one is caught before the
    // call even though only the expiry date is sent.
    const title = pageTitleSchema.safeParse(pageTitle);
    if (!title.success) {
      setTitleInvalid(true);
      settingsFeedback.show({
        tone: "danger",
        text: t(`errors.${firstErrorCode(title.error)}`, {
          max: PAGE_TITLE_MAX,
        }),
      });
      return;
    }
    setPageTitle(title.data);

    const parsed = publicLinkSettingsSchema.safeParse({
      expiresAt: fromDateTimeInput(expires),
    });

    if (!parsed.success) {
      setExpiresInvalid(true);
      settingsFeedback.show({
        tone: "danger",
        text: t(`errors.${firstErrorCode(parsed.error)}`),
      });
      return;
    }

    const { expiresAt } = parsed.data;
    // `hasLink`, not `url`: on the first render the URL is still waiting for
    // the origin, and generating here would give the chatbot a new token and
    // break the link the owner already shared.
    const result = hasLink
      ? await setPublicLinkEnabled(chatbotId, live, expiresAt)
      : await generatePublicLink(chatbotId, expiresAt);

    if (!result.data) {
      settingsFeedback.show({ tone: "danger", text: reason(result.errorCode) });
      return;
    }

    const saved = toPublicLink(result.data, countsOf(link));
    setLink(saved);

    // After the call, because a link that did not exist yet has only just
    // been given the token these are saved under.
    const branded = await saveChannelBrandingAction(
      saved.slug ?? "",
      title.data,
      themeColor,
    );
    if (!branded.ok) {
      settingsFeedback.show({ tone: "danger", text: branded.message });
      return;
    }

    settingsFeedback.show({
      tone: "success",
      text: hasLink ? t("link.feedback.saved") : t("link.feedback.generated"),
    });
  }

  async function copyLink(text: string) {
    const ok = await copy(text);
    linkFeedback.show(
      ok
        ? { tone: "success", text: t("link.feedback.copied") }
        : { tone: "danger", text: t("feedback.copyFailed") },
    );
  }

  async function toggle() {
    // Turning on an expired link does nothing for guests, so ask for a new date first.
    if (!live && isExpired(link.expiresAt, Date.now())) {
      linkFeedback.show({ tone: "danger", text: t("link.feedback.expired") });
      return;
    }
    const result = await setPublicLinkEnabled(
      chatbotId,
      !live,
      fromDateTimeInput(expires),
    );
    if (!result.data) {
      linkFeedback.show({ tone: "danger", text: reason(result.errorCode) });
      return;
    }
    setLink(toPublicLink(result.data, countsOf(link)));
    linkFeedback.show({
      tone: "success",
      text: live
        ? t("link.feedback.disabled")
        : chatbotStatus === "ACTIVE"
          ? t("link.feedback.enabled")
          : t("link.feedback.enabledOffline", {
              note: chatbotOfflineNote(t, chatbotStatus),
            }),
    });
  }

  /** A new token: the old link stops working at once. */
  async function regenerate() {
    const result = await generatePublicLink(
      chatbotId,
      fromDateTimeInput(expires),
    );
    if (!result.data) {
      linkFeedback.show({ tone: "danger", text: reason(result.errorCode) });
      return;
    }
    const saved = toPublicLink(result.data, countsOf(link));
    setLink(saved);

    // The page title and color are kept under the link's token, so they move
    // to the new one. A title typed but not saved, or not valid, does not
    // stop a regeneration: the last saved one moves instead.
    const typed = pageTitleSchema.safeParse(pageTitle);
    const moved = await saveChannelBrandingAction(
      saved.slug ?? "",
      typed.success ? typed.data : (branding?.pageTitle ?? chatbotName),
      themeColor,
      link.slug ?? undefined,
    );

    linkFeedback.show(
      moved.ok
        ? { tone: "success", text: t("link.feedback.regenerated") }
        : { tone: "danger", text: t("errors.brandingSaveFailed") },
    );
  }

  return (
    <ChannelCard
      channel="LINK"
      subtitle={`${t("card.inboundMessages", { count: link.messagesThisWeek })}${
        link.createdAt
          ? ` · ${t("card.created", { date: formatDateTime(link.createdAt, locale) })}`
          : ""
      }`}
      status={<ChannelStateStatus state={state} />}
    >
      <SectionLabel>{t("link.settings")}</SectionLabel>
      <div className="grid gap-5 @2xl:grid-cols-2">
        <TextSetting
          label={t("link.pageTitle")}
          value={pageTitle}
          onChange={(value) => {
            // Special characters are refused as they are typed, the same way
            // the bot name field works.
            setPageTitle(
              value.replace(PAGE_TITLE_INVALID_CHARS, "").slice(0, PAGE_TITLE_MAX),
            );
            setTitleInvalid(false);
          }}
          placeholder={t("link.pageTitlePlaceholder", { name: chatbotName })}
          isInvalid={titleInvalid}
        />
        <DateSetting
          label={t("link.expiry")}
          value={expires}
          onChange={(value) => {
            setExpires(value);
            setExpiresInvalid(false);
          }}
          isInvalid={expiresInvalid}
        />
      </div>
      <div className="mt-5">
        <ColorSetting label={t("link.themeColor")} value={themeColor} onChange={setThemeColor} />
      </div>
      <p className="text-c1 text-ink-muted mt-2">{t("link.brandingNote")}</p>
      <Button onPress={save} className={cn(buttonStyles.primary, "mt-6 h-12 px-6")}>
        {hasLink ? t("link.save") : t("link.saveAndGenerate")}
      </Button>
      <Feedback message={settingsFeedback.message} className="mt-4" />

      <div className="border-line mt-6 border-t pt-6">
        <SectionLabel>{t("link.guestLink")}</SectionLabel>

        {!hasLink ? (
          <Notice>{t("link.noLink")}</Notice>
        ) : !url ? (
          <Notice>{t("link.preparing")}</Notice>
        ) : (
          <>
            {/*
              The pill alone only says "Not live". A link that guests cannot
              use says why here, and what to do about it: the chatbot has to
              be ACTIVE before any channel answers, whatever the link's own
              switch says.
            */}
            {link.status === "DISABLED" && (
              <Notice tone="danger" className="mb-5">
                ! {t("link.disabledNote")}
              </Notice>
            )}
            {state === "BOT_OFFLINE" && (
              <Notice tone="warning" className="mb-5">
                <span className="font-bold">{t("offline.lead")}</span> —{" "}
                {chatbotOfflineNote(t, chatbotStatus)}
              </Notice>
            )}
            {state === "EXPIRED" && (
              <Notice tone="warning" className="mb-5">
                <span className="font-bold">{t("offline.lead")}</span> —{" "}
                {t("offline.expired")}
              </Notice>
            )}
            <p className="text-p4 text-ink mb-2 font-bold">{t("link.guestUrl")}</p>
            <p className={cn(fieldStyles, readOnlyFieldStyles, "flex items-center font-mono")}>
              {url}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button onPress={() => copyLink(url)} className={buttonStyles.primary}>
                {copied ? tCommon("copied") : t("link.copy")}
              </Button>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className={cn(buttonStyles.outline, "inline-flex items-center")}
              >
                {t("link.openPreview")}
              </a>
              <Button
                onPress={toggle}
                isDisabled={!live && unsaved}
                className={live ? buttonStyles.danger : buttonStyles.outline}
              >
                {live ? t("card.disable") : t("card.enable")}
              </Button>
              <ConfirmDialog
                triggerLabel={t("link.regenerate")}
                triggerClassName={buttonStyles.outline}
                title={t("link.regenerateTitle")}
                text={t("link.regenerateText")}
                confirmLabel={t("link.regenerate")}
                onConfirm={regenerate}
              />
              <QrCodeDialog url={url} fileName={`${link.slug}-qr`} />
            </div>
            <Feedback message={linkFeedback.message} className="mt-4" />

            <p className="text-c1 text-ink-secondary mt-3">
              {t("link.regenerateNote")}
              {link.expiresAt &&
                ` ${t(isExpired(link.expiresAt, now) ? "link.expiredOn" : "link.expiresOn", {
                  date: formatDateTime(link.expiresAt, locale),
                })}`}
            </p>
          </>
        )}
      </div>
    </ChannelCard>
  );
}

/** "Show QR code" button and the HeroUI Modal it opens. */
function QrCodeDialog({ url, fileName }: { url: string; fileName: string }) {
  const t = useTranslations("channels.link");
  const tCommon = useTranslations("common.actions");
  const qrRef = useRef<ReactQRCodeRef>(null);

  return (
    <Modal>
      <Button className={buttonStyles.ghost}>{t("showQr")}</Button>
      <Modal.Backdrop variant="blur" className="backdrop-blur-xs">
        <Modal.Container>
          <Modal.Dialog className="rounded-card-sm bg-card shadow-modal max-w-md p-7">
            <Modal.Header className="gap-1">
              <Modal.Heading className="text-s1 text-ink font-bold">
                {t("qrTitle")}
              </Modal.Heading>
              <p className="text-c1 text-ink-secondary">{t("qrText")}</p>
            </Modal.Header>
            <Modal.Body className="rounded-small bg-subtle m-0 mt-5 flex flex-col items-center gap-3 p-6">
              <div className="rounded-small border-line bg-card border p-4">
                <ReactQRCode ref={qrRef} value={url} size={168} level="H" marginSize={1} />
              </div>
              <p className="text-c1 text-ink-secondary">{url.replace(/^https?:\/\//, "")}</p>
            </Modal.Body>
            <Modal.Footer className="mt-5 justify-end gap-2">
              <Button
                onPress={() =>
                  qrRef.current?.download({ name: fileName, format: "png", size: 512 })
                }
                className={cn(buttonStyles.outline, "h-11")}
              >
                {t("downloadPng")}
              </Button>
              <Button slot="close" className={cn(buttonStyles.primary, "h-11")}>
                {tCommon("done")}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
