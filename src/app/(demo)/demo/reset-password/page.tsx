import type { Metadata } from "next";
import { ResetPasswordScreen } from "@/features/auth-demo/screens/password-screens";
import { param, type SearchParams } from "@/features/auth-demo/search-params";

export const metadata: Metadata = { title: "Reset Password" };

export default async function Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  return (
    <ResetPasswordScreen
      email={param(sp.email)}
      forAdmin={param(sp.for) === "admin"}
    />
  );
}
