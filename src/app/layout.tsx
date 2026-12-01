import type { Metadata } from "next";
import { Gabarito, Geist_Mono, Kantumruy_Pro, Noto_Sans_KR } from "next/font/google";
import "./globals.css";

// UI font
const gabarito = Gabarito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-gabarito",
});

// Mono: eyebrows, chunk ids, code snippets
const geistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-geist-mono",
});

// Khmer. A variable font, so every weight from 100 to 700 works.
const kantumruyPro = Kantumruy_Pro({
  subsets: ["khmer"],
  variable: "--font-kantumruy-pro",
});

// Korean. Google has no "korean" subset to preload, so the browser loads
// only the parts it needs, when Korean text is on the page.
const notoSansKr = Noto_Sans_KR({
  preload: false,
  variable: "--font-noto-kr",
});

export const metadata: Metadata = {
  title: { default: "RAGStudio", template: "%s · RAGStudio" },
  description:
    "Build chatbots that answer only from your own documents, with source citations.",
};

// Sets the saved theme before the page paints (no light/dark flash).
const themeScript = `try{var t=localStorage.getItem("theme");if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Only the owner and admin areas are translated, so the page stays "en".
  // Their layouts set their own `lang` and give the text (see src/i18n/).
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${gabarito.variable} ${geistMono.variable} ${kantumruyPro.variable} ${notoSansKr.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body suppressHydrationWarning className="bg-page text-ink-body min-h-dvh">
        {children}
      </body>
    </html>
  );
}
