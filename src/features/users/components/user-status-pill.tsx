import { StatusPill } from "@/components/ui/status-pill";
import { USER_STATUS_PILL, type UserStatus } from "@/constants/users";
import { cn } from "@/lib/utils";
import { USER_STATUS_PILL_TONE } from "../format";

/** ACTIVE, UNVERIFIED, SUSPENDED or PENDING (deletion) label for a user. */
export function UserStatusPill({ status }: { status: UserStatus }) {
  return (
    <StatusPill
      tone={USER_STATUS_PILL_TONE[status]}
      className={cn(
        "text-c3 min-w-0 px-2.5 tracking-wider",
        // Pending deletion is red like Suspended, with a dashed edge to tell them apart.
        status === "PENDING_DELETION" && "border-dashed",
      )}
    >
      {USER_STATUS_PILL[status]}
    </StatusPill>
  );
}
