import { Button } from "@/components/ui/button";
import { getTranslations } from "@/i18n/server";
import { AccountCard } from "./account-card";
import { AccountScreen } from "./account-screen";

/**
 * Shown instead of an account tab when the account could not be read, so the
 * tab has no details to show. The header and the tab bar stay, so the person
 * can open another tab or load this one again.
 */
export async function AccountLoadError({
  tab,
  description,
  retryHref,
}: {
  /** Tab name, for the eyebrow and the title (e.g. "Profile"). */
  tab: string;
  /** The same description this tab shows when it loads. */
  description: string;
  /** This tab's own URL. */
  retryHref: string;
}) {
  const [t, tCommon] = await Promise.all([
    getTranslations("account"),
    getTranslations("common"),
  ]);
  return (
    <AccountScreen section={tab} title={tab} description={description}>
      <AccountCard title={tab}>
        <p role="alert" className="text-p3 text-danger-text mt-1">
          {t("loadError")}
        </p>
        <Button
          asChild
          className="rounded-input bg-inverse text-on-inverse text-btn-md mt-5 h-12 w-fit px-6 transition-opacity hover:opacity-90"
        >
          {/* A plain link, so the page is loaded again from the server. */}
          <a href={retryHref}>{tCommon("actions.retry")}</a>
        </Button>
      </AccountCard>
    </AccountScreen>
  );
}
