"use client";

import { useRef } from "react";
import { useTranslations } from "@/i18n/client";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SIGN_OUT_URL } from "@/constants/auth";

/** Asks before signing out of the app and Keycloak (see src/app/auth/sign-out). */
export function SignOutDialog({
  open,
  onCancel,
}: {
  open: boolean;
  onCancel: () => void;
}) {
  const t = useTranslations("layout.signOutDialog");
  const form = useRef<HTMLFormElement>(null);

  return (
    <>
      <form ref={form} action={SIGN_OUT_URL} method="post" hidden />
      <ConfirmDialog
        open={open}
        title={t("title")}
        description={t("description")}
        confirmLabel={t("confirm")}
        tone="danger"
        onConfirm={() => form.current?.requestSubmit()}
        onCancel={onCancel}
      />
    </>
  );
}
