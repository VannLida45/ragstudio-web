import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AuthShell } from "@/features/auth-demo/components/auth-shell";
import { DemoMenu } from "@/features/auth-demo/components/demo-menu";
import { isAuthDemo, showDemoMenu } from "@/features/auth-demo/config";

// Demo auth screens (Next.js copy of the Keycloak theme screens).
// Only exist when demo mode (default, AUTH_UI not "keycloak"), see src/features/auth-demo/config.ts.

// Check AUTH_UI on every request (not once at build time), so turning the
// switch on or off only needs a restart, not a new build.
export const dynamic = "force-dynamic";
export default function DemoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isAuthDemo) notFound();

  return (
    <AuthShell>
      {children}
      {/* useSearchParams in the menu needs a Suspense boundary */}
      {showDemoMenu && (
        <Suspense>
          <DemoMenu />
        </Suspense>
      )}
    </AuthShell>
  );
}
