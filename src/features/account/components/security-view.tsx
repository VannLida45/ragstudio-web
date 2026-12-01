"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ScanQrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  changePasswordAction,
  removeMfaAction,
  setPasswordAction,
} from "@/actions/account.action";
import { MFA_CODE_LENGTH, type LinkErrorCode } from "@/constants/account";
import { RETURN_TO_PARAM, SESSION_EXPIRED_URL } from "@/constants/auth";
import { removeMfa } from "@/features/account/api";
import { formatDate } from "@/features/account/format";
import { buttonStyles } from "@/features/account/styles";
import { USER_SECURITY_HREF, USER_SESSIONS_HREF } from "@/features/account/tabs";
import type { AccountProfile, SecurityInfo } from "@/features/account/types";
import { useLocale, useTranslations } from "@/i18n/client";
import { AccountCard, DetailRow, RowIcon } from "./account-card";
import { AccountColumns, AccountScreen } from "./account-screen";
import { AccountToast, useAccountToast } from "./account-toast";
import { DangerConfirmDialog } from "./danger-confirm-dialog";
import { OnOffPill } from "./on-off-pill";
import { PasswordCard } from "./password-card";
import { SetupMfaDialog } from "./setup-mfa-dialog";

/** User Security tab: password and multi-factor authentication. */
export function SecurityView({
  profile,
  security: initial,
  sessionCount,
  isDemo = false,
}: {
  profile: AccountProfile;
  security: SecurityInfo;
  /** Null when Keycloak could not be reached. */
  sessionCount: number | null;
  /** Demo mode has no Keycloak, so setting up and removing only pretend to save. */
  isDemo?: boolean;
}) {
  const t = useTranslations("account");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const [security, setSecurity] = useState(initial);
  const [dialog, setDialog] = useState<"setup" | "remove" | null>(null);
  const { toast, show, close } = useAccountToast();
  const today = new Date().toISOString().slice(0, 10);
  const router = useRouter();
  const [removing, setRemoving] = useState(false);

  function goSignInAgain() {
    router.push(
      `${SESSION_EXPIRED_URL}?${RETURN_TO_PARAM}=${encodeURIComponent(USER_SECURITY_HREF)}`,
    );
  }

  const protections = [security.hasPassword, security.mfaEnabled];
  const onCount = protections.filter(Boolean).length;

  return (
    <AccountScreen
      section={t("tabs.security")}
      title={t("tabs.security")}
      description={t("descriptions.security", { email: profile.email })}
    >
      <AccountToast toast={toast} onClose={close} closeLabel={tCommon("actions.close")} />

      <AccountColumns
        main={
          <>
            <PasswordCard
              hasPassword={security.hasPassword}
              changedAt={security.passwordChangedAt}
              savePassword={changePasswordAction}
              setPassword={setPasswordAction}
              onChanged={() =>
                setSecurity((s) => ({ ...s, hasPassword: true, passwordChangedAt: today }))
              }
              onToast={show}
            />

            <AccountCard
              title={t("shared.mfa")}
              description={t("security.mfaDescription", { digits: MFA_CODE_LENGTH })}
            >
              <div className="border-line mt-5 flex flex-wrap items-center gap-4 border-t pt-5">
                <RowIcon tone={security.mfaEnabled ? "success" : "neutral"}>
                  <ScanQrCode />
                </RowIcon>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-s2 text-ink">{t("security.authenticator")}</h3>
                    <OnOffPill on={security.mfaEnabled} />
                  </div>
                  <p className="text-p3 text-ink-body">
                    {security.mfaEnabled && security.mfaAddedAt
                      ? t("security.mfaAdded", {
                          date: formatDate(security.mfaAddedAt, locale),
                          digits: MFA_CODE_LENGTH,
                        })
                      : t("security.mfaApps")}
                  </p>
                </div>
                {security.mfaEnabled ? (
                  <Button
                    type="button"
                    onClick={() => setDialog("remove")}
                    className={buttonStyles.dangerOutline}
                  >
                    {tCommon("actions.remove")}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={() => setDialog("setup")}
                    className={buttonStyles.primary}
                  >
                    {t("security.setUp")}
                  </Button>
                )}
              </div>
            </AccountCard>
          </>
        }
        side={
          <AccountCard
            title={t("security.overview")}
            description={t("security.protectionsOn", {
              on: onCount,
              total: protections.length,
            })}
          >
            <dl className="mt-5">
              <DetailRow label={t("shared.password")}>
                <OnOffPill on={security.hasPassword} />
              </DetailRow>
              <DetailRow label={t("shared.mfa")}>
                <OnOffPill on={security.mfaEnabled} />
              </DetailRow>
              <DetailRow label={t("sessions.title")}>
                <Link href={USER_SESSIONS_HREF} className="text-info-text hover:underline">
                  {sessionCount === null
                    ? t("security.viewSessions")
                    : t("security.devices", { count: sessionCount })}
                </Link>
              </DetailRow>
            </dl>
          </AccountCard>
        }
      />

      <SetupMfaDialog
        open={dialog === "setup"}
        email={profile.email}
        onClose={() => setDialog(null)}
        onSessionExpired={goSignInAgain}
        onEnabled={() => {
          setSecurity((s) => ({ ...s, mfaEnabled: true, mfaAddedAt: today }));
          show({
            tone: "success",
            title: t("security.toast.added"),
            description: t("security.toast.addedDescription"),
          });
        }}
      />

      <DangerConfirmDialog
        open={dialog === "remove"}
        title={t("security.removeDialog.title")}
        description={t("security.removeDialog.description")}
        cancelLabel={t("security.removeDialog.keep")}
        confirmLabel={t("security.removeDialog.confirm")}
        onClose={() => setDialog(null)}
        onConfirm={async () => {
          if (removing) return;
          setRemoving(true);
          // Demo mode has no Keycloak: the mock only waits.
          let errorCode: LinkErrorCode | undefined;
          if (isDemo) await removeMfa();
          else ({ errorCode } = await removeMfaAction());
          setRemoving(false);
          if (errorCode === "UNAUTHENTICATED") {
            goSignInAgain();
            return;
          }
          if (errorCode) {
            setDialog(null);
            show({ tone: "danger", title: t(`errors.link.${errorCode}`) });
            return;
          }
          setSecurity((s) => ({ ...s, mfaEnabled: false, mfaAddedAt: null }));
          setDialog(null);
          show({
            tone: "success",
            title: t("security.toast.removed"),
            description: t("security.toast.removedDescription"),
          });
        }}
      />
    </AccountScreen>
  );
}
