"use client";

import { useState } from "react";
import { Meter } from "@heroui/react";
import { runUserAction, setQuotaAction, type UserActionResult } from "@/actions/user.action";
import { AppBreadcrumb } from "@/components/layout/app-breadcrumb";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/ui/status-pill";
import { QUOTA_WARNING_PERCENT } from "@/constants/chatbot";
import {
  adminUserAvatarUrl,
  SESSION_CLIENT_LABEL,
  SIGN_UP_LABEL,
  USER_ACTION_TOAST,
  USER_ERROR_COPY,
  USER_ERROR_FALLBACK,
  USERS_SCREEN_COPY,
  type UserAction,
} from "@/constants/users";
import {
  AccountToast,
  useAccountToast,
} from "@/features/account/components/account-toast";
import { initials } from "@/features/audit-log/format";
import { SuspendUserModal } from "@/features/moderation/components/suspend-user-modal";
import { CHATBOT_STATUS_PILL_TONE } from "@/features/moderation/format";
import { useViewerTimeZone } from "@/hooks/use-viewer-time-zone";
import { cn } from "@/lib/utils";
import type { UserDetailData } from "../types";
import {
  bytesToGb,
  formatBytes,
  formatDateTimeInZone,
  formatDayInZone,
  formatLastLogin,
} from "../units";
import { SetQuotaModal } from "./set-quota-modal";
import {
  ForceLogoutModal,
  ReactivateUserModal,
  ResetMfaModal,
} from "./user-action-modals";
import { UserStatusPill } from "./user-status-pill";

type Action = "quota" | "suspend" | "reactivate" | "reset-mfa" | "logout";

const CHANNEL_NAME = {
  PUBLIC_LINK: "Public link",
  WIDGET: "Web widget",
  TELEGRAM: "Telegram",
} as const;

const headerButtonClass = "rounded-pill text-btn-sm h-11 px-5";
// The outline button uses the page color by default; the design has white.
const outlineButtonClass = cn(headerButtonClass, "bg-card");

function errorText({ errorCode }: UserActionResult) {
  return USER_ERROR_COPY[errorCode ?? ""] ?? USER_ERROR_FALLBACK;
}

/** Admin "User detail": profile, actions, usage against quota, chatbots and sessions. */
export function UserDetail({
  detail,
  serverTimeZone,
}: {
  detail: UserDetailData;
  serverTimeZone: string;
}) {
  const { user, sessions, chatbots, chatbotMessages, messagesThisMonth, defaultQuota } =
    detail;
  const timeZone = useViewerTimeZone(serverTimeZone);
  const [now] = useState(() => new Date());
  const [action, setAction] = useState<Action | null>(null);
  const toast = useAccountToast();
  const name = user.fullName ?? user.email;
  const suspended = user.status === "SUSPENDED";
  const photoUrl = adminUserAvatarUrl(user.userId, user.avatarKey);
  const person = { name, email: user.email, photoUrl };

  /**
   * Closes the pop-up, runs the save, then shows how it went. On success the
   * server action refreshes this page, so the new status and quota show.
   */
  async function save(finished: UserAction, call: () => Promise<UserActionResult>) {
    setAction(null);
    const result = await call();
    if (result.errorCode) {
      toast.show({
        tone: "danger",
        title: USERS_SCREEN_COPY.actionFailedTitle,
        description: errorText(result),
      });
      return;
    }
    toast.show({
      tone: USER_ACTION_TOAST[finished].tone ?? "success",
      title: USER_ACTION_TOAST[finished].title,
      description: USER_ACTION_TOAST[finished].description(name),
    });
  }

  const meta = [
    user.email,
    `Signed up with ${SIGN_UP_LABEL[user.signupMethod] ?? user.signupMethod}`,
    `Created ${formatDayInZone(user.createdAt, timeZone)}`,
    `Last login ${formatLastLogin(user.lastLoginAt, timeZone, now)}`,
  ].join(" · ");

  const { quota } = user;
  const storageUsedGb = bytesToGb(quota.storageUsedBytes);
  const storageLimitGb = bytesToGb(quota.maxStorageBytes);
  const storageFreeBytes = Math.max(0, quota.maxStorageBytes - quota.storageUsedBytes);

  return (
    <div>
      <PageHeader
        title="User detail"
        description="Profile, status, quota, chatbots and sessions for one user."
      />

      <div className="mt-8 flex flex-col gap-6">
        <AppBreadcrumb
          items={[
            { label: "Users", href: "/admin/users" },
            { label: name },
          ]}
        />

        <section className="bg-card rounded-card-sm border-line shadow-subtle flex flex-wrap items-center justify-between gap-6 border p-6">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar className="rounded-small size-14">
              {photoUrl && <AvatarImage src={photoUrl} alt="" />}
              <AvatarFallback className="bg-inverse text-on-inverse rounded-small text-c2 font-bold">
                {initials(name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-s1 text-ink">{name}</h2>
                <UserStatusPill status={user.status} />
              </div>
              <p className="text-c1 text-ink-body mt-1">{meta}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className={outlineButtonClass}
              onClick={() => setAction("quota")}
            >
              Set quota
            </Button>
            <Button
              type="button"
              variant="outline"
              className={outlineButtonClass}
              // An empty list means there is nothing to end. When the list failed, the button stays on.
              disabled={sessions !== null && sessions.length === 0}
              onClick={() => setAction("logout")}
            >
              Force logout all
            </Button>
            <Button
              type="button"
              variant="outline"
              className={outlineButtonClass}
              onClick={() => setAction("reset-mfa")}
            >
              Reset MFA
            </Button>
            {suspended ? (
              <Button
                type="button"
                className={cn(headerButtonClass, "bg-inverse text-on-inverse")}
                onClick={() => setAction("reactivate")}
              >
                Reactivate user
              </Button>
            ) : (
              <Button
                type="button"
                variant="destructive"
                className={headerButtonClass}
                onClick={() => setAction("suspend")}
              >
                Suspend user
              </Button>
            )}
          </div>
        </section>

        <div className="grid gap-5 md:grid-cols-3">
          <UsageCard
            title="Chatbots"
            value={`${quota.botCount} / ${quota.maxBots}`}
            used={quota.botCount}
            limit={quota.maxBots}
            note={[
              quota.botCount >= quota.maxBots
                ? "At limit"
                : `${quota.maxBots - quota.botCount} left`,
              defaultQuota &&
                quotaNote(quota.maxBots, defaultQuota.bots.defaultValue, ""),
            ]
              .filter(Boolean)
              .join(" · ")}
          />
          <UsageCard
            title="Storage"
            value={`${formatBytes(quota.storageUsedBytes)} / ${formatBytes(quota.maxStorageBytes)}`}
            used={storageUsedGb}
            limit={storageLimitGb}
            note={[
              `${formatBytes(storageFreeBytes)} free`,
              defaultQuota &&
                quotaNote(
                  quota.maxStorageBytes,
                  defaultQuota.storageBytes.defaultValue,
                  "",
                  formatBytes,
                ),
            ]
              .filter(Boolean)
              .join(" · ")}
          />
          <UsageCard
            title={`Messages this month`}
            value={
              messagesThisMonth === null
                ? "—"
                : messagesThisMonth.toLocaleString("en-US")
            }
            note={
              messagesThisMonth === null
                ? USERS_SCREEN_COPY.partFailed
                : `Across ${quota.botCount} ${quota.botCount === 1 ? "chatbot" : "chatbots"}`
            }
          />
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <ListCard
            title="Chatbots"
            subtitle={
              chatbots === null
                ? USERS_SCREEN_COPY.partFailed
                : `${chatbots.length} ${chatbots.length === 1 ? "chatbot" : "chatbots"} owned by this user`
            }
            emptyText={
              chatbots === null ? "" : `${name} has no chatbots yet.`
            }
            items={(chatbots ?? []).map((bot) => ({
              key: bot.id,
              title: bot.name,
              subtitle:
                bot.channels.length > 0
                  ? bot.channels.map((channel) => CHANNEL_NAME[channel]).join(" · ")
                  : "No channels",
              end: (
                <>
                  <span className="text-c1 text-ink-body tabular">
                    {chatbotMessages
                      ? `${(chatbotMessages[bot.id] ?? 0).toLocaleString("en-US")} msgs`
                      : "—"}
                  </span>
                  <StatusPill
                    tone={CHATBOT_STATUS_PILL_TONE[bot.status]}
                    className="text-c3 min-w-0 px-2.5 tracking-wider"
                  >
                    {bot.status}
                  </StatusPill>
                </>
              ),
            }))}
          />
          <ListCard
            title="Active sessions"
            subtitle={
              sessions === null
                ? USERS_SCREEN_COPY.partFailed
                : sessions.length === 0
                  ? "No sessions open"
                  : `${sessions.length} ${sessions.length === 1 ? "session" : "sessions"} open`
            }
            emptyText={
              sessions === null
                ? ""
                : `No active sessions. ${name} will need to sign in again on every device.`
            }
            items={(sessions ?? []).map((session) => ({
              key: session.sessionId,
              // Keycloak gives no device or location, so the app name and start time show instead.
              title:
                session.clients
                  .map((client) => SESSION_CLIENT_LABEL[client] ?? client)
                  .join(" · ") || USERS_SCREEN_COPY.sessionUnknownClient,
              subtitle: `${USERS_SCREEN_COPY.sessionStarted} ${formatDateTimeInZone(session.startedAt, timeZone)} · IP ${session.ipAddress}`,
              end: (
                <span className="text-c1 text-ink-body">
                  {formatDateTimeInZone(session.lastSeenAt, timeZone)}
                </span>
              ),
            }))}
          />
        </div>
      </div>

      <SetQuotaModal
        open={action === "quota"}
        user={person}
        quota={quota}
        defaultQuota={defaultQuota}
        onCancel={() => setAction(null)}
        onSave={(maxBots, maxStorageBytes, reason) =>
          save("quota", () =>
            setQuotaAction(user.userId, maxBots, maxStorageBytes, reason),
          )
        }
      />
      <SuspendUserModal
        open={action === "suspend"}
        owner={person}
        onCancel={() => setAction(null)}
        onConfirm={(reason) =>
          save("suspend", () => runUserAction("suspend", user.userId, reason))
        }
      />
      <ReactivateUserModal
        open={action === "reactivate"}
        user={person}
        onCancel={() => setAction(null)}
        onConfirm={(reason) =>
          save("reactivate", () =>
            runUserAction("reactivate", user.userId, reason),
          )
        }
      />
      <ResetMfaModal
        open={action === "reset-mfa"}
        user={person}
        onCancel={() => setAction(null)}
        onConfirm={(reason) =>
          save("reset-mfa", () => runUserAction("reset-mfa", user.userId, reason))
        }
      />
      <ForceLogoutModal
        open={action === "logout"}
        user={person}
        sessionCount={sessions?.length ?? null}
        onCancel={() => setAction(null)}
        onConfirm={(reason) =>
          save("logout", () => runUserAction("logout", user.userId, reason))
        }
      />

      <AccountToast toast={toast.toast} onClose={toast.close} />
    </div>
  );
}

/** "custom quota (default 5)" or "default quota". */
function quotaNote(
  limit: number,
  defaultLimit: number,
  unit: string,
  format: (value: number) => string = String,
) {
  return limit === defaultLimit
    ? "default quota"
    : `custom quota (default ${format(defaultLimit)}${unit})`;
}

/** Card with one number and, when there is a limit, a bar that turns amber then red as it fills. */
function UsageCard({
  title,
  value,
  used,
  limit,
  note,
}: {
  title: string;
  value: string;
  used?: number;
  limit?: number;
  note: string;
}) {
  const percent =
    used !== undefined && limit !== undefined
      ? limit > 0
        ? Math.min(100, (used / limit) * 100)
        : 100
      : undefined;

  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle flex flex-col gap-3 border p-6">
      <h3 className="text-p4 text-ink font-bold">{title}</h3>
      <p className="text-s1 text-ink tabular">{value}</p>
      {percent !== undefined && (
        <Meter aria-label={`${title} used`} value={percent}>
          <Meter.Track className="bg-subtle rounded-pill h-1.5">
            <Meter.Fill
              className={cn(
                "rounded-pill",
                percent >= 100
                  ? "bg-danger-text"
                  : percent >= QUOTA_WARNING_PERCENT
                    ? "bg-warning-text"
                    : "bg-inverse",
              )}
            />
          </Meter.Track>
        </Meter>
      )}
      <p className="text-c1 text-ink-body">{note}</p>
    </section>
  );
}

/** Card with a title, a count line and a list of rows split by thin lines. */
function ListCard({
  title,
  subtitle,
  emptyText,
  items,
}: {
  title: string;
  subtitle: string;
  emptyText: string;
  items: {
    key: string;
    title: string;
    subtitle: string;
    end: React.ReactNode;
  }[];
}) {
  return (
    <section className="bg-card rounded-card-sm border-line shadow-subtle border p-6">
      <h3 className="text-s1 text-ink">{title}</h3>
      <p className="text-c1 text-ink-secondary mt-1">{subtitle}</p>
      {items.length === 0 ? (
        <p className="text-c1 text-ink-body mt-4">{emptyText}</p>
      ) : (
        <ul className="border-line divide-line mt-4 divide-y border-t">
          {items.map((item) => (
            <li
              key={item.key}
              className="flex items-center justify-between gap-4 py-3"
            >
              <span className="min-w-0">
                <span className="text-p4 text-ink block font-bold">
                  {item.title}
                </span>
                <span className="text-c1 text-ink-body block">
                  {item.subtitle}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-3">
                {item.end}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
