import { WidgetScreen } from "@/features/guest-chat/components/widget-screen";

// Web widget chat, shown inside the iframe the embed script puts on a
// customer's website. The host page sizes the iframe and owns the bubble.
export default async function Page({
  params,
}: {
  params: Promise<{ widgetKey: string }>;
}) {
  const { widgetKey } = await params;

  return (
    <WidgetScreen widgetKey={widgetKey} viewerBasePath={`/w/${widgetKey}/d`} />
  );
}
