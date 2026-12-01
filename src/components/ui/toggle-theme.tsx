"use client";

// From Lightswind UI (MIT, see lightswind.LICENSE in this folder), changed to
// use our data-theme switch and to play the circle backwards for light mode.

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

/** Set on <html> only while the theme changes. Styles are in globals.css. */
const SWITCHING_ATTR = "data-theme-switching";

interface ToggleThemeProps
  extends Omit<React.ComponentPropsWithoutRef<"button">, "onClick"> {
  /** Length of the circle animation in milliseconds */
  duration?: number;
}

/**
 * Sun / moon button. Going to dark, a dark circle grows from the button until
 * it fills the screen. Going to light, that circle shrinks back into the
 * button. With "reduce motion" on, the theme changes with no animation.
 */
export function ToggleTheme({
  className,
  duration = 500,
  ...props
}: ToggleThemeProps) {
  const [isDark, setIsDark] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const update = () => setIsDark(root.dataset.theme === "dark");
    update();

    const observer = new MutationObserver(update);
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  const toggleTheme = useCallback(() => {
    const button = buttonRef.current;
    if (!button) return;

    const root = document.documentElement;
    const next = isDark ? "light" : "dark";
    const apply = () => {
      setIsDark(next === "dark");
      root.dataset.theme = next;
      try {
        localStorage.setItem("theme", next);
      } catch {
        /* private mode: still changes for this visit */
      }
    };

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion || !document.startViewTransition) {
      apply();
      return;
    }

    // Circle center = the button, radius = far enough to cover the screen.
    // The keyframes in globals.css read these values.
    const { top, left, width, height } = button.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    root.style.setProperty("--theme-circle-x", `${x}px`);
    root.style.setProperty("--theme-circle-y", `${y}px`);
    root.style.setProperty("--theme-circle-r", `${radius}px`);
    root.style.setProperty("--theme-circle-duration", `${duration}ms`);
    // The dark page is always the circle: it grows when going to dark and
    // shrinks back into the button when going to light.
    root.setAttribute(SWITCHING_ATTR, next === "dark" ? "grow" : "shrink");

    const transition = document.startViewTransition(() => flushSync(apply));
    const clear = () => root.removeAttribute(SWITCHING_ATTR);
    transition.finished.then(clear, clear);
  }, [isDark, duration]);

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggleTheme}
      className={cn(
        "rounded-pill bg-muted text-ink-secondary hover:text-ink flex size-8 cursor-pointer items-center justify-center transition-colors",
        className,
      )}
      {...props}
    >
      {isDark ? (
        <Sun aria-hidden className="size-4" />
      ) : (
        <Moon aria-hidden className="size-4" />
      )}
    </button>
  );
}
