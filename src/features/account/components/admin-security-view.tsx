"use client";

import { useState } from "react";
import {
  changePasswordAction,
  logOutOtherSessionsAction,
  logOutSessionAction,
} from "@/actions/account.action";
import { ADMIN_SECURITY_HREF } from "@/features/account/tabs";
import { useTranslations } from "@/i18n/client";
import type { AccountSession } from "@/features/account/types";
import { AccountTopBar } from "./account-screen";
import { AccountToast, useAccountToast } from "./account-toast";
import { PasswordCard } from "./password-card";
import { SessionsCard } from "./sessions-card";
import { SessionsLoadError } from "./sessions-load-error";

/**
 * Admin "Security setting" page: password and sessions only, no tabs.
 * Admins have no profile, linked accounts or delete account here,
 * and must always keep MFA on, so MFA is not shown.
 */
export function AdminSecurityView({
  email,
  password,
  sessions,
}: {
  email: string;
  /** From Keycloak. The date is null when it could not be read. */
  password: { hasPassword: boolean; passwordChangedAt: string | null };
  /** From Keycloak. Null when they could not be loaded. */
  sessions: AccountSession[] | null;
}) {
  const [changedAt, setChangedAt] = useState(password.passwordChangedAt);
  const t = useTranslations("account.admin");
  const tCommon = useTranslations("common");
  const { toast, show, close } = useAccountToast();

  return (
    <>
      <AccountTopBar
        title={t("title")}
        description={t("description", { email })}
      />
      <AccountToast toast={toast} onClose={close} closeLabel={tCommon("actions.close")} />

      <div className="flex w-full flex-col gap-7">
        <PasswordCard
          hasPassword={password.hasPassword}
          changedAt={changedAt}
          savePassword={changePasswordAction}
          onChanged={() => setChangedAt(new Date().toISOString().slice(0, 10))}
          onToast={show}
          statusLabel={{ on: t("enabled"), off: t("disabled") }}
        />
        {sessions ? (
          <SessionsCard
            sessions={sessions}
            onToast={show}
            variant="admin"
            logOut={{ one: logOutSessionAction, others: logOutOtherSessionsAction }}
            returnTo={ADMIN_SECURITY_HREF}
          />
        ) : (
          <SessionsLoadError />
        )}
      </div>
    </>
  );
}
