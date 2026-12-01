import type { Metadata } from "next";
import { MfaCodeScreen } from "@/features/auth-demo/screens/mfa-screens";
import { param, type SearchParams } from "@/features/auth-demo/search-params";

export const metadata: Metadata = { title: "Enter Verification Code" };

export default async function Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  return <MfaCodeScreen email={param(sp.email)} next={param(sp.next)} />;
}
