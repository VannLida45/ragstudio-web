"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartPie, FlaskConical, MessagesSquare, Share2 } from "lucide-react";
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
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { UserAccountMenu } from "./user-account-menu";

export type UserSidebarTab = "analytics" | "chatbots" | "playground" | "channels";

const tabs = [
  { key: "analytics", href: "/dashboard", icon: ChartPie },
  { key: "chatbots", href: "/chatbots", icon: MessagesSquare },
  { key: "playground", href: "/playground", icon: FlaskConical },
  { key: "channels", href: "/channels", icon: Share2 },
] as const;

// MOCK: replace with the signed-in user once auth (Keycloak) is ready.
const mockUser = { name: "Chann Sreypich", email: "channsreypich@gmail.com" };

type UserSidebarProps = {
  user?: { name: string; email: string; image?: string | null };
};

/** Picks the selected tab from the page address. No tab on other pages (e.g. Account). */
function tabFromPath(pathname: string): UserSidebarTab | undefined {
  if (pathname.startsWith("/dashboard")) return "analytics";
  if (pathname.endsWith("/playground")) return "playground";
  if (pathname.startsWith("/channels") || pathname.endsWith("/channels")) return "channels";
  if (pathname.startsWith("/chatbots")) return "chatbots";
  return undefined;
}

/**
 * Left sidebar for owner pages: logo, main tabs, and the signed-in user.
 * Built on the shadcn/ui Sidebar. Needs the SidebarProvider in (user)/layout.tsx.
 */
export function UserSidebar({ user = mockUser }: UserSidebarProps) {
  const t = useTranslations("layout");
  const locale = useLocale();
  const active = tabFromPath(usePathname());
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
            aria-label={t("sidebar.expand")}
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
              href="/dashboard"
              aria-label={t("sidebar.home")}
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
            {t("nav.main")}
          </SidebarGroupLabel>
          <SidebarMenu className="gap-1">
            {tabs.map(({ key, href, icon: Icon }) => {
              const label = t(`nav.${key}`);
              return (
              <SidebarMenuItem key={key}>
                <SidebarMenuButton
                  asChild
                  size="lg"
                  isActive={key === active}
                  tooltip={label}
                  className="rounded-small text-p2 data-[active=true]:bg-inverse data-[active=true]:text-on-inverse data-[active=true]:hover:bg-inverse data-[active=true]:hover:text-on-inverse gap-3 px-4 data-[active=true]:font-bold group-data-[collapsible=icon]:size-12! group-data-[collapsible=icon]:justify-center [&>svg]:size-5"
                >
                  <Link
                    href={href}
                    aria-current={key === active ? "page" : undefined}
                  >
                    <Icon aria-hidden />
                    <span className="group-data-[collapsible=icon]:hidden">
                      {label}
                    </span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-line mx-4 border-t px-0 py-5">
        <UserAccountMenu user={user} />
      </SidebarFooter>
    </Sidebar>
  );
}
