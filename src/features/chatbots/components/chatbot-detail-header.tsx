"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Cpu,
  FileText,
  Globe,
  Link as LinkIcon,
  MessageSquareText,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Send,
  ShieldQuestion,
  Trash2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusPill } from "@/components/ui/status-pill";

import { CHATBOT_STATUS_TONE } from "@/constants/chatbot";
import { AppealDialog } from "@/features/appeals/components/owner/appeal-dialog";
import { useLocale, useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { Appeal, DisableRecord } from "@/types/appeal";
import type { ChatbotChannel, ChatbotStatus } from "@/types/chatbot";
import {
  deleteChatbot,
  renameChatbot,
  setChatbotStatus,
  type ChatbotActionResult,
} from "@/actions/chatbot.action";
import { chatbotErrorText } from "../error-text";
import { formatShortDate } from "../format";
import type { ChatbotDetail } from "../types";
import {
  ChatbotStatusDialog,
  DeleteChatbotDialog,
  EditChatbotDialog,
} from "./chatbot-dialogs";

type Dialog =
  | "publish"
  | "pause"
  | "resume"
  | "delete"
  | "edit"
  | "appeal"
  | null;

/**
 * Card above the tabs: who the chatbot is, what it runs on, and the
 * actions its current status allows.
 */
export function ChatbotDetailHeader({
  chatbot,
  connected,
  chatModelName,
  disabledBy = null,
  appeal = null,
  appealLoadFailed = false,
}: {
  chatbot: ChatbotDetail;
  /** Channels that are switched on, from GET /api/chatbots/{id}/channels. */
  connected: ChatbotChannel[];
  /** The chat model's name, looked up from GET /api/models. */
  chatModelName: string;
  /** Why an admin disabled this chatbot. Kept after an approved appeal. */
  disabledBy?: DisableRecord | null;
  /** The latest appeal for this chatbot, or null when there is none. */
  appeal?: Appeal | null;
  /** True when the appeals could not be loaded. */
  appealLoadFailed?: boolean;
}) {
  const router = useRouter();
  const t = useTranslations("chatbots");
  const tError = useTranslations("chatbots.errors");
  const tStatus = useTranslations("common.chatbotStatus");
  const locale = useLocale();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const close = () => setDialog(null);
  const { config, readyDocumentCount } = chatbot;
  // The API's own status, never one worked out here: it decides what the
  // buttons below may do, and it refuses anything else.
  const status = chatbot.status;

  /**
   * Runs one action, then closes its dialog. The page reloads with the change.
   * A server action returns the error code instead of throwing it, so the
   * message shown here always comes from the "chatbots.errors" texts.
   */
  function run(action: () => Promise<ChatbotActionResult>, after?: () => void) {
    setError(null);
    startSaving(async () => {
      const result = await action();
      if (result.errorCode) {
        setError(chatbotErrorText(tError, result.errorCode));
        return;
      }
      close();
      after?.();
    });
  }

  const chips = [
    {
      icon: Cpu,
      label: t("header.chatModel"),
      value: chatModelName,
      tone: "bg-info-tint text-info-text",
    },
    {
      icon: Globe,
      label: t("header.language"),
      value: t(`language.${config.language}`),
      tone: "bg-accent-tint text-accent",
    },
    {
      icon: MessageSquareText,
      label: t("header.tone"),
      value: t(`tone.${config.tone}`),
      tone: "bg-success-tint text-success-text",
    },
    {
      icon: FileText,
      label: t("header.knowledgeBase"),
      value: t("header.documentsReady", { count: readyDocumentCount }),
      tone: "bg-warning-tint text-warning-text",
    },
    {
      icon: LinkIcon,
      label: t("header.channels"),
      // A draft is not published, so whatever is connected is not answering.
      value:
        status === "DRAFT"
          ? t("header.offline")
          : connected.length === 0
            ? t("header.noChannels")
            : t("header.channelCount", { count: connected.length }),
      tone: "bg-danger-tint text-danger-text",
    },
  ];

  return (
    <section className="rounded-card border-line bg-card shadow-subtle border p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-h3 text-ink">{chatbot.name}</h1>
            <StatusPill tone={CHATBOT_STATUS_TONE[status]}>
              {tStatus(status)}
            </StatusPill>
          </div>
          <p className="text-p3 text-ink-body mt-2">{chatbot.description}</p>
          <p className="text-c1 text-ink-secondary mt-2">
            {t("dates.created", {
              date: formatShortDate(chatbot.createdAt, locale),
            })}
            {" · "}
            {t("dates.updated", {
              date: formatShortDate(chatbot.updatedAt, locale),
            })}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <PrimaryAction
            status={status}
            busy={saving}
            hasReadyDocument={readyDocumentCount > 0}
            hasChannel={connected.length > 0}
            onPick={setDialog}
          />

          <Button
            asChild
            className="bg-inverse text-on-inverse rounded-pill h-11 gap-2 px-5"
          >
            <Link href={`/playground?chatbot=${chatbot.id}`}>
              <Play aria-hidden className="size-4" />
              {t("header.openPlayground")}
            </Link>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={t("header.moreActionsFor", { name: chatbot.name })}
                className="rounded-pill border-line text-ink-secondary hover:bg-subtle hover:text-ink flex size-11 items-center justify-center border transition-colors"
              >
                <MoreHorizontal aria-hidden className="size-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="rounded-small border-line bg-card shadow-elevated w-60 p-1.5"
            >
              {/* A paused chatbot that won its appeal still has a decision to
                  read. A disabled one opens the same dialog from its button. */}
              {appeal && status !== "DISABLED" && (
                <DropdownMenuItem
                  onSelect={() => setDialog("appeal")}
                  className="rounded-small text-p3 text-ink-body focus:bg-subtle focus:text-ink flex items-center gap-3 px-3 py-2.5"
                >
                  <ShieldQuestion aria-hidden className="size-4" />
                  {t("header.viewAppeal")}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onSelect={() => setDialog("edit")}
                className="rounded-small text-p3 text-ink-body focus:bg-subtle focus:text-ink flex items-center gap-3 px-3 py-2.5"
              >
                <Pencil aria-hidden className="size-4" />
                {t("header.edit")}
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => setDialog("delete")}
                className="rounded-small text-p3 text-danger-text focus:bg-danger-tint focus:text-danger-text flex items-center gap-3 px-3 py-2.5"
              >
                {/* The colour is on the icon itself: without a text- class the
                    menu paints every icon grey. */}
                <Trash2 aria-hidden className="text-danger-text size-4" />
                {t("actions.delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {chips.map(({ icon: Icon, label, value, tone }) => (
          <div
            key={label}
            className="rounded-small border-line flex min-w-0 items-center gap-3 border px-4 py-3"
          >
            <span
              className={cn(
                "rounded-small flex size-10 shrink-0 items-center justify-center",
                tone,
              )}
            >
              <Icon aria-hidden className="size-5" />
            </span>
            <span className="min-w-0">
              <dt className="text-c1 text-ink-secondary">{label}</dt>
              <dd className="text-p4 text-ink truncate font-bold">{value}</dd>
            </span>
          </div>
        ))}
      </dl>

      {error && (
        <p role="alert" className="text-c1 text-danger-text mt-4">
          {error}
        </p>
      )}

      {(dialog === "publish" || dialog === "pause" || dialog === "resume") && (
        <ChatbotStatusDialog
          open
          action={dialog}
          chatbot={chatbot}
          connectedCount={connected.length}
          busy={saving}
          onConfirm={() => run(() => setChatbotStatus(chatbot.id, dialog))}
          onCancel={close}
        />
      )}
      <DeleteChatbotDialog
        open={dialog === "delete"}
        chatbot={chatbot}
        busy={saving}
        onConfirm={(confirmName) =>
          run(async () => {
            const result = await deleteChatbot(chatbot.id, confirmName);
            // Leave only once it is really gone: the page belongs to a
            // chatbot that no longer exists.
            if (!result.errorCode) router.push("/chatbots");
            return result;
          })
        }
        onCancel={close}
      />
      <EditChatbotDialog
        open={dialog === "edit"}
        chatbot={chatbot}
        busy={saving}
        onSave={(values) => run(() => renameChatbot(chatbot.id, values))}
        onCancel={close}
      />
      {/* Any chatbot an admin disabled, or that has an appeal, can open the
          appeal dialog. */}
      {(disabledBy || appeal || appealLoadFailed || status === "DISABLED") && (
        <AppealDialog
          open={dialog === "appeal"}
          chatbot={chatbot}
          disabledBy={disabledBy}
          appeal={appeal}
          loadFailed={appealLoadFailed}
          onClose={close}
          // An approved appeal leaves the chatbot PAUSED, so its screen
          // hands the owner straight to the resume confirm dialog.
          onResume={() => setDialog("resume")}
        />
      )}
    </section>
  );
}

/**
 * One button whose meaning follows the status: a pending chatbot is published,
 * a live one is paused, a paused one resumes, and a disabled one can only be
 * appealed.
 *
 * A DRAFT has nothing to answer from yet, so its Publish button stays off:
 * the API publishes from PENDING only.
 */
function PrimaryAction({
  status,
  busy,
  hasReadyDocument,
  hasChannel,
  onPick,
}: {
  status: ChatbotStatus;
  busy: boolean;
  /** Publish checklist: at least one READY document ... */
  hasReadyDocument: boolean;
  /** ... and at least one connected channel. */
  hasChannel: boolean;
  onPick: (dialog: Dialog) => void;
}) {
  const t = useTranslations("chatbots.header");
  const action: { label: string; icon: LucideIcon; dialog: Dialog } | null = {
    DRAFT: { label: t("publish"), icon: Send, dialog: "publish" as Dialog },
    PENDING: { label: t("publish"), icon: Send, dialog: "publish" as Dialog },
    ACTIVE: { label: t("pause"), icon: Pause, dialog: "pause" as Dialog },
    PAUSED: { label: t("resume"), icon: Play, dialog: "resume" as Dialog },
    DISABLED: {
      label: t("requestAppeal"),
      icon: ShieldQuestion,
      dialog: "appeal" as Dialog,
    },
  }[status];

  if (!action) return null;
  const { label, icon: Icon, dialog } = action;

  // The publish checklist, so the owner reads why the button is off before
  // pressing it. The API checks the same rules again.
  //
  // The last one is the API's own: it publishes PENDING -> ACTIVE, and a
  // chatbot it still calls DRAFT is refused however ready it looks here. The
  // move to PENDING is the API's to make when the first document is READY.
  const missing =
    dialog !== "publish"
      ? null
      : !hasReadyDocument
        ? t("needsDocument")
        : !hasChannel
          ? t("needsChannel")
          : status === "DRAFT"
            ? t("notReadyYet")
            : null;

  return (
    <Button
      variant="outline"
      disabled={missing !== null || busy}
      title={missing ?? undefined}
      onClick={() => onPick(dialog)}
      className="rounded-pill h-11 gap-2 px-5"
    >
      <Icon aria-hidden className="size-4" />
      {label}
    </Button>
  );
}
