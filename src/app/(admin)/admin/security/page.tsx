import type { Metadata } from "next";
import { AdminSecurityView } from "@/features/account/components/admin-security-view";
import { getAccountData, getMySessionRows } from "@/features/account/session";

export const metadata: Metadata = { title: "Security setting" };

export default async function Page() {
  const [{ profile, security }, sessions] = await Promise.all([
    getAccountData("admin"),
    getMySessionRows("admin"),
  ]);
  return <AdminSecurityView email={profile.email} password={security} sessions={sessions} />;
}
