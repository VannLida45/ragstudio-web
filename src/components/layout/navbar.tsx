"use client";

import { useState } from "react";
import Image from "next/image";
import { HomeLink } from "@/components/layout/home-link";
import logoDark from "@/components/icons/ragstudio-logo-dark.png";
import logoLight from "@/components/icons/ragstudio-logo-light.png";
import { ToggleTheme } from "@/components/ui/toggle-theme";
import { SIGN_IN_URL, SIGN_UP_URL } from "@/constants/auth";
import { Menu, X } from "lucide-react";

const links = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "Settings", href: "/#settings" },
  { label: "Features", href: "/#features" },
  { label: "Channels", href: "/#channels" },
  { label: "Solutions", href: "/#solutions" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="border-line bg-page/80 sticky top-0 z-50 border-b backdrop-blur-md">
      <div className="max-w-content mx-auto flex h-16 items-center gap-8 px-6">
        <HomeLink className="flex items-center" ariaLabel="RAG Studio home">
          <Image
            src={logoLight}
            alt="RAG Studio"
            priority
            className="h-10 w-auto dark:hidden"
          />
          <Image
            src={logoDark}
            alt="RAG Studio"
            priority
            className="hidden h-10 w-auto dark:block"
          />
        </HomeLink>

        <nav className="hidden items-center gap-6 md:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-c3 text-ink-secondary hover:text-ink tracking-wider uppercase transition-colors"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <ToggleTheme />
          <a
            href="#"
            className="text-c3 text-ink-secondary hover:text-ink hidden tracking-wider uppercase sm:block"
          >
            Docs
          </a>
          <a
            href={SIGN_IN_URL}
            className="rounded-pill border-line bg-card text-c2 text-ink hover:bg-subtle hidden border px-4 py-2 transition-colors sm:block"
          >
            Sign in
          </a>
          <a
            href={SIGN_UP_URL}
            className="rounded-pill bg-inverse text-c2 text-on-inverse hidden px-4 py-2 transition-opacity hover:opacity-85 sm:block"
          >
            Sign up
          </a>
          {/* Mobile hamburger */}
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
            className="rounded-small bg-muted text-ink flex size-9 items-center justify-center md:hidden"
          >
            {open ? (
              <X aria-hidden className="size-5" />
            ) : (
              <Menu aria-hidden className="size-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu panel */}
      {open && (
        <nav className="border-line bg-page/95 border-t backdrop-blur-md md:hidden">
          <div className="max-w-content mx-auto flex flex-col gap-1 px-6 py-4">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="text-p3 text-ink-secondary hover:text-ink hover:bg-subtle rounded-small px-3 py-2.5 transition-colors"
              >
                {l.label}
              </a>
            ))}
            <a
              href="#"
              onClick={() => setOpen(false)}
              className="text-p3 text-ink-secondary hover:text-ink hover:bg-subtle rounded-small px-3 py-2.5 transition-colors"
            >
              Docs
            </a>
            <div className="border-line mt-2 flex items-center gap-3 border-t pt-3">
              <a
                href={SIGN_IN_URL}
                className="rounded-pill border-line bg-card text-c2 text-ink hover:bg-subtle flex-1 border px-4 py-2.5 text-center transition-colors"
              >
                Sign in
              </a>
              <a
                href={SIGN_UP_URL}
                className="rounded-pill bg-inverse text-c2 text-on-inverse flex-1 px-4 py-2.5 text-center transition-opacity hover:opacity-85"
              >
                Sign up
              </a>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
