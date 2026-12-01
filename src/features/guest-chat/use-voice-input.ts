"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Voice input built on the browser's own speech recognition.
 * No extra library. The browser asks for microphone permission the first time.
 */
export type VoiceState =
  | "idle"
  | "waiting" // asking for permission
  | "listening"
  | "processing" // turning speech into text
  | "denied" // no microphone permission
  | "noSpeech" // nothing was heard
  | "unavailable" // the browser's speech service could not be reached
  | "unsupported";

// Minimal shape of the parts of the Web Speech API we use.
type SpeechEvent = {
  /** The first result that is new in this event. */
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
};
type SpeechErrorEvent = { error: string };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onaudiostart: (() => void) | null;
  onspeechend: (() => void) | null;
  onresult: ((e: SpeechEvent) => void) | null;
  onerror: ((e: SpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
};
type RecognitionWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

/**
 * Raises the browser's microphone question and says whether it was allowed.
 *
 * Speech recognition opens the microphone itself, but a browser that refuses
 * does it silently, which leaves the person looking at a box that does
 * nothing. Asking first turns that into a plain "no". The stream is closed
 * again at once: recognition opens its own.
 */
async function askForMicrophone(): Promise<boolean> {
  // No getUserMedia (an older browser): let recognition ask in its own way.
  if (!navigator.mediaDevices?.getUserMedia) return true;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    for (const track of stream.getTracks()) track.stop();
    return true;
  } catch {
    return false;
  }
}

function getRecognition(): Recognition | null {
  if (typeof window === "undefined") return null;
  const w = window as RecognitionWindow;
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

/** The languages the chatbots answer in, as speech recognition names them. */
export const VOICE_LANGUAGES = [
  { code: "en-US", short: "EN", name: "English" },
  { code: "km-KH", short: "KM", name: "Khmer" },
  { code: "ko-KR", short: "KO", name: "Korean" },
] as const;

export type VoiceLanguage = (typeof VOICE_LANGUAGES)[number]["code"];

const VOICE_LANGUAGE_KEY = "ragstudio.voiceLanguage";

/** The visitor's last choice, else their browser's language, else English. */
export function initialVoiceLanguage(): VoiceLanguage {
  try {
    const saved = localStorage.getItem(VOICE_LANGUAGE_KEY);
    const known = VOICE_LANGUAGES.find((l) => l.code === saved);
    if (known) return known.code;
  } catch {
    /* storage blocked: fall back to the browser language */
  }
  const browser = typeof navigator === "undefined" ? "" : navigator.language;
  if (browser.startsWith("km")) return "km-KH";
  if (browser.startsWith("ko")) return "ko-KR";
  return "en-US";
}

export function saveVoiceLanguage(code: VoiceLanguage) {
  try {
    localStorage.setItem(VOICE_LANGUAGE_KEY, code);
  } catch {
    /* storage blocked: the choice lasts until the page closes */
  }
}

/**
 * `language`: what the person will speak. Without it the browser assumed
 * English, so Khmer and Korean speech came back as nonsense English words.
 */
/** The language the microphone listens for: remembered, else the browser's. */
export function useVoiceLanguage(): [VoiceLanguage, (code: VoiceLanguage) => void] {
  const [language, setLanguage] = useState<VoiceLanguage>("en-US");
  useEffect(() => setLanguage(initialVoiceLanguage()), []);
  const choose = useCallback((code: VoiceLanguage) => {
    setLanguage(code);
    saveVoiceLanguage(code);
  }, []);
  return [language, choose];
}

/** The longest one recording may run. */
export const VOICE_MAX_SECONDS = 180;

export function useVoiceInput(
  onTranscript: (text: string) => void,
  language: VoiceLanguage = "en-US",
) {
  const [state, setState] = useState<VoiceState>("idle");
  const [seconds, setSeconds] = useState(0);
  // What is being said right now, shown live while recording: the words
  // already settled plus the ones the browser is still guessing.
  const [live, setLive] = useState("");
  const recognitionRef = useRef<Recognition | null>(null);
  const gotResult = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Still recording: the browser ends a session on its own after a pause or a
  // minute, so it is started again until the person stops or 3 minutes pass.
  const wanted = useRef(false);
  // Everything heard so far, across those restarts.
  const heard = useRef("");
  const startedAt = useRef(0);
  const limitRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    if (limitRef.current) clearTimeout(limitRef.current);
    limitRef.current = null;
  }, []);

  // Stop the microphone if the component goes away mid-recording.
  useEffect(() => {
    return () => {
      wanted.current = false;
      stopTimer();
      recognitionRef.current?.abort();
    };
  }, [stopTimer]);

  /** The recording is over: hand over what was heard. */
  const finish = useCallback(() => {
    wanted.current = false;
    stopTimer();
    const text = heard.current.trim();
    heard.current = "";
    setLive("");
    if (text) {
      onTranscript(text);
      setState("idle");
      return;
    }
    // Nothing heard, unless an error already said why.
    setState((s) =>
      s === "denied" || s === "unavailable" || s === "unsupported"
        ? s
        : "noSpeech",
    );
  }, [onTranscript, stopTimer]);

  /** One browser listening session; started again while still recording. */
  const listen = useCallback(() => {
    const recognition = getRecognition();
    if (!recognition) {
      wanted.current = false;
      setState("unsupported");
      return;
    }
    recognitionRef.current = recognition;
    // Keeps listening across pauses instead of stopping after one phrase.
    recognition.continuous = true;
    // Words arrive while they are spoken, so they show live (streaming).
    recognition.interimResults = true;
    recognition.lang = language;

    recognition.onaudiostart = () => setState("listening");
    recognition.onspeechend = () => {};
    recognition.onresult = (e) => {
      gotResult.current = true;
      let guessing = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        const text = result?.[0]?.transcript?.trim();
        if (!text) continue;
        if (result.isFinal) {
          heard.current = heard.current ? `${heard.current} ${text}` : text;
        } else {
          guessing = guessing ? `${guessing} ${text}` : text;
        }
      }
      setLive([heard.current, guessing].filter(Boolean).join(" "));
    };
    recognition.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        wanted.current = false;
        setState("denied");
      } else if (e.error === "no-speech" || e.error === "aborted") {
        // A quiet moment, or our own restart: keep going (onend decides).
      } else {
        // "network" and the rest: the browser sends the audio to its own
        // speech service, and it did not answer.
        wanted.current = false;
        setState("unavailable");
      }
    };
    recognition.onend = () => {
      const elapsed = (Date.now() - startedAt.current) / 1000;
      if (wanted.current && elapsed < VOICE_MAX_SECONDS) {
        try {
          recognition.start();
          return;
        } catch {
          // Could not restart: hand over what was heard.
        }
      }
      finish();
    };

    try {
      recognition.start();
    } catch {
      // start() throws if it is already running; treat it as still listening.
      setState("listening");
    }
  }, [language, finish]);

  const start = useCallback(() => {
    if (!getRecognition()) {
      setState("unsupported");
      return;
    }
    gotResult.current = false;
    heard.current = "";
    setLive("");
    setState("waiting");
    // Ask for the microphone, then listen. The question is raised by the
    // click that called this, so the browser shows it over the chat.
    void askForMicrophone().then((allowed) => {
      if (!allowed) {
        setState("denied");
        return;
      }
      wanted.current = true;
      startedAt.current = Date.now();
      setSeconds(0);
      stopTimer();
      timerRef.current = setInterval(
        () => setSeconds(Math.floor((Date.now() - startedAt.current) / 1000)),
        1000,
      );
      // At 3 minutes it stops by itself and uses what it heard.
      limitRef.current = setTimeout(() => {
        wanted.current = false;
        recognitionRef.current?.stop();
      }, VOICE_MAX_SECONDS * 1000);
      listen();
    });
  }, [listen, stopTimer]);

  const stop = useCallback(() => {
    wanted.current = false;
    setState("processing");
    recognitionRef.current?.stop();
  }, []);

  /** Clears an error so the question box goes back to normal. */
  const reset = useCallback(() => setState("idle"), []);

  const recording = state === "waiting" || state === "listening";

  return { state, seconds, recording, live, start, stop, reset };
}
