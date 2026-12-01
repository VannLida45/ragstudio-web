import type { Metadata } from "next";
import { PageExpiredScreen } from "@/features/auth-demo/screens/other-screens";

export const metadata: Metadata = { title: "Page Expired" };

export default function Page() {
  return <PageExpiredScreen />;
}
