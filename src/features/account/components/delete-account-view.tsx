"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Undo2, Zap } from "lucide-react";
import { AlertDialog, Button } from "@heroui/react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  DELETE_GRACE_DAYS,
  WORKSPACE_UNKNOWN,
  type DeleteErrorCode,
} from "@/constants/account";
import {
  ACCOUNT_DELETED_ACTION,
  DELETE_ACCOUNT_URL,
  RETURN_TO_PARAM,
  SESSION_EXPIRED_URL,
} from "@/constants/auth";
import { GUEST_MESSAGES } from "@/constants/messages";
import { deleteMyAccount } from "@/actions/account.action";
import {
  buttonStyles,
  closeButtonStyles,
  inputStyles,
} from "@/features/account/styles";
import type {
  AccountProfile,
  WorkspaceSummary,
} from "@/features/account/types";
import { formatStorage } from "@/features/analytics/format";
import { useTranslations } from "@/i18n/client";
import { markAccountDeleted } from "@/features/auth-demo/lib/demo-accounts";
import { AccountCard, DetailRow, RowIcon } from "./account-card";
import { AccountColumns, AccountScreen } from "./account-screen";
import { FieldHint, FieldLabel } from "./password-input";

const days = { days: DELETE_GRACE_DAYS };

/** A number, or "—" when it failed to load. */
function orUnknown(value: number | null, format: (value: number) => string) {
  return value === null ? WORKSPACE_UNKNOWN : format(value);
}

/** Delete account tab. Users only. */
export function DeleteAccountView({
  profile,
  workspace,
  isDemo,
}: {
  profile: AccountProfile;
  /** Null when it failed to load: the card shows "—". */
  workspace: WorkspaceSummary | null;
  /** demo mode (default, AUTH_UI not "keycloak"): also remember the deletion for the demo sign-in screens. */
  isDemo: boolean;
}) {
  const t = useTranslations("account");
  const [open, setOpen] = useState(false);
  const signOutForm = useRef<HTMLFormElement>(null);

  const timeline = [
    {
      title: t("delete.timeline.nowTitle"),
      tone: "danger" as const,
      icon: <Zap />,
      // Guest pages are English only, so the guest message stays as guests see it.
      text: t("delete.timeline.nowText", { message: GUEST_MESSAGES.deleted }),
    },
    {
      title: t("delete.timeline.withinTitle", days),
      tone: "warning" as const,
      icon: <Undo2 />,
      text: t("delete.timeline.withinText"),
    },
    {
      title: t("delete.timeline.afterTitle", days),
      tone: "neutral" as const,
      icon: <Trash2 />,
      text: t("delete.timeline.afterText"),
    },
  ];

  return (
    <AccountScreen
      section={t("tabs.deleteAccount")}
      title={t("tabs.deleteAccount")}
      description={t("descriptions.deleteAccount")}
    >
      <form
        ref={signOutForm}
        action={ACCOUNT_DELETED_ACTION}
        method="post"
        hidden
      />

      <AccountColumns
        main={
          <AccountCard
            title={t("delete.cardTitle")}
            description={t("delete.cardDescription", days)}
          >
            <ol className="mt-4 flex flex-col gap-4">
              {timeline.map((step) => (
                <li key={step.title} className="flex items-center gap-4">
                  <RowIcon tone={step.tone}>{step.icon}</RowIcon>
                  <div>
                    <p className="text-s2 text-ink">{step.title}</p>
                    <p className="text-p3 text-ink-body">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
              <p className="text-p3 text-ink-body">
                {t("delete.retypeNote")}
              </p>
              <DeleteAccountDialog
                open={open}
                onOpenChange={setOpen}
                email={profile.email}
                liveChatbots={workspace?.liveChatbots ?? 0}
                onDeleted={() => {
                  if (isDemo) markAccountDeleted(profile.email);
                  signOutForm.current?.requestSubmit();
                }}
              />
            </div>
          </AccountCard>
        }
        side={
          <AccountCard
            title={t("delete.summary.title")}
            description={t("delete.summary.description")}
          >
            <dl className="mt-5">
              <DetailRow label={t("delete.summary.chatbots")}>
                {workspace
                  ? t("delete.summary.chatbotsValue", {
                      total: workspace.chatbots,
                      live: workspace.liveChatbots,
                    })
                  : WORKSPACE_UNKNOWN}
              </DetailRow>
              <DetailRow label={t("delete.summary.documents")}>
                {orUnknown(workspace?.documents ?? null, (count) =>
                  t("delete.summary.files", { count }),
                )}
                {" · "}
                {orUnknown(workspace?.storageBytes ?? null, formatStorage)}
              </DetailRow>
              <DetailRow label={t("delete.summary.indexes")}>
                {orUnknown(workspace?.indexSizeBytes ?? null, formatStorage)}
              </DetailRow>
              <DetailRow label={t("delete.summary.logs")}>
                {orUnknown(workspace?.messages ?? null, (count) =>
                  t("delete.summary.messages", { count }),
                )}
              </DetailRow>
            </dl>
          </AccountCard>
        }
      />
    </AccountScreen>
  );
}

/** HeroUI AlertDialog with its trigger button. Asks the user to retype their email. */
function DeleteAccountDialog({
  open,
  onOpenChange,
  email,
  liveChatbots,
  onDeleted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  email: string;
  liveChatbots: number;
  onDeleted: () => void;
}) {
  const t = useTranslations("account");
  const tCommon = useTranslations("common");
  const inputId = useId();
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const value = typed.trim().toLowerCase();
  const matches = value === email.toLowerCase();
  // Show the error once the text can no longer become the email (not while still typing it).
  const mismatch = value !== "" && !email.toLowerCase().startsWith(value);

  function changeOpen(next: boolean) {
    if (deleting) return;
    if (next) {
      setTyped("");
      setError(null);
    }
    onOpenChange(next);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!matches) return;
    setDeleting(true);
    setError(null);
    // Sends the account email, as `matches` allows a different upper or lower case.
    let errorCode: DeleteErrorCode | undefined;
    try {
      ({ errorCode } = await deleteMyAccount(email));
    } catch {
      // The request never reached our server, such as when the network is down.
      errorCode = "DELETE_FAILED";
    }
    if (errorCode === "UNAUTHENTICATED") {
      router.push(
        `${SESSION_EXPIRED_URL}?${RETURN_TO_PARAM}=${encodeURIComponent(DELETE_ACCOUNT_URL)}`,
      );
      return;
    }
    if (errorCode) {
      setDeleting(false);
      setError(t(`errors.delete.${errorCode}`));
      return;
    }
    // Stays on "Deleting…" until the next page opens.
    onDeleted();
  }

  return (
    <AlertDialog isOpen={open} onOpenChange={changeOpen}>
      <Button
        variant="danger"
        className="text-btn-md rounded-pill h-12 px-7 font-bold"
      >
        {t("delete.button")}
      </Button>
      {/* HeroUI AlertDialog parts, styled with our tokens (no icon, no cancel button). */}
      <AlertDialog.Backdrop variant="blur" className="backdrop-blur-xs">
        <AlertDialog.Container>
          <AlertDialog.Dialog className="rounded-card bg-card shadow-modal max-w-xl p-9">
            <form onSubmit={submit}>
              <AlertDialog.CloseTrigger
                isDisabled={deleting}
                className={closeButtonStyles}
              />
              <AlertDialog.Header className="gap-1 pr-14">
                <AlertDialog.Heading className="text-h5 font-bold">
                  {t("delete.dialog.title")}
                </AlertDialog.Heading>
                <p className="text-p3 text-ink-body">
                  {liveChatbots > 0
                    ? `${t("delete.dialog.liveOffline", { count: liveChatbots })} `
                    : ""}
                  {t("delete.dialog.restoreNote", days)}
                </p>
              </AlertDialog.Header>
              <AlertDialog.Body className="text-ink-body m-0 mt-6 overflow-visible p-0">
                <FieldLabel htmlFor={inputId}>
                  {t("delete.dialog.typeToConfirm", { email })}
                </FieldLabel>
                <Input
                  id={inputId}
                  autoComplete="off"
                  autoFocus
                  spellCheck={false}
                  placeholder={email}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  aria-invalid={mismatch}
                  aria-describedby={mismatch ? `${inputId}-error` : undefined}
                  className={inputStyles}
                />
                {mismatch && (
                  <FieldHint id={`${inputId}-error`} error>
                    {t("errors.delete.EMAIL_MISMATCH")}
                  </FieldHint>
                )}
                {error && (
                  <p role="alert" className="text-p3 text-danger-text mt-3">
                    {error}
                  </p>
                )}
              </AlertDialog.Body>
              <AlertDialog.Footer className="mt-8">
                <Button
                  type="submit"
                  variant="danger"
                  isDisabled={!matches || deleting}
                  className={cn(
                    buttonStyles.danger,
                    "text-btn-md h-11 px-7 font-bold",
                  )}
                >
                  {deleting ? tCommon("actions.deleting") : t("delete.dialog.confirm")}
                </Button>
              </AlertDialog.Footer>
            </form>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}
