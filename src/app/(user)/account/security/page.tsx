import type { Metadata } from "next";
import { SecurityView } from "@/features/account/components/security-view";
import { getAccountData, getMySessionRows } from "@/features/account/session";
import { isAuthDemo } from "@/features/auth-demo/config";
import { getTranslations } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("account.tabs");
  return { title: t("security") };
}

export default async function Page() {
  const [{ profile, security }, sessions] = await Promise.all([
    getAccountData("user"),
    getMySessionRows("user"),
  ]);
  return (
    <SecurityView
      profile={profile}
      security={security}
      sessionCount={sessions?.length ?? null}
      isDemo={isAuthDemo}
    />
  );
}
