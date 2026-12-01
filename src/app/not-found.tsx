import type { Metadata } from "next";
import { NotFoundIllustration } from "@/components/icons/not-found-illustration";
import { BackButton } from "@/components/ui/back-button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="bg-page flex min-h-dvh flex-col items-center justify-center px-4 py-10 text-center">
      <NotFoundIllustration className="w-full max-w-xl" />
      <h1 className="text-h3 text-ink mt-6">Oops!</h1>
      <p className="text-p1 text-ink-body mt-3 max-w-md">
        <span className="sr-only">Error 404. </span>
        We searched every document, but this page isn’t in our knowledge base.
        Let’s get you back on track.
      </p>
      <BackButton
        fallbackHref="/"
        className="rounded-input text-btn-md mt-8 h-12 px-6"
      >
        Go back
      </BackButton>
    </main>
  );
}
