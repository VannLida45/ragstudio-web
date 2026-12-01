"use client";

import { useEffect } from "react";
import { Gabarito, Geist_Mono } from "next/font/google";
import { ErrorScreen } from "@/components/ui/error-screen";
import { SERVER_ERROR_COPY } from "@/constants/errors";
import "./globals.css";

const gabarito = Gabarito({ subsets: ["latin"], variable: "--font-gabarito" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

// Shown when the root layout itself crashes. It replaces that layout, so it
// brings its own <html>, <body>, styles, fonts and theme.
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  // The theme script in layout.tsx does not run here, so set the saved theme now.
  useEffect(() => {
    let theme: string | null = null;
    try {
      theme = localStorage.getItem("theme");
    } catch {
      // Storage blocked: follow the system setting below
    }
    document.documentElement.dataset.theme =
      theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  }, []);

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${gabarito.variable} ${geistMono.variable}`}
    >
      <head>
        <title>{SERVER_ERROR_COPY.title}</title>
      </head>
      <body className="bg-page text-ink-body min-h-dvh">
        <ErrorScreen error={error} retry={retry} homeLinkOnly />
      </body>
    </html>
  );
}
