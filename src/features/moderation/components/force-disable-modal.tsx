"use client";

import { CHATBOT_STATUS_LABEL, type ChatbotStatus } from "@/constants/chatbot";
import { FORCE_DISABLE_STEPS } from "@/constants/moderation";
import { CHATBOT_STATUS_PILL_TONE } from "../format";
import { ModerationModal } from "./moderation-modal";
import { StatusDotPill } from "./status-dot-pill";

/** Pop-up to force disable a chatbot: what happens next, then the required reason. */
export function ForceDisableModal({
  open,
  chatbotName,
  status,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  chatbotName: string;
  status: ChatbotStatus;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}) {
  return (
    <ModerationModal
      open={open}
      title="Force disable chatbot"
      subtitle={
        <span className="flex flex-wrap items-center gap-3">
          <span className="text-p3 text-ink font-bold">{chatbotName}</span>
          <StatusDotPill tone={CHATBOT_STATUS_PILL_TONE[status]}>
            {CHATBOT_STATUS_LABEL[status]}
          </StatusDotPill>
        </span>
      }
      reasonPlaceholder="Explain why this chatbot is being disabled…"
      confirmLabel="Force disable"
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <section className="border-line rounded-card-sm border p-4">
        <h3 className="text-p3 text-ink font-bold">What happens next</h3>
        <ol className="mt-3 flex flex-col gap-3">
          {FORCE_DISABLE_STEPS.map((step, i) => {
            const last = i === FORCE_DISABLE_STEPS.length - 1;
            return (
              <li
                key={step.title}
                className={`relative ps-10 ${
                  last
                    ? ""
                    : "after:bg-line after:absolute after:start-3 after:top-7 after:-bottom-3 after:w-0.5 after:-translate-x-1/2"
                }`}
              >
                <span
                  className={`text-c3 absolute start-0 top-0 flex size-6 items-center justify-center rounded-full font-bold ${
                    last
                      ? "border-line-strong text-ink border-2"
                      : "bg-inverse text-on-inverse"
                  }`}
                  aria-hidden
                >
                  {i + 1}
                </span>
                <p className="text-p4 text-ink font-bold">{step.title}</p>
                <p className="text-c1 text-ink-secondary">{step.text}</p>
              </li>
            );
          })}
        </ol>
      </section>
    </ModerationModal>
  );
}
