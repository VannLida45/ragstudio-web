import {
  AUDIT_PLATFORM_TARGET,
  AUDIT_TARGET_LABEL,
  AUDIT_UNKNOWN,
} from "@/constants/audit-log";
import type { AuditEntry } from "./types";

/**
 * "Chatbot · HR Helper". A platform setting (targetType null, e.g.
 * SET_DEFAULT_QUOTA) has no target name, so it shows "Platform" alone.
 */
export function targetText(entry: AuditEntry) {
  if (entry.targetType === null) {
    return entry.targetName
      ? `${AUDIT_PLATFORM_TARGET} · ${entry.targetName}`
      : AUDIT_PLATFORM_TARGET;
  }
  const type = AUDIT_TARGET_LABEL[entry.targetType] ?? entry.targetType;
  return `${type} · ${entry.targetName ?? AUDIT_UNKNOWN}`;
}
