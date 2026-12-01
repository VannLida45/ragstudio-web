import { redirect } from "next/navigation";
import { AccountTopBar } from "@/features/account/components/account-screen";
import { getSessionRole } from "@/features/account/session";
import { ADMIN_SECURITY_HREF } from "@/features/account/tabs";

// Shared by every user account tab: the "Account and security" top bar.
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  // Admins have their own page (admin sidebar → Security).
  if ((await getSessionRole()) === "admin") redirect(ADMIN_SECURITY_HREF);

  return (
    <>
      <AccountTopBar />
      {children}
    </>
  );
}
