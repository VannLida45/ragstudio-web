import { cookies } from "next/headers";
import { AdminSidebar } from "@/components/layout/admin-sidebar";
import { TimeZoneCookie } from "@/components/layout/time-zone-cookie";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { LocaleSync } from "@/features/account/components/locale-sync";
import { getSidebarUser } from "@/features/account/session";
import { getSavedUiLanguage } from "@/features/account/ui-language";
import { I18nProvider } from "@/i18n/client";
import { getLocale, getMessages } from "@/i18n/server";
import { isAuthDemo } from "@/features/auth-demo/config";
import { getSidebarCounts } from "@/features/platform-overview/sidebar-counts";

// Layout for admin pages: admin sidebar + content.
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The sidebar saves open/collapsed in this cookie, so it stays the same after a reload.
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false";
  const [user, savedLanguage, locale, messages] = await Promise.all([
    getSidebarUser(),
    getSavedUiLanguage(),
    getLocale(),
    getMessages(),
  ]);
  // Without a real sign-in (demo mode), the sidebar keeps its mock counts.
  const counts = user && !isAuthDemo ? await getSidebarCounts() : {};

  return (
    // The admin pages are English, but the sidebar is translated.
    <I18nProvider locale={locale} messages={messages}>
      <SidebarProvider suppressHydrationWarning defaultOpen={defaultOpen}>
        <LocaleSync saved={savedLanguage} />
        {/* Tells the server the admin's time zone, so analytics count the admin's days. */}
        <TimeZoneCookie />
        <AdminSidebar user={user} {...counts} />
        <SidebarInset className="bg-page @container min-w-0 p-8">
          {/* Phones only: the sidebar is hidden there and opens as a sheet. */}
          <SidebarTrigger className="mb-4 md:hidden" />
          {children}
        </SidebarInset>
      </SidebarProvider>
    </I18nProvider>
  );
}
