"use client";

import {
  logOutOtherSessionsAction,
  logOutSessionAction,
} from "@/actions/account.action";
import { USER_SESSIONS_HREF } from "@/features/account/tabs";
import { useTranslations } from "@/i18n/client";
import type { AccountSession } from "@/features/account/types";
import { AccountScreen } from "./account-screen";
import { AccountToast, useAccountToast } from "./account-toast";
import { SessionsCard } from "./sessions-card";
import { SessionsLoadError } from "./sessions-load-error";

/** User Sessions tab: devices signed in to this account, from Keycloak. */
export function SessionsView({
  sessions,
}: {
  /** Null when Keycloak could not be reached. */
  sessions: AccountSession[] | null;
}) {
  const t = useTranslations("account");
  const tCommon = useTranslations("common");
  const { toast, show, close } = useAccountToast();

  return (
    <AccountScreen
      section={t("tabs.sessions")}
      title={t("tabs.sessions")}
      description={t("descriptions.sessions")}
    >
      <AccountToast toast={toast} onClose={close} closeLabel={tCommon("actions.close")} />
      {sessions ? (
        <SessionsCard
          sessions={sessions}
          onToast={show}
          logOut={{ one: logOutSessionAction, others: logOutOtherSessionsAction }}
          returnTo={USER_SESSIONS_HREF}
        />
      ) : (
        <SessionsLoadError />
      )}
    </AccountScreen>
  );
}
