"use client";

import { useCallback, useState } from "react";
import { ArrowUp, Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "@/i18n/client";
import {
  ChatTextarea,
  isTooLong,
  MessageCounter,
} from "@/components/chat/chat-textarea";
import { StopButton } from "@/components/chat/stop-button";
import { VoiceLanguagePicker } from "@/components/chat/voice-language-picker";
import {
  useVoiceInput,
  useVoiceLanguage,
  VOICE_MAX_SECONDS,
} from "@/features/guest-chat/use-voice-input";

type ChatComposerProps = {
  onSend: (text: string) => void;
  disabled?: boolean;
  /** Blocks sending but keeps the text box usable (e.g. while answering). */
  busy?: boolean;
  /** Set while answering: Send turns into Stop. */
  onStop?: () => void;
  /** Left out: the usual "Ask a question..." in the user's language. */
  placeholder?: string;
  /** The bar under the text, left of Send (the chatbot picker). */
  toolbar?: React.ReactNode;
};

/**
 * The Playground question box: the text on top, and under it the chatbot
 * picker on the left and Send (Stop while answering) on the right.
 */
export function ChatComposer({
  onSend,
  disabled = false,
  busy = false,
  onStop,
  placeholder,
  toolbar,
}: ChatComposerProps) {
  const t = useTranslations("playground.composer");
  const [text, setText] = useState("");
  // Speech to text, the same as on the public link and the widget.
  const [voiceLanguage, setVoiceLanguage] = useVoiceLanguage();
  const addSpoken = useCallback((spoken: string) => {
    setText((current) => (current ? `${current} ${spoken}` : spoken));
  }, []);
  const voice = useVoiceInput(addSpoken, voiceLanguage);
  const voiceProblem =
    voice.state === "denied"
      ? t("voice.denied")
      : voice.state === "unsupported"
        ? t("voice.unsupported")
        : voice.state === "unavailable"
          ? t("voice.unavailable")
          : voice.state === "noSpeech"
            ? t("voice.noSpeech")
            : null;
  const canSend =
    !disabled && !busy && text.trim().length > 0 && !isTooLong(text);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSend) return;
    onSend(text);
    setText("");
  }

  return (
    <div className="relative">
      <MessageCounter length={text.length} />
      <form
        onSubmit={submit}
        className="rounded-card-sm border-line bg-card shadow-subtle focus-within:border-accent flex flex-col gap-2 border px-4 pt-3 pb-2.5 transition-colors"
      >
        <label htmlFor="playground-question" className="sr-only">
          {t("label")}
        </label>
        <ChatTextarea
          id="playground-question"
          // While speaking, the words show live after what was typed.
          value={
            voice.recording && voice.live
              ? text
                ? `${text} ${voice.live}`
                : voice.live
              : text
          }
          onValueChange={setText}
          readOnly={voice.recording}
          disabled={disabled}
          placeholder={placeholder ?? t("placeholder")}
          autoComplete="off"
          className="text-p2 text-ink my-1 flex-none px-1 py-0 leading-6 font-normal"
        />
        <div className="flex items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {toolbar}
          </div>
          {voice.recording ? (
            <span
              className="text-c1 text-ink-secondary flex items-center gap-2 font-mono"
              aria-live="polite"
            >
              <span
                aria-hidden
                className="bg-danger rounded-pill size-2 animate-pulse"
              />
              {t("voice.listening")} {Math.floor(voice.seconds / 60)}:
              {String(voice.seconds % 60).padStart(2, "0")}
              <span className="text-ink-muted">
                / {Math.floor(VOICE_MAX_SECONDS / 60)}:00
              </span>
            </span>
          ) : voiceProblem ? (
            <span role="alert" className="text-c1 text-warning-text">
              {voiceProblem}
            </span>
          ) : null}
          {!voice.recording && (
            <VoiceLanguagePicker
              value={voiceLanguage}
              onChange={setVoiceLanguage}
            />
          )}
          <Button
            type="button"
            size="icon"
            variant="outline"
            disabled={disabled}
            onClick={() => {
              if (voice.recording) voice.stop();
              else {
                voice.reset();
                voice.start();
              }
            }}
            aria-pressed={voice.recording}
            aria-label={voice.recording ? t("voice.stop") : t("voice.start")}
            title={voice.recording ? t("voice.stop") : t("voice.start")}
            className={
              voice.recording
                ? "rounded-pill border-danger-text bg-danger-tint text-danger-text"
                : "rounded-pill border-line bg-card text-ink shadow-none"
            }
          >
            {voice.recording ? (
              <Square aria-hidden className="size-3.5" fill="currentColor" />
            ) : (
              <Mic aria-hidden className="size-4" />
            )}
          </Button>
          {busy && onStop ? (
            <StopButton
              onStop={onStop}
              label={t("stop")}
              className="rounded-pill"
            />
          ) : (
            <Button
              type="submit"
              size="icon"
              aria-label={t("send")}
              disabled={!canSend}
              className="rounded-pill"
            >
              <ArrowUp aria-hidden className="size-5" />
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
