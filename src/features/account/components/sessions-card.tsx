"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Info, Monitor, Smartphone } from "lucide-react";
import { Card } from "@heroui/react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { SessionErrorCode } from "@/constants/account";
import { RETURN_TO_PARAM, SESSION_EXPIRED_URL } from "@/constants/auth";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { logOutOtherSessions, logOutSession } from "@/features/account/api";
import { buttonStyles, cardStyles } from "@/features/account/styles";
import type { AccountSession } from "@/features/account/types";
import { RowIcon } from "./account-card";
import type { AccountToastData } from "./account-toast";
import { ConfirmDetails, DangerConfirmDialog } from "./danger-confirm-dialog";
import { AccountPill } from "./on-off-pill";

type LogOutResult = { errorCode?: SessionErrorCode };

/** MOCK (demo mode only): used when no real log out calls are passed in. Both real pages pass Keycloak ones. */
const mockLogOut = {
  one: async (id: string): Promise<LogOutResult> => {
    await logOutSession(id);
    return {};
  },
  others: async (): Promise<LogOutResult> => {
    await logOutOtherSessions();
    return {};
  },
};

function DeviceIcon({ session }: { session: AccountSession }) {
  return session.kind === "mobile" ? <Smartphone /> : <Monitor />;
}

/**
 * "Active sessions" card: devices signed in, with Log out and Log out all others.
 * The table looks the same on the user and admin pages. `variant` only sets the toast color.
 */
export function SessionsCard({
  sessions: initial,
  onToast,
  variant = "user",
  logOut = mockLogOut,
  returnTo,
}: {
  sessions: AccountSession[];
  onToast: (toast: AccountToastData) => void;
  variant?: "user" | "admin";
  /** Real log out calls. Leave out to use the mock. */
  logOut?: {
    one: (id: string) => Promise<LogOutResult>;
    others: () => Promise<LogOutResult>;
  };
  /** Page to come back to after signing in again, when the token expired. */
  returnTo?: string;
}) {
  const t = useTranslations("account");
  const router = useRouter();
  const [sessions, setSessions] = useState(initial);
  const [target, setTarget] = useState<AccountSession | null>(null);
  const [allOpen, setAllOpen] = useState(false);

  const others = sessions.filter((s) => !s.current);
  // Red on the admin page, like the other admin actions that cut off a session.
  const logoutTone = variant === "admin" ? "danger" : "success";

  /** True when the call worked. Otherwise shows the error, or asks to sign in again. */
  async function handled(call: () => Promise<LogOutResult>) {
    let errorCode: SessionErrorCode | undefined;
    try {
      ({ errorCode } = await call());
    } catch {
      // The call never reached our server, such as when the network is down.
      errorCode = "SESSION_LOGOUT_FAILED";
    }
    if (errorCode === "UNAUTHENTICATED") {
      const back = returnTo ? `?${RETURN_TO_PARAM}=${encodeURIComponent(returnTo)}` : "";
      router.push(`${SESSION_EXPIRED_URL}${back}`);
      return false;
    }
    if (errorCode) {
      onToast({ tone: "danger", title: t(`errors.session.${errorCode}`) });
      return false;
    }
    return true;
  }

  const headClass = "text-eyebrow text-on-inverse h-11 font-mono uppercase";

  return (
    <Card render={(props) => <section {...props} />} className={cn(cardStyles, "overflow-hidden p-0")}>
      <div className="flex flex-wrap items-start justify-between gap-4 px-6 py-6">
        <div>
          <h2 className="text-s1 text-ink">{t("sessions.title")}</h2>
          <p className="text-p3 text-ink-secondary mt-1">
            {others.length === 0
              ? t("sessions.onlyThis")
              : t("sessions.signedIn", { count: sessions.length })}
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setAllOpen(true)}
          disabled={others.length === 0}
          className={buttonStyles.dangerOutline}
        >
          {t("sessions.logOutOthers")}
        </Button>
      </div>

      <Table className="text-p3">
        <TableHeader>
          <TableRow className="border-line bg-inverse hover:bg-inverse">
            <TableHead className={cn(headClass, "px-6")}>{t("sessions.device")}</TableHead>
            <TableHead className={cn(headClass, "px-4")}>{t("sessions.address")}</TableHead>
            <TableHead className={cn(headClass, "px-4")}>{t("sessions.lastActive")}</TableHead>
            <TableHead className="h-11 px-6">
              <span className="sr-only">{t("sessions.actions")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sessions.map((s) => (
            <TableRow key={s.id} className="border-line hover:bg-transparent">
              <TableCell className="px-6 py-5">
                <div className="flex items-center gap-4">
                  <RowIcon tone={s.current ? "success" : "neutral"}>
                    <DeviceIcon session={s} />
                  </RowIcon>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-s2 text-ink">{s.name}</span>
                      {s.current && <AccountPill tone="success">{t("sessions.live")}</AccountPill>}
                    </div>
                    <span className="text-p3 text-ink-secondary">{s.device}</span>
                  </div>
                </div>
              </TableCell>
              <TableCell className="px-4 py-5">
                <span className="text-p4 text-ink block">{s.location}</span>
                {s.ip && <span className="text-c1 text-ink-secondary">{s.ip}</span>}
              </TableCell>
              <TableCell
                className={cn("text-p4 px-4 py-5", s.current ? "text-success-text" : "text-ink")}
              >
                {s.lastActive}
              </TableCell>
              <TableCell className="px-6 py-5 text-right">
                {s.current ? (
                  <span className="text-p3 text-ink-secondary">{t("sessions.thisDevice")}</span>
                ) : (
                  <Button
                    type="button"
                    onClick={() => setTarget(s)}
                    aria-label={t("sessions.logOutName", { name: s.name })}
                    className={cn(buttonStyles.dangerOutline, "h-9 px-4")}
                  >
                    {t("sessions.logOut")}
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <p className="border-line text-p3 text-ink-body flex items-center gap-2 border-t px-6 py-4">
        <Info aria-hidden className="text-ink-secondary size-4 shrink-0" />
        {t("sessions.tip")}
      </p>

      <DangerConfirmDialog
        open={!!target}
        title={t("sessions.logOutDialog.title", { name: target?.name ?? "" })}
        description={t("sessions.logOutDialog.description")}
        confirmLabel={t("sessions.logOutDialog.confirm")}
        onClose={() => setTarget(null)}
        onConfirm={async () => {
          if (!target) return;
          const ok = await handled(() => logOut.one(target.id));
          setTarget(null);
          if (!ok) return;
          setSessions((list) => list.filter((s) => s.id !== target.id));
          onToast({ tone: logoutTone, title: t("sessions.toast.loggedOut"), description: target.name });
        }}
      >
        {target && (
          <ConfirmDetails
            rows={[
              { label: t("sessions.device"), value: `${target.name} · ${target.device}` },
              { label: t("sessions.location"), value: target.location },
              { label: t("sessions.lastActive"), value: target.lastActive },
            ]}
          />
        )}
      </DangerConfirmDialog>

      <DangerConfirmDialog
        open={allOpen}
        title={t("sessions.logOutAllDialog.title")}
        description={t("sessions.logOutAllDialog.description", { count: others.length })}
        confirmLabel={t("sessions.logOutAllDialog.confirm", { count: others.length })}
        onClose={() => setAllOpen(false)}
        onConfirm={async () => {
          const count = others.length;
          const ok = await handled(logOut.others);
          setAllOpen(false);
          if (!ok) return;
          setSessions((list) => list.filter((s) => s.current));
          onToast({
            tone: logoutTone,
            title: t("sessions.toast.othersLoggedOut"),
            description: t("sessions.toast.othersDescription", { count }),
          });
        }}
      >
        <ul className="mt-6 flex flex-col gap-4">
          {others.map((s) => (
            <li key={s.id} className="text-p4 text-ink flex items-center gap-3">
              <span aria-hidden className="text-ink-secondary [&_svg]:size-5">
                <DeviceIcon session={s} />
              </span>
              {s.name} · {s.device}
            </li>
          ))}
        </ul>
      </DangerConfirmDialog>
    </Card>
  );
}
