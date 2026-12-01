"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Trash2, Upload } from "lucide-react";
import { Tabs } from "@heroui/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { setProfilePhoto, useProfilePhoto } from "@/hooks/use-profile-photo";
import { cn } from "@/lib/utils";
import {
  ACCOUNT_STATUS_ACTIVE,
  ACCOUNT_STATUS_PENDING_DELETION,
  FULL_NAME_MAX,
  TIMEZONES,
  UI_LANGUAGES,
  type EmailChangeResult,
  type PhotoErrorCode,
  type ProfileErrorCode,
  type UiLanguage,
} from "@/constants/account";
import {
  ACCOUNT_URL,
  RETURN_TO_PARAM,
  SESSION_EXPIRED_URL,
} from "@/constants/auth";
import { removeMyAvatarAction, updateMyAccount } from "@/actions/account.action";
import { removePhoto, resendEmailChange } from "@/features/account/api";
import { formatDate, initials } from "@/features/account/format";
import { changedProfileFields } from "@/features/account/map-account";
import { buttonStyles, inputStyles } from "@/features/account/styles";
import type {
  AccountProfile,
  LinkedAccount,
  SecurityInfo,
} from "@/features/account/types";
import { AccountCard, DetailRow } from "./account-card";
import { AccountColumns, AccountScreen } from "./account-screen";
import { AccountToast, useAccountToast } from "./account-toast";
import { ChangeEmailDialog } from "./change-email-dialog";
import { ChangePhotoDialog } from "./change-photo-dialog";
import { EmailExpiredBanner } from "./email-expired-banner";
import { PhotoPreviewDialog } from "./photo-preview-dialog";
import { AccountPill, OnOffPill } from "./on-off-pill";
import { RestoreAccountBanner } from "./restore-account-banner";
import { FieldHint, FieldLabel } from "./password-input";
import { useLocale, useTranslations } from "@/i18n/client";

type ProfileViewProps = {
  profile: AccountProfile;
  security: SecurityInfo;
  linkedAccounts: LinkedAccount[];
  /** Result of a change-email link, when the user just came from one. */
  emailChange?: EmailChangeResult;
  /** Demo mode has no real token, so the photo keeps its mock. */
  isDemo?: boolean;
};

const noopSubscribe = () => () => {};

/** Profile tab: name, photo, email, language and timezone. */
export function ProfileView({
  profile,
  security,
  linkedAccounts,
  emailChange,
  isDemo = false,
}: ProfileViewProps) {
  const t = useTranslations("account");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const nameId = useId();
  const emailId = useId();
  const languageId = useId();
  const timezoneId = useId();
  // false on the server and during hydration, true after.
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  // Saved values, and the values in the form.
  const [saved, setSaved] = useState({
    name: profile.name,
    language: profile.language,
    timezone: profile.timezone,
  });
  const [name, setName] = useState(saved.name);
  const [language, setLanguage] = useState<UiLanguage>(saved.language);
  const [timezone, setTimezone] = useState(saved.timezone);
  const photoUrl = useProfilePhoto(profile.photoUrl);
  const [saving, setSaving] = useState(false);
  const [removingPhoto, setRemovingPhoto] = useState(false);

  const [pendingEmail, setPendingEmail] = useState(profile.pendingEmail);
  const [email] = useState(
    emailChange === "updated" && profile.pendingEmail
      ? profile.pendingEmail
      : profile.email,
  );
  const [linkExpired, setLinkExpired] = useState(
    emailChange === "expired" && !!profile.pendingEmail,
  );
  const [resending, setResending] = useState(false);

  const [emailOpen, setEmailOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const { toast, show, close } = useAccountToast();

  // Came from a working link: say so once, and clean the address so a reload does not repeat it.
  useEffect(() => {
    if (emailChange !== "updated" || !profile.pendingEmail) return;
    show({
      tone: "success",
      title: t("profile.toast.emailUpdated"),
      description: t("profile.toast.emailUpdatedDescription", {
        email: profile.pendingEmail,
      }),
    });
    router.replace(ACCOUNT_URL);
  }, [emailChange, profile.pendingEmail, router, show, t]);

  const nameError = name.trim() ? null : t("profile.nameRequired");
  const dirty =
    name.trim() !== saved.name ||
    language !== saved.language ||
    timezone !== saved.timezone;

  function discard() {
    setName(saved.name);
    setLanguage(saved.language);
    setTimezone(saved.timezone);
  }

  async function save() {
    if (nameError) return;
    setSaving(true);
    const next = { name: name.trim(), language, timezone };
    let errorCode: ProfileErrorCode | undefined;
    try {
      ({ errorCode } = await updateMyAccount(
        changedProfileFields(saved, next),
      ));
    } catch {
      // The save never reached our server, such as when the network is down.
      errorCode = "PROFILE_SAVE_FAILED";
    }
    setSaving(false);

    if (errorCode === "UNAUTHENTICATED") {
      router.push(
        `${SESSION_EXPIRED_URL}?${RETURN_TO_PARAM}=${encodeURIComponent(ACCOUNT_URL)}`,
      );
      return;
    }
    if (errorCode) {
      // Keep what they typed, so they can try again.
      show({ tone: "danger", title: t(`errors.profile.${errorCode}`) });
      return;
    }
    setSaved(next);
    setName(next.name);
    show({
      tone: "success",
      title: t("profile.toast.saved"),
      description: t("profile.toast.savedDescription"),
    });
  }

  /** The session ended: ask to sign in again, then come back here. */
  function signInAgain() {
    router.push(
      `${SESSION_EXPIRED_URL}?${RETURN_TO_PARAM}=${encodeURIComponent(ACCOUNT_URL)}`,
    );
  }

  async function deletePhoto() {
    setRemovingPhoto(true);
    if (isDemo) {
      // MOCK: demo mode has no real token, so it only pretends to remove.
      await removePhoto();
    } else {
      let errorCode: PhotoErrorCode | "UNAUTHENTICATED" | undefined;
      try {
        ({ errorCode } = await removeMyAvatarAction());
      } catch {
        // The call never reached our server, such as when the network is down.
        errorCode = "PHOTO_REMOVE_FAILED";
      }
      if (errorCode === "UNAUTHENTICATED") {
        setRemovingPhoto(false);
        signInAgain();
        return;
      }
      if (errorCode) {
        setRemovingPhoto(false);
        show({ tone: "danger", title: t(`errors.photo.${errorCode}`) });
        return;
      }
    }
    setProfilePhoto(null);
    setRemovingPhoto(false);
    show({
      tone: "success",
      title: t("profile.toast.photoRemoved"),
      description: t("profile.toast.photoRemovedDescription"),
    });
  }

  /** A new link was sent, so the expired one no longer matters. */
  function linkSent(newEmail: string) {
    setPendingEmail(newEmail);
    setLinkExpired(false);
    router.replace(ACCOUNT_URL);
    show({
      tone: "success",
      title: t("profile.toast.linkSent"),
      description: t("profile.toast.linkSentDescription", { email: newEmail }),
    });
  }

  async function resendLink() {
    if (!pendingEmail) return;
    setResending(true);
    await resendEmailChange(pendingEmail);
    setResending(false);
    linkSent(pendingEmail);
  }

  // MOCK (demo mode only): the email change only pretends to send a link
  // (linkSent and resendLink), and the photo only pretends to save.
  const signInMethods = [
    security.hasPassword && t("shared.password"),
    ...linkedAccounts
      .filter((a) => a.connected)
      .map((a) => (a.provider === "google" ? "Google" : "GitHub")),
  ].filter(Boolean);

  return (
    <AccountScreen
      section={t("tabs.profile")}
      title={t("tabs.profile")}
      description={t("descriptions.profile")}
      actions={
        <>
          <Button
            type="button"
            onClick={discard}
            disabled={!dirty || saving}
            className={cn(buttonStyles.outline, "text-btn-md h-12 px-7")}
          >
            {t("profile.discard")}
          </Button>
          <Button
            type="button"
            onClick={save}
            disabled={!dirty || !!nameError || saving}
            className={cn(buttonStyles.primary, "text-btn-md h-12 px-7")}
          >
            {saving ? tCommon("actions.saving") : tCommon("actions.saveChanges")}
          </Button>
        </>
      }
    >
      <AccountToast toast={toast} onClose={close} closeLabel={tCommon("actions.close")} />

      {profile.status === ACCOUNT_STATUS_PENDING_DELETION && (
        <RestoreAccountBanner
          deletionRequestedAt={profile.deletionRequestedAt}
          onToast={show}
        />
      )}

      {linkExpired && pendingEmail && (
        <EmailExpiredBanner
          newEmail={pendingEmail}
          currentEmail={email}
          resending={resending}
          onUseDifferentEmail={() => setEmailOpen(true)}
          onResend={resendLink}
        />
      )}

      <AccountColumns
        main={
          <AccountCard
            title={t("profile.infoTitle")}
            description={t("profile.infoDescription")}
          >
            {/* Photo */}
            <div className="bg-subtle rounded-card-sm mt-5 flex flex-wrap items-center gap-4 p-5">
              {photoUrl ? (
                // With a photo, a click opens it in a large size.
                <button
                  type="button"
                  aria-label={t("profile.viewPhoto")}
                  onClick={() => setPreviewOpen(true)}
                  className="rounded-pill cursor-zoom-in"
                >
                  <Avatar className="size-20">
                    <AvatarImage src={photoUrl} alt="" />
                    <AvatarFallback className="bg-inverse text-on-inverse text-h5">
                      {initials(saved.name)}
                    </AvatarFallback>
                  </Avatar>
                </button>
              ) : (
                <Avatar className="size-20">
                  <AvatarFallback className="bg-inverse text-on-inverse text-h5">
                    {initials(saved.name)}
                  </AvatarFallback>
                </Avatar>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-s2 text-ink truncate">{saved.name}</p>
                <p className="text-p3 text-ink-secondary truncate">{email}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {photoUrl && (
                  <Button
                    type="button"
                    onClick={deletePhoto}
                    disabled={removingPhoto}
                    className={buttonStyles.dangerOutline}
                  >
                    <Trash2 aria-hidden />
                    {removingPhoto ? t("profile.removing") : tCommon("actions.remove")}
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={() => setPhotoOpen(true)}
                  disabled={removingPhoto}
                  className={buttonStyles.outline}
                >
                  <Upload aria-hidden />
                  {photoUrl ? t("profile.changePhoto") : t("profile.uploadPhoto")}
                </Button>
              </div>
            </div>

            <div className="mt-6 grid gap-x-6 gap-y-6 md:grid-cols-2">
              {/* Full name */}
              <div>
                <FieldLabel htmlFor={nameId}>{t("profile.fullName")}</FieldLabel>
                <Input
                  id={nameId}
                  value={name}
                  maxLength={FULL_NAME_MAX}
                  autoComplete="name"
                  aria-invalid={!!nameError}
                  aria-describedby={nameError ? `${nameId}-error` : undefined}
                  onChange={(e) => setName(e.target.value)}
                  className={inputStyles}
                />
                {nameError && (
                  <FieldHint id={`${nameId}-error`} error>
                    {nameError}
                  </FieldHint>
                )}
              </div>

              {/* Email (changed in its own dialog) */}
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <label htmlFor={emailId} className="text-s2 text-ink">
                    {t("profile.email")}
                  </label>
                  {linkExpired ? (
                    <AccountPill tone="danger">{t("profile.expired")}</AccountPill>
                  ) : (
                    profile.emailVerified && (
                      <AccountPill tone="success">{t("profile.verified")}</AccountPill>
                    )
                  )}
                </div>
                <div className="flex gap-3">
                  <Input
                    id={emailId}
                    value={email}
                    readOnly
                    aria-describedby={`${emailId}-hint`}
                    className={inputStyles}
                  />
                  {!linkExpired && (
                    <Button
                      type="button"
                      onClick={() => setEmailOpen(true)}
                      className={cn(
                        buttonStyles.outline,
                        "text-btn-md h-12 px-7",
                      )}
                    >
                      {t("profile.change")}
                    </Button>
                  )}
                </div>
                {linkExpired ? (
                  <FieldHint id={`${emailId}-hint`} error>
                    {t("profile.linkExpiredHint", { email: pendingEmail ?? "" })}
                  </FieldHint>
                ) : (
                  <FieldHint id={`${emailId}-hint`}>
                    {profile.emailVerified
                      ? t("profile.emailHintVerified")
                      : t("profile.emailHint")}
                  </FieldHint>
                )}
              </div>

              {/* Language */}
              <div>
                <p id={languageId} className="text-s2 text-ink mb-2">
                  {t("profile.language")}
                </p>
                {/* HeroUI tabs, used as a 3-way switch (no tab panels). */}
                <Tabs
                  selectedKey={language}
                  onSelectionChange={(key) => setLanguage(key as UiLanguage)}
                >
                  <Tabs.List
                    aria-labelledby={languageId}
                    className="rounded-pill bg-subtle grid w-full grid-cols-3 gap-1 p-1"
                  >
                    {UI_LANGUAGES.map((l) => (
                      <Tabs.Tab
                        key={l.value}
                        id={l.value}
                        className={cn(
                          "rounded-pill text-p4 text-ink-body data-[selected=true]:text-on-inverse h-11",
                          l.value === "km" && "font-khmer",
                        )}
                      >
                        {l.label}
                        {/* HeroUI's sliding indicator, only recolored with our tokens.
                            Rendered after hydration only: React Aria re-creates every tab
                            right after hydration, and the indicator would "slide" from the
                            removed server copy (and get stuck there in dev Strict Mode). */}
                        {hydrated && (
                          <Tabs.Indicator className="rounded-pill bg-inverse" />
                        )}
                      </Tabs.Tab>
                    ))}
                  </Tabs.List>
                </Tabs>
              </div>

              {/* Timezone */}
              <div>
                <p
                  id={timezoneId}
                  className="text-s2 text-ink mb-2"
                  aria-hidden
                >
                  {t("profile.timezone")}
                </p>
                <Select
                  label={t("profile.timezone")}
                  options={
                    // The API can send a timezone that is not in our short list.
                    !saved.timezone ||
                    TIMEZONES.some((zone) => zone.value === saved.timezone)
                      ? TIMEZONES
                      : [
                          { value: saved.timezone, label: saved.timezone },
                          ...TIMEZONES,
                        ]
                  }
                  value={timezone}
                  onChange={setTimezone}
                  className="[&>button]:rounded-input [&>button]:shadow-none"
                />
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
                  <AccountPill tone="neutral">{t(`profile.roles.${profile.role}`)}</AccountPill>
                </div>
                <p className="text-p3 text-ink-secondary">
                  {t("profile.roleHint")}
                </p>
              </div>
            </section>

            <AccountCard title={t("profile.detailsTitle")} description={t("profile.detailsDescription")}>
              <dl className="mt-5">
                <DetailRow label={t("profile.memberSince")}>
                  {formatDate(profile.memberSince, locale)}
                </DetailRow>
                <DetailRow label={t("profile.signInMethods")}>
                  {signInMethods.join(" · ")}
                </DetailRow>
                <DetailRow label={t("shared.mfa")}>
                  <OnOffPill on={security.mfaEnabled} />
                </DetailRow>
                <DetailRow label={t("profile.status")}>
                  <AccountPill
                    tone={
                      profile.status === ACCOUNT_STATUS_ACTIVE
                        ? "success"
                        : "warning"
                    }
                  >
                    {profile.status}
                  </AccountPill>
                </DetailRow>
                <DetailRow label={t("profile.chatbots")}>
                  {t("profile.chatbotsUsed", {
                    used: profile.chatbots.used,
                    limit: profile.chatbots.limit,
                  })}
                </DetailRow>
              </dl>
            </AccountCard>
          </>
        }
      />

      <ChangeEmailDialog
        open={emailOpen}
        currentEmail={email}
        onClose={() => setEmailOpen(false)}
        hasPassword={security.hasPassword}
        onDemoSent={linkSent}
      />

      <PhotoPreviewDialog
        open={previewOpen}
        name={saved.name}
        photoUrl={photoUrl}
        onClose={() => setPreviewOpen(false)}
      />

      <ChangePhotoDialog
        open={photoOpen}
        name={saved.name}
        photoUrl={photoUrl}
        onClose={() => setPhotoOpen(false)}
        isDemo={isDemo}
        onSignedOut={signInAgain}
        onSaved={(url) => {
          setProfilePhoto(url);
          show({ tone: "success", title: t("profile.toast.photoUpdated") });
        }}
      />
    </AccountScreen>
  );
}
