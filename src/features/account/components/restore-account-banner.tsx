"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Clock } from "lucide-react";
import { restoreMyAccount } from "@/actions/account.action";
import { Button } from "@/components/ui/button";
import { DELETE_GRACE_DAYS, type RestoreErrorCode } from "@/constants/account";
import { ACCOUNT_URL, RETURN_TO_PARAM, SESSION_EXPIRED_URL } from "@/constants/auth";
import { formatDate } from "@/features/account/format";
import { useLocale, useTranslations } from "@/i18n/client";
import { buttonStyles } from "@/features/account/styles";
import type { AccountToastData } from "./account-toast";

/** "2026-11-05T10:00:00Z" → the date the account is deleted for good, as "2026-11-12". */
function deleteOnDate(requestedAt: string) {
  const time = new Date(requestedAt).getTime() + DELETE_GRACE_DAYS * 24 * 60 * 60 * 1000;
  return new Date(time).toISOString().slice(0, 10);
}

/** Red banner on the Profile tab while the account is waiting to be deleted. */
export function RestoreAccountBanner({
  deletionRequestedAt,
  onToast,
}: {
  deletionRequestedAt: string | null;
  onToast: (toast: AccountToastData) => void;
}) {
  const t = useTranslations("account");
  const locale = useLocale();
  const router = useRouter();
  const [restoring, setRestoring] = useState(false);

  async function restore() {
    setRestoring(true);
    let errorCode: RestoreErrorCode | undefined;
    try {
      ({ errorCode } = await restoreMyAccount());
    } catch {
      // The request never reached our server, such as when the network is down.
      errorCode = "RESTORE_FAILED";
    }
    setRestoring(false);

    if (errorCode === "UNAUTHENTICATED") {
      router.push(
        `${SESSION_EXPIRED_URL}?${RETURN_TO_PARAM}=${encodeURIComponent(ACCOUNT_URL)}`,
      );
      return;
    }
    if (errorCode) {
      onToast({ tone: "danger", title: t(`errors.restore.${errorCode}`) });
      return;
    }
    onToast({ tone: "success", title: t("restore.success") });
  }

  return (
    <div
      role="alert"
      className="bg-danger-tint border-danger-text/30 rounded-card-sm mb-7 flex flex-wrap items-center gap-4 border px-5 py-4"
    >
      <span
        aria-hidden
        className="bg-danger-text/20 text-danger-text rounded-pill flex size-12 shrink-0 items-center justify-center"
      >
        <Clock className="size-5" />
      </span>
      <div className="min-w-0 flex-1 basis-80">
        <p className="text-s2 text-danger-text">{t("restore.title")}</p>
        {deletionRequestedAt && (
          <p className="text-p3 text-ink-body">
            {t("restore.body", {
              date: formatDate(deleteOnDate(deletionRequestedAt), locale),
            })}
          </p>
        )}
      </div>
      <Button
        type="button"
        onClick={restore}
        disabled={restoring}
        className={buttonStyles.primary}
      >
        {restoring ? t("restore.restoring") : t("restore.action")}
      </Button>
    </div>
  );
}
