import type { Metadata } from "next";
import { VerifyingEmailScreen } from "@/features/auth-demo/screens/verify-email-screens";
import { param, type SearchParams } from "@/features/auth-demo/search-params";

export const metadata: Metadata = { title: "Verifying Email" };

export default async function Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  return <VerifyingEmailScreen email={param(sp.email)} />;
}
