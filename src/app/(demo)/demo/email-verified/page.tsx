import type { Metadata } from "next";
import { EmailVerifiedScreen } from "@/features/auth-demo/screens/verify-email-screens";
import { param, type SearchParams } from "@/features/auth-demo/search-params";

export const metadata: Metadata = { title: "Email Verified" };

export default async function Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  return <EmailVerifiedScreen email={param(sp.email)} />;
}
