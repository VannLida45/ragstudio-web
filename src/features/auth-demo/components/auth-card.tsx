import type { ReactNode } from "react";

// Copied from the Keycloak theme (src/login/components/auth-card.tsx).

/**
 * Centered see-through card used by every single-column page.
 * Height hugs the content; width follows the screen within a min and max.
 */
export function AuthCard(props: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-6 tall:sm:py-10">
      <div className="rounded-card-sm border-line-glass bg-glass shadow-auth sm:rounded-card w-full max-w-[clamp(32rem,45vw,42rem)] border px-5 py-8 text-center backdrop-blur-xl sm:p-12">
        {props.children}
      </div>
    </main>
  );
}
