"use client";

import { formatOrList } from "@/i18n/locales";
import { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GithubIcon } from "@/components/icons/github-icon";
import { disconnectProviderAction } from "@/actions/account.action";
import { LINKED_PARAM, type LinkErrorCode } from "@/constants/account";
import { RETURN_TO_PARAM, SESSION_EXPIRED_URL } from "@/constants/auth";
import { connectProvider, disconnectProvider } from "@/features/account/api";
import { LINKED_ACCOUNTS_HREF } from "@/features/account/tabs";
import { formatDate } from "@/features/account/format";
import { useLocale, useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/features/account/styles";
import type {
  LinkedAccount,
  LinkedProvider,
} from "@/features/account/types";
import { AccountCard } from "./account-card";
import { AccountColumns, AccountScreen } from "./account-screen";
import { AccountToast, useAccountToast } from "./account-toast";
import { ConfirmDetails, DangerConfirmDialog } from "./danger-confirm-dialog";
import { AccountPill } from "./on-off-pill";

const PROVIDER_NAME: Record<LinkedProvider, string> = {
  google: "Google",
  github: "GitHub",
};

function ProviderLogo({ provider }: { provider: LinkedProvider }) {
  return (
    <span
      aria-hidden
      className="border-line bg-card text-ink rounded-pill flex size-12 shrink-0 items-center justify-center border"
    >
      {provider === "google" ? (
        <Image src="/logos/google.svg" alt="" width={22} height={22} />
      ) : (
        <GithubIcon className="size-6" />
      )}
    </span>
  );
}

/** Linked accounts tab: sign in with Google or GitHub. Users only. */
export function LinkedAccountsView({
  accounts: initial,
  hasPassword,
  isDemo = false,
}: {
  accounts: LinkedAccount[];
  hasPassword: boolean;
  /** Demo mode has no Keycloak, so Connect and Disconnect use the mock. */
  isDemo?: boolean;
}) {
  const t = useTranslations("account");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const [accounts, setAccounts] = useState(initial);
  const [target, setTarget] = useState<LinkedAccount | null>(null);
  const [connecting, setConnecting] = useState<LinkedProvider | null>(null);
  const { toast, show, close } = useAccountToast();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const connected = accounts.filter((a) => a.connected);

  // Back from Google or GitHub (?linked=google): say whether it worked, then
  // remove the query so a reload does not say it again.
  const linkedReturn = searchParams.get(LINKED_PARAM);
  useEffect(() => {
    const provider = initial.find((a) => a.provider === linkedReturn);
    if (!provider) return;
    show(
      provider.connected
        ? {
            tone: "success",
            title: t("linked.toast.connected", {
              provider: PROVIDER_NAME[provider.provider],
            }),
          }
        : { tone: "danger", title: t("errors.link.LINK_FAILED") },
    );
    router.replace(pathname);
    // Only when the page opens with the query.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedReturn]);

  /** Shows the error, or asks to sign in again. True when there was one. */
  function failed(errorCode: LinkErrorCode | undefined) {
    if (!errorCode) return false;
    if (errorCode === "UNAUTHENTICATED") {
      router.push(
        `${SESSION_EXPIRED_URL}?${RETURN_TO_PARAM}=${encodeURIComponent(LINKED_ACCOUNTS_HREF)}`,
      );
    } else {
      show({ tone: "danger", title: t(`errors.link.${errorCode}`) });
    }
    return true;
  }

  /** Other ways to sign in if this provider is disconnected. */
  function otherMethods(provider: LinkedProvider) {
    return [
      hasPassword && t("shared.password"),
      ...connected
        .filter((a) => a.provider !== provider)
        .map((a) => PROVIDER_NAME[a.provider]),
    ].filter(Boolean) as string[];
  }

  async function connect(provider: LinkedProvider) {
    setConnecting(provider);
    if (!isDemo) {
      // Keycloak opens the Google / GitHub sign-in, links it, then comes back
      // here with ?linked=<provider>. See src/app/auth/link-account.
      window.location.assign(`/auth/link-account/${provider}`);
      return;
    }
    // MOCK (demo mode): pretend it was connected.
    await connectProvider(provider);
    setConnecting(null);
    setAccounts((list) =>
      list.map((a) =>
        a.provider === provider
          ? {
              ...a,
              connected: true,
              email: null,
              connectedAt: new Date().toISOString().slice(0, 10),
            }
          : a,
      ),
    );
    show({
      tone: "success",
      title: t("linked.toast.connected", { provider: PROVIDER_NAME[provider] }),
    });
  }

  const targetOthers = target ? otherMethods(target.provider) : [];
  const targetName = target ? PROVIDER_NAME[target.provider] : "";
  // "Password or Google", joined the way the UI language does it.

  const howItWorks = [
    { title: t("linked.how.sameEmailTitle"), text: t("linked.how.sameEmailText") },
    { title: t("linked.how.keepOneTitle"), text: t("errors.link.LAST_SIGN_IN_METHOD") },
    { title: t("linked.how.notAdminTitle"), text: t("linked.how.notAdminText") },
  ];

  return (
    <AccountScreen
      section={t("tabs.linkedAccounts")}
      title={t("tabs.linkedAccounts")}
      description={t("descriptions.linkedAccounts")}
    >
      <AccountToast toast={toast} onClose={close} closeLabel={tCommon("actions.close")} />

      <AccountColumns
        main={
          <AccountCard
            title={t("linked.cardTitle")}
            description={t("linked.cardDescription")}
          >
            <ul className="mt-5">
              {accounts.map((a) => (
                <li
                  key={a.provider}
                  className="border-line flex flex-wrap items-center gap-4 border-t py-5 last:pb-0"
                >
                  <ProviderLogo provider={a.provider} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-s2 text-ink">{PROVIDER_NAME[a.provider]}</h3>
                      {a.connected && <AccountPill tone="success">{t("linked.connected")}</AccountPill>}
                    </div>
                    <p className="text-p3 text-ink-body truncate">
                      {a.connected
                        ? [
                            a.email,
                            a.connectedAt &&
                              t("linked.connectedOn", {
                                date: formatDate(a.connectedAt, locale),
                              }),
                          ]
                            .filter(Boolean)
                            .join(" · ") || t("linked.connected")
                        : t("linked.notConnected")}
                    </p>
                  </div>
                  {a.connected ? (
                    <Button
                      type="button"
                      onClick={() => setTarget(a)}
                      className={cn(buttonStyles.dangerOutline, "w-32")}
                    >
                      {t("linked.disconnect")}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={() => connect(a.provider)}
                      disabled={connecting !== null}
                      className={cn(buttonStyles.primary, "w-32")}
                    >
                      {connecting === a.provider ? t("linked.connecting") : t("linked.connect")}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </AccountCard>
        }
        side={
          <AccountCard title={t("linked.howTitle")}>
            <ul className="mt-6 flex flex-col gap-5">
              {howItWorks.map((item) => (
                <li key={item.title} className="flex gap-3">
                  <CircleCheck aria-hidden className="text-success-text mt-0.5 size-5 shrink-0" />
                  <div>
                    <p className="text-s2 text-ink">{item.title}</p>
                    <p className="text-p3 text-ink-body">{item.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </AccountCard>
        }
      />

      <DangerConfirmDialog
        open={!!target}
        title={t("linked.dialog.title", { provider: targetName })}
        description={
          targetOthers.length === 0
            ? t("errors.link.LAST_SIGN_IN_METHOD")
            : t("linked.dialog.description", {
                provider: targetName,
                others: formatOrList(locale, targetOthers),
              })
        }
        confirmLabel={t("linked.dialog.confirm", { provider: targetName })}
        disabled={targetOthers.length === 0}
        onClose={() => setTarget(null)}
        onConfirm={async () => {
          if (!target) return;
          if (isDemo) {
            await disconnectProvider(target.provider);
          } else {
            const { errorCode } = await disconnectProviderAction(target.provider);
            if (failed(errorCode)) {
              setTarget(null);
              return;
            }
          }
          setAccounts((list) =>
            list.map((a) =>
              a.provider === target.provider
                ? { ...a, connected: false, email: null, connectedAt: null }
                : a,
            ),
          );
          show({
            tone: "success",
            title: t("linked.toast.disconnected", {
              provider: PROVIDER_NAME[target.provider],
            }),
          });
          setTarget(null);
        }}
      >
        {target && (
          <ConfirmDetails
            rows={[
              ...(target.email
                ? [{ label: t("linked.dialog.account"), value: target.email }]
                : []),
              ...(target.connectedAt
                ? [
                    {
                      label: t("linked.dialog.connected"),
                      value: formatDate(target.connectedAt, locale),
                    },
                  ]
                : []),
              {
                label: t("linked.dialog.otherMethod"),
                value: targetOthers.length
                  ? targetOthers.join(" · ")
                  : tCommon("state.none"),
              },
            ]}
          />
        )}
      </DangerConfirmDialog>
    </AccountScreen>
  );
}
