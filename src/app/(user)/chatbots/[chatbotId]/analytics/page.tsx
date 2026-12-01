import { getTranslations } from "@/i18n/server";

export default async function Page() {
  const t = await getTranslations("chatbots.tabs");
  return <h1>{t("analytics")}</h1>;
}
