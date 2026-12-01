"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button, InputGroup } from "@heroui/react";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** Password field with a show / hide button (HeroUI InputGroup). */
export function PasswordInput({
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "type">) {
  const t = useTranslations("account.shared");
  const [visible, setVisible] = useState(false);
  const invalid = props["aria-invalid"] === true || props["aria-invalid"] === "true";

  return (
    <InputGroup
      fullWidth
      isInvalid={invalid}
      className={cn(
        // `border` and `ring-0`: HeroUI fields have a 0px border and a purple focus ring by default.
        "rounded-input border-line bg-card border ring-0 hover:not-focus-within:border-line hover:bg-card focus-within:border-line-strong focus-within:bg-card data-[invalid=true]:border-danger-text h-12 shadow-none",
        className,
      )}
    >
      <InputGroup.Input
        type={visible ? "text" : "password"}
        className="text-p1 text-ink placeholder:text-ink-muted px-4"
        {...props}
      />
      <InputGroup.Suffix className="border-0 px-2">
        <Button
          isIconOnly
          variant="ghost"
          onPress={() => setVisible((v) => !v)}
          aria-label={visible ? t("hidePassword") : t("showPassword")}
          aria-pressed={visible}
          className="text-ink-secondary hover:text-ink rounded-tag size-8 hover:bg-transparent"
        >
          {visible ? (
            <EyeOff aria-hidden className="size-5" />
          ) : (
            <Eye aria-hidden className="size-5" />
          )}
        </Button>
      </InputGroup.Suffix>
    </InputGroup>
  );
}

/** Label above a field. */
export function FieldLabel({
  htmlFor,
  children,
}: {
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="text-s2 text-ink mb-2 block">
      {children}
    </label>
  );
}

/** Small text under a field. Red when it is an error. */
export function FieldHint({
  id,
  error,
  className,
  children,
}: {
  id?: string;
  error?: boolean;
  /** Extra classes, e.g. a different color when it is not an error. */
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <p
      id={id}
      className={cn("text-p3 text-ink-body mt-2", className, error && "text-danger-text")}
    >
      {children}
    </p>
  );
}
