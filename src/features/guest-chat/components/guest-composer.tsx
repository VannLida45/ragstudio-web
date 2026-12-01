"use client";

import { useCallback, useState } from "react";
import { ArrowUp, CircleAlert, Lock, Mic, MicOff, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GUEST_STOP, VOICE_MESSAGES } from "@/constants/guest-chat";
import { StopButton } from "@/components/chat/stop-button";
import { embedderOrigin } from "@/features/guest-chat/embedder";
import {
  useVoiceInput,
  useVoiceLanguage,
  VOICE_MAX_SECONDS,
} from "@/features/guest-chat/use-voice-input";
import { VoiceLanguagePicker } from "@/components/chat/voice-language-picker";
import { cn } from "@/lib/utils";
import {
  ChatTextarea,
  isTooLong,
  MessageCounter,
} from "@/components/chat/chat-textarea";

type GuestComposerProps = {
  onSend: (text: string) => void;
  placeholder: string;
  /** Fixed line under the box. Replaced while we wait for the microphone. */
  footer: React.ReactNode;
  busy?: boolean;
  /** Set while answering: Send turns into Stop. */
  onStop?: () => void;
  /** Smaller box and buttons, for the web widget panel. */
  compact?: boolean;
};

const BAR_HEIGHTS = [
  8, 16, 11, 20, 13, 7, 18, 10, 22, 12, 9, 17, 14, 8, 19, 11,
];

export function GuestComposer({
  onSend,
  placeholder,
  footer,
  busy,
  onStop,
  compact = false,
}: GuestComposerProps) {
  const [text, setText] = useState("");

  const handleTranscript = useCallback((spoken: string) => {
    setText((current) => (current ? `${current} ${spoken}` : spoken));
  }, []);

  // What the person will speak: Khmer, English or Korean. Picked beside the
  // microphone and remembered for the next visit.
  const [voiceLanguage, setVoiceLanguage] = useVoiceLanguage();

  const voice = useVoiceInput(handleTranscript, voiceLanguage);
  const { state } = voice;

  const blocked =
    state === "denied" ||
    state === "noSpeech" ||
    state === "unavailable" ||
    state === "unsupported";
  const canSend =
    !busy &&
    !voice.recording &&
    state !== "processing" &&
    text.trim().length > 0 &&
    !isTooLong(text);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSend) return;
    onSend(text);
    setText("");
  }

  function toggleMic() {
    if (voice.recording) {
      voice.stop();
    } else if (blocked) {
      // Let the person try again after an error.
      voice.reset();
      voice.start();
    } else {
      voice.start();
    }
  }

  // A voice problem colours the edge of the box only. The box still holds a
  // question being typed, which has to stay readable.
  const boxTone =
    state === "denied" || state === "unsupported"
      ? "border-danger-text bg-card"
      : state === "noSpeech" || state === "unavailable"
        ? "border-warning-text bg-card"
        : "border-line bg-card";

  const buttonSize = compact ? "icon" : "icon-lg";
  // The full-size box has round buttons. The widget keeps its smaller ones.
  const buttonShape = compact ? undefined : "rounded-pill";

  return (
    <div className="relative">
      <MessageCounter length={text.length} />
      <form
        onSubmit={submit}
        className={`shadow-subtle flex items-end border transition-colors ${
          compact
            ? "rounded-input gap-2 py-2 pr-2 pl-4"
            : "rounded-card gap-2 py-3 pr-4 pl-4"
        } ${boxTone}`}
      >
        {/* Only recording takes the question box over. A voice problem is
            said under the box, because the answer to it is to type. */}
        {state === "listening" || state === "waiting" ? (
          <ListeningRow
            seconds={voice.seconds}
            compact={compact}
            live={voice.live}
          />
        ) : state === "processing" ? (
          <ProcessingRow compact={compact} />
        ) : (
          <>
            <label htmlFor="guest-question" className="sr-only">
              Your question
            </label>
            <ChatTextarea
              id="guest-question"
              value={text}
              onValueChange={(value) => {
                setText(value);
                // Typing is the way out of a voice problem, so saying it
                // again while they do it helps nobody.
                if (blocked) voice.reset();
              }}
              placeholder={placeholder}
              autoComplete="off"
              className={`text-ink ${
                compact
                  ? "text-p2 my-2 py-0 leading-6 font-normal"
                  : "text-p2 my-2.5 py-0 leading-6 font-normal"
              }`}
            />
          </>
        )}

        {!voice.recording && state !== "processing" && (
          <VoiceLanguagePicker
            value={voiceLanguage}
            onChange={setVoiceLanguage}
            compact={compact}
          />
        )}
        <Button
          // Not a submit button: it sits before the send button, so without
          // this, Enter in the question box would start the microphone
          // instead of sending, and clicking it would send as well.
          type="button"
          size={buttonSize}
          variant="outline"
          onClick={toggleMic}
          aria-pressed={voice.recording}
          aria-label={voice.recording ? "Stop recording" : "Use voice input"}
          className={cn(
            buttonShape,
            !compact && "shadow-none",
            voice.recording
              ? "border-danger-text bg-danger-tint"
              : !compact && "border-line bg-card text-ink",
          )}
        >
          {/* A crossed-out microphone only when the microphone itself cannot
              be used. When its service is unreachable the button is still
              worth pressing again, so it keeps the plain microphone. */}
          {state === "denied" || state === "unsupported" ? (
            <MicOff aria-hidden className={compact ? "size-4" : "size-5"} />
          ) : (
            <Mic
              aria-hidden
              className={`${compact ? "size-4" : "size-5"} ${voice.recording ? "text-danger-text" : ""}`}
            />
          )}
        </Button>

        {voice.recording ? (
          <Button
            type="button"
            size={buttonSize}
            onClick={voice.stop}
            aria-label="Stop and use what I said"
            className={buttonShape}
          >
            <Square aria-hidden className="size-4" fill="currentColor" />
          </Button>
        ) : busy && onStop ? (
          <StopButton
            onStop={onStop}
            label={GUEST_STOP.button}
            size={buttonSize}
            className={buttonShape}
          />
        ) : (
          <Button
            type="submit"
            size={buttonSize}
            disabled={!canSend}
            aria-label="Send question"
            // The design keeps this button solid black while the box is empty.
            className={cn(buttonShape, !compact && "disabled:opacity-100")}
          >
            <ArrowUp aria-hidden className={compact ? "size-4" : "size-5"} />
          </Button>
        )}
      </form>

      <p
        role={blocked ? "alert" : undefined}
        className={`text-ink-muted mt-3 flex items-center justify-center gap-2 ${
          compact ? "text-c3" : "text-c1"
        }`}
      >
        {blocked ? (
          <VoiceProblem state={state} />
        ) : state === "waiting" ? (
          <>
            <span
              aria-hidden
              className="bg-ink-muted rounded-pill size-1.5 animate-pulse"
            />
            {VOICE_MESSAGES.waiting}
          </>
        ) : (
          <>
            <Lock aria-hidden className="size-3" />
            {footer}
          </>
        )}
      </p>
    </div>
  );
}

function ListeningRow({
  seconds,
  compact,
  live,
}: {
  seconds: number;
  compact: boolean;
  /** The words heard so far; the waveform shows until the first one. */
  live: string;
}) {
  const mm = Math.floor(seconds / 60);
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div
      className="flex min-w-0 flex-1 items-center gap-3 py-2.5"
      aria-live="polite"
    >
      <span
        aria-hidden
        className="bg-danger rounded-pill size-2 shrink-0 animate-pulse"
      />
      <span className={`text-ink shrink-0 ${compact ? "text-c2" : "text-p3"}`}>
        {VOICE_MESSAGES.listening}
      </span>
      {live ? (
        // The words as they are spoken; the start scrolls away on the left.
        <span
          className="text-p2 text-ink min-w-0 flex-1 truncate text-left font-normal [direction:rtl]"
        >
          <bdi>{live}</bdi>
        </span>
      ) : (
        <span
          aria-hidden
          className="flex h-6 min-w-0 flex-1 items-center gap-0.5 overflow-hidden"
        >
          {BAR_HEIGHTS.map((height, i) => (
            <span
              key={i}
              className="voice-bar bg-ink w-0.5 shrink-0 rounded-full"
              style={{ height, animationDelay: `${i * 70}ms` }}
            />
          ))}
        </span>
      )}
      <span className="text-c1 text-ink-secondary shrink-0 font-mono">
        {mm}:{ss}
        <span className="text-ink-muted">
          {" "}
          / {Math.floor(VOICE_MAX_SECONDS / 60)}:00
        </span>
      </span>
    </div>
  );
}

function ProcessingRow({ compact }: { compact: boolean }) {
  return (
    <div className="flex flex-1 items-center gap-3 py-2.5" aria-live="polite">
      <span aria-hidden className="flex shrink-0 items-center gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="bg-ink-muted rounded-pill size-1.5 animate-pulse"
            style={{ animationDelay: `${i * 200}ms` }}
          />
        ))}
      </span>
      <span className={`text-ink ${compact ? "text-c2" : "text-p3"}`}>
        {VOICE_MESSAGES.processing}
      </span>
    </div>
  );
}

/**
 * What went wrong with the microphone, on the line under the question box.
 *
 * It sits there and not in the box itself because every one of these messages
 * asks the person to type instead, so the box has to stay free for that.
 */
function VoiceProblem({
  state,
}: {
  state: "denied" | "noSpeech" | "unavailable" | "unsupported";
}) {
  // A refused or missing microphone is the person's to fix. Hearing nothing,
  // or a speech service that did not answer, is only worth a warning.
  const danger = state === "denied" || state === "unsupported";
  const Icon = danger ? MicOff : CircleAlert;
  // Embedded on someone else's website, a refusal is the website's doing and
  // not something the visitor can change, so it is worded differently.
  const text =
    state === "denied" && embedderOrigin()
      ? VOICE_MESSAGES.deniedInWidget
      : VOICE_MESSAGES[state];

  return (
    <span
      className={`flex items-center gap-2 ${
        danger ? "text-danger-text" : "text-warning-text"
      }`}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" />
      {text}
    </span>
  );
}
