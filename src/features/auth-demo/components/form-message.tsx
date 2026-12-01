import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { cn } from "@/lib/utils";

// Copied from the Keycloak theme (src/login/components/form-message.tsx).

export type Message = {
  type: "success" | "warning" | "error" | "info";
  summary: string;
};

const tones = {
  error: {
    box: "border-danger-line bg-danger-tint text-danger-text",
    Icon: CircleAlert,
  },
  warning: {
    box: "border-warning-line bg-warning-tint text-warning-text",
    Icon: CircleAlert,
  },
  success: {
    box: "border-success-line bg-success-tint text-success-text",
    Icon: CircleCheck,
  },
  info: { box: "border-line bg-subtle text-ink", Icon: Info },
} as const;

/** Banner above a form (e.g. "Your password was changed. Sign in with the new one."). */
export function FormMessage(props: { message: Message | undefined }) {
  const { message } = props;
  if (!message) return null;
  const { box, Icon } = tones[message.type];

  return (
    <div
      role={message.type === "error" ? "alert" : "status"}
      className={cn(
        "rounded-input text-p4 mb-6 flex items-start gap-3 border px-4 py-3 text-left",
        box,
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{message.summary}</span>
    </div>
  );
}
