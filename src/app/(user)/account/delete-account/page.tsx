import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ACCOUNT_STATUS_PENDING_DELETION } from "@/constants/account";
import { ACCOUNT_URL, DELETE_ACCOUNT_URL } from "@/constants/auth";
import { AccountLoadError } from "@/features/account/components/account-load-error";
import { DeleteAccountView } from "@/features/account/components/delete-account-view";
import { getAccountData, getWorkspaceSummary } from "@/features/account/session";
import { isAuthDemo } from "@/features/auth-demo/config";
import { getTranslations } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("account.tabs");
  return { title: t("deleteAccount") };
}

export default async function Page() {
  const [{ profile, loadFailed }, workspace] = await Promise.all([
    getAccountData("user"),
    getWorkspaceSummary(),
  ]);
  // Deleting needs the real account: the status says whether it can be deleted
  // at all, and the confirm dialog asks for the account's own email.
  if (loadFailed) {
    const t = await getTranslations("account");
    return (
      <AccountLoadError
        tab={t("tabs.deleteAccount")}
        description={t("descriptions.deleteAccount")}
        retryHref={DELETE_ACCOUNT_URL}
      />
    );
  }
  // Already scheduled: the Profile page offers to restore it.
  if (profile.status === ACCOUNT_STATUS_PENDING_DELETION) redirect(ACCOUNT_URL);
  return <DeleteAccountView profile={profile} workspace={workspace} isDemo={isAuthDemo} />;
}
