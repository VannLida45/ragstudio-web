"use client";

import { useEffect, useState } from "react";
import { Check, ChevronLeft, Copy } from "lucide-react";
import { Button as HeroButton } from "@heroui/react";
import { ReactQRCode } from "@lglab/react-qr-code";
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
import { confirmMfaSetupAction, startMfaSetupAction } from "@/actions/account.action";
import { MFA_CODE_LENGTH } from "@/constants/account";
import { buttonStyles } from "@/features/account/styles";
import { AccountDialogClose } from "./account-dialog-close";
import { CodeInput } from "./code-input";

/** Step 1: scan the QR code. Step 2: type the 6-digit code to turn MFA on. */
export function SetupMfaDialog({
  open,
  email,
  onClose,
  onEnabled,
  onSessionExpired,
}: {
  open: boolean;
  email: string;
  onClose: () => void;
  onEnabled: () => void;
  /** The Keycloak session ended: the page sends the person to sign in again. */
  onSessionExpired: () => void;
}) {
  const t = useTranslations("account");
  const tCommon = useTranslations("common");
  const digits = { digits: MFA_CODE_LENGTH };
  const [step, setStep] = useState<1 | 2>(1);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [copied, setCopied] = useState(false);
  /** New key and QR address from the server, made each time the dialog opens. */
  const [setup, setSetup] = useState<{ setupKey: string; uri: string } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Start at step 1 with a new key every time the dialog opens.
  useEffect(() => {
    if (!open) return;
    setStep(1);
    setCode("");
    setError(null);
    setCopied(false);
    setSetup(null);
    setLoadError(null);
    let current = true;
    startMfaSetupAction().then((result) => {
      if (!current) return;
      if ("setupKey" in result) setSetup(result);
      else if (result.errorCode === "UNAUTHENTICATED") onSessionExpired();
      else setLoadError(t(`errors.mfaSetup.${result.errorCode}`));
    });
    return () => {
      current = false;
    };
    // Only when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Shown in groups of 4, like "JBSW Y3DP ...", so it is easier to type.
  const shownKey = setup?.setupKey.replace(/(.{4})(?=.)/g, "$1 ") ?? "";

  const complete = /^\d+$/.test(code) && code.length === MFA_CODE_LENGTH;

  async function copyKey() {
    try {
      if (!setup) return;
      await navigator.clipboard.writeText(setup.setupKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked by the browser: the key is still on screen to type.
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!complete || !setup) return;
    setChecking(true);
    const { errorCode } = await confirmMfaSetupAction({ setupKey: setup.setupKey, code });
    setChecking(false);
    if (errorCode === "UNAUTHENTICATED") {
      onSessionExpired();
      return;
    }
    if (errorCode) {
      setError(t(`errors.mfaSetup.${errorCode}`));
      return;
    }
    onClose();
    onEnabled();
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !checking && onClose()}>
      <DialogContent showCloseButton={false} className="rounded-card max-w-2xl p-9">
        <DialogHeader className="pr-10">
          <DialogTitle className="text-h5">
            {step === 1 ? t("mfaSetup.title") : t("mfaSetup.codeTitle", digits)}
          </DialogTitle>
          <DialogDescription>
            {step === 1
              ? t("mfaSetup.scanDescription", digits)
              : t("mfaSetup.codeDescription")}
          </DialogDescription>
        </DialogHeader>

        <Steps step={step} />

        {step === 1 ? (
          <>
            <div className="bg-page border-line rounded-card-sm mt-5 flex flex-wrap items-center gap-6 border p-6">
              <div className="flex size-44 shrink-0 items-center justify-center bg-white">
                {setup ? (
                  <ReactQRCode
                    value={setup.uri}
                    size={176}
                    marginSize={1}
                    svgProps={{ role: "img", "aria-label": t("mfaSetup.qrLabel") }}
                  />
                ) : (
                  <span
                    aria-hidden
                    className={cn("size-full", !loadError && "bg-skeleton animate-pulse")}
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-s2 text-ink">{t("mfaSetup.cantScan")}</p>
                <p className="text-p3 text-ink-body mt-1">
                  {t("mfaSetup.manualKey")}
                </p>
                <div className="bg-card border-line rounded-input mt-4 flex items-center gap-2 border py-2 pr-2 pl-4">
                  <code className="text-p1 text-ink min-w-0 flex-1 font-mono tracking-widest break-all">
                    {setup ? shownKey : tCommon("state.loading")}
                  </code>
                  <HeroButton
                    isIconOnly
                    isDisabled={!setup}
                    variant="ghost"
                    onPress={copyKey}
                    aria-label={copied ? t("mfaSetup.keyCopied") : t("mfaSetup.copyKey")}
                    className="text-ink-secondary hover:text-ink hover:bg-subtle rounded-tag size-9"
                  >
                    {copied ? (
                      <Check aria-hidden className="text-success-text size-5" />
                    ) : (
                      <Copy aria-hidden className="size-5" />
                    )}
                  </HeroButton>
                </div>
                <p className="text-c1 text-ink-secondary mt-3 truncate font-mono uppercase">
                  RAGStudio ({email})
                </p>
              </div>
            </div>

            {loadError && (
              <p role="alert" className="text-p3 text-danger-text mt-4">
                {loadError}
              </p>
            )}

            <div className="mt-8 flex justify-end">
              <Button
                type="button"
                disabled={!setup}
                onClick={() => setStep(2)}
                className={cn(buttonStyles.primary, "text-btn-md h-11 px-7")}
              >
                {tCommon("actions.continue")}
              </Button>
            </div>
          </>
        ) : (
          <form onSubmit={verify}>
            <div className="mt-6">
              <CodeInput
                length={MFA_CODE_LENGTH}
                value={code}
                onChange={(v) => {
                  setCode(v);
                  setError(null);
                }}
                label={t("mfaSetup.codeLabel", digits)}
                autoFocus
              />
            </div>
            <p
              role={error ? "alert" : undefined}
              className={cn("text-p3 mt-4", error ? "text-danger-text" : "text-ink-body")}
            >
              {error ?? t("mfaSetup.codeHint")}
            </p>

            <div className="mt-8 flex items-center justify-between gap-3">
              <HeroButton
                variant="ghost"
                onPress={() => setStep(1)}
                className="text-btn-md text-ink hover:bg-subtle rounded-pill h-11 gap-1 px-4 font-bold"
              >
                <ChevronLeft aria-hidden className="size-5" />
                {tCommon("actions.back")}
              </HeroButton>
              <Button
                type="submit"
                disabled={!complete || checking}
                className={cn(buttonStyles.primary, "text-btn-md h-11 px-7")}
              >
                {checking ? t("mfaSetup.checking") : t("mfaSetup.verify")}
              </Button>
            </div>
          </form>
        )}
        <AccountDialogClose />
      </DialogContent>
    </Dialog>
  );
}

function Steps({ step }: { step: 1 | 2 }) {
  const t = useTranslations("account.mfaSetup");
  return (
    <ol className="mt-6 flex items-center gap-4" aria-label={t("stepsLabel")}>
      <StepItem number={1} label={t("stepScan")} state={step === 1 ? "current" : "done"} />
      <li aria-hidden className="bg-line-strong h-px w-12" />
      <StepItem number={2} label={t("stepCode")} state={step === 2 ? "current" : "next"} />
    </ol>
  );
}

function StepItem({
  number,
  label,
  state,
}: {
  number: number;
  label: string;
  state: "done" | "current" | "next";
}) {
  const t = useTranslations("account.mfaSetup");
  return (
    <li
      aria-current={state === "current" ? "step" : undefined}
      className="flex items-center gap-2"
    >
      <span
        className={cn(
          "rounded-pill text-c2 flex size-7 items-center justify-center",
          state === "next"
            ? "border-line text-ink-secondary border"
            : "bg-inverse text-on-inverse",
        )}
      >
        {state === "done" ? <Check aria-hidden className="size-4" /> : number}
      </span>
      <span className={cn("text-p4", state === "next" ? "text-ink-secondary" : "text-ink font-bold")}>
        {label}
        {state === "done" && <span className="sr-only"> {t("stepDone")}</span>}
      </span>
    </li>
  );
}
