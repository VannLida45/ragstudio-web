import type { Metadata } from "next";
import { AccountCard } from "@/features/account/components/account-card";
import { AccountScreen } from "@/features/account/components/account-screen";
import { LinkedAccountsView } from "@/features/account/components/linked-accounts-view";
import { getAccountData, getLinkedAccountRows } from "@/features/account/session";
import { isAuthDemo } from "@/features/auth-demo/config";
import { getTranslations } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("account.tabs");
  return { title: t("linkedAccounts") };
}

export default async function Page() {
  const [{ security }, accounts] = await Promise.all([
    getAccountData("user"),
    getLinkedAccountRows(),
  ]);

  // Keycloak could not be read: say so instead of showing "Not connected".
  if (!accounts) {
    const t = await getTranslations("account");
    return (
      <AccountScreen
        section={t("tabs.linkedAccounts")}
        title={t("tabs.linkedAccounts")}
        description={t("descriptions.linkedAccounts")}
      >
        <AccountCard title={t("linked.cardTitle")}>
          <p role="alert" className="text-p3 text-danger-text mt-1">
            {t("errors.link.LINKED_LOAD_FAILED")}
          </p>
        </AccountCard>
      </AccountScreen>
    );
  }

  return (
    <LinkedAccountsView
      accounts={accounts}
      hasPassword={security.hasPassword}
      isDemo={isAuthDemo}
    />
  );
}
