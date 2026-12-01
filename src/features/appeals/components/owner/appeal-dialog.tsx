"use client";

import { useEffect, useState, useTransition } from "react";
import { submitAppealAction } from "@/actions/appeal.action";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StatusPill } from "@/components/ui/status-pill";
import {
  APPEAL_APPROVED_STATUS,
  APPEAL_COPY,
  APPEAL_MESSAGE_MAX,
  APPEAL_STATUS_TONE,
} from "@/constants/appeals";
import { CHATBOT_STATUS_TONE } from "@/constants/chatbot";
import { NO_API_DATA } from "@/constants/no-api";
import { useLocale, useTranslations } from "@/i18n/client";
import type { Appeal, AppealStatus, DisableRecord } from "@/types/appeal";
import type { Chatbot } from "@/types/chatbot";
import { formatAppealDate } from "../../format";
import { type AppealStep, canSubmitAppeal, openingStep } from "../../flow";
import { AppealDetails, NoticeCard } from "./appeal-details";
import { AppealForm } from "./appeal-form";
import { AppealTimeline } from "./appeal-timeline";

/**
 * The three screens of the appeal flow:
 *
 *   reason -> why an admin disabled the chatbot, and the way to appeal it
 *   form   -> write the appeal message
 *   track  -> the review timeline and the decision
 *
 * Which one the dialog opens at comes from `openingStep` in `../../flow`:
 * an appeal that is still about this disable opens at its status, and
 * anything else starts again at the admin's reason.
 */
type Step = AppealStep;

/**
 * Why sending an appeal failed: the API's errorCode -> the message key in
 * `appeals.submitError`. A code that is not listed shows the `fallback` text.
 */
const SUBMIT_ERROR_KEY = {
  APPEAL_PENDING: "appealPending",
  APPEAL_NOT_ALLOWED: "notAllowed",
  VALIDATION_FAILED: "validation",
  CHATBOT_NOT_FOUND: "chatbotNotFound",
  UNAUTHENTICATED: "sessionEnded",
  UNAUTHORIZED: "sessionEnded",
  HTTP_401: "sessionEnded",
  NETWORK_ERROR: "network",
} as const;

function submitErrorKey(errorCode: string | undefined) {
  return errorCode && errorCode in SUBMIT_ERROR_KEY
    ? SUBMIT_ERROR_KEY[errorCode as keyof typeof SUBMIT_ERROR_KEY]
    : "fallback";
}

type AppealDialogProps = {
  open: boolean;
  /** Only the three fields this dialog shows, so both chatbot types fit. */
  chatbot: Pick<Chatbot, "id" | "name" | "status">;
  /** Null when the chatbot has no disable reason (e.g. it was cleared). */
  disabledBy: DisableRecord | null;
  /** The latest appeal, or null when the owner never sent one. */
  appeal: Appeal | null;
  /** True when the appeals could not be loaded, so no step can be trusted. */
  loadFailed?: boolean;
  onClose: () => void;
  /** Opens the resume dialog after an approved appeal. */
  onResume?: () => void;
};

/**
 * One dialog for the whole appeal flow. The frame stays, the body changes
 * with `step`, so moving between the screens does not re-open the dialog.
 */
export function AppealDialog({
  open,
  chatbot,
  disabledBy,
  appeal: initialAppeal,
  loadFailed = false,
  onClose,
  onResume,
}: AppealDialogProps) {
  const t = useTranslations("appeals");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const [appeal, setAppeal] = useState(initialAppeal);
  const [step, setStep] = useState<Step>(() =>
    openingStep(initialAppeal, chatbot.status),
  );
  // Where Cancel on the form goes back to: the status screen when the form
  // was opened from a decision, the reason screen for a first appeal.
  const [formFrom, setFormFrom] = useState<Exclude<Step, "form">>("reason");
  // True only between sending an appeal and closing the dialog, so the track
  // step can confirm the send instead of just showing a waiting notice.
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, startSending] = useTransition();

  // An appeal that is still about this disable is shown, not written again:
  // opening goes straight to its status. A chatbot with no appeal, or one
  // whose last appeal is already finished, starts at the admin's reason.
  useEffect(() => {
    if (!open) return;
    setStep(openingStep(appeal, chatbot.status));
    setJustSubmitted(false);
    setSendError(null);
    // `appeal` is deliberately left out: re-reading it here would throw the
    // owner back to the status screen while they are typing a new appeal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, chatbot.status]);

  // One pill, as in the Figma. The reason and form screens show the chatbot's
  // own status (DISABLED). On the track screen the appeal is the news: PENDING
  // and REJECTED as they are, and an approved appeal reads PAUSED, because
  // approving it is what releases the chatbot.
  const onTrack = step === "track" && appeal !== null;
  const pill = onTrack
    ? appeal.status === "APPROVED"
      ? {
          tone: CHATBOT_STATUS_TONE[APPEAL_APPROVED_STATUS],
          label: tCommon(`chatbotStatus.${APPEAL_APPROVED_STATUS}`),
        }
      : {
          tone: APPEAL_STATUS_TONE[appeal.status],
          label: t(`status.${appeal.status}`),
        }
    : {
        tone: CHATBOT_STATUS_TONE[chatbot.status],
        label: tCommon(`chatbotStatus.${chatbot.status}`),
      };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      {/* The dialog is drawn outside the page, so it sets its own language
          (this picks the Khmer or Korean font). */}
      <DialogContent
        lang={locale}
        className="rounded-card max-h-screen max-w-xl overflow-y-auto"
      >
        <DialogHeader>
          <p className="text-eyebrow text-ink-muted font-mono uppercase">
            {t(`eyebrow.${step}`)}
          </p>
          <DialogTitle className="text-h5">
            {onTrack && appeal.status === "APPROVED"
              ? t("title.approved")
              : t(`title.${step}`)}
          </DialogTitle>
          <DialogDescription asChild>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-p4 text-ink font-bold">{chatbot.name}</span>
              <StatusPill tone={pill.tone}>{pill.label}</StatusPill>
            </div>
          </DialogDescription>
        </DialogHeader>

        {loadFailed && (
          <>
            <div className="mt-5">
              <NoticeCard tone="danger" title={t("loadError.title")}>
                {t("loadError.text")}
              </NoticeCard>
            </div>
            <DialogFooter className="mt-6">
              <Button
                className="bg-inverse text-on-inverse rounded-pill h-11"
                onClick={onClose}
              >
                {tCommon("actions.close")}
              </Button>
            </DialogFooter>
          </>
        )}

        {!loadFailed && step === "reason" && (
          <ReasonStep
            disabledBy={disabledBy}
            // An appeal that is over is still worth naming here: the owner
            // appealed this chatbot before, and this is a new disable.
            finished={appeal}
            onClose={onClose}
            onSubmit={() => {
              setFormFrom("reason");
              setStep("form");
            }}
          />
        )}

        {!loadFailed && step === "form" && (
          <FormStep
            disabledBy={disabledBy}
            busy={sending}
            error={sendError}
            // Back to where the form was opened from, which is not always
            // where an appeal exists: a chatbot disabled again after a won
            // appeal starts at the reason screen.
            onCancel={() => {
              setSendError(null);
              setStep(formFrom);
            }}
            onSubmit={(message) => {
              setSendError(null);
              startSending(async () => {
                const result = await submitAppealAction(chatbot.id, message);
                if (!result.appeal) {
                  setSendError(
                    t(`submitError.${submitErrorKey(result.errorCode)}`, {
                      max: APPEAL_MESSAGE_MAX,
                    }),
                  );
                  return;
                }
                setAppeal(result.appeal);
                setJustSubmitted(true);
                setStep("track");
              });
            }}
          />
        )}

        {!loadFailed && step === "track" && appeal && (
          <TrackStep
            appeal={appeal}
            chatbotName={chatbot.name}
            justSubmitted={justSubmitted}
            canSubmitNew={canSubmitAppeal(appeal, chatbot.status)}
            onClose={onClose}
            onSubmitNew={() => {
              setFormFrom("track");
              setStep("form");
            }}
            onResume={onResume}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Why the chatbot was disabled, and what the owner can do about it. */
function ReasonStep({
  disabledBy,
  finished,
  onClose,
  onSubmit,
}: {
  disabledBy: DisableRecord | null;
  /** An earlier appeal that is already decided, or null when there is none. */
  finished: Appeal | null;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const t = useTranslations("appeals");
  const tCommon = useTranslations("common");
  const locale = useLocale();

  return (
    <>
      <div className="mt-5 flex flex-col gap-5">
        {disabledBy && (
          <NoticeCard tone="danger" title={t("reason.title")}>
            {disabledBy.reason}
          </NoticeCard>
        )}

        <AppealDetails
          rows={[
            {
              label: t("reason.disabledOn"),
              value: disabledBy?.at
                ? formatAppealDate(disabledBy.at, locale)
                : tCommon("state.noValue"),
            },
            {
              label: t("reason.disabledBy"),
              value: disabledBy?.byName || tCommon("state.noValue"),
            },
            // The quoted text stays English: it is the exact message guests see.
            { label: t("reason.guestsSee"), value: APPEAL_COPY.guestsSee },
            {
              label: t("reason.appealStatus"),
              value:
                finished && finished.reviewedAt
                  ? t("reason.previousAppeal", {
                      status: t(`status.${finished.status}`),
                      date: formatAppealDate(finished.reviewedAt, locale),
                    })
                  : t("reason.noAppealYet"),
            },
          ]}
        />

        <section className="bg-subtle rounded-small p-5">
          <h3 className="text-p4 text-ink font-bold">
            {t("reason.whatNextTitle")}
          </h3>
          <p className="text-p4 text-ink-body mt-2">{t("reason.whatNext")}</p>
        </section>
      </div>

      <DialogFooter className="mt-6">
        <Button variant="outline" className="rounded-pill h-11" onClick={onClose}>
          {tCommon("actions.close")}
        </Button>
        <Button
          className="bg-inverse text-on-inverse rounded-pill h-11"
          onClick={onSubmit}
        >
          {t("actions.submitAppeal")}
        </Button>
      </DialogFooter>
    </>
  );
}

/** The appeal message box, with the admin's reason repeated above it. */
function FormStep({
  disabledBy,
  busy,
  error,
  onCancel,
  onSubmit,
}: {
  disabledBy: DisableRecord | null;
  busy: boolean;
  /** Why the last send failed, already turned into text. */
  error: string | null;
  onCancel: () => void;
  onSubmit: (message: string) => void;
}) {
  const t = useTranslations("appeals");

  return (
    <div className="mt-5 flex flex-col gap-5">
      {disabledBy && (
        <NoticeCard tone="danger" title={t("reason.recapTitle")}>
          {disabledBy.reason}
        </NoticeCard>
      )}

      <AppealForm
        busy={busy}
        sendError={error}
        onCancel={onCancel}
        onSubmit={onSubmit}
      />
    </div>
  );
}

/** Where the appeal is in the review, and what the admin decided. */
function TrackStep({
  appeal,
  chatbotName,
  justSubmitted,
  canSubmitNew,
  onClose,
  onSubmitNew,
  onResume,
}: {
  appeal: Appeal;
  chatbotName: string;
  /** The owner just sent this appeal, so confirm it instead of only waiting. */
  justSubmitted: boolean;
  /** True when the API would accept another appeal for this chatbot. */
  canSubmitNew: boolean;
  onClose: () => void;
  onSubmitNew: () => void;
  onResume?: () => void;
}) {
  const t = useTranslations("appeals");
  const tCommon = useTranslations("common");
  const locale = useLocale();

  // A rejected appeal can be replaced, as long as the chatbot is still
  // disabled; an approved one hands the owner the Resume button. A waiting
  // appeal has nothing to do but close.
  const action =
    appeal.status === "REJECTED" && canSubmitNew
      ? { label: t("actions.submitNewAppeal"), onClick: onSubmitNew }
      : appeal.status === "APPROVED" && onResume
        ? { label: t("actions.resumeChatbot"), onClick: onResume }
        : null;

  return (
    <>
      <div className="mt-5 flex flex-col gap-5">
        {justSubmitted ? (
          <NoticeCard tone="success" title={t("track.submittedTitle")}>
            {t("track.submittedText", { name: chatbotName })}
          </NoticeCard>
        ) : appeal.status === "APPROVED" ? (
          <NoticeCard tone="success" title={t("track.approvedTitle")}>
            {t("track.approvedText", { name: chatbotName })}
          </NoticeCard>
        ) : appeal.status === "REJECTED" ? (
          <NoticeCard tone="danger" title={t("track.rejectionTitle")}>
            {appeal.rejectionReason}
          </NoticeCard>
        ) : (
          <NoticeCard tone="warning" title={t("track.waitingTitle")}>
            {t("track.waitingText")}
          </NoticeCard>
        )}

        <AppealTimeline appeal={appeal} />

        <AppealDetails
          rows={[
            // NO-API: waiting for reference (e.g. "APL-1042") on AppealResponse
            { label: t("track.appealId"), value: NO_API_DATA },
            {
              label: t("track.submitted"),
              value: formatAppealDate(appeal.submittedAt, locale),
            },
            {
              label: t("track.status"),
              // A waiting appeal says who it waits for, not just "Pending".
              value:
                appeal.status === "PENDING"
                  ? t("track.waitingTitle")
                  : t(`status.${appeal.status}`),
              tone: STATUS_TONE[appeal.status],
            },
          ]}
        />

        {/* The decision screens drop the message: the reason an admin gave is
            the point there, and the modal stays short. */}
        {appeal.status === "PENDING" && (
          <section className="bg-subtle rounded-small p-5">
            <h3 className="text-p4 text-ink font-bold">
              {t("track.yourMessage")}
            </h3>
            <p className="text-p4 text-ink-body mt-2 whitespace-pre-line">
              {appeal.message}
            </p>
          </section>
        )}
      </div>

      <DialogFooter className="mt-6">
        {action ? (
          <>
            <Button
              variant="outline"
              className="rounded-pill h-11"
              onClick={onClose}
            >
              {tCommon("actions.close")}
            </Button>
            <Button
              className="bg-inverse text-on-inverse rounded-pill h-11"
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          </>
        ) : (
          <Button
            className="bg-inverse text-on-inverse rounded-pill h-11"
            onClick={onClose}
          >
            {tCommon("actions.close")}
          </Button>
        )}
      </DialogFooter>
    </>
  );
}

/** Color of the "Status" value in the facts list. */
const STATUS_TONE: Record<AppealStatus, "warning" | "danger" | "success"> = {
  PENDING: "warning",
  REJECTED: "danger",
  APPROVED: "success",
};
