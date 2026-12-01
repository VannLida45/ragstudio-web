"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { APPEAL_MESSAGE_MAX } from "@/constants/appeals";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { appealSchema } from "../../schemas";

type AppealFormProps = {
  onSubmit: (message: string) => void;
  onCancel: () => void;
  /** True while the appeal is being sent. */
  busy?: boolean;
  /** Why the last send failed, already turned into text. */
  sendError?: string | null;
};

/**
 * The appeal message box. The Figma puts the counter under the box, on the
 * same line as the help text, so the field is laid out here instead of with
 * the shared FormField, which puts its counter beside the label.
 */
export function AppealForm({
  onSubmit,
  onCancel,
  busy = false,
  sendError = null,
}: AppealFormProps) {
  const t = useTranslations("appeals");
  const tCommon = useTranslations("common");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const parsed = appealSchema.safeParse({ message });
  // No maxLength on the box: the owner can type past the limit, and the
  // counter turns red while the submit button stays disabled.
  const over = message.length > APPEAL_MESSAGE_MAX;
  // Too long shows at once, because the counter already says so. An empty box
  // only complains once the owner has tried to send it.
  // The schema only says that the message is wrong. The text shown comes
  // from the messages, in the owner's language.
  const error = over
    ? t("form.errorTooLong", { max: APPEAL_MESSAGE_MAX })
    : submitted && !parsed.success
      ? t("form.errorRequired", { max: APPEAL_MESSAGE_MAX })
      : undefined;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        if (parsed.success && !busy) onSubmit(parsed.data.message);
      }}
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="appeal-message" className="flex items-baseline gap-2">
          {t("form.label")}
          <span className="text-eyebrow text-ink-muted font-mono uppercase">
            {tCommon("state.required")}
          </span>
        </Label>

        <Textarea
          id="appeal-message"
          rows={6}
          value={message}
          aria-required="true"
          aria-invalid={Boolean(error)}
          aria-describedby="appeal-message-help"
          placeholder={t("form.placeholder")}
          onChange={(event) => setMessage(event.target.value)}
          // The error frame draws a thicker red line around the box. The
          // color itself comes from aria-invalid in the Textarea.
          className={cn(error && "border-2")}
        />

        <div className="flex items-baseline justify-between gap-4">
          <p
            id="appeal-message-help"
            className={cn(
              "text-c1",
              error ? "text-danger-text" : "text-ink-secondary",
            )}
          >
            {error ?? t("form.helper")}
          </p>
          <span
            className={cn(
              "text-c1 tabular shrink-0",
              over ? "text-danger-text font-bold" : "text-ink-muted",
            )}
          >
            {t("form.counter", {
              length: message.length,
              max: APPEAL_MESSAGE_MAX,
            })}
          </span>
        </div>
      </div>

      {sendError && (
        <p role="alert" className="text-p3 text-danger-text">
          {sendError}
        </p>
      )}

      <DialogFooter className="mt-1">
        <p className="text-c1 text-ink-secondary sm:mr-auto sm:self-center">
          {t("form.onePending")}
        </p>
        <Button
          type="button"
          variant="outline"
          className="rounded-pill h-11"
          disabled={busy}
          onClick={onCancel}
        >
          {tCommon("actions.cancel")}
        </Button>
        <Button
          type="submit"
          disabled={!parsed.success || busy}
          className="bg-inverse text-on-inverse rounded-pill h-11"
        >
          {busy ? t("actions.sending") : t("actions.submitAppeal")}
        </Button>
      </DialogFooter>
    </form>
  );
}
