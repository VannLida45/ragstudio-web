"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PasswordErrorCode } from "@/constants/account";
import { formatDate } from "@/features/account/format";
import { useLocale, useTranslations } from "@/i18n/client";
import { buttonStyles } from "@/features/account/styles";
import { AccountCard, RowIcon } from "./account-card";
import type { AccountToastData } from "./account-toast";
import { ChangePasswordDialog } from "./change-password-dialog";
import { AccountPill } from "./on-off-pill";

/** "Password" card with the Change password dialog. Used by users and admins. */
export function PasswordCard({
  hasPassword,
  changedAt,
  savePassword,
  setPassword,
  onChanged,
  onToast,
  statusLabel,
}: {
  hasPassword: boolean;
  /** ISO date. Null when it is not known, and the line is hidden. */
  changedAt: string | null;
  /** Saves the password. Without it, the dialog uses its mock. */
  savePassword?: React.ComponentProps<typeof ChangePasswordDialog>["save"];
  /** Saves the first password when `hasPassword` is false. Without it, the dialog uses its mock. */
  setPassword?: (input: {
    newPassword: string;
  }) => Promise<{ errorCode?: PasswordErrorCode } | void>;
  onChanged: () => void;
  onToast: (toast: AccountToastData) => void;
  /** Pill text. Left out: On / Off. The admin page says Enabled instead of On. */
  statusLabel?: { on: string; off: string };
}) {
  const t = useTranslations("account");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const pill = statusLabel ?? { on: tCommon("state.on"), off: tCommon("state.off") };

  return (
    <AccountCard
      title={t("shared.password")}
      description={
        hasPassword ? t("password.descriptionHas") : t("password.descriptionNone")
      }
    >
      <div className="border-line mt-5 flex flex-wrap items-center gap-4 border-t pt-5">
        <RowIcon>
          <KeyRound />
        </RowIcon>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-s2 text-ink">{t("shared.password")}</h3>
            <AccountPill tone={hasPassword ? "success" : "neutral"}>
              {hasPassword ? pill.on : pill.off}
            </AccountPill>
          </div>
          {hasPassword
            ? changedAt && (
                <p className="text-p3 text-ink-body">
                  {t("password.lastChanged", { date: formatDate(changedAt, locale) })}
                </p>
              )
            : <p className="text-p3 text-ink-body">{t("password.none")}</p>}
        </div>
        <Button
          type="button"
          onClick={() => setOpen(true)}
          className={hasPassword ? buttonStyles.outline : buttonStyles.primary}
        >
          {hasPassword ? t("password.change") : t("password.set")}
        </Button>
      </div>

      <ChangePasswordDialog
        open={open}
        mode={hasPassword ? "change" : "set"}
        // A first password needs no current one: only the new password is sent.
        save={
          hasPassword
            ? savePassword
            : setPassword && (({ newPassword }) => setPassword({ newPassword }))
        }
        onClose={() => setOpen(false)}
        onChanged={() => {
          onChanged();
          onToast(
            hasPassword
              ? {
                  tone: "success",
                  title: t("password.toast.updated"),
                  description: t("password.toast.updatedDescription"),
                }
              : {
                  tone: "success",
                  title: t("password.toast.set"),
                  description: t("password.toast.setDescription"),
                },
          );
        }}
      />
    </AccountCard>
  );
}
