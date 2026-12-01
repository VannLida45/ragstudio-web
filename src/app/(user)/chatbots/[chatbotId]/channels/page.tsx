import { redirect } from "next/navigation";

// Channels are managed on one page only: /channels?chatbot=<id>.
export default async function Page({
  params,
}: {
  params: Promise<{ chatbotId: string }>;
}) {
  const { chatbotId } = await params;
  redirect(`/channels?chatbot=${encodeURIComponent(chatbotId)}`);
}
