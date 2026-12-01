import { cookies } from "next/headers";
import { getSignedInUser } from "@/auth";
import { UserSidebar } from "@/components/layout/user-sidebar";
import { LocaleSync } from "@/features/account/components/locale-sync";
import { getMySidebarAccount } from "@/features/account/session";
import { getSavedUiLanguage } from "@/features/account/ui-language";
import { I18nProvider } from "@/i18n/client";
import { getLocale, getMessages } from "@/i18n/server";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

// Layout for owner pages: user sidebar + content.
export default async function UserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The sidebar saves open/collapsed in this cookie, so it stays the same after a reload.
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false";
  const [user, account, savedLanguage, locale, messages] = await Promise.all([
    getSignedInUser(),
    getMySidebarAccount(),
    getSavedUiLanguage(),
    getLocale(),
    getMessages(),
  ]);

  return (
    // Gives client components the same language and text as the server.
    <I18nProvider locale={locale} messages={messages}>
      <SidebarProvider defaultOpen={defaultOpen}>
        <LocaleSync saved={savedLanguage} />
        {/* The name saved on the Profile tab, and the photo uploaded to
          RAGStudio (never the Google or GitHub one). */}
        <UserSidebar
          user={
            user &&
            (account === undefined
              ? user
              : {
                  ...user,
                  name: account.name || user.name,
                  image: account.photoUrl,
                })
          }
        />
        {/* Every owner page is translated. `lang` picks the Khmer or Korean font. */}
        <SidebarInset lang={locale} className="bg-page @container min-w-0 p-8">
          {/* Phones only: the sidebar is hidden there and opens as a sheet. */}
          <SidebarTrigger className="mb-4 md:hidden" />
          {children}
        </SidebarInset>
      </SidebarProvider>
    </I18nProvider>
  );
}
