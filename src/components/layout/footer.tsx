import Link from "next/link";
import { SIGN_IN_URL, SIGN_UP_URL } from "@/constants/auth";

const columns = [
  {
    title: "Product",
    links: [
      { label: "How it works", href: "/#how-it-works" },
      { label: "Features", href: "/#features" },
      { label: "Channels", href: "/#channels" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", href: SIGN_IN_URL },
      { label: "Sign up", href: SIGN_UP_URL },
      { label: "Docs", href: "#" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of Service", href: "#" },
      { label: "Privacy Policy", href: "#" },
      { label: "Compliance", href: "#" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-line bg-card border-t py-10 sm:py-14">
      <div className="max-w-content mx-auto grid grid-cols-4 gap-x-4 gap-y-6 px-4 sm:gap-10 sm:px-6">
        <div>
          <p className="text-s2 text-ink">RAG Studio</p>
          <p className="text-c1 text-ink-muted mt-2">
            © 2026 Sovereign Document Ingestion
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <p className="text-c3 text-ink font-mono uppercase">{col.title}</p>
            <ul className="mt-3 space-y-2">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link
                    href={l.href}
                    className="text-c1 text-ink-secondary hover:text-ink transition-colors"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </footer>
  );
}
