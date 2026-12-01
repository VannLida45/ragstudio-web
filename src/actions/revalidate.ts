"use server";

// Which pages to clear after a change.
//
// These lists live here, not in each action, because the same change is shown
// on several screens: a chatbot's status is on its own page, in the chatbot
// list and on the Channels page, and an admin's decision changes what the
// owner sees. Missing one leaves that screen showing the old value until the
// visitor reloads it.
//
// This is not live updating: it clears Next.js's cache so the *next* request
// fetches again. A page already open is not touched.

import { revalidatePath } from "next/cache";

/**
 * Every page that shows one chatbot's status, name or settings.
 *
 * `/channels` is included because each channel card is gated on the chatbot's
 * status (a DRAFT chatbot cannot be published) and its picker lists every
 * chatbot the owner has.
 */
export async function revalidateChatbotPages(chatbotId?: string) {
  revalidatePath("/chatbots");
  if (chatbotId) revalidatePath(`/chatbots/${chatbotId}`, "layout");
  revalidatePath("/channels");
}

/** The dashboard counts chatbots and storage, so anything that changes either. */
export async function revalidateDashboard() {
  revalidatePath("/dashboard");
}

/** The admin screens that list appeals. */
export async function revalidateAppealPages() {
  revalidatePath("/admin/appeals", "layout");
}

/** The admin screens that list chatbots and their owners. */
export async function revalidateModerationPages() {
  revalidatePath("/admin/moderation", "layout");
}

/** The admin screens that list users. */
export async function revalidateUserPages() {
  revalidatePath("/admin/users", "layout");
}
