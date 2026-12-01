"use client";

import { useEffect } from "react";

/**
 * Landing page: a refresh starts at the top, not where the visitor was.
 * Browsers normally put you back at your old scroll position after a
 * refresh (history.scrollRestoration = "auto"). A link to a section
 * (/#features) still opens that section.
 * The browser setting goes back to normal when you leave the page.
 */
export function useStartAtTop() {
  useEffect(() => {
    window.history.scrollRestoration = "manual";
    if (!window.location.hash) window.scrollTo(0, 0);
    return () => {
      window.history.scrollRestoration = "auto";
    };
  }, []);
}
