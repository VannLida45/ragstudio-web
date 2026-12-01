/** How much of a source the guest is allowed to see. "Name only" is the default. */
export const SOURCE_VISIBILITIES = [
  "FULL_DOCUMENT",
  "NAME_ONLY",
  "HIDDEN",
] as const;

export type SourceVisibility = (typeof SOURCE_VISIBILITIES)[number];

export const REPORT_REASONS = [
  {
    value: "INACCURATE",
    label: "Inaccurate",
    description: "The answer has wrong or made-up information.",
  },
  {
    value: "UNHELPFUL",
    label: "Unhelpful",
    description: "The answer doesn't address my question.",
  },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

export const REPORT_COMMENT_MAX = 500;

/** Fixed text under the question box. */
export const GUEST_FOOTER = {
  grounding: "Answers are generated only from official documents.",
  poweredBy: "Powered by RAGStudio",
  /** Shorter line for the web widget panel. */
  widget: "Answers come only from official documents",
} as const;

/** What the guest sees while and after using voice input. */
export const VOICE_MESSAGES = {
  listening: "Listening...",
  waiting: "Waiting for microphone permission...",
  processing: "Detecting language and converting speech to text...",
  denied: "Allow microphone access in browser settings to use voice input",
  /**
   * The same refusal, but inside a widget on someone else's website.
   *
   * A cross-origin frame only gets the microphone when the page around it
   * permits it, so a visitor changing their own browser settings cannot fix
   * this: the website has to send a Permissions-Policy that allows it. The
   * guest is told to type instead, and the owner is told what to change.
   */
  deniedInWidget:
    "Voice input is switched off on this website. Please type your question.",
  noSpeech: "Could not hear you, try again",
  unsupported: "Voice input is not supported in this browser",
  /**
   * The browser's own speech service did not answer (its "network" error).
   *
   * Speech recognition is the browser's, not ours: it sends the recording to
   * its maker's service. Chrome and Edge have one; Brave and other Chromium
   * browsers carry the same API with no service behind it, so every attempt
   * ends here however good the microphone is.
   */
  unavailable:
    "Voice input isn't available in this browser. Please type your question.",
} as const;

/**
 * What a guest is told after reporting an answer.
 *
 * The report reaches the chat service, so it can be refused: the same answer
 * cannot be reported twice, and a flood from one address is turned away.
 */
export const GUEST_REPORT = {
  SENT: {
    title: "Report sent",
    description: "Thanks — the chatbot owner will review this answer.",
  },
  /** 409 REPORT_ALREADY_EXISTS: the owner already has this one. */
  ALREADY: {
    title: "Already reported",
    description: "You have already reported this answer.",
  },
  /** 429: too many from this address. */
  RATE_LIMITED: {
    title: "Report not sent",
    description: "Too many reports just now. Please try again in a moment.",
  },
  FAILED: {
    title: "Report not sent",
    description: "We couldn't send that report. Please try again in a moment.",
  },
} as const;

/** The answer came back without an id of its own, so there is nothing to report. */
export const GUEST_REPORT_NO_ANSWER = {
  title: "Report not sent",
  description: "This answer can't be reported.",
} as const;

/**
 * The Telegram button in the chat header, for a chatbot whose owner has
 * connected a bot. It is shown only when the session names that bot.
 */
export const GUEST_TELEGRAM = {
  button: "Telegram",
  /** Icon-only on a narrow screen, so the button still says what it does. */
  buttonLabel: "Chat with this assistant on Telegram",
  title: "Continue on Telegram",
  description:
    "Scan this code with your phone's camera to open this assistant in Telegram.",
  open: "Open Telegram",
  /** Said to screen readers only, after the button's own words. */
  opensInNewTab: "(opens in a new tab)",
  /** Describes the QR image, which a screen reader cannot read. */
  qrAlt: (handle: string) => `QR code that opens ${handle} in Telegram`,
} as const;

/** The built-in viewer that opens a cited source beside the chat. */
export const GUEST_DOCUMENT_VIEWER = {
  openPage: "Open page",
  openFile: "Open file",
  /** DOCX and XLSX: the browser cannot show them inside the page. */
  noInlineTitle: "This file opens in a new tab",
  noInlineText:
    "Your browser cannot show this file type here. Open it to read it.",
  /** Said to screen readers only, after the button's own words. */
  opensInNewTab: "(opens in a new tab)",
  closePreview: "Close preview",
} as const;

/** Shown when the public link is turned off or has expired. */
export const LINK_UNAVAILABLE = {
  title: "This link is not available",
  description:
    "This chat link has been turned off or has expired. Please contact the organization that shared it with you.",
} as const;

/** Shown in the web widget when it is turned off, unknown, or on a page that is not allowed. */
export const WIDGET_UNAVAILABLE = {
  title: "This chat is currently unavailable.",
  description: "Please check back later.",
} as const;

/**
 * The widget is on a website that is not in its allowed domains.
 *
 * Said plainly, because waiting will not fix it: the owner has to add this
 * website on the Channels screen. Nothing is given away — the website already
 * knows its own address.
 */
/**
 * The widget page was opened on its own, not inside a website.
 *
 * The API matches the embedding website against the allowed domains, and a
 * page opened directly sends none, so it is always refused. Saying "this
 * website is not allowed" is confusing when there is no website: this is
 * usually an owner checking the address from the Channels screen.
 */
export const WIDGET_NOT_EMBEDDED = {
  title: "This chat runs on your website.",
  description:
    "Paste the embed code on one of your allowed domains and open it there.",
} as const;

export const WIDGET_DOMAIN_NOT_ALLOWED = {
  title: "This website is not allowed to show this chat.",
  description:
    "If this is your website, add it to the chatbot's allowed domains.",
} as const;

/** How often an open guest page re-reads the owner's settings (title, color, link on/off), in ms. */
export const GUEST_REFRESH_INTERVAL = 15_000;

/**
 * What a guest page calls the chatbot.
 *
 * The guest endpoints return only a session, a guest id and the starter
 * questions: there is no name, no branding and no source visibility for a
 * guest. Until the API sends them, every public chat reads like this.
 */
export const GUEST_CHATBOT_FALLBACK = {
  name: "Assistant",
  initials: "AI",
  welcomeTitle: "How can I help?",
  welcomeText:
    "Ask a question and the answer comes from this chatbot's documents only.",
} as const;

/**
 * Why an answer failed, by the code the AI service (through chat-service)
 * sends. Used by the guest chat and the Playground.
 */
export const ANSWER_ERRORS: Record<string, string> = {
  LLM_UNAVAILABLE:
    "The assistant is busy right now. Please try again in a minute.",
  LLM_INTERRUPTED: "The answer stopped before it finished. Please ask again.",
  RETRIEVAL_FAILED:
    "We could not search the documents just now. Please try again in a moment.",
  UPSTREAM_UNAVAILABLE:
    "The assistant took too long to answer. Please try again in a minute.",
};

/**
 * What a guest reads when an answer cannot be given. The fixed messages in
 * constants/messages.ts cover the chatbot's own states; these cover the rest.
 */
export const GUEST_ERRORS: Record<string, string> = {
  ...ANSWER_ERRORS,
  RATE_LIMITED:
    "Too many questions just now. Please wait a moment and try again.",
  SESSION_NOT_FOUND: "This chat has expired. Please reload the page.",
  VALIDATION_FAILED: "That question could not be sent. Please try again.",
  ORIGIN_NOT_ALLOWED: "This chat cannot run on this website.",
};

export const GUEST_ERROR_FALLBACK =
  "Something went wrong answering that. Please try again in a moment.";

/** Stop while the chatbot is answering (public link and widget). */
export const GUEST_STOP = {
  button: "Stop answering",
  stopped: "Stopped",
} as const;
