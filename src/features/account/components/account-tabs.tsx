"use client";

import { usePathname, useRouter } from "next/navigation";
import { RouterProvider, Tabs } from "@heroui/react";
import { useTranslations } from "@/i18n/client";

/** `key` is the tab's name in the "account.tabs" messages. */
export type AccountTab = {
  key: "profile" | "security" | "sessions" | "linkedAccounts" | "deleteAccount";
  href: string;
};

/** Tab bar under the page title (HeroUI Tabs). Each tab is its own page. */
export function AccountTabs({ tabs }: { tabs: AccountTab[] }) {
  const t = useTranslations("account");
  const pathname = usePathname();
  const router = useRouter();
  const active = tabs.find((tab) => tab.href === pathname)?.href;

  return (
    // Lets the tab links use Next.js navigation (no full page reload).
    <RouterProvider navigate={router.push}>
      <Tabs variant="secondary" selectedKey={active}>
        <Tabs.ListContainer className="border-line">
          <Tabs.List aria-label={t("tabsLabel")} className="gap-8">
            {tabs.map((tab) => (
              <Tabs.Tab
                key={tab.href}
                id={tab.href}
                href={tab.href}
                // Underline is a border on the selected tab. Not Tabs.Indicator: its slide
                // animation can get stuck in the wrong place when the page shifts on load.
                className="text-p2 text-ink-secondary hover:text-ink data-[selected=true]:text-ink data-[selected=true]:border-line-strong h-auto w-auto border-b-2 border-transparent px-0 pt-1 pb-3 hover:opacity-100 data-[selected=true]:font-bold"
              >
                {t(`tabs.${tab.key}`)}
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>
    </RouterProvider>
  );
}
