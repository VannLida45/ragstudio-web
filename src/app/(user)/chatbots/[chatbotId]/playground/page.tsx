import { getTranslations } from "@/i18n/server";

export default async function Page() {
  const t = await getTranslations("playground");
  return <h1>{t("title")}</h1>;
}
