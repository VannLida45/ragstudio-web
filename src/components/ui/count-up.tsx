"use client";

import { useEffect, useRef, useState } from "react";

/** True when the visitor asked their system for less motion. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = () => setReduced(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

const DURATION_MS = 700;

/**
 * A KPI number that counts up from 0 when it first appears. Takes the text as
 * the card already formats it ("1,234", "12", "1,2 K"…): only a plain whole
 * number (digits with , . or space separators) counts up, keeping the same
 * separators; anything else ("1.2K", "—", "4.5 GB") is shown as it is.
 */
export function CountUp({ value }: { value: React.ReactNode }) {
  const text =
    typeof value === "string" || typeof value === "number"
      ? String(value)
      : null;
  const match = text?.match(/^(\d{1,3}(?:([,.   ])\d{3})*|\d+)$/);
  const target = match ? Number(text!.replace(/[^\d]/g, "")) : null;
  const separator = match?.[2] ?? "";
  const reduced = useReducedMotion();
  const [shown, setShown] = useState<number | null>(target === null ? null : 0);
  const from = useRef(0);

  useEffect(() => {
    if (target === null) return;
    if (reduced) {
      setShown(target);
      return;
    }
    const start = performance.now();
    const begin = from.current;
    let frame = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / DURATION_MS);
      const eased = 1 - Math.pow(1 - progress, 3);
      setShown(Math.round(begin + (target - begin) * eased));
      if (progress < 1) frame = requestAnimationFrame(step);
      else from.current = target;
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, reduced]);

  if (target === null || shown === null) return <>{value}</>;
  const digits = String(shown);
  const grouped = separator
    ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, separator)
    : digits;
  return <>{grouped}</>;
}
