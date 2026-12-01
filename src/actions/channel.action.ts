"use server";

// Saves for the three channels of one chatbot: the public link, the website
// widget and Telegram. Each returns the channel as it is now, or the error
// code to show, because a server action hides its message in production.

import { revalidateChatbotPages } from "./revalidate";
import type { ChatbotChannels } from "@/features/chatbots/types";
import { api, ApiError } from "@/lib/api";
import { getChatbotChannels } from "@/services/chatbot.service";

/** One channel of the API's answer, or why the call failed. */
export type ChannelActionResult<T> = { data?: T; errorCode?: string };

type ApiPublicLink = NonNullable<ChatbotChannels["publicLink"]>;
type ApiWidget = NonNullable<ChatbotChannels["widget"]>;
type ApiTelegram = NonNullable<ChatbotChannels["telegram"]>;

/**
 * Every screen that shows which channels are on. The same list as a chatbot
 * change: the chatbot page's publish checklist counts channels, and the
 * chatbot list shows whether a bot is reachable.
 */
async function revalidateChannels(chatbotId: string) {
  await revalidateChatbotPages(chatbotId);
}

async function run<T>(
  chatbotId: string,
  call: () => Promise<T>,
): Promise<ChannelActionResult<T>> {
  try {
    const data = await call();

    // The field names only, never their values: a channel answer carries the
    // link token and the widget token, which are secrets.
    if (data && typeof data === "object") {
      console.log(
        `[channel] …${chatbotId.slice(-6)} answer fields: ${Object.keys(data).join(", ")}`,
      );
    } else {
      console.log(`[channel] …${chatbotId.slice(-6)} answer had no body`);
    }

    await revalidateChannels(chatbotId);
    return { data };
  } catch (error) {
    if (error instanceof ApiError) return { errorCode: error.errorCode };
    throw error;
  }
}

function path(chatbotId: string) {
  return `/api/chatbots/${chatbotId}/channels`;
}

// Public link ---------------------------------------------------------------

/**
 * Makes the link, or makes a new one.
 *
 * The API gives a new token every time, so the previous link stops working.
 * That is what the Regenerate button warns about.
 */
export async function generatePublicLink(
  chatbotId: string,
  expiresAt: string | null,
) {
  return run<ApiPublicLink>(chatbotId, () =>
    api.post(`${path(chatbotId)}/public-link`, expiresAt ? { expiresAt } : {}),
  );
}

/** Switches the link on or off, and saves its expiry date. */
export async function setPublicLinkEnabled(
  chatbotId: string,
  enabled: boolean,
  expiresAt: string | null,
) {
  return run<ApiPublicLink>(chatbotId, () =>
    api.put(`${path(chatbotId)}/public-link`, {
      enabled,
      ...(expiresAt ? { expiresAt } : {}),
    }),
  );
}

// Website widget ------------------------------------------------------------

/**
 * Saves the widget. The first save creates the channel and its embed code.
 * The allowed domains become the frame-ancestors of the widget page.
 */
export async function saveWidget(
  chatbotId: string,
  enabled: boolean,
  allowedDomains: string[],
) {
  return run<ApiWidget>(chatbotId, () =>
    api.put(`${path(chatbotId)}/widget`, { enabled, allowedDomains }),
  );
}

/**
 * Saves the allowed domains and leaves the switch exactly where the API has it.
 *
 * The endpoint is a PUT carrying both fields, so a card sends its own idea of
 * `enabled` with every save. A page opened while the widget was off therefore
 * switched it back off the next time its settings were saved, even though
 * nobody touched Enable — and the owner only found out when every chat on
 * their website was refused. The saved value is read first, so saving settings
 * saves settings and nothing else. Enabling stays with `saveWidget`, which is
 * what the Enable button calls.
 */
export async function saveWidgetDomains(
  chatbotId: string,
  allowedDomains: string[],
) {
  return run<ApiWidget>(chatbotId, async () => {
    const live = (await getChatbotChannels(chatbotId)).widget;
    return api.put(`${path(chatbotId)}/widget`, {
      enabled: live?.enabled ?? false,
      allowedDomains,
    });
  });
}

// Telegram ------------------------------------------------------------------

/** The API checks the token with Telegram and sets the webhook itself. */
export async function connectTelegram(chatbotId: string, botToken: string) {
  return run<ApiTelegram>(chatbotId, () =>
    api.post(`${path(chatbotId)}/telegram`, { botToken: botToken.trim() }),
  );
}

/** The token is forgotten, so connecting again needs it pasted again. */
export async function disconnectTelegram(chatbotId: string) {
  return run<void>(chatbotId, () => api.delete(`${path(chatbotId)}/telegram`));
}
