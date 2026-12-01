import { ArrowUpRight, MessageCircle } from "lucide-react";
import { InitialsAvatar } from "@/components/ui/initials-avatar";
import type { GuestChatbot } from "@/types/guest-chat";

/** First screen of a chat: who the bot is and a few questions to start with. */
export function GuestWelcome({
  chatbot,
  onPick,
}: {
  chatbot: GuestChatbot;
  onPick: (question: string) => void;
}) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-6 py-10 text-center">
      <InitialsAvatar
        name={chatbot.name}
        initials={chatbot.initials}
        size="lg"
      />
      <h1 className="text-h2 mt-6">{chatbot.welcomeTitle}</h1>
      <p className="text-p1 text-ink-body mt-4 max-w-2xl">
        {chatbot.welcomeText}
      </p>

      {chatbot.starterQuestions.length > 0 && (
        // Cards in two columns (one on phones); an odd last card spans both,
        // so it never sits alone beside an empty half.
        <ul className="mt-8 grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
          {chatbot.starterQuestions.map((question) => (
            <li key={question} className="sm:last:odd:col-span-2">
              <button
                type="button"
                onClick={() => onPick(question)}
                className="group rounded-card-sm border-line bg-card hover:border-accent hover:shadow-subtle flex h-full w-full hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 items-start gap-3 border p-4 text-left transition-all"
              >
                <MessageCircle
                  aria-hidden
                  className="text-ink-muted group-hover:text-accent mt-0.5 size-4 shrink-0 transition-colors"
                />
                <span className="text-p3 text-ink line-clamp-3 flex-1">
                  {question}
                </span>
                <ArrowUpRight
                  aria-hidden
                  className="text-ink-muted group-hover:text-accent size-4 shrink-0 transition-colors"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
