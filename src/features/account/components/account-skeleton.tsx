"use client"; // AccountCard and HeroUI Card take function props, which only work on the client

import Image from "next/image";
import { PageHeader } from "@/components/layout/page-header";
import {
  ChevronDown,
  CircleCheck,
  Info,
  KeyRound,
  ScanQrCode,
  ShieldCheck,
  Trash2,
  Undo2,
  Upload,
  Zap,
} from "lucide-react";
import { Button as HeroButton, Card } from "@heroui/react";
import { GithubIcon } from "@/components/icons/github-icon";
import { Button } from "@/components/ui/button";
import { SkeletonBlock } from "@/components/ui/skeleton-block";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DELETE_GRACE_DAYS, MFA_CODE_LENGTH, UI_LANGUAGES } from "@/constants/account";
import { GUEST_MESSAGES } from "@/constants/messages";
import { buttonStyles, cardStyles } from "@/features/account/styles";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { AccountCard, DetailRow, RowIcon } from "./account-card";
import { AccountColumns, AccountScreen } from "./account-screen";

// Loading screens for the account pages. Only values that come from the API
// (names, emails, dates, numbers, on/off pills, session rows) are grey blocks.
// Everything else (titles, fixed text, labels, icons, buttons) looks like the
// real page, with the label most accounts see. Controls sit inside `inert`
// so they cannot be used before the page loads.

/** Wrapper that tells screen readers the page is loading. */
function Loading({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-label={label} aria-busy="true">
      {children}
    </div>
  );
}

/** Grey block that can sit inside a line of text (a <span>, so it is valid inside <p>). */
function InlineBlock({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "skeleton-shimmer bg-skeleton rounded-tag inline-block align-middle",
        className,
      )}
    />
  );
}

/** Stands in a text for a value that is still loading. */
const SLOT = "\u0000";

/**
 * A line of text with a grey block where the value will be. The text is asked
 * for with `mark` as the value, so the block lands where each language puts it.
 */
function TextWithBlock({
  text,
  mark = SLOT,
  className,
}: {
  text: string;
  mark?: string;
  className: string;
}) {
  const at = text.indexOf(mark);
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <InlineBlock className={className} />
      {text.slice(at + mark.length)}
    </>
  );
}

/** Empty input frame (same look as the real input) with a grey line for the value from the API. */
function InputFrame({ readOnly = false, children }: { readOnly?: boolean; children?: React.ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-input border-line flex h-12 w-full min-w-0 items-center gap-2 border px-4",
        readOnly ? "bg-subtle" : "bg-card",
      )}
    >
      {children ?? <SkeletonBlock className="h-4 w-40 max-w-full" />}
    </div>
  );
}

/**
 * Icon, title, one line of text and a real button (password, MFA rows).
 * `pill` adds a grey pill for the on/off value. Leave `line` out when the line
 * only shows a value from the API and the page should have no grey there.
 */
function SettingRow({
  icon,
  title,
  pill = false,
  line,
  button,
}: {
  icon: React.ReactNode;
  title: string;
  pill?: boolean;
  line?: React.ReactNode;
  button: React.ReactNode;
}) {
  return (
    <div className="border-line mt-5 flex flex-wrap items-center gap-4 border-t pt-5">
      <RowIcon>{icon}</RowIcon>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="text-s2 text-ink">{title}</h3>
          {pill && <SkeletonBlock className="rounded-pill h-5 w-10" />}
        </div>
        {line && <p className="text-p3 text-ink-body">{line}</p>}
      </div>
      <div inert>{button}</div>
    </div>
  );
}

/** Rows of a read-only details list: real labels, grey values. */
function DetailRowsSkeleton({ rows }: { rows: { label: string; width: string }[] }) {
  return (
    <dl className="mt-5">
      {rows.map((row) => (
        <DetailRow key={row.label} label={row.label}>
          <SkeletonBlock className={cn("ml-auto h-4", row.width)} />
        </DetailRow>
      ))}
    </dl>
  );
}

/** Real "Change password" button (the label most accounts see). */
function ChangePasswordButton() {
  const t = useTranslations("account.password");
  return (
    <Button type="button" className={buttonStyles.outline}>
      {t("change")}
    </Button>
  );
}

/* ---------- Profile ---------- */

export function ProfileSkeleton() {
  const t = useTranslations("account");
  const tCommon = useTranslations("common");
  return (
    <Loading label={t("loading.profile")}>
      <AccountScreen
        section={t("tabs.profile")}
        title={t("tabs.profile")}
        description={t("descriptions.profile")}
        actions={
          // Disabled on the real page too, until a field changes.
          <div inert className="contents">
            <Button disabled className={cn(buttonStyles.outline, "text-btn-md h-12 px-7")}>
              {t("profile.discard")}
            </Button>
            <Button disabled className={cn(buttonStyles.primary, "text-btn-md h-12 px-7")}>
              {tCommon("actions.saveChanges")}
            </Button>
          </div>
        }
      >
        <AccountColumns
          main={
            <AccountCard
              title={t("profile.infoTitle")}
              description={t("profile.infoDescription")}
            >
              {/* Photo */}
              <div className="bg-subtle rounded-card-sm mt-5 flex flex-wrap items-center gap-4 p-5">
                <SkeletonBlock className="rounded-pill size-20 shrink-0" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <SkeletonBlock className="h-5 w-40 max-w-full" />
                  <SkeletonBlock className="h-3.5 w-52 max-w-full" />
                </div>
                {/* Most accounts have a photo, so the button says "Change photo". */}
                <div inert>
                  <Button type="button" className={buttonStyles.outline}>
                    <Upload aria-hidden />
                    {t("profile.changePhoto")}
                  </Button>
                </div>
              </div>

              <div inert className="mt-6 grid gap-x-6 gap-y-6 md:grid-cols-2">
                <div>
                  <p className="text-s2 text-ink mb-2">{t("profile.fullName")}</p>
                  <InputFrame />
                </div>

                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <p className="text-s2 text-ink">{t("profile.email")}</p>
                  </div>
                  <div className="flex gap-3">
                    {/* The real email input is read-only. */}
                    <InputFrame readOnly>
                      <SkeletonBlock className="h-4 w-48 max-w-full" />
                    </InputFrame>
                    <Button
                      type="button"
                      className={cn(buttonStyles.outline, "text-btn-md h-12 px-7")}
                    >
                      {t("profile.change")}
                    </Button>
                  </div>
                  <p className="text-p3 text-ink-body mt-2">
                    {t("profile.emailHint")}
                  </p>
                </div>

                <div>
                  <p className="text-s2 text-ink mb-2">{t("profile.language")}</p>
                  {/* Same look as the language switch, with nothing picked yet. */}
                  <div className="rounded-pill bg-subtle grid w-full grid-cols-3 gap-1 p-1">
                    {UI_LANGUAGES.map((l) => (
                      <span
                        key={l.value}
                        className={cn(
                          "rounded-pill text-p4 text-ink-body flex h-11 items-center justify-center",
                          l.value === "km" && "font-khmer",
                        )}
                      >
                        {l.label}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-s2 text-ink mb-2">{t("profile.timezone")}</p>
                  {/* Same look as the Timezone select; the chosen zone comes from the API. */}
                  <div className="bg-card text-p1 rounded-input border-line flex h-12 w-full items-center gap-2 border px-4">
                    <span className="min-w-0 flex-1">
                      <SkeletonBlock className="h-4 w-44 max-w-full" />
                    </span>
                    <ChevronDown aria-hidden />
                  </div>
                </div>
              </div>
            </AccountCard>
          }
          side={
            <>
              <section className="bg-card rounded-card-sm border-line shadow-subtle flex items-center gap-4 border p-5">
                <span
                  aria-hidden
                  className="border-line text-ink-secondary rounded-pill flex size-12 shrink-0 items-center justify-center border"
                >
                  <ShieldCheck className="size-5" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-s2 text-ink">{t("profile.role")}</h2>
                    <SkeletonBlock className="rounded-pill h-4 w-12" />
                  </div>
                  <p className="text-p3 text-ink-secondary">
                    {t("profile.roleHint")}
                  </p>
                </div>
              </section>

              <AccountCard title={t("profile.detailsTitle")} description={t("profile.detailsDescription")}>
                <DetailRowsSkeleton
                  rows={[
                    { label: t("profile.memberSince"), width: "w-24" },
                    { label: t("profile.signInMethods"), width: "w-28" },
                    { label: t("shared.mfa"), width: "w-8" },
                    { label: t("profile.status"), width: "w-14" },
                    { label: t("profile.chatbots"), width: "w-12" },
                  ]}
                />
              </AccountCard>
            </>
          }
        />
      </AccountScreen>
    </Loading>
  );
}

/* ---------- Security ---------- */

export function SecuritySkeleton() {
  const t = useTranslations("account");
  return (
    <Loading label={t("loading.security")}>
      <AccountScreen
        section={t("tabs.security")}
        title={t("tabs.security")}
        description={
          <TextWithBlock
            text={t("descriptions.security", { email: SLOT })}
            className="h-3.5 w-40"
          />
        }
      >
        <AccountColumns
          main={
            <>
              {/* Text and button for the most common case: the account has a password. */}
              <AccountCard
                title={t("shared.password")}
                description={t("password.descriptionHas")}
              >
                <SettingRow
                  icon={<KeyRound />}
                  title={t("shared.password")}
                  pill
                  line={
                    <TextWithBlock
                      text={t("password.lastChanged", { date: SLOT })}
                      className="h-3.5 w-24"
                    />
                  }
                  button={<ChangePasswordButton />}
                />
              </AccountCard>

              {/* Text and button for the most common case: MFA is not set up yet. */}
              <AccountCard
                title={t("shared.mfa")}
                description={t("security.mfaDescription", { digits: MFA_CODE_LENGTH })}
              >
                <SettingRow
                  icon={<ScanQrCode />}
                  title={t("security.authenticator")}
                  pill
                  line={t("security.mfaApps")}
                  button={
                    <Button type="button" className={buttonStyles.primary}>
                      {t("security.setUp")}
                    </Button>
                  }
                />
              </AccountCard>
            </>
          }
          side={
            <AccountCard
              title={t("security.overview")}
              description={
                <TextWithBlock
                  text={t("security.protectionsOn", { on: SLOT, total: 2 })}
                  className="h-3.5 w-3"
                />
              }
            >
              <DetailRowsSkeleton
                rows={[
                  { label: t("shared.password"), width: "w-10" },
                  { label: t("shared.mfa"), width: "w-10" },
                  { label: t("sessions.title"), width: "w-16" },
                ]}
              />
            </AccountCard>
          }
        />
      </AccountScreen>
    </Loading>
  );
}

/* ---------- Sessions ---------- */

/**
 * Same shape as SessionsCard: title, table with fixed headers, grey rows, note.
 * `showCount` adds the "N devices signed in" line with a grey number. The admin
 * page leaves it out, so only the table rows are grey there.
 */
function SessionsCardSkeleton({ rows = 3, showCount = true }: { rows?: number; showCount?: boolean }) {
  const t = useTranslations("account.sessions");
  const headClass = "text-eyebrow text-on-inverse h-11 font-mono uppercase";

  return (
    <Card
      className={cn(cardStyles, "overflow-hidden p-0")}
    >
      <div className="flex flex-wrap items-start justify-between gap-4 px-6 py-6">
        <div>
          <h2 className="text-s1 text-ink">{t("title")}</h2>
          {showCount && (
            <p className="text-p3 text-ink-secondary mt-1">
              {/* Asked for with 2 devices: the "2" is where the grey number goes. */}
              <TextWithBlock
                text={t("signedIn", { count: 2 })}
                mark="2"
                className="h-3.5 w-3"
              />
            </p>
          )}
        </div>
        <div inert>
          <Button type="button" className={buttonStyles.dangerOutline}>
            {t("logOutOthers")}
          </Button>
        </div>
      </div>

      <Table className="text-p3">
        <TableHeader>
          <TableRow className="border-line bg-inverse hover:bg-inverse">
            <TableHead className={cn(headClass, "px-6")}>{t("device")}</TableHead>
            <TableHead className={cn(headClass, "px-4")}>{t("address")}</TableHead>
            <TableHead className={cn(headClass, "px-4")}>{t("lastActive")}</TableHead>
            <TableHead className="h-11 px-6">
              <span className="sr-only">{t("actions")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rows }, (_, row) => (
            <TableRow key={row} className="border-line hover:bg-transparent">
              <TableCell className="px-6 py-5">
                <div className="flex items-center gap-4">
                  <SkeletonBlock className="rounded-pill size-12 shrink-0" />
                  <div className="flex flex-col gap-2">
                    <SkeletonBlock className="h-4 w-36" />
                    <SkeletonBlock className="h-3.5 w-24" />
                  </div>
                </div>
              </TableCell>
              <TableCell className="px-4 py-5">
                <div className="flex flex-col gap-2">
                  <SkeletonBlock className="h-4 w-28" />
                  <SkeletonBlock className="h-3 w-24" />
                </div>
              </TableCell>
              <TableCell className="px-4 py-5">
                <SkeletonBlock className="h-4 w-24" />
              </TableCell>
              {/* The row button depends on the session, so it is left out. */}
              <TableCell className="px-6 py-5" />
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <p className="border-line text-p3 text-ink-body flex items-center gap-2 border-t px-6 py-4">
        <Info aria-hidden className="text-ink-secondary size-4 shrink-0" />
        {t("tip")}
      </p>
    </Card>
  );
}

export function SessionsSkeleton() {
  const t = useTranslations("account");
  return (
    <Loading label={t("loading.sessions")}>
      <AccountScreen
        section={t("tabs.sessions")}
        title={t("tabs.sessions")}
        description={t("descriptions.sessions")}
      >
        <SessionsCardSkeleton />
      </AccountScreen>
    </Loading>
  );
}

/* ---------- Linked accounts ---------- */

const PROVIDERS = [
  { key: "google", name: "Google" },
  { key: "github", name: "GitHub" },
] as const;

export function LinkedAccountsSkeleton() {
  const t = useTranslations("account");
  // Same text as the "How linking works" card in linked-accounts-view.tsx.
  const howItWorks = [
    { title: t("linked.how.sameEmailTitle"), text: t("linked.how.sameEmailText") },
    { title: t("linked.how.keepOneTitle"), text: t("errors.link.LAST_SIGN_IN_METHOD") },
    { title: t("linked.how.notAdminTitle"), text: t("linked.how.notAdminText") },
  ];
  return (
    <Loading label={t("loading.linkedAccounts")}>
      <AccountScreen
        section={t("tabs.linkedAccounts")}
        title={t("tabs.linkedAccounts")}
        description={t("descriptions.linkedAccounts")}
      >
        <AccountColumns
          main={
            <AccountCard
              title={t("linked.cardTitle")}
              description={t("linked.cardDescription")}
            >
              <ul className="mt-5">
                {PROVIDERS.map((p) => (
                  <li
                    key={p.key}
                    className="border-line flex flex-wrap items-center gap-4 border-t py-5 last:pb-0"
                  >
                    <span
                      aria-hidden
                      className="border-line bg-card text-ink rounded-pill flex size-12 shrink-0 items-center justify-center border"
                    >
                      {p.key === "google" ? (
                        <Image src="/logos/google.svg" alt="" width={22} height={22} />
                      ) : (
                        <GithubIcon className="size-6" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-s2 text-ink">{p.name}</h3>
                      {/* Grey: the linked email and date come from the API. */}
                      <div className="flex h-5 items-center">
                        <SkeletonBlock className="h-3.5 w-56 max-w-full" />
                      </div>
                    </div>
                    {/* Most accounts are not linked yet, so the button says "Connect". */}
                    <div inert>
                      <Button type="button" className={cn(buttonStyles.primary, "w-32")}>
                        {t("linked.connect")}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </AccountCard>
          }
          side={
            <AccountCard title={t("linked.howTitle")}>
              <ul className="mt-6 flex flex-col gap-5">
                {howItWorks.map((item) => (
                  <li key={item.title} className="flex gap-3">
                    <CircleCheck aria-hidden className="text-success-text mt-0.5 size-5 shrink-0" />
                    <div>
                      <p className="text-s2 text-ink">{item.title}</p>
                      <p className="text-p3 text-ink-body">{item.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </AccountCard>
          }
        />
      </AccountScreen>
    </Loading>
  );
}

/* ---------- Delete account ---------- */

const days = { days: DELETE_GRACE_DAYS };

export function DeleteAccountSkeleton() {
  const t = useTranslations("account");
  // Same text as the timeline in delete-account-view.tsx.
  const timeline = [
    {
      title: t("delete.timeline.nowTitle"),
      tone: "danger" as const,
      icon: <Zap />,
      text: t("delete.timeline.nowText", { message: GUEST_MESSAGES.deleted }),
    },
    {
      title: t("delete.timeline.withinTitle", days),
      tone: "warning" as const,
      icon: <Undo2 />,
      text: t("delete.timeline.withinText"),
    },
    {
      title: t("delete.timeline.afterTitle", days),
      tone: "neutral" as const,
      icon: <Trash2 />,
      text: t("delete.timeline.afterText"),
    },
  ];
  return (
    <Loading label={t("loading.deleteAccount")}>
      <AccountScreen
        section={t("tabs.deleteAccount")}
        title={t("tabs.deleteAccount")}
        description={t("descriptions.deleteAccount")}
      >
        <AccountColumns
          main={
            <AccountCard
              title={t("delete.cardTitle")}
              description={t("delete.cardDescription", days)}
            >
              <ol className="mt-4 flex flex-col gap-4">
                {timeline.map((step) => (
                  <li key={step.title} className="flex items-center gap-4">
                    <RowIcon tone={step.tone}>{step.icon}</RowIcon>
                    <div>
                      <p className="text-s2 text-ink">{step.title}</p>
                      <p className="text-p3 text-ink-body">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
                <p className="text-p3 text-ink-body">
                  {t("delete.retypeNote")}
                </p>
                <div inert>
                  <HeroButton
                    variant="danger"
                    className="text-btn-md rounded-pill h-12 px-7 font-bold"
                  >
                    {t("delete.button")}
                  </HeroButton>
                </div>
              </div>
            </AccountCard>
          }
          side={
            <AccountCard
              title={t("delete.summary.title")}
              description={t("delete.summary.description")}
            >
              <DetailRowsSkeleton
                rows={[
                  { label: t("delete.summary.chatbots"), width: "w-20" },
                  { label: t("delete.summary.documents"), width: "w-32" },
                  { label: t("delete.summary.indexes"), width: "w-16" },
                  { label: t("delete.summary.logs"), width: "w-28" },
                ]}
              />
            </AccountCard>
          }
        />
      </AccountScreen>
    </Loading>
  );
}

/* ---------- Admin security setting ---------- */

/**
 * Admin "Security setting" page: top bar, password card, sessions card.
 * Only the session rows are grey; everything else is real text and buttons.
 */
export function AdminSecuritySkeleton() {
  const t = useTranslations("account");
  return (
    <Loading label={t("loading.adminSecurity")}>
      {/* Same header as AccountTopBar. The email is left out of the description. */}
      <PageHeader
        title={t("admin.title")}
        description={t("admin.descriptionLoading")}
        className="mb-8"
      />

      <div className="flex w-full flex-col gap-7">
        {/* Admins always sign in with a password, so the button is always "Change password".
            The on/off pill and "Last changed" date are left out (values from the API). */}
        <AccountCard title={t("shared.password")} description={t("password.descriptionHas")}>
          <SettingRow
            icon={<KeyRound />}
            title={t("shared.password")}
            button={<ChangePasswordButton />}
          />
        </AccountCard>
        <SessionsCardSkeleton showCount={false} />
      </div>
    </Loading>
  );
}
