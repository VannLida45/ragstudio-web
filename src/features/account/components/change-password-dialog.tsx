"use client";

import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import {
  PASSWORD_MAX,
  PASSWORD_MIN,
  type PasswordErrorCode,
} from "@/constants/account";
import { changePassword } from "@/features/account/api";
import { buttonStyles } from "@/features/account/styles";
import { AccountDialogClose } from "./account-dialog-close";
import { FieldHint, FieldLabel, PasswordInput } from "./password-input";

/**
 * Current password + new password (twice). In "set" mode (an account with no
 * password yet, from Google or GitHub) there is no current password.
 */
export function ChangePasswordDialog({
  open,
  onClose,
  onChanged,
  save = changePassword,
  mode = "change",
}: {
  open: boolean;
  onClose: () => void;
  onChanged: () => void;
  mode?: "change" | "set";
  /** Saves the password. Without it, the dialog uses the mock in features/account/api.ts. */
  save?: (input: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<{ errorCode?: PasswordErrorCode } | void>;
}) {
  const t = useTranslations("account");
  const tCommon = useTranslations("common");
  const limits = { min: PASSWORD_MIN, max: PASSWORD_MAX };
  const currentId = useId();
  const newId = useId();
  const confirmId = useId();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorCode, setErrorCode] = useState<PasswordErrorCode | null>(null);
  const isSet = mode === "set";

  // Start empty every time the dialog opens.
  useEffect(() => {
    if (open) {
      setCurrent("");
      setNext("");
      setConfirm("");
      setErrorCode(null);
    }
  }, [open]);

  const nextError = !next
    ? null
    : next.length < PASSWORD_MIN || next.length > PASSWORD_MAX
      ? t("password.dialog.rule", limits)
      : !isSet && next === current
        ? t("password.dialog.sameAsCurrent")
        : null;
  const confirmError =
    confirm && confirm !== next ? t("password.dialog.mismatch") : null;
  const valid = (isSet || !!current) && !!next && !nextError && confirm === next;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    setErrorCode(null);
    let failure: PasswordErrorCode | null = null;
    try {
      const result = await save({ currentPassword: current, newPassword: next });
      failure = result?.errorCode ?? null;
    } catch {
      failure = "PASSWORD_CHANGE_FAILED";
    }
    setSaving(false);
    if (failure) {
      setErrorCode(failure);
      return;
    }
    onClose();
    onChanged();
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent showCloseButton={false} className="rounded-card max-w-xl p-9">
        <form onSubmit={submit}>
          <DialogHeader className="pr-10">
            <DialogTitle className="text-h5">
              {isSet ? t("password.set") : t("password.change")}
            </DialogTitle>
            <DialogDescription>
              {isSet
                ? t("password.dialog.setDescription", limits)
                : t("password.dialog.rule", limits)}
            </DialogDescription>
          </DialogHeader>

          {!isSet && (
            <div className="mt-6">
              <FieldLabel htmlFor={currentId}>{t("password.dialog.current")}</FieldLabel>
              <PasswordInput
                id={currentId}
                autoComplete="current-password"
                autoFocus
                placeholder={t("password.dialog.currentPlaceholder")}
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
              />
            </div>
          )}

          <div className="mt-6">
            <FieldLabel htmlFor={newId}>{t("password.dialog.new")}</FieldLabel>
            <PasswordInput
              id={newId}
              autoComplete="new-password"
              placeholder={t("password.dialog.newPlaceholder", limits)}
              autoFocus={isSet}
              maxLength={PASSWORD_MAX}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              aria-invalid={!!nextError}
              aria-describedby={`${newId}-hint`}
            />
            <FieldHint id={`${newId}-hint`} error={!!nextError}>
              {nextError ?? t("password.dialog.newHint")}
            </FieldHint>
          </div>

          <div className="mt-6">
            <FieldLabel htmlFor={confirmId}>{t("password.dialog.confirm")}</FieldLabel>
            <PasswordInput
              id={confirmId}
              autoComplete="new-password"
              placeholder={t("password.dialog.confirmPlaceholder")}
              maxLength={PASSWORD_MAX}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              aria-invalid={!!confirmError}
              aria-describedby={confirmError ? `${confirmId}-hint` : undefined}
            />
            {confirmError && (
              <FieldHint id={`${confirmId}-hint`} error>
                {confirmError}
              </FieldHint>
            )}
          </div>

          {errorCode && (
            <p role="alert" className="text-p3 text-danger-text mt-6">
              {t(`errors.password.${errorCode}`)}
            </p>
          )}

          <div className="mt-8 flex justify-end">
            <Button
              type="submit"
              disabled={!valid || saving}
              className={cn(buttonStyles.primary, "text-btn-md h-11 px-7")}
            >
              {saving
                ? isSet
                  ? tCommon("actions.saving")
                  : t("password.dialog.updating")
                : isSet
                  ? t("password.set")
                  : t("password.dialog.update")}
            </Button>
          </div>
        </form>
        <AccountDialogClose />
      </DialogContent>
    </Dialog>
  );
}
