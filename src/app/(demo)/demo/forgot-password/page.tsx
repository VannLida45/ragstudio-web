import type { Metadata } from "next";
import { ForgotPasswordScreen } from "@/features/auth-demo/screens/password-screens";
import { param, type SearchParams } from "@/features/auth-demo/search-params";

export const metadata: Metadata = { title: "Forgot Password" };

export default async function Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  return <ForgotPasswordScreen forAdmin={param(sp.for) === "admin"} />;
}
