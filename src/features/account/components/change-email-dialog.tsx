"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { EMAIL_PATTERN, type EmailErrorCode } from "@/constants/account";
import {
  SESSION_END_REASON_PARAM,
  SESSION_END_REASONS,
  SESSION_EXPIRED_URL,
} from "@/constants/auth";
import { changeEmailAction } from "@/actions/account.action";
import { buttonStyles, inputStyles } from "@/features/account/styles";
import { USER_SECURITY_HREF } from "@/features/account/tabs";
import { useTranslations } from "@/i18n/client";
import { AccountDialogClose } from "./account-dialog-close";
import { FieldHint, FieldLabel, PasswordInput } from "./password-input";

// Same look as the delete account dialog: round close button, gray helper text.
const descriptionStyles = "text-p3 text-ink-secondary";
const hintStyles = "text-ink-secondary";

/** Where the browser goes after the change: the backend has signed the person out. */
const EMAIL_CHANGED_URL = `${SESSION_EXPIRED_URL}?${SESSION_END_REASON_PARAM}=${SESSION_END_REASONS.emailChanged}`;

/**
 * Step 1: new email, typed twice. Step 2: what will happen + current password.
 * On success the person is signed out and sent to the "signed out" page.
 */
export function ChangeEmailDialog({
  open,
  currentEmail,
  hasPassword,
  onClose,
  onDemoSent,
}: {
  open: boolean;
  currentEmail: string;
  /** False for accounts that only sign in with Google or GitHub. They must set a password first. */
  hasPassword: boolean;
  onClose: () => void;
  /** MOCK (demo mode only): nothing was saved, the dialog only pretends. */
  onDemoSent: (newEmail: string) => void;
}) {
  const t = useTranslations("account");
  const tCommon = useTranslations("common");
  const emailId = useId();
  const confirmId = useId();
  const passwordId = useId();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [confirm, setConfirm] = useState("");
  const [touched, setTouched] = useState(false);
  const [password, setPassword] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<EmailErrorCode | null>(null);

  // Start empty every time the dialog opens.
  useEffect(() => {
    if (open) {
      setStep(1);
      setEmail("");
      setConfirm("");
      setTouched(false);
      setPassword("");
      setSendError(null);
    }
  }, [open]);

  const newEmail = email.trim();
  const emailError = !EMAIL_PATTERN.test(newEmail)
    ? t("errors.email.EMAIL_INVALID")
    : newEmail.toLowerCase() === currentEmail.toLowerCase()
      ? t("errors.email.EMAIL_UNCHANGED")
      : null;
  const confirmError =
    confirm.trim().toLowerCase() !== newEmail.toLowerCase()
      ? t("changeEmail.mismatch")
      : null;
  const showEmailError = touched && !!emailError;
  const showConfirmError = touched && !emailError && !!confirmError;

  async function send() {
    if (!password) return;
    setSending(true);
    setSendError(null);
    const result = await changeEmailAction({ newEmail, currentPassword: password });
    if (result.errorCode) {
      setSending(false);
      setSendError(result.errorCode);
      return;
    }
    if (result.changed) {
      // A full page load: the session cookie is already gone.
      window.location.assign(EMAIL_CHANGED_URL);
      return;
    }
    setSending(false);
    onClose();
    onDemoSent(newEmail);
  }

  const needsPassword = !hasPassword || sendError === "PASSWORD_REQUIRED";
  // What happens when the email is changed. Shown before the person confirms.
  const warnings = [
    t("changeEmail.warnings.immediate"),
    t("changeEmail.warnings.unlinked"),
    t("changeEmail.warnings.signedOut"),
  ];

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !sending && onClose()}>
      <DialogContent showCloseButton={false} className="rounded-card max-w-xl p-9">
        {step === 1 ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setTouched(true);
              if (!emailError && !confirmError) setStep(2);
            }}
          >
            <DialogHeader className="border-line gap-1 border-b pr-14 pb-6">
              <DialogTitle className="text-h5">{t("changeEmail.title")}</DialogTitle>
              <DialogDescription className={descriptionStyles}>
                {t("changeEmail.step1")}
              </DialogDescription>
            </DialogHeader>

            <dl className="mt-6 flex items-center justify-between gap-4">
              <dt className="text-p4 text-ink font-bold">{t("changeEmail.current")}</dt>
              <dd className="text-p3 text-ink-secondary truncate">{currentEmail}</dd>
            </dl>

            <div className="mt-6">
              <FieldLabel htmlFor={emailId}>{t("changeEmail.new")}</FieldLabel>
              <Input
                id={emailId}
                type="email"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => newEmail && setTouched(true)}
                aria-invalid={showEmailError}
                aria-describedby={`${emailId}-hint`}
                className={inputStyles}
              />
              <FieldHint id={`${emailId}-hint`} error={showEmailError} className={hintStyles}>
                {showEmailError
                  ? emailError
                  : t("changeEmail.newHint")}
              </FieldHint>
            </div>

            <div className="mt-5">
              <FieldLabel htmlFor={confirmId}>{t("changeEmail.again")}</FieldLabel>
              <Input
                id={confirmId}
                type="email"
                autoComplete="off"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                onPaste={(e) => e.preventDefault()}
                aria-invalid={showConfirmError}
                aria-describedby={`${confirmId}-hint`}
                className={inputStyles}
              />
              <FieldHint
                id={`${confirmId}-hint`}
                error={showConfirmError}
                className={hintStyles}
              >
                {showConfirmError
                  ? confirmError
                  : t("changeEmail.againHint")}
              </FieldHint>
            </div>

            <div className="mt-8 flex justify-end">
              <Button
                type="submit"
                disabled={!newEmail || !confirm.trim()}
                className={`${buttonStyles.primary} text-btn-md h-11 px-7 font-bold`}
              >
                {tCommon("actions.next")}
              </Button>
            </div>
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <DialogHeader className="gap-1 pr-14">
              <DialogTitle className="text-h5">{t("changeEmail.confirmTitle")}</DialogTitle>
              <DialogDescription className={descriptionStyles}>
                {t("changeEmail.step2", { email: newEmail })}
              </DialogDescription>
            </DialogHeader>

            <div className="bg-warning-tint text-warning-text rounded-small mt-6 p-4">
              <p className="text-p4 font-bold">{t("changeEmail.warningsTitle")}</p>
              <ul className="text-p3 mt-2 list-disc space-y-1 pl-5">
                {warnings.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>

            {needsPassword ? (
              <p className="text-p3 text-ink-body mt-6">
                {t("errors.email.PASSWORD_REQUIRED")}{" "}
                <Link href={USER_SECURITY_HREF} className="text-ink font-bold underline">
                  {t("changeEmail.setPassword")}
                </Link>
              </p>
            ) : (
              <div className="mt-6">
                <FieldLabel htmlFor={passwordId}>{t("changeEmail.currentPassword")}</FieldLabel>
                <PasswordInput
                  id={passwordId}
                  autoComplete="current-password"
                  autoFocus
                  placeholder={t("changeEmail.passwordPlaceholder")}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setSendError(null);
                  }}
                  aria-invalid={!!sendError}
                  aria-describedby={`${passwordId}-hint`}
                />
                <FieldHint
                  id={`${passwordId}-hint`}
                  error={!!sendError}
                  className={sendError ? undefined : hintStyles}
                >
                  {sendError
                    ? t(`errors.email.${sendError}`)
                    : t("changeEmail.passwordHint")}
                </FieldHint>
              </div>
            )}

            <div className="mt-8 flex justify-end gap-3">
              <Button
                type="button"
                onClick={() => {
                  setSendError(null);
                  setStep(1);
                }}
                disabled={sending}
                className={`${buttonStyles.outline} text-btn-md h-11 px-7 font-bold`}
              >
                {tCommon("actions.back")}
              </Button>
              {!needsPassword && (
                <Button
                  type="submit"
                  disabled={!password || sending}
                  className={`${buttonStyles.primary} text-btn-md h-11 px-7 font-bold`}
                >
                  {sending ? t("changeEmail.changing") : t("changeEmail.submit")}
                </Button>
              )}
            </div>
          </form>
        )}
        <AccountDialogClose />
      </DialogContent>
    </Dialog>
  );
}
