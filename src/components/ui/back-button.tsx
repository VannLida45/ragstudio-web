"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

/**
 * True when the previous page in this tab is part of this app.
 * The browser's Navigation API lists only this site's pages. Older browsers
 * don't have it, so they only check that the tab has any history.
 */
function canGoBackInApp() {
  const { navigation } = window as unknown as {
    navigation?: { currentEntry: { index: number } | null };
  };
  if (navigation?.currentEntry) return navigation.currentEntry.index > 0;
  return window.history.length > 1;
}

/**
 * Goes to the previous page. With no previous page in this app (the address was
 * typed, or the link came from another site or opened a new tab), it opens
 * `fallbackHref` instead, so the user does not leave the app.
 */
export function BackButton({
  fallbackHref,
  variant,
  className,
  children,
}: {
  fallbackHref: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();

  function goBack() {
    if (canGoBackInApp()) router.back();
    else router.replace(fallbackHref);
  }

  return (
    <Button type="button" variant={variant} onClick={goBack} className={className}>
      <ArrowLeft aria-hidden />
      {children}
    </Button>
  );
}
