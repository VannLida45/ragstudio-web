import type { Metadata } from "next";
import { VerifyEmailScreen } from "@/features/auth-demo/screens/verify-email-screens";
import { param, type SearchParams } from "@/features/auth-demo/search-params";

export const metadata: Metadata = { title: "Verify Email" };

export default async function Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  return (
    <VerifyEmailScreen
      email={param(sp.email)}
      resent={param(sp.resent) === "1"}
    />
  );
}
