import type { AnswerStatus } from "./answer-status";
import type { AnswerDetails } from "./answer-details";
import type { AnswerSource } from "@/types/answer-source";
import type { ChatbotStatus } from "@/constants/chatbot";
import type { ReportReason, SourceVisibility } from "@/constants/guest-chat";

/** The chatbot as a guest sees it. No owner-only fields. */
export type GuestChatbot = {
  id: string;
  name: string;
  /** One or two letters for the avatar. */
  /** Letters for the avatar. Taken from the name when it is not set. */
  initials?: string;
  status: ChatbotStatus;
  welcomeTitle: string;
  welcomeText: string;
  starterQuestions: string[];
  /** The owner's color for this link or widget ("#rrggbb"). Not set: the app's own colors. */
  themeColor?: string;
  /**
   * The @username of the Telegram bot connected to this chatbot, which the
   * header turns into a button and a QR code. Not set when the owner has
   * connected no bot, and the button is then not shown.
   *
   * NO-API: waiting for GuestSessionResponse.telegramBotUsername. The owner's
   * side already has it (TelegramResponse.botUsername, features/channels),
   * but no guest endpoint carries it yet, so the button stays hidden.
   */
  telegramBotUsername?: string;
};

/**
 * One source behind an answer.
 *
 * The same shape the Playground reads, because both come from the same `done`
 * event. The API decides how much a guest may see: a chatbot set to "Name
 * only" sends no `snippet`, and one set to "Hidden" sends no citations at
 * all, so the screens show what arrived and never filter by themselves.
 */
export type GuestSource = AnswerSource;

export type GuestAnswerPart = { text: string; citation?: number };

export type GuestAnswer = {
  /** The answer, as it arrives from the stream. */
  text: string;
  /** True while tokens are still coming in. */
  streaming: boolean;
  /** The sources behind the answer, from the `done` event. */
  sources: GuestSource[];
  /** The API's id for this answer, needed for feedback and reports. */
  messageId: string | null;
  /** How fast the answer came (the "…" under it), from the `done` event. */
  details?: AnswerDetails | null;
  /** Set when the answer could not be given. */
  errorCode?: string;
  /** The step before the first word, from the `status` events. */
  status?: AnswerStatus | null;
  /** The owner or guest pressed Stop: the text is what arrived before it. */
  stopped?: boolean;
};

export type GuestFeedback = "HELPFUL" | "NOT_HELPFUL" | null;

/** What a guest page needs to open a chat, from POST .../sessions. */
export type GuestChatSession = {
  sessionId: string;
  starterQuestions: string[];
  /** The chatbot's name, shown in the header and above each reply. */
  chatbotName?: string | null;
  /**
   * The chatbot's "Source visibility" setting, from its Configuration tab.
   *
   * NO-API: waiting for GuestSessionResponse.sourceVisibility. Undefined
   * until the guest endpoints send it; the screens then read the answer
   * instead (see features/guest-chat/sources.ts).
   */
  sourceVisibility?: SourceVisibility;
  /**
   * The page title and color the owner set for this link on the Channels
   * screen. NO-API: see GuestSession in features/guest-chat/routes.ts.
   */
  pageTitle?: string;
  themeColor?: string;
  /**
   * The @username of the Telegram bot connected to this chatbot.
   *
   * NO-API: waiting for GuestSessionResponse.telegramBotUsername. Undefined
   * until the guest endpoints send it, which keeps the Telegram button out
   * of the chat header.
   */
  telegramBotUsername?: string;
};

export type GuestMessage =
  | { id: string; role: "user"; text: string }
  | {
      id: string;
      role: "assistant";
      answer: GuestAnswer;
      feedback: GuestFeedback;
      reported: boolean;
    };

export type AnswerReport = {
  messageId: string;
  reason: ReportReason;
  comment: string;
};

/** Which guest channel the chat is running in. Decides how a source opens. */
export type GuestChannel = "LINK" | "WIDGET";
