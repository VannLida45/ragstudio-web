"use client";

import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { StatusPill } from "@/components/ui/status-pill";
import { Textarea } from "@/components/ui/textarea";
import {
  BOT_DESCRIPTION_MAX,
  BOT_NAME_MAX,
  CHATBOT_STATUS_TONE,
} from "@/constants/chatbot";
import { useTranslations } from "@/i18n/client";
import type { ChatbotDetail } from "../types";

/** Publish, Pause and Resume all ask the same way: one line, then confirm. */
export function ChatbotStatusDialog({
  open,
  action,
  chatbot,
  connectedCount = 0,
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  action: "publish" | "pause" | "resume";
  chatbot: ChatbotDetail;
  /** How many channels the owner switched on. */
  connectedCount?: number;
  /** True while the change is being saved. */
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations("chatbots.statusDialog");
  const tActions = useTranslations("common.actions");
  // The same three texts for each action: publish, pause and resume.
  const copy = {
    title: t(`${action}.title`, { name: chatbot.name }),
    description: t(
      connectedCount > 0 ? `${action}.withChannels` : `${action}.noChannels`,
    ),
    confirm: t(`${action}.confirm`),
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-6">
          <Button variant="outline" className="rounded-pill h-11" onClick={onCancel}>
            {tActions("cancel")}
          </Button>
          <Button className="rounded-pill h-11" disabled={busy} onClick={onConfirm}>
            {busy ? tActions("saving") : copy.confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Deleting cannot be undone, so the owner retypes the bot name first.
 */
export function DeleteChatbotDialog({
  open,
  chatbot,
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  chatbot: ChatbotDetail;
  /** True while the chatbot is being deleted. */
  busy?: boolean;
  /** Gets the name the owner typed, which the API checks again. */
  onConfirm: (confirmName: string) => void;
  onCancel: () => void;
}) {
  const t = useTranslations("chatbots");
  const tActions = useTranslations("common.actions");
  const tStatus = useTranslations("common.chatbotStatus");
  const inputId = useId();
  const [typed, setTyped] = useState("");
  const matches = typed.trim() === chatbot.name;

  // Start empty every time the dialog opens.
  useEffect(() => {
    if (open) setTyped("");
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("deleteDialog.title")}</DialogTitle>
        </DialogHeader>

        <p className="mt-4 flex items-center gap-3">
          <span className="text-p4 text-ink font-bold">{chatbot.name}</span>
          <StatusPill tone={CHATBOT_STATUS_TONE[chatbot.status]}>
            {tStatus(chatbot.status)}
          </StatusPill>
        </p>

        <div className="rounded-small border-danger-text/25 bg-danger-tint mt-4 border p-4">
          <p className="text-p4 text-danger-text font-bold">
            {t("deleteDialog.warningTitle")}
          </p>
          <p className="text-c1 text-ink-body mt-1 leading-5">
            {t("deleteDialog.warningText", {
              name: chatbot.name,
              count: chatbot.messageCount,
            })}
          </p>
        </div>

        <label htmlFor={inputId} className="text-p4 text-ink mt-5 block">
          {t("deleteDialog.typeToConfirm", { name: chatbot.name })}
        </label>
        <Input
          id={inputId}
          value={typed}
          placeholder={chatbot.name}
          autoComplete="off"
          onChange={(event) => setTyped(event.target.value)}
          className="rounded-input border-line bg-card text-p3 mt-2 h-12 w-full border px-4"
        />
        <p className="text-c1 text-ink-secondary mt-2">
          {matches ? t("deleteDialog.matches") : t("deleteDialog.hint")}
        </p>

        <DialogFooter className="mt-6">
          <Button variant="outline" className="rounded-pill h-11" onClick={onCancel}>
            {tActions("cancel")}
          </Button>
          <Button
            variant="destructive"
            className="rounded-pill h-11"
            disabled={!matches || busy}
            onClick={() => onConfirm(typed.trim())}
          >
            {busy ? tActions("deleting") : t("actions.delete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Name and description only. Everything else lives on the Configuration tab. */
export function EditChatbotDialog({
  open,
  chatbot,
  busy = false,
  onSave,
  onCancel,
}: {
  open: boolean;
  chatbot: ChatbotDetail;
  /** True while the new name is being saved. */
  busy?: boolean;
  onSave: (values: { name: string; description: string }) => void;
  onCancel: () => void;
}) {
  const t = useTranslations("chatbots.editDialog");
  const tActions = useTranslations("common.actions");
  const nameId = useId();
  const descriptionId = useId();
  const [name, setName] = useState(chatbot.name);
  const [description, setDescription] = useState(chatbot.description);

  // Start from the saved values every time the dialog opens.
  useEffect(() => {
    if (open) {
      setName(chatbot.name);
      setDescription(chatbot.description);
    }
  }, [open, chatbot.name, chatbot.description]);

  const missingName = name.trim().length === 0;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <div className="mt-5">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor={nameId} className="text-p4 text-ink">
              {t("nameLabel")} <span className="text-danger-text">*</span>
            </label>
            <span className="text-c1 text-ink-muted tabular">
              {name.length}/{BOT_NAME_MAX}
            </span>
          </div>
          <Input
            id={nameId}
            value={name}
            maxLength={BOT_NAME_MAX}
            placeholder={t("namePlaceholder")}
            aria-invalid={missingName}
            onChange={(event) => setName(event.target.value)}
            className="rounded-input border-line bg-card text-p3 aria-invalid:border-danger mt-2 h-12 w-full border px-4"
          />
          <p
            className={`text-c1 mt-1.5 ${missingName ? "text-danger-text" : "text-ink-secondary"}`}
          >
            {missingName
              ? t("nameRequired")
              : t("nameMax", { max: BOT_NAME_MAX })}
          </p>
        </div>

        <div className="mt-5">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor={descriptionId} className="text-p4 text-ink">
              {t("descriptionLabel")}{" "}
              <span className="text-ink-secondary font-normal">
                {t("optional")}
              </span>
            </label>
            <span className="text-c1 text-ink-muted tabular">
              {description.length}/{BOT_DESCRIPTION_MAX}
            </span>
          </div>
          <Textarea
            id={descriptionId}
            rows={4}
            value={description}
            maxLength={BOT_DESCRIPTION_MAX}
            onChange={(event) => setDescription(event.target.value)}
            className="mt-2"
          />
          <p className="text-c1 text-ink-secondary mt-1.5">
            {t("descriptionHint", { max: BOT_DESCRIPTION_MAX })}
          </p>
        </div>

        <DialogFooter className="border-line mt-6 justify-between border-t pt-5 sm:justify-between">
          <Button variant="outline" className="rounded-pill h-11" onClick={onCancel}>
            {tActions("cancel")}
          </Button>
          <Button
            className="rounded-pill h-11"
            disabled={missingName || busy}
            onClick={() =>
              onSave({ name: name.trim(), description: description.trim() })
            }
          >
            {busy ? tActions("saving") : tActions("saveChanges")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
