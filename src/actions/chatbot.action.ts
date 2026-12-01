"use server";

// Saves for a chatbot: create, publish, pause, resume, rename and delete.
//
// Next.js hides the message of an error thrown in a server action in
// production, so every action catches ApiError and returns its `errorCode`.
// The screen turns that code into text from constants/chatbot.ts.

import { revalidateChatbotPages, revalidateDashboard } from "./revalidate";
import type { ChatbotDetail } from "@/features/chatbots/types";
import { saveChannelBranding } from "@/features/channels/store";
import { toConfigRequest } from "@/features/configuration/map";
import type { ConfigValues } from "@/features/configuration/schemas";
import { orderToSave, planStarterSync } from "@/features/configuration/starter-sync";
import { api, ApiError } from "@/lib/api";
import {
  addStarterQuestion,
  deleteStarterQuestion,
  editStarterQuestion,
  getChatbotChannels,
  getStarterQuestions,
  reorderStarterQuestions,
} from "@/services/chatbot.service";

/** Status changes the owner can make. The admin's Disable is not one of them. */
export type StatusAction = "publish" | "pause" | "resume";

/** What every action returns: the new chatbot, or why it failed. */
export type ChatbotActionResult = {
  data?: ChatbotDetail;
  errorCode?: string;
};

/** What the create wizard collected. */
export type CreateChatbotInput = {
  name: string;
  description: string;
  config: ConfigValues;
};

/** What the create wizard gets back. */
export type CreateChatbotResult = {
  chatbot?: ChatbotDetail;
  /** The chatbot was not created. */
  errorCode?: string;
  /** It was created, but its step 2 settings were not saved. */
  settingsErrorCode?: string;
};

/**
 * Creates the chatbot, then saves the rest of step 2.
 *
 * POST /api/chatbots only takes the name, the description and the two models,
 * so the tone, the language and the advanced settings go in a second call, and
 * each starter question in one of its own. The chatbot exists either way: when
 * the settings fail, the wizard says to save them on the Configuration tab.
 *
 * Documents are not sent. Uploading belongs to the knowledge base screen, so
 * the wizard points the owner there afterwards.
 */
export async function createChatbot(
  input: CreateChatbotInput,
): Promise<CreateChatbotResult> {
  const { config } = input;

  let chatbot: ChatbotDetail;
  try {
    chatbot = await api.post<ChatbotDetail>("/api/chatbots", {
      name: input.name.trim(),
      description: input.description.trim(),
      chatModelId: config.chatModelId,
      embeddingModelId: config.embeddingModelId,
    });
  } catch (error) {
    if (error instanceof ApiError) return { errorCode: error.errorCode };
    throw error;
  }

  // /channels too: its picker lists every chatbot, so a new one must appear.
  await revalidateChatbotPages();
  await revalidateDashboard();

  try {
    // The chunk size is set for the first time here and the new chatbot has
    // no documents, so there is nothing to re-index and nothing to confirm.
    await api.put(
      `/api/chatbots/${chatbot.id}/config`,
      toConfigRequest(config, true),
    );
    await syncStarterQuestions(chatbot.id, config.starterQuestions);
  } catch (error) {
    if (error instanceof ApiError) {
      return { chatbot, settingsErrorCode: error.errorCode };
    }
    throw error;
  }

  return { chatbot };
}

/**
 * Makes the saved starter questions match the ones on screen.
 *
 * Questions are matched by text (see planStarterSync), so a row the owner
 * dragged keeps its question and only the order is saved. Deletes go first,
 * so adding never hits the limit of 4. New questions land at the end, so the
 * order is saved last, and only when it differs.
 */
async function syncStarterQuestions(chatbotId: string, texts: string[]) {
  const plan = planStarterSync(await getStarterQuestions(chatbotId), texts);

  for (const id of plan.deletes) await deleteStarterQuestion(chatbotId, id);
  for (const edit of plan.edits) {
    await editStarterQuestion(chatbotId, edit.id, edit.text);
  }
  const addedIds: string[] = [];
  for (const text of plan.adds) {
    addedIds.push((await addStarterQuestion(chatbotId, text)).id);
  }

  const ids = orderToSave(plan, addedIds);
  if (ids) await reorderStarterQuestions(chatbotId, ids);
}

/**
 * Saves the Configuration tab.
 *
 * The configuration call is a full replace. `confirmReindex` is true only
 * when the owner confirmed the re-index dialog, because changing the chunk
 * size or the overlap re-indexes every document.
 */
export async function saveChatbotConfig(
  chatbotId: string,
  values: ConfigValues,
  confirmReindex: boolean,
): Promise<ChatbotActionResult> {
  try {
    await api.put(
      `/api/chatbots/${chatbotId}/config`,
      toConfigRequest(values, confirmReindex),
    );
    await syncStarterQuestions(chatbotId, values.starterQuestions);
  } catch (error) {
    if (error instanceof ApiError) return { errorCode: error.errorCode };
    throw error;
  }

  await rememberSourceVisibility(chatbotId, values.sourceVisibility);
  await revalidateChatbot(chatbotId);
  return {};
}

/**
 * Tells the public link page what this chatbot shares of its sources.
 *
 * NO-API: the guest session carries no source visibility, so the page can
 * only guess from the answer, and the answer has no passage to guess from.
 * Saved here, where the owner changes it, under each channel's own token: the
 * widget shares the chatbot's setting, so it is written for both. Delete this
 * when GuestSessionResponse carries sourceVisibility.
 */
async function rememberSourceVisibility(
  chatbotId: string,
  visibility: ConfigValues["sourceVisibility"],
) {
  try {
    const channels = await getChatbotChannels(chatbotId);
    const tokens = [channels.publicLink?.token, channels.widget?.token];
    // The form says FULL, the guest pages say FULL_DOCUMENT (see map.ts).
    const saved = visibility === "FULL" ? "FULL_DOCUMENT" : visibility;
    for (const token of tokens) {
      if (token) await saveChannelBranding(token, { sourceVisibility: saved });
    }
  } catch {
    // No link, or the channels could not be read: the guest page falls back
    // to reading the answer, which is what it did before this existed.
  }
}

/** Every screen that shows this chatbot, so all of them follow the change. */
async function revalidateChatbot(chatbotId: string) {
  await revalidateChatbotPages(chatbotId);
  // Deleting a chatbot changes the count and the storage the dashboard shows.
  await revalidateDashboard();
}

/**
 * Publish, pause or resume.
 *
 * The API owns the rules: publish goes PENDING -> ACTIVE and checks the
 * publish checklist itself (409 PUBLISH_CHECKLIST_FAILED), pause goes
 * ACTIVE -> PAUSED and resume PAUSED -> ACTIVE. Any other move answers
 * 409 INVALID_STATUS_TRANSITION.
 */
export async function setChatbotStatus(
  chatbotId: string,
  action: StatusAction,
): Promise<ChatbotActionResult> {
  try {
    const data = await api.post<ChatbotDetail>(
      `/api/chatbots/${chatbotId}/${action}`,
    );
    await revalidateChatbot(chatbotId);
    return { data };
  } catch (error) {
    if (error instanceof ApiError) return { errorCode: error.errorCode };
    throw error;
  }
}

/** Name and description only. Everything else lives on the Configuration tab. */
export async function renameChatbot(
  chatbotId: string,
  values: { name: string; description: string },
): Promise<ChatbotActionResult> {
  try {
    const data = await api.put<ChatbotDetail>(`/api/chatbots/${chatbotId}`, {
      name: values.name.trim(),
      description: values.description.trim(),
    });
    await revalidateChatbot(chatbotId);
    return { data };
  } catch (error) {
    if (error instanceof ApiError) return { errorCode: error.errorCode };
    throw error;
  }
}

/**
 * Deleting cannot be undone: the chatbot leaves every list.
 *
 * The owner retypes the name in the dialog and the API checks it again
 * (400 NAME_CONFIRMATION_MISMATCH).
 */
export async function deleteChatbot(
  chatbotId: string,
  confirmName: string,
): Promise<ChatbotActionResult> {
  try {
    await api.delete(`/api/chatbots/${chatbotId}`, { confirmName });
    await revalidateChatbot(chatbotId);
    return {};
  } catch (error) {
    if (error instanceof ApiError) return { errorCode: error.errorCode };
    throw error;
  }
}
