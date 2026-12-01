"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import {
  VOICE_LANGUAGES,
  type VoiceLanguage,
} from "@/features/guest-chat/use-voice-input";
import { cn } from "@/lib/utils";

/** Each language in its own script, so a speaker finds theirs at a glance. */
const NATIVE_NAME: Record<VoiceLanguage, string> = {
  "en-US": "English",
  "km-KH": "ខ្មែរ",
  "ko-KR": "한국어",
};

/**
 * The language the microphone listens for, beside the mic button: a pill with
 * a globe and the language's own name, opening a small menu above it. Shared
 * by the Playground, the public link and the widget.
 */
export function VoiceLanguagePicker({
  value,
  onChange,
  compact = false,
}: {
  value: VoiceLanguage;
  onChange: (code: VoiceLanguage) => void;
  /** The widget's smaller size. */
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const current =
    VOICE_LANGUAGES.find((l) => l.code === value) ?? VOICE_LANGUAGES[0];

  useEffect(() => {
    if (!open) return;
    function onDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative shrink-0 self-center">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Voice language: ${current.name}. Change`}
        title={`Voice input language: ${current.name}`}
        onClick={() => setOpen(!open)}
        className={cn(
          "rounded-pill border-line bg-card text-ink hover:border-accent flex items-center gap-1.5 border font-medium transition-colors",
          compact ? "text-c3 h-7 px-2" : "text-c2 h-8 px-2.5",
          open && "border-accent",
        )}
      >
        <Globe aria-hidden className={compact ? "size-3.5" : "size-4"} />
        <span>{compact ? current.short : NATIVE_NAME[current.code]}</span>
        <ChevronDown
          aria-hidden
          className={cn(
            "text-ink-muted size-3.5 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Voice input language"
          className="motion-pop-in bg-card border-line shadow-elevated rounded-small absolute right-0 bottom-full z-30 mb-2 w-44 border p-1"
        >
          <li className="text-c3 text-ink-muted px-2.5 pt-1.5 pb-1 font-mono uppercase">
            Speak in
          </li>
          {VOICE_LANGUAGES.map((language) => (
            <li key={language.code} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={language.code === value}
                onClick={() => {
                  onChange(language.code);
                  setOpen(false);
                }}
                className={cn(
                  "rounded-tag text-p4 flex w-full items-center gap-2 px-2.5 py-2 text-left transition-colors",
                  language.code === value
                    ? "bg-accent-tint text-ink font-medium"
                    : "text-ink-body hover:bg-subtle",
                )}
              >
                <span className="flex-1">{NATIVE_NAME[language.code]}</span>
                <span className="text-c3 text-ink-muted font-mono">
                  {language.short}
                </span>
                {language.code === value && (
                  <Check aria-hidden className="text-accent size-4" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
