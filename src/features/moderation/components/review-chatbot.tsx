"use client";

import { useState } from "react";
import { Cpu, FileText } from "lucide-react";
import {
  runModerationAction,
  type ModerationActionKind,
  type ModerationActionResult,
} from "@/actions/moderation.action";
import { AppBreadcrumb } from "@/components/layout/app-breadcrumb";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/ui/status-pill";
import {
  MODERATION_CHANNEL_LABEL,
  MODERATION_COPY,
  MODERATION_ERROR_COPY,
  MODERATION_ERROR_FALLBACK,
  MODERATION_SCREEN_COPY,
} from "@/constants/moderation";
import { REPORT_REASON_COLOR } from "@/constants/reports";
import { USER_ACTION_TOAST } from "@/constants/users";
import {
  AccountToast,
  useAccountToast,
} from "@/features/account/components/account-toast";
import { initials } from "@/features/audit-log/format";
import { ReactivateUserModal } from "@/features/users/components/user-action-modals";
import { useViewerTimeZone } from "@/hooks/use-viewer-time-zone";
import { citedSources, formatDayInZone } from "../dates";
import { CHATBOT_STATUS_PILL_TONE } from "../format";
import type { ModerationReview } from "../types";
import { ForceDisableModal } from "./force-disable-modal";
import { ReenableChatbotModal } from "./reenable-chatbot-modal";
import { SuspendUserModal } from "./suspend-user-modal";

type Action = "suspend" | "reactivate" | "disable" | "reenable";

const UNKNOWN_OWNER = { name: "—", email: "—" };

function errorText({ errorCode }: ModerationActionResult) {
  return MODERATION_ERROR_COPY[errorCode ?? ""] ?? MODERATION_ERROR_FALLBACK;
}

/** Admin "Review chatbot": the reported answers and the documents they used as sources. */
export function ReviewChatbot({
  review,
  serverTimeZone,
}: {
  review: ModerationReview;
  serverTimeZone: string;
}) {
  const { chatbot, owner, reports, openReports } = review;
  const { status } = chatbot;
  const timeZone = useViewerTimeZone(serverTimeZone);
  const [action, setAction] = useState<Action | null>(null);
  const toast = useAccountToast();
  const person = owner ?? UNKNOWN_OWNER;

  // Disable is only for ACTIVE or PAUSED. DISABLED shows Re-enable. DRAFT and PENDING show neither.
  const canDisable = status === "ACTIVE" || status === "PAUSED";
  const canReenable = status === "DISABLED";

  // Reports come newest first.
  const lastReport = reports?.[0] ? formatDayInZone(reports[0].createdAt, timeZone) : "—";
  const channels = chatbot.channels
    .map((c) => MODERATION_CHANNEL_LABEL[c])
    .join(", ");
  const sources = citedSources(reports ?? []);

  /**
   * Closes the pop-up, runs the save, then shows how it went. On success the
   * server action refreshes this page, so the new status shows.
   */
  async function run(
    kind: ModerationActionKind,
    id: string,
    reason: string,
    success: { tone: "success" | "danger"; title: string; description?: string },
  ) {
    setAction(null);
    const result = await runModerationAction(kind, id, reason);
    if (result.errorCode) {
      toast.show({
        tone: "danger",
        title: MODERATION_SCREEN_COPY.actionFailedTitle,
        description: errorText(result),
      });
      return;
    }
    toast.show(success);
  }

  return (
    <div>
      <PageHeader
        title="Review chatbot"
        description="Reported answers and the documents used as sources."
      />

      <div className="mt-8 flex flex-col gap-6">
        <AppBreadcrumb
          items={[
            { label: "Moderation", href: "/admin/moderation" },
            { label: chatbot.name },
          ]}
        />

        <section className="bg-card rounded-card-sm border-line shadow-subtle flex flex-wrap items-center justify-between gap-6 border p-6">
          <div className="flex flex-wrap items-center gap-5">
            <span className="bg-info-tint text-info-text rounded-small flex size-14 shrink-0 items-center justify-center">
              <Cpu className="size-7" aria-hidden />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-s1 text-ink">{chatbot.name}</h2>
                <StatusPill
                  tone={CHATBOT_STATUS_PILL_TONE[status]}
                  className="text-c3 min-w-0 px-2.5 tracking-wider"
                >
                  {status}
                </StatusPill>
              </div>
              <p className="text-p3 text-ink-secondary mt-1">
                {openReports ?? "—"} open reports · last report {lastReport}
                {channels && ` · ${channels}`}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Avatar size="lg">
                <AvatarFallback className="bg-info-tint text-info-text text-c2 font-bold">
                  {owner ? initials(owner.name) : "?"}
                </AvatarFallback>
              </Avatar>
              <span className="flex flex-col">
                <span className="text-p4 text-ink font-bold">{person.name}</span>
                <span className="text-c1 text-ink-secondary">{person.email}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {/* Without the owner there is no way to know their status. */}
            {owner && (
              <Button
                type="button"
                variant="outline"
                className="rounded-pill text-btn-md h-12 px-6"
                onClick={() => setAction(owner.suspended ? "reactivate" : "suspend")}
              >
                {owner.suspended ? "Reactivate user" : "Suspend user"}
              </Button>
            )}
            {canDisable && (
              <Button
                type="button"
                className="bg-inverse text-on-inverse rounded-pill text-btn-md h-12 px-6"
                onClick={() => setAction("disable")}
              >
                Force disable chatbot
              </Button>
            )}
            {canReenable && (
              <Button
                type="button"
                className="bg-inverse text-on-inverse rounded-pill text-btn-md h-12 px-6"
                onClick={() => setAction("reenable")}
              >
                Re-enable chatbot
              </Button>
            )}
          </div>
        </section>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_28rem]">
          <section className="bg-card rounded-card-sm border-line shadow-subtle border p-8">
            <h2 className="text-h5 text-ink">Reported answers</h2>
            <p className="text-p3 text-ink-secondary mt-1">
              {reports === null
                ? MODERATION_SCREEN_COPY.partFailed
                : `${openReports ?? reports.length} open · question, answer, reason and comment`}
            </p>

            <ul className="mt-6 flex flex-col gap-3">
              {(reports ?? []).map((report) => (
                <li
                  key={report.reportId}
                  className="border-line rounded-small border px-5 py-4"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span
                      className={`text-c2 font-mono tracking-widest uppercase ${REPORT_REASON_COLOR[report.type]}`}
                    >
                      {report.type}
                    </span>
                    <span className="text-c1 text-ink-secondary">
                      {MODERATION_CHANNEL_LABEL[report.channelType]} ·{" "}
                      {formatDayInZone(report.createdAt, timeZone)}
                    </span>
                  </div>
                  <p className="text-p3 text-ink mt-3 font-bold">
                    Q: {report.question}
                  </p>
                  <p className="text-p3 text-ink-body mt-2">A: {report.answer}</p>
                  <p className="text-p3 text-ink-secondary mt-2">
                    Comment: {report.comment || MODERATION_SCREEN_COPY.noComment}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-card rounded-card-sm border-line shadow-subtle border p-8">
            <h2 className="text-s1 text-ink">Documents used as sources</h2>
            <p className="text-p3 text-ink-secondary mt-1">
              Sources cited in the reported answers
            </p>

            {reports !== null && sources.length === 0 && (
              <p className="text-p3 text-ink-secondary mt-6">
                {MODERATION_SCREEN_COPY.noSources}
              </p>
            )}
            <ul className="mt-6 flex flex-col gap-3">
              {sources.map((source) => (
                <li
                  key={source.documentId}
                  className="border-line rounded-small flex items-center gap-3 border p-3"
                >
                  <span className="bg-info-tint text-info-text rounded-small flex size-11 shrink-0 items-center justify-center">
                    <FileText className="size-5" aria-hidden />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-p4 text-ink truncate font-bold">
                      {source.documentName}
                    </span>
                    {/* The API has no file type; the page is inside the location label. */}
                    <span className="text-c1 text-ink-secondary">
                      {[
                        source.locations.join(", "),
                        `cited in ${source.citedIn} ${source.citedIn === 1 ? "report" : "reports"}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {owner && (
        <>
          <SuspendUserModal
            open={action === "suspend"}
            owner={owner}
            onConfirm={(reason) =>
              run("suspend", chatbot.ownerId, reason, {
                tone: "danger",
                title: USER_ACTION_TOAST.suspend.title,
                description: USER_ACTION_TOAST.suspend.description(owner.name),
              })
            }
            onCancel={() => setAction(null)}
          />
          <ReactivateUserModal
            open={action === "reactivate"}
            user={owner}
            onConfirm={(reason) =>
              run("reactivate", chatbot.ownerId, reason, {
                tone: "success",
                title: USER_ACTION_TOAST.reactivate.title,
                description: USER_ACTION_TOAST.reactivate.description(owner.name),
              })
            }
            onCancel={() => setAction(null)}
          />
        </>
      )}
      <ForceDisableModal
        open={action === "disable"}
        chatbotName={chatbot.name}
        status={status}
        onConfirm={(reason) =>
          run("disable", chatbot.id, reason, {
            tone: "danger",
            title: `${chatbot.name} disabled`,
            description: MODERATION_COPY.disabledToast,
          })
        }
        onCancel={() => setAction(null)}
      />
      <ReenableChatbotModal
        open={action === "reenable"}
        chatbotName={chatbot.name}
        owner={person}
        onConfirm={(reason) =>
          run("reenable", chatbot.id, reason, {
            tone: "success",
            title: `${chatbot.name} re-enabled`,
          })
        }
        onCancel={() => setAction(null)}
      />

      <AccountToast toast={toast.toast} onClose={toast.close} />
    </div>
  );
}
