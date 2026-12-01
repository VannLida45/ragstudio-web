import type { Metadata } from "next";
import { GetStartedScreen } from "@/features/onboarding/components/get-started-screen";

export const metadata: Metadata = { title: "Get Started" };

export default function Page() {
  return <GetStartedScreen />;
}
