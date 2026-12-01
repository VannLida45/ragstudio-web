import type { Metadata } from "next";
import { GUEST_CHATBOT_FALLBACK } from "@/constants/guest-chat";
import { getChannelBranding } from "@/features/channels/store";
import { GuestChatScreen } from "@/features/guest-chat/components/guest-chat-screen";

/**
 * Browser tab title: the page title the owner set for this link.
 *
 * NO-API: the guest endpoints do not name the chatbot, so it comes from the
 * mock store (features/channels/store.ts) until they do.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const branding = await getChannelBranding(slug);
  return { title: branding?.pageTitle || GUEST_CHATBOT_FALLBACK.name };
}

// Public link chat (guest, no sign in).
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <GuestChatScreen
      slug={slug}
      channel="LINK"
      viewerBasePath={`/c/${slug}/d`}
    />
  );
}
