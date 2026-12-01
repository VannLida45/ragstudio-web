"use client";

import { useSyncExternalStore } from "react";
import { isOriginAllowed } from "@/features/channels/domains";

const noChange = () => () => {};

/**
 * Origin of the page the widget iframe sits on, or null when it cannot be told.
 * "" when the widget is not in an iframe, or is in one on this app (the owner's preview).
 */
function embedderOrigin() {
  if (window.self === window.top) return "";
  const parent = window.location.ancestorOrigins?.[0] ?? referrerOrigin();
  if (!parent) return null;
  return parent === window.location.origin ? "" : parent;
}

function referrerOrigin() {
  try {
    return document.referrer ? new URL(document.referrer).origin : null;
  } catch {
    return null;
  }
}

/**
 * DEMO CHECK ONLY, NOT SECURITY: hides the chat when the widget is embedded on a page
 * that is not in the widget's allowed domains. The real block is the per-widget
 * Content-Security-Policy frame-ancestors header in src/proxy.ts (api mode).
 * When the browser gives no parent origin (no ancestorOrigins, empty referrer), the chat is shown.
 */
export function WidgetDomainGate({
  domains,
  fallback,
  children,
}: {
  domains: string[];
  fallback: React.ReactNode;
  children: React.ReactNode;
}) {
  // undefined on the server, so nothing shows before the browser has checked.
  const origin = useSyncExternalStore(noChange, embedderOrigin, () => undefined);

  if (origin === undefined) return null;
  if (origin === "" || origin === null || isOriginAllowed(origin, domains)) return children;
  return fallback;
}
