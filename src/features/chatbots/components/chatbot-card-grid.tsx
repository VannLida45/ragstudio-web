import type { ChatbotSummary } from "../types";
import { ChatbotCard } from "./chatbot-card";

type ChatbotCardGridProps = {
  rows: ChatbotSummary[];
  emptyText: string;
};

/** The card view: three cards per row on a wide screen. */
export function ChatbotCardGrid({ rows, emptyText }: ChatbotCardGridProps) {
  if (rows.length === 0) {
    return (
      <p className="text-p3 text-ink-muted rounded-card border-line-dashed border border-dashed px-4 py-12 text-center">
        {emptyText}
      </p>
    );
  }

  return (
    <ul className="@2xl:grid-cols-2 @5xl:grid-cols-3 grid grid-cols-1 gap-5">
      {rows.map((bot) => (
        <li key={bot.id}>
          <ChatbotCard bot={bot} />
        </li>
      ))}
    </ul>
  );
}
