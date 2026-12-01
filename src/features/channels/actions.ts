"use server";

// Server actions for the channels screens. The branding one writes to the mock
// store in store.ts; swap it for a Gateway call when the channel endpoints
// carry a page title and a color.

import { revalidatePath } from "next/cache";
import { HEX_COLOR_PATTERN, PAGE_TITLE_MAX } from "@/constants/channels";
import { getTranslations } from "@/i18n/server";
import { firstErrorCode, pageTitleSchema } from "./schemas";
import { saveChannelBranding } from "./store";

export type SaveBrandingResult = { ok: true } | { ok: false; message: string };

/**
 * Saves what a guest sees on a public link page or in a widget: its title
 * and color. Keyed by that channel's own token, which is all a guest knows.
 *
 * Checked again here, because an action is a public entry point: the card
 * checks the same two things before it calls.
 */
export async function saveChannelBrandingAction(
  token: string,
  pageTitle: string,
  themeColor: string,
  /** The token before it was regenerated, so the settings move with the link. */
  previousToken?: string,
): Promise<SaveBrandingResult> {
  // The messages go back in the owner's language.
  const t = await getTranslations("channels.errors");
  if (!token) return { ok: false, message: t("brandingNoLink") };

  const title = pageTitleSchema.safeParse(pageTitle);
  if (!title.success) {
    return {
      ok: false,
      message: t(firstErrorCode(title.error), { max: PAGE_TITLE_MAX }),
    };
  }

  const color = themeColor.trim().toLowerCase();
  if (!HEX_COLOR_PATTERN.test(color)) {
    return { ok: false, message: t("colorInvalid") };
  }

  await saveChannelBranding(
    token,
    { pageTitle: title.data, themeColor: color },
    previousToken,
  );
  revalidatePath("/channels", "layout");
  return { ok: true };
}
