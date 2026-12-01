import type { Metadata } from "next";
import { CheckEmailScreen } from "@/features/auth-demo/screens/password-screens";
import { param, type SearchParams } from "@/features/auth-demo/search-params";

export const metadata: Metadata = { title: "Check Your Email" };

export default async function Page({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  return (
    <CheckEmailScreen
      email={param(sp.email)}
      forAdmin={param(sp.for) === "admin"}
    />
  );
}
