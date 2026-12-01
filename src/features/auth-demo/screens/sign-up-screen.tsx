"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { DEMO_URLS as U } from "@/constants/auth-demo";
import { cn } from "@/lib/utils";
import { Button } from "../components/button";
import { FooterLink } from "../components/footer-link";
import { PageHeader } from "../components/page-header";
import { PasswordStrength } from "../components/password-strength";
import { SocialButtons } from "../components/social-buttons";
import { SplitLayout } from "../components/split-layout";
import { FieldError, PasswordField, TextField } from "../components/text-field";
import { signUp, socialSignUpUrl } from "../lib/demo-accounts";
import { getPasswordChecks, getPasswordStrength } from "../lib/password-rules";
import {
  getFullNameError,
  getSignUpEmailError,
  getSignUpEmailTypingError,
} from "../lib/validation";

// Copy of the Keycloak theme's Sign Up page (src/login/pages/register.tsx),
// saving the account in the demo accounts instead of Keycloak.

/** Form fields in screen order, with the id of the input to focus when invalid. */
const FIELDS = ["fullName", "email", "password", "confirm", "terms"] as const;
type Field = (typeof FIELDS)[number];
const FIELD_IDS: Record<Field, string> = {
  fullName: "fullName",
  email: "email",
  password: "password",
  confirm: "password-confirm",
  terms: "termsAccepted",
};

export function SignUpScreen() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Errors from our own checks, shown after the user presses "Create account"
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const clearError = (field: Field) =>
    setErrors((prev) => ({ ...prev, [field]: undefined }));

  const checks = useMemo(
    () => getPasswordChecks({ password, email }),
    [password, email],
  );
  const strength = getPasswordStrength(password, checks);
  const confirmMismatch =
    confirm.length > 0 && confirm !== password
      ? "Passwords do not match"
      : undefined;

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: Partial<Record<Field, string>> = {
      fullName: getFullNameError(fullName),
      email: getSignUpEmailError(email),
      password: !password
        ? "Please create a password."
        : checks.some((check) => !check.ok)
          ? "Your password doesn’t meet the requirements below."
          : undefined,
      confirm: !confirm ? "Please confirm your password." : confirmMismatch,
      terms: !termsAccepted
        ? "You must accept the Terms of Service and Privacy Policy"
        : undefined,
    };
    const firstInvalid = FIELDS.find((field) => next[field]);
    if (firstInvalid) {
      setErrors(next);
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }

    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 600));
    if (!signUp(fullName, email, password)) {
      setIsSubmitting(false);
      setErrors({
        email:
          "This email is already registered. Sign in instead, or reset your password.",
      });
      document.getElementById("email")?.focus();
      return;
    }
    router.push(`${U.verifyEmail}?email=${encodeURIComponent(email.trim())}`);
  };

  const termsError = errors.terms;

  return (
    <SplitLayout panelSide="left">
      <PageHeader
        align="left"
        title="Sign Up"
        subtitle="Create your free account and start building grounded RAG chatbots."
      />

      <SocialButtons
        dividerText="or sign up with email"
        // Full page load, so the route guard reads the new session cookie
        onGoogle={() => window.location.assign(socialSignUpUrl("google"))}
        onGithub={() => window.location.assign(socialSignUpUrl("github"))}
      />

      <form
        id="kc-register-form"
        noValidate
        onSubmit={onSubmit}
        className="space-y-4 tall:space-y-6"
      >
        <TextField
          id="fullName"
          label="Full name"
          autoComplete="name"
          autoFocus
          maxLength={255}
          placeholder="Your full name"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            clearError("fullName");
          }}
          error={errors.fullName}
        />

        <TextField
          id="email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            clearError("email");
          }}
          hint="Your email is used as your username"
          error={errors.email ?? getSignUpEmailTypingError(email)}
        />

        <PasswordField
          id="password"
          name="password"
          label="Password"
          autoComplete="new-password"
          placeholder="Create a password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            clearError("password");
          }}
          error={errors.password}
          below={
            password.length > 0 && (
              <PasswordStrength strength={strength} checks={checks} />
            )
          }
        />

        <PasswordField
          id="password-confirm"
          name="password-confirm"
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Repeat your password"
          value={confirm}
          onChange={(e) => {
            setConfirm(e.target.value);
            clearError("confirm");
          }}
          error={errors.confirm ?? confirmMismatch}
        />

        <div>
          <label className="text-p3 text-ink-body flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              id="termsAccepted"
              name="termsAccepted"
              checked={termsAccepted}
              onChange={(e) => {
                setTermsAccepted(e.target.checked);
                clearError("terms");
              }}
              aria-invalid={termsError ? true : undefined}
              aria-describedby={termsError ? "terms-error" : undefined}
              className={cn(
                "rounded-xs accent-ink mt-0.5 size-4 shrink-0 cursor-pointer",
                termsError && "outline-danger outline-2 outline-offset-1",
              )}
            />
            {/* TODO(team): link to the real Terms and Privacy pages */}
            <span>I agree to the Terms of Service and Privacy Policy</span>
          </label>
          {termsError && <FieldError id="terms-error">{termsError}</FieldError>}
        </div>

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating your account…" : "Create account"}
        </Button>
      </form>

      <FooterLink text="Already have an account?" href={U.signIn}>
        Sign in
      </FooterLink>
    </SplitLayout>
  );
}
