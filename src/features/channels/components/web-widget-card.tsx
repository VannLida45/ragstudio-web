"use client";

import { useEffect, useState } from "react";
import { Button, Disclosure, Input, Label, TextField } from "@heroui/react";
import {
  DEFAULT_CHANNEL_COLOR,
  PAGE_TITLE_MAX,
  PREVIEW_DOMAIN,
} from "@/constants/channels";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { ChatbotStatus } from "@/types/chatbot";
import { saveWidget, saveWidgetDomains } from "@/actions/channel.action";
import { widgetSnippet } from "../links";
import { countsOf, toWidget } from "../map";
import { firstErrorCode, pageTitleSchema } from "../schemas";
import { saveChannelBrandingAction } from "../actions";
import { useAppOrigin } from "../use-app-origin";
import { ColorSetting } from "./color-setting";
import { WidgetLivePreview } from "./widget-live-preview";
import { allowedDomainSchema } from "../schemas";
import { widgetState } from "../status";
import { chatbotOfflineNote } from "../text";
import { useActionError } from "../use-action-error";
import { buttonStyles, codeBlockStyles, fieldStyles, labelStyles } from "../styles";
import type { ChannelBranding, WebWidgetSettings } from "../types";
import { useCopy } from "../use-copy";
import { useFeedback } from "../use-feedback";
import {
  ChannelCard,
  ChannelStateStatus,
  Feedback,
  Notice,
  SectionLabel,
  TextSetting,
} from "./channel-ui";

/** Steps under "How to install". Their text is in the messages. */
const INSTALL_STEPS = ["copy", "paste", "domain", "publish"] as const;

/** Web Widget: color and allowed domains with a live preview, then the embed code. */
export function WebWidgetCard({
  chatbotId,
  initial,
  chatbotName,
  branding,
  chatbotStatus,
}: {
  chatbotId: string;
  initial: WebWidgetSettings;
  /** Stands in as the title placeholder until the owner sets one. */
  chatbotName: string;
  /** Title and color saved for this widget, or null when none is. */
  branding: ChannelBranding | null;
  chatbotStatus: ChatbotStatus;
}) {
  const t = useTranslations("channels");
  const tCommon = useTranslations("common.actions");
  // `widget` is the saved settings. The fields below are the owner's edits until Save.
  const [widget, setWidget] = useState(initial);
  const [domains, setDomains] = useState(initial.domains);

  // The page can sit open for a long time, and the switch may be thrown from
  // another tab or by an admin. Without this the card kept showing whatever
  // was true when it loaded, so "Disable" could be offered for a widget that
  // was already off, and saving sent a stale switch back to the API.
  // `initial` only changes when the server sends new data, so this follows a
  // revalidation instead of polling. The domain list the owner is editing is
  // left alone: replacing it here would throw away what they had typed.
  useEffect(() => {
    setWidget(initial);
  }, [initial]);
  // The title and colour guests really see. The API has no field for either,
  // so they are kept per widget token in the mock store (features/channels/
  // store.ts), the same way the public link keeps its own.
  const [pageTitle, setPageTitle] = useState(branding?.pageTitle ?? "");
  const [titleInvalid, setTitleInvalid] = useState(false);
  const [primaryColor, setPrimaryColor] = useState(
    branding?.themeColor ?? DEFAULT_CHANNEL_COLOR,
  );
  const origin = useAppOrigin();
  const [domainInput, setDomainInput] = useState("");
  const [domainError, setDomainError] = useState<string | null>(null);
  const { copied, copy } = useCopy();
  const settingsFeedback = useFeedback();
  const codeFeedback = useFeedback();

  // `enabled`: switched on by the owner. `state`: what guests really get.
  const enabled = widget.status === "ENABLED";
  const state = widgetState(widget, chatbotStatus);
  // Enable and the embed code use the saved settings, so the owner saves first.
  const unsaved =
    domains.length !== widget.domains.length ||
    domains.some((domain, index) => domain !== widget.domains[index]);
  // The embed code points at this app, not at the gateway. The API also sends
  // a `snippet`, but it loads <gateway>/widget.js, which does not exist there
  // (404), and the chat page it frames is a page of this app. Both halves are
  // built from this app's origin and the saved widget key.
  //
  // Without NEXT_PUBLIC_APP_URL the origin is the browser's own, which the
  // server does not have, so the code is held back until the page is in the
  // browser: half a snippet is not something anyone can paste.
  const snippet =
    widget.widgetKey && origin
      ? widgetSnippet(origin, widget.widgetKey)
      : null;
  // True once the API has a widget key, even while the origin is still coming.
  const hasWidgetCode = Boolean(widget.widgetKey);

  /** Why a call failed, in words. */
  const reason = useActionError();

  function addDomain() {
    // Empty, spaces and a wrong format each say what is wrong, rather than
    // one message for all three.
    const parsed = allowedDomainSchema.safeParse(domainInput);
    if (!parsed.success) {
      setDomainError(t(`errors.${firstErrorCode(parsed.error)}`));
      return;
    }

    const domain = parsed.data;
    // Adding it twice would say "added" and change nothing, so say so instead.
    if (domains.includes(domain)) {
      setDomainError(t("errors.domainDuplicate"));
      return;
    }

    setDomainInput("");
    setDomainError(null);
    setDomains([...domains, domain]);
    settingsFeedback.show({ tone: "success", text: t("widget.feedback.domainAdded", { domain }) });
  }

  function removeDomain(domain: string) {
    setDomains(domains.filter((d) => d !== domain));
    settingsFeedback.show({ tone: "success", text: t("widget.feedback.domainRemoved", { domain }) });
  }

  async function save() {
    // frame-ancestors is built from this list: with none, the widget cannot be
    // embedded anywhere, so the list is required.
    if (domains.length === 0) {
      setDomainError(t("errors.domainsRequired"));
      settingsFeedback.show({
        tone: "danger",
        text: t("errors.domainsRequired"),
      });
      return;
    }

    // Checked before the call, so a bad title is caught even though the
    // widget endpoint does not carry it.
    const title = pageTitleSchema.safeParse(pageTitle || chatbotName);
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

    // Saving keeps the switch where it is: the first save creates the
    // channel, and Enable is what turns it on. The action reads the saved
    // value rather than trusting this card, which may have been open since
    // before someone enabled the widget.
    const result = await saveWidgetDomains(chatbotId, domains);
    if (!result.data) {
      settingsFeedback.show({ tone: "danger", text: reason(result.errorCode) });
      return;
    }

    const saved = toWidget(result.data, countsOf(widget));
    setWidget(saved);

    // After the call, because a widget that did not exist yet has only just
    // been given the token these are saved under.
    const branded = await saveChannelBrandingAction(
      saved.widgetKey ?? "",
      title.data,
      primaryColor,
    );
    if (!branded.ok) {
      settingsFeedback.show({ tone: "danger", text: branded.message });
      return;
    }

    settingsFeedback.show({
      tone: "success",
      text: snippet ? t("widget.feedback.saved") : t("widget.feedback.generated"),
    });
  }

  async function copyCode(text: string) {
    const ok = await copy(text);
    codeFeedback.show(
      ok
        ? { tone: "success", text: t("widget.feedback.codeCopied") }
        : { tone: "danger", text: t("feedback.copyFailed") },
    );
  }

  async function toggle() {
    const result = await saveWidget(chatbotId, !enabled, widget.domains);
    if (!result.data) {
      codeFeedback.show({ tone: "danger", text: reason(result.errorCode) });
      return;
    }
    setWidget(toWidget(result.data, countsOf(widget)));
    codeFeedback.show({
      tone: "success",
      text: enabled
        ? t("widget.feedback.disabled")
        : chatbotStatus === "ACTIVE"
          ? t("widget.feedback.enabled")
          : t("widget.feedback.enabledOffline", {
              note: chatbotOfflineNote(t, chatbotStatus),
            }),
    });
  }

  return (
    <ChannelCard
      channel="WIDGET"
      subtitle={t("card.inboundMessages", { count: widget.messagesThisWeek })}
      status={<ChannelStateStatus state={state} liveLabel={t("state.ENABLED")} />}
    >
      {widget.status === "DISABLED" && (
        <Notice className="mb-6">{t("widget.disabledNote")}</Notice>
      )}

      <div className="grid gap-8 @5xl:grid-cols-3">
        <div className="min-w-0 @5xl:col-span-2">
          <SectionLabel>{t("widget.settings")}</SectionLabel>
          {/* Title and color side by side; the color keeps its own width. */}
          <div className="flex flex-wrap items-start gap-5">
            <TextSetting
              className="min-w-56 flex-1"
              label={t("widget.title")}
              value={pageTitle}
              onChange={(value) => {
                setPageTitle(value);
                setTitleInvalid(false);
              }}
              isInvalid={titleInvalid}
              placeholder={chatbotName}
            />
            <div className="shrink-0">
              <ColorSetting
                label={t("widget.primaryColor")}
                value={primaryColor}
                onChange={setPrimaryColor}
              />
            </div>
          </div>

          <div className="mt-5">
            <TextField
              value={domainInput}
              onChange={(value) => {
                setDomainInput(value);
                setDomainError(null);
              }}
              isInvalid={domainError !== null}
              className="block"
            >
              <Label className={labelStyles}>{t("widget.allowedDomains")}</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="example.com"
                  onKeyDown={(event) => {
                    if (event.key === "Enter") addDomain();
                  }}
                  className={fieldStyles}
                />
                <Button onPress={addDomain} className={cn(buttonStyles.outline, "h-12 shrink-0")}>
                  {t("widget.addDomain")}
                </Button>
              </div>
            </TextField>
            {domainError ? (
              <p className="text-c1 text-danger-text mt-2">{domainError}</p>
            ) : (
              <p className="text-c1 text-ink-secondary mt-2">
                {t("widget.domainsHint")}
              </p>
            )}

            {domains.length === 0 ? (
              <p className="text-c1 text-ink-secondary mt-2">{t("widget.noDomains")}</p>
            ) : (
              <ul className="rounded-small border-line divide-line mt-2 divide-y border">
                {domains.map((domain) => (
                  <li key={domain} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span className="text-p4 text-ink font-bold">{domain}</span>
                    <Button
                      aria-label={t("widget.removeDomain", { domain })}
                      onPress={() => removeDomain(domain)}
                      className={cn(buttonStyles.dangerSoft, "h-8 px-3")}
                    >
                      {tCommon("remove")}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Button
            onPress={save}
            isDisabled={domains.length === 0}
            className={cn(
              domains.length > 0 ? buttonStyles.primary : buttonStyles.outline,
              "mt-6 h-12 px-6",
            )}
          >
            {t("widget.save")}
          </Button>
          <Feedback message={settingsFeedback.message} className="mt-4" />
          <div className="border-line mt-6 border-t pt-6">
            <SectionLabel>{t("widget.embedCode")}</SectionLabel>
            {!hasWidgetCode ? (
              <Notice>{t("widget.noEmbedCode")}</Notice>
            ) : !snippet ? (
              <Notice>{t("widget.embedPreparing")}</Notice>
            ) : (
              <>
                <pre className={codeBlockStyles}>
                  <code>{snippet}</code>
                </pre>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button onPress={() => copyCode(snippet)} className={buttonStyles.primary}>
                    {copied ? tCommon("copied") : t("widget.copyCode")}
                  </Button>
                  <Button
                    onPress={toggle}
                    isDisabled={!enabled && unsaved}
                    className={enabled ? buttonStyles.danger : buttonStyles.outline}
                  >
                    {enabled ? t("card.disable") : t("card.enable")}
                  </Button>
                </div>
                <Feedback message={codeFeedback.message} className="mt-4" />
                {enabled ? (
                  <p className="text-c1 text-ink-secondary mt-3">{t("widget.liveNote")}</p>
                ) : (
                  <>
                    {/* Said here, beside the button that is about to be clicked:
                        the code copies fine while the widget is off, and then
                        every chat on the website is refused until Enable. */}
                    <Notice tone="warning" className="mt-4">
                      {t("widget.enableBeforePaste")}
                    </Notice>
                    <InstallGuide snippet={snippet} />
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Runs beside the settings and the embed code, and stays in view. */}
        <div className="@5xl:sticky @5xl:top-24 @5xl:self-start">
        <WidgetLivePreview
          chatbotId={chatbotId}
          chatbotStatus={chatbotStatus}
          color={primaryColor}
          title={pageTitle.trim() || chatbotName}
          domain={domains[0] ?? PREVIEW_DOMAIN}
        />
        </div>
      </div>

    </ChannelCard>
  );
}

/** "How to install" row that opens the four install steps (HeroUI Disclosure). */
function InstallGuide({ snippet }: { snippet: string }) {
  const t = useTranslations("channels.widget.install");
  const [open, setOpen] = useState(false);
  const bodyExample = `<body>\n  …your page content…\n  ${snippet.replace(/\n\s*/g, " ")}\n</body>`;

  return (
    <Disclosure
      isExpanded={open}
      onExpandedChange={setOpen}
      className="rounded-small border-line bg-subtle mt-4 border"
    >
      <Disclosure.Heading>
        <Disclosure.Trigger className="flex w-full items-center gap-2 px-4 py-3 text-left">
          <Disclosure.Indicator className="text-ink ms-0 size-4" />
          <span className="text-c1 text-ink font-bold">{t("title")}</span>
          <span className="text-c1 text-ink-secondary flex-1 truncate">
            {open
              ? t("summaryOpen", { count: INSTALL_STEPS.length })
              : t("summaryClosed", { count: INSTALL_STEPS.length })}
          </span>
          <span className="text-c1 text-ink font-bold">{open ? t("hide") : t("show")}</span>
        </Disclosure.Trigger>
      </Disclosure.Heading>
      <Disclosure.Content>
        <Disclosure.Body className="border-line mx-4 border-t p-0 py-4">
          <ol className="flex flex-col gap-4">
            {INSTALL_STEPS.map((step, index) => (
              <li key={step} className="flex gap-3">
                <span className="bg-inverse text-on-inverse text-c3 flex size-5 shrink-0 items-center justify-center rounded-full font-bold">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-c1 text-ink font-bold">{t(`steps.${step}.title`)}</p>
                  <p className="text-c1 text-ink-body">{t(`steps.${step}.text`)}</p>
                  {index === 1 && (
                    <pre className={cn(codeBlockStyles, "mt-2 p-4")}>
                      <code>{bodyExample}</code>
                    </pre>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </Disclosure.Body>
      </Disclosure.Content>
    </Disclosure>
  );
}
