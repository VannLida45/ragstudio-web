"use client"; // reads the UI text with useTranslations

import { PageHeader } from "@/components/layout/page-header";
import { useTranslations } from "@/i18n/client";
import { AccountTabs } from "@/features/account/components/account-tabs";
import { USER_ACCOUNT_TABS } from "@/features/account/tabs";

/** Full-width top bar with the page title. Without props: "Account and security". */
export function AccountTopBar({
  title,
  description,
}: {
  title?: string;
  description?: string;
}) {
  const t = useTranslations("account.topBar");
  return (
    <PageHeader
      title={title ?? t("title")}
      description={description ?? t("description")}
      className="mb-8"
    />
  );
}

/** User account pages: title and description, then the tab bar, then the tab content. */
export function AccountScreen({
  title,
  description,
  actions,
  children,
}: {
  /** The tab's name. No longer shown (the "Account and security · …" line was removed). */
  section?: string;
  title: string;
  description: React.ReactNode;
  /** Buttons on the right of the title (e.g. Discard / Save changes). */
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="w-full">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-h4 text-ink">{title}</h2>
          <p className="text-p3 text-ink-body mt-1">{description}</p>
        </div>
        {actions && <div className="flex gap-3">{actions}</div>}
      </div>

      <div className="mt-8">
        <AccountTabs tabs={USER_ACCOUNT_TABS} />
      </div>

      <div className="mt-7">{children}</div>
    </div>
  );
}

/** Main column + narrow side column (stacks on small screens). */
export function AccountColumns({
  main,
  side,
}: {
  main: React.ReactNode;
  side?: React.ReactNode;
}) {
  return (
    <div className="grid items-start gap-7 lg:grid-cols-3">
      <div className="flex flex-col gap-7 lg:col-span-2">{main}</div>
      {side && <div className="flex flex-col gap-7">{side}</div>}
    </div>
  );
}
