import Image from "next/image";
import type { ReactNode } from "react";
import logoDark from "@/components/icons/ragstudio-logo-dark.png";
import logoLight from "@/components/icons/ragstudio-logo-light.png";
import { cn } from "@/lib/utils";

// Copied from the Keycloak theme (src/login/components/split-layout.tsx).

export function Logo(props: { className?: string }) {
  const classes = cn(
    "pointer-events-none h-9 w-auto select-none sm:h-10",
    props.className,
  );
  return (
    <>
      <Image
        src={logoLight}
        alt="RAGStudio"
        priority
        draggable={false}
        className={cn(classes, "dark:hidden")}
      />
      <Image
        src={logoDark}
        alt="RAGStudio"
        priority
        draggable={false}
        className={cn(classes, "hidden dark:block")}
      />
    </>
  );
}

/** Product pitch + dashboard picture shown next to the Sign in / Sign up forms. */
function BrandPanel() {
  return (
    <aside className="rounded-card from-card/60 to-auth-blob relative hidden flex-col overflow-hidden bg-linear-to-b p-8 lg:flex tall:p-10 xl:tall:p-12">
      <Logo className="self-start" />
      <p className="rounded-pill border-line bg-card text-c2 text-ink mt-6 inline-flex w-fit items-center gap-2 border px-3.5 py-1 tall:mt-8">
        <span aria-hidden className="rounded-pill bg-success size-2" />
        Free to start · no card needed
      </p>
      <h2 className="text-h3 mt-4 font-extrabold tall:mt-5 xl:tall:text-h2">
        Build a chatbot that{" "}
        <span className="text-ink-muted">cites its sources.</span>
      </h2>
      <p className="text-p3 text-ink-body mt-3 max-w-md tall:mt-4 xl:tall:text-p1">
        Upload your documents, test in the playground, and publish — every
        answer shows exactly where it came from.
      </p>
      {/* The picture fills whatever height is left and is cropped, so the
          form (not the picture) decides how tall the card is */}
      <div className="relative mt-8 -mr-8 -mb-8 min-h-40 flex-1 tall:-mr-10 tall:-mb-10 xl:tall:-mr-12 xl:tall:-mb-12">
        <Image
          src="/images/auth-preview.png"
          alt="RAGStudio dashboard with a chatbot answer citing Employee_Handbook_2026.pdf"
          width={1600}
          height={1100}
          draggable={false}
          className="pointer-events-none absolute top-0 left-0 w-[calc(100%+4rem)] max-w-none select-none"
        />
      </div>
    </aside>
  );
}

/**
 * Big card with the form on one side and the brand panel on the other.
 * Sign up has the panel on the left, Sign in on the right.
 * On small screens only the form is shown, with the logo on top.
 */
export function SplitLayout(props: {
  panelSide: "left" | "right";
  children: ReactNode;
}) {
  const { panelSide, children } = props;

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-4 tall:py-6 tall:sm:py-10">
      <div className="rounded-card-sm border-line-glass bg-glass shadow-auth sm:rounded-card grid w-full max-w-lg gap-4 border p-2 backdrop-blur-xl sm:p-3 lg:min-h-[min(calc(100dvh-2rem),60rem)] lg:max-w-5xl lg:grid-cols-2 xl:max-w-6xl tall:lg:min-h-[min(calc(100dvh-5rem),60rem)]">
        {panelSide === "left" && <BrandPanel />}
        <section className="flex min-w-0 items-center justify-center px-3 py-6 sm:px-7 lg:px-10 tall:sm:py-8 tall:lg:py-12">
          <div className="w-full max-w-md min-w-0">
            <div className="mb-6 -ml-1 lg:hidden">
              <Logo />
            </div>
            {children}
          </div>
        </section>
        {panelSide === "right" && <BrandPanel />}
      </div>
    </main>
  );
}
