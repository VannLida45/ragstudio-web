"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Link to the home page ("/"), used by the logo.
 * Next.js does not scroll when the link points to the page you are already
 * on, so on "/" this scrolls back to the top itself and removes any
 * "#section" from the address. On other pages it is a normal link.
 */
export function HomeLink({
  className,
  ariaLabel,
  children,
}: {
  className?: string;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  function onClick(e: React.MouseEvent<HTMLAnchorElement>) {
    // Let Cmd/Ctrl + click still open a new tab
    if (pathname !== "/" || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    window.history.replaceState(null, "", "/");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
  }

  return (
    <Link
      href="/"
      aria-label={ariaLabel}
      className={className}
      onClick={onClick}
    >
      {children}
    </Link>
  );
}
