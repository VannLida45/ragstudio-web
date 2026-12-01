"use client";

import { LoadingScreen } from "@/components/ui/loading-screen";
import { useTranslations } from "@/i18n/client";

// Shown inside the user sidebar while an owner page loads.
// A client file only to read the label in the user's language.
export default function Loading() {
  const t = useTranslations("common.state");
  return <LoadingScreen label={t("loading")} />;
}
