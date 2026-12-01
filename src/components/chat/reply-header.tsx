import { InitialsAvatar } from "@/components/ui/initials-avatar";

type ReplyHeaderProps = {
  /** The chatbot's name. */
  name: string;
  /** Letters for the avatar; taken from the name when not set. */
  initials?: string;
  size?: "xs" | "sm";
};

/** The chatbot's avatar and name above each of its replies. */
export function ReplyHeader({ name, initials, size = "xs" }: ReplyHeaderProps) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <InitialsAvatar name={name} initials={initials} size={size} />
      <span className="text-p4 text-ink truncate font-bold">{name}</span>
    </div>
  );
}
