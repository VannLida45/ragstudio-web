// API calls for chatbots. Server side only: it uses the client in src/lib/api.ts.
import { CHATBOT_FETCH_SIZE } from "@/constants/chatbot";
import type {
  ChatbotChannels,
  ChatbotDetail,
  ChatbotSummaryPage,
  StarterQuestion,
} from "@/features/chatbots/types";
import { api } from "@/lib/api";
import { ensureMyAccount } from "@/services/account.service";
// The analytics dashboard's own shape of the same list (description can be null).
import type { ChatbotSummaryPage as AnalyticsChatbotPage } from "@/types/chatbot";

/** The API allows 100 at most, which is far above the default quota of 5 bots. */
const CHATBOT_LIST_SIZE = 100;

/** My chatbots, sorted by name. Used by the analytics dashboard. */
export async function getMyChatbots() {
  // The account must exist first, or this answers 403 USER_NOT_REGISTERED.
  await ensureMyAccount();
  const { items } = await api.get<AnalyticsChatbotPage>("/api/chatbots", {
    params: { size: CHATBOT_LIST_SIZE },
  });
  return items;
}

/**
 * Every chatbot the signed-in user owns.
 *
 * The endpoint can search, filter, sort and page, but the list screen does all
 * of that in the browser, because its four count cards need every chatbot and
 * not only the page on screen. So this asks for one large page.
 */
export async function getChatbots() {
  // The account must exist first, or this answers 403 USER_NOT_REGISTERED.
  await ensureMyAccount();
  return api.get<ChatbotSummaryPage>("/api/chatbots", {
    params: { size: CHATBOT_FETCH_SIZE },
  });
}

/**
 * One chatbot, with its settings and starter questions.
 *
 * The API answers 404 CHATBOT_NOT_FOUND when the chatbot does not exist and
 * when it belongs to somebody else, so the screen shows the same page for both.
 */
export function getChatbot(chatbotId: string) {
  return api.get<ChatbotDetail>(`/api/chatbots/${chatbotId}`);
}

/** The public link, widget and Telegram state of one chatbot. */
export function getChatbotChannels(chatbotId: string) {
  return api.get<ChatbotChannels>(`/api/chatbots/${chatbotId}/channels`);
}

// Starter questions ----------------------------------------------------------

const starterPath = (chatbotId: string) =>
  `/api/chatbots/${chatbotId}/starter-questions`;

/** The starter questions of one chatbot, in display order. */
export function getStarterQuestions(chatbotId: string) {
  return api.get<StarterQuestion[]>(starterPath(chatbotId));
}

/** Adds one at the last position. 409 STARTER_QUESTION_LIMIT_REACHED after 4. */
export function addStarterQuestion(chatbotId: string, text: string) {
  return api.post<StarterQuestion>(starterPath(chatbotId), { text });
}

export function editStarterQuestion(chatbotId: string, questionId: string, text: string) {
  return api.put<StarterQuestion>(`${starterPath(chatbotId)}/${questionId}`, { text });
}

/** The rest close the gap. */
export function deleteStarterQuestion(chatbotId: string, questionId: string) {
  return api.delete(`${starterPath(chatbotId)}/${questionId}`);
}

/**
 * Saves a new order. `ids` must list every starter question of the chatbot
 * exactly once, or the API answers 400 STARTER_QUESTION_ORDER_INVALID.
 */
export function reorderStarterQuestions(chatbotId: string, ids: string[]) {
  return api.put<StarterQuestion[]>(`${starterPath(chatbotId)}/order`, { ids });
}
