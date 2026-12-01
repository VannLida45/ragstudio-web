"use client";

import Image from "next/image";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "@/i18n/client";
import iconDark from "@/components/icons/ragstudio-icon-dark.png";
import iconLight from "@/components/icons/ragstudio-icon-light.png";
import logoDark from "@/components/icons/ragstudio-logo-dark.png";
import logoLight from "@/components/icons/ragstudio-logo-light.png";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";

export type SidebarNavItem = {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  /** Small count on the right (e.g. open reports). Hidden when collapsed. */
  badge?: number;
};

type AppSidebarProps = {
  /** Where the logo links to. */
  homeHref: string;
  /** Small label above the tabs ("Main", "Platform"). */
  groupLabel: string;
  items: SidebarNavItem[];
  /** Tabs pinned to the bottom, above the account box (e.g. Security). */
  bottomItems?: SidebarNavItem[];
  /** Key of the selected tab, if any. */
  activeKey?: string;
  /** Bottom box with the signed-in person. */
  footer: React.ReactNode;
};

/**
 * Sidebar shell: logo, collapse button, tabs, and a footer slot.
 * Used by AdminSidebar, which passes its own tabs and account box.
 * Built on the shadcn/ui Sidebar. Needs a SidebarProvider in the layout.
 */
export function AppSidebar({
  homeHref,
  groupLabel,
  items,
  bottomItems = [],
  activeKey,
  footer,
}: AppSidebarProps) {
  const t = useTranslations("layout.sidebar");
  const locale = useLocale();
  const { state, isMobile, toggleSidebar } = useSidebar();
  // On phones the sidebar opens as a full-width sheet, so it is never "collapsed" there.
  const collapsed = state === "collapsed" && !isMobile;

  return (
    // Translated, so it sets its own `lang` (the rest of the page is "en").
    <Sidebar collapsible="icon" className="border-line" lang={locale}>
      <SidebarHeader
        className={`flex-row items-center gap-2 pt-7 pb-8 ${
          collapsed ? "flex-col px-3" : "px-6"
        }`}
      >
        {collapsed ? (
          // Collapsed: clicking the logo icon opens the sidebar.
          <button
            type="button"
            aria-label={t("expand")}
            onClick={toggleSidebar}
            className="rounded-small flex items-center"
          >
            <Image
              src={iconLight}
              alt=""
              priority
              className="size-9 dark:hidden"
            />
            <Image
              src={iconDark}
              alt=""
              priority
              className="hidden size-9 dark:block"
            />
          </button>
        ) : (
          <>
            <Link
              href={homeHref}
              aria-label={t("home")}
              className="flex items-center"
            >
              <Image
                src={logoLight}
                alt=""
                priority
                className="h-9 w-auto dark:hidden"
              />
              <Image
                src={logoDark}
                alt=""
                priority
                className="hidden h-9 w-auto dark:block"
              />
            </Link>
            <SidebarTrigger className="text-ink-muted rounded-tag ml-auto size-8 [&_svg:not([class*='size-'])]:size-5" />
          </>
        )}
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="px-4 py-0">
          {/* Hidden when collapsed. shadcn's own hide (-mt-8) does not fit our label size and would clip the first tab. */}
          <SidebarGroupLabel className="text-eyebrow text-ink-secondary mb-3 h-auto px-3 font-mono uppercase group-data-[collapsible=icon]:hidden">
            {groupLabel}
          </SidebarGroupLabel>
          <NavMenu items={items} activeKey={activeKey} />
        </SidebarGroup>

        {bottomItems.length > 0 && (
          <SidebarGroup className="mt-auto px-4 pt-0 pb-4">
            <NavMenu items={bottomItems} activeKey={activeKey} />
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="border-line mx-4 border-t px-0 py-5">
        {footer}
      </SidebarFooter>
    </Sidebar>
  );
}

function NavMenu({
  items,
  activeKey,
}: {
  items: SidebarNavItem[];
  activeKey?: string;
}) {
  return (
    <SidebarMenu className="gap-1">
      {items.map(({ key, label, href, icon: Icon, badge }) => (
        <SidebarMenuItem key={key}>
          <SidebarMenuButton
            asChild
            size="lg"
            isActive={key === activeKey}
            tooltip={label}
            className="rounded-small text-p2 data-[active=true]:bg-inverse data-[active=true]:text-on-inverse data-[active=true]:hover:bg-inverse data-[active=true]:hover:text-on-inverse gap-3 px-4 data-[active=true]:font-bold group-data-[collapsible=icon]:size-12! group-data-[collapsible=icon]:justify-center [&>svg]:size-5"
          >
            <Link
              href={href}
              aria-current={key === activeKey ? "page" : undefined}
            >
              <Icon aria-hidden />
              <span className="group-data-[collapsible=icon]:hidden">
                {label}
              </span>
            </Link>
          </SidebarMenuButton>
          {badge !== undefined && (
            <SidebarMenuBadge className="bg-muted text-ink-body rounded-tag text-c2 peer-data-[active=true]/menu-button:text-ink-body top-1/2 right-4 h-6 min-w-6 -translate-y-1/2 px-1.5 peer-data-[size=lg]/menu-button:top-1/2">
              {badge}
            </SidebarMenuBadge>
          )}
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}
