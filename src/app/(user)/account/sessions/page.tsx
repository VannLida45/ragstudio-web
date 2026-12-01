import type { Metadata } from "next";
import { SessionsView } from "@/features/account/components/sessions-view";
import { getMySessionRows } from "@/features/account/session";
import { getTranslations } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("account.tabs");
  return { title: t("sessions") };
}

export default async function Page() {
  const sessions = await getMySessionRows("user");
  return <SessionsView sessions={sessions} />;
}
