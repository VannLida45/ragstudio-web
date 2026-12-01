import { CircleAlert, Clock } from "lucide-react";
import { USER_HOME_URL } from "@/constants/auth";
import { DEMO_URLS as U } from "@/constants/auth-demo";
import { AuthCard } from "../components/auth-card";
import { ButtonLink } from "../components/button";
import { FooterLink } from "../components/footer-link";
import { PageHeader } from "../components/page-header";

// Copies of the Keycloak theme's login-page-expired.tsx and the friendly
// error page (error.tsx + lib/friendly-errors.ts).

/** The sign in page was open too long. */
export function PageExpiredScreen() {
  return (
    <AuthCard>
      <PageHeader
        icon={Clock}
        title="Page Expired"
        subtitle="This page was open for too long. Start again to continue signing in."
      />
      <ButtonLink href={U.signIn}>Start again</ButtonLink>
      <FooterLink text="Already signed in?" href={USER_HOME_URL}>
        Continue
      </FooterLink>
    </AuthCard>
  );
}

/** Same friendly texts as the theme's lib/friendly-errors.ts. */
const FRIENDLY_ERRORS: Record<string, { title: string; text: string }> = {
  "setup-problem": {
    title: "Sign-in Isn’t Available Right Now",
    text: "There’s a problem on our side, not with your account. Please try again later, or contact support if it keeps happening.",
  },
  "timed-out": {
    title: "Your Sign-in Timed Out",
    text: "For your security, sign-in pages expire after a while. Please sign in again.",
  },
  cookies: {
    title: "Cookies Are Turned Off",
    text: "RAGStudio needs cookies to sign you in. Turn on cookies in your browser, then try again.",
  },
};

const GENERIC_ERROR = {
  title: "Something Went Wrong",
  text: "We couldn’t finish signing you in. Please go back to RAGStudio and try again.",
};

/** Friendly error page: never shows technical error codes. */
export function ErrorScreen(props: { type?: string }) {
  const error = (props.type && FRIENDLY_ERRORS[props.type]) || GENERIC_ERROR;

  return (
    <AuthCard>
      <PageHeader
        icon={CircleAlert}
        iconTone="danger"
        title={error.title}
        subtitle={error.text}
      />
      <ButtonLink href="/">Back to RAGStudio</ButtonLink>
      <FooterLink text="Want to try again?" href={U.signIn}>
        Sign in
      </FooterLink>
    </AuthCard>
  );
}
