type Tone = "danger" | "warning" | "neutral";

const toneClass: Record<Tone, string> = {
  danger: "bg-notice-danger text-notice-danger-icon",
  warning: "bg-warning-tint text-warning-text",
  neutral: "bg-muted text-ink-secondary",
};

/**
 * Full-screen message for a chat that cannot be used: link turned off,
 * chatbot paused, disabled or gone.
 */
export function GuestNotice({
  icon,
  tone = "neutral",
  title,
  description,
}: {
  icon: React.ReactNode;
  tone?: Tone;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-6 py-10 text-center">
      <span
        className={`rounded-pill flex size-18 items-center justify-center ${toneClass[tone]}`}
      >
        {icon}
      </span>
      <h1 className="text-h2 mt-6">{title}</h1>
      {description && (
        <p className="text-p1 text-ink-body mt-4 max-w-2xl">{description}</p>
      )}
    </div>
  );
}
