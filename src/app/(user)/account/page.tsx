import type { Metadata } from "next";
import {
  EMAIL_CHANGE_PARAM,
  EMAIL_CHANGE_RESULTS,
} from "@/constants/account";
import { ACCOUNT_URL } from "@/constants/auth";
import { AccountLoadError } from "@/features/account/components/account-load-error";
import { isAuthDemo } from "@/features/auth-demo/config";
import { ProfileView } from "@/features/account/components/profile-view";
import { getAccountData } from "@/features/account/session";
import { getTranslations } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("account.tabs");
  return { title: t("profile") };
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const result = (await searchParams)[EMAIL_CHANGE_PARAM];
  const emailChange = EMAIL_CHANGE_RESULTS.find((value) => value === result);
  const { profile, security, linkedAccounts, loadFailed } =
    await getAccountData("user");
  // The profile is what this tab is about, so without it there is nothing to show.
  if (loadFailed) {
    const t = await getTranslations("account");
    return (
      <AccountLoadError
        tab={t("tabs.profile")}
        description={t("descriptions.profile")}
        retryHref={ACCOUNT_URL}
      />
    );
  }
  return (
    <ProfileView
      profile={profile}
      security={security}
      linkedAccounts={linkedAccounts}
      emailChange={emailChange}
      isDemo={isAuthDemo}
    />
  );
}
