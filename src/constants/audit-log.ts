import {
  Ban,
  CircleCheck,
  CircleSlash,
  CircleX,
  Gauge,
  KeyRound,
  LogOut,
  Plus,
  Power,
  PowerOff,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Star,
  Trash2,
  UserCheck,
  UserX,
  type LucideIcon,
} from "lucide-react";
import type { PillTone } from "@/components/ui/status-pill";

/** Every admin action the API can log (GET /api/admin/audit-logs). */
export const AUDIT_ACTIONS = [
  "FORCE_DISABLE_CHATBOT",
  "REENABLE_CHATBOT",
  "SUSPEND_USER",
  "REACTIVATE_USER",
  "APPROVE_APPEAL",
  "REJECT_APPEAL",
  "SET_QUOTA",
  "SET_DEFAULT_QUOTA",
  "RESET_MFA",
  "FORCE_LOGOUT",
  "ENABLE_MODEL",
  "DISABLE_MODEL",
  "SET_DEFAULT_MODEL",
  "SET_FALLBACK_MODEL",
  "UNSET_FALLBACK_MODEL",
  "ADD_MODEL",
  "REMOVE_MODEL",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

/** Pill color for each admin action. */
export const AUDIT_ACTION_TONE: Record<AuditAction, PillTone> = {
  FORCE_DISABLE_CHATBOT: "danger",
  REENABLE_CHATBOT: "success",
  SUSPEND_USER: "danger",
  REACTIVATE_USER: "success",
  APPROVE_APPEAL: "success",
  REJECT_APPEAL: "danger",
  SET_QUOTA: "info",
  SET_DEFAULT_QUOTA: "info",
  RESET_MFA: "warning",
  FORCE_LOGOUT: "warning",
  ENABLE_MODEL: "success",
  DISABLE_MODEL: "danger",
  SET_DEFAULT_MODEL: "info",
  SET_FALLBACK_MODEL: "info",
  UNSET_FALLBACK_MODEL: "warning",
  ADD_MODEL: "info",
  REMOVE_MODEL: "danger",
};

/** Text shown for each admin action. The design shows the action code as it is. */
export const AUDIT_ACTION_LABEL: Record<AuditAction, string> = {
  FORCE_DISABLE_CHATBOT: "FORCE_DISABLE_CHATBOT",
  REENABLE_CHATBOT: "REENABLE_CHATBOT",
  SUSPEND_USER: "SUSPEND_USER",
  REACTIVATE_USER: "REACTIVATE_USER",
  APPROVE_APPEAL: "APPROVE_APPEAL",
  REJECT_APPEAL: "REJECT_APPEAL",
  SET_QUOTA: "SET_QUOTA",
  SET_DEFAULT_QUOTA: "SET_DEFAULT_QUOTA",
  RESET_MFA: "RESET_MFA",
  FORCE_LOGOUT: "FORCE_LOGOUT",
  ENABLE_MODEL: "ENABLE_MODEL",
  DISABLE_MODEL: "DISABLE_MODEL",
  SET_DEFAULT_MODEL: "SET_DEFAULT_MODEL",
  SET_FALLBACK_MODEL: "SET_FALLBACK_MODEL",
  UNSET_FALLBACK_MODEL: "UNSET_FALLBACK_MODEL",
  ADD_MODEL: "ADD_MODEL",
  REMOVE_MODEL: "REMOVE_MODEL",
};

/** Icon for each admin action in the "Action" filter. */
export const AUDIT_ACTION_ICON: Record<AuditAction, LucideIcon> = {
  FORCE_DISABLE_CHATBOT: Ban,
  REENABLE_CHATBOT: RotateCcw,
  SUSPEND_USER: UserX,
  REACTIVATE_USER: UserCheck,
  APPROVE_APPEAL: CircleCheck,
  REJECT_APPEAL: CircleX,
  SET_QUOTA: Gauge,
  SET_DEFAULT_QUOTA: SlidersHorizontal,
  RESET_MFA: KeyRound,
  FORCE_LOGOUT: LogOut,
  ENABLE_MODEL: Power,
  DISABLE_MODEL: PowerOff,
  SET_DEFAULT_MODEL: Star,
  SET_FALLBACK_MODEL: Shuffle,
  UNSET_FALLBACK_MODEL: CircleSlash,
  ADD_MODEL: Plus,
  REMOVE_MODEL: Trash2,
};

/** What an admin action was done to, as the API names it. */
export const AUDIT_TARGET_TYPES = ["USER", "CHATBOT", "APPEAL", "MODEL"] as const;

export type AuditTargetType = (typeof AUDIT_TARGET_TYPES)[number];

/** Text shown for each target type. */
export const AUDIT_TARGET_LABEL: Record<AuditTargetType, string> = {
  USER: "User",
  CHATBOT: "Chatbot",
  APPEAL: "Appeal",
  MODEL: "Model",
};

/** Shown when targetType is null: the action changed a platform setting (SET_DEFAULT_QUOTA). */
export const AUDIT_PLATFORM_TARGET = "Platform";

/** Shown when the API has no name for an admin or a target. */
export const AUDIT_UNKNOWN = "Unknown";

export type AuditDateRange = "today" | "7d" | "30d" | "custom";

export const AUDIT_DATE_RANGES: { value: AuditDateRange; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "custom", label: "Custom range…" },
];

/** Value of "All" in the filters. */
export const AUDIT_FILTER_ALL = "all";

/** Rows on one page of the log list. */
export const AUDIT_PAGE_SIZE = 10;

/** Admins for the "Admin" filter: one page of this size (the API maximum). */
export const AUDIT_ADMINS_PAGE_SIZE = 100;

/** Shown when the log list could not be loaded, by errorCode. */
export const AUDIT_LOG_ERROR: Record<string, string> = {
  INVALID_DATE_RANGE: "The start date must be before the end date. Pick another range.",
  VALIDATION_FAILED: "These filters could not be used. Change them and try again.",
  NETWORK_ERROR: "The server could not be reached. Please try again in a moment.",
  UNAUTHENTICATED: "Your session has ended. Please sign in again.",
  UNAUTHORIZED: "Your session has ended. Please sign in again.",
  HTTP_401: "Your session has ended. Please sign in again.",
  HTTP_403: "You do not have access to the audit log.",
};

export const AUDIT_LOG_ERROR_FALLBACK =
  "Something went wrong on our side. Please try again in a moment.";

/** Error codes that mean the admin must sign in again. */
export const AUDIT_SIGNED_OUT_CODES = ["UNAUTHENTICATED", "UNAUTHORIZED", "HTTP_401"];

export const AUDIT_LOG_COPY = {
  errorTitle: "We could not load the audit log",
  retry: "Try again",
  signIn: "Sign in again",
  empty: "No log entries match these filters.",
  loading: "Loading log entries…",
  noReason: "No reason given.",
} as const;
