import type { Metadata } from "next";
import { SignUpScreen } from "@/features/auth-demo/screens/sign-up-screen";

export const metadata: Metadata = { title: "Sign Up" };

export default function Page() {
  return <SignUpScreen />;
}
