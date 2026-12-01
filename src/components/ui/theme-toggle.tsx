"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

const icon = {
  width: 14,
  height: 14,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const SunPath = (
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </>
);

const MoonPath = <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />;

/** Reads the theme set before paint by the script in app/layout.tsx. */
function useTheme() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    setTheme(
      document.documentElement.dataset.theme === "dark" ? "dark" : "light",
    );
  }, []);

  function choose(next: Theme) {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* private mode: still changes for this visit */
    }
  }

  return { theme, choose };
}

/** Light / dark switch with both options visible. */
export function ThemeToggle() {
  const { theme, choose } = useTheme();

  const button = (value: Theme, label: string, svg: React.ReactNode) => (
    <button
      type="button"
      aria-label={label}
      aria-pressed={theme === value}
      onClick={() => choose(value)}
      className={`rounded-pill flex size-7 items-center justify-center transition-colors ${
        theme === value
          ? "bg-card text-ink shadow-subtle"
          : "text-ink-muted hover:text-ink"
      }`}
    >
      {svg}
    </button>
  );

  return (
    <div className="rounded-pill bg-muted flex items-center gap-0.5 p-0.5">
      {button(
        "light",
        "Light mode",
        <svg {...icon} aria-hidden>
          {SunPath}
        </svg>,
      )}
      {button(
        "dark",
        "Dark mode",
        <svg {...icon} aria-hidden>
          {MoonPath}
        </svg>,
      )}
    </div>
  );
}

/** One round button that flips the theme. For tight places like the widget. */
export function ThemeToggleButton({ className = "" }: { className?: string }) {
  const { theme, choose } = useTheme();
  const next = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      aria-label={next === "dark" ? "Switch to dark mode" : "Switch to light mode"}
      onClick={() => choose(next)}
      className={`rounded-pill bg-muted text-ink-secondary hover:text-ink flex size-8 items-center justify-center transition-colors ${className}`}
    >
      <svg {...icon} aria-hidden>
        {theme === "dark" ? SunPath : MoonPath}
      </svg>
    </button>
  );
}

/**
 * The same button, for a panel with its own theme (the widget preview on the
 * Channels screen): it switches that panel only, never the whole app.
 */
export function LocalThemeToggleButton({
  theme,
  onToggle,
  className = "",
}: {
  theme: "light" | "dark";
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      onClick={onToggle}
      className={`rounded-pill bg-muted text-ink-secondary hover:text-ink flex size-8 items-center justify-center transition-colors ${className}`}
    >
      <svg {...icon} aria-hidden>
        {theme === "dark" ? SunPath : MoonPath}
      </svg>
    </button>
  );
}
