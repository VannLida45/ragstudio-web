import Link from "next/link";
import type { ReactNode } from "react";

// Copied from the Keycloak theme (src/login/components/footer-link.tsx).

/** "Already have an account? Sign in" line under a form. */
export function FooterLink(props: {
  text: string;
  href: string;
  children: ReactNode;
}) {
  // mailto: and other non-page links use a plain <a>
  const isPage = props.href.startsWith("/");
  const className = "text-ink font-medium hover:underline";
  return (
    <p className="text-p3 text-ink-muted mt-6 text-center">
      {props.text}{" "}
      {isPage ? (
        <Link href={props.href} className={className}>
          {props.children}
        </Link>
      ) : (
        <a href={props.href} className={className}>
          {props.children}
        </a>
      )}
    </p>
  );
}
