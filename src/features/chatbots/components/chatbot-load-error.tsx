import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SIGN_IN_URL } from "@/constants/auth";
import { getTranslations } from "@/i18n/server";

type ChatbotLoadErrorProps = {
  /** The `errorCode` from the API, such as NETWORK_ERROR. */
  errorCode: string;
  /** The HTTP status the call failed with. */
  status: number;
  /** Heading: which screen could not be loaded. */
  title: string;
  /** Where "Try again" goes. The same screen, loaded again from the server. */
  retryHref: string;
};

/**
 * Shown instead of a chatbot screen when its call failed.
 *
 * The user cannot fix the problem, so the error code is never shown. A signed
 * out user is sent back to sign in; everyone else can reload the page.
 */
export async function ChatbotLoadError({
  errorCode,
  status,
  title,
  retryHref,
}: ChatbotLoadErrorProps) {
  const t = await getTranslations("chatbots.loadError");
  // Both of these are fixed by signing in again: the session is gone, or the
  // backend has no account for it yet.
  const signedOut = status === 401 || errorCode === "USER_NOT_REGISTERED";
  const message =
    errorCode === "USER_NOT_REGISTERED"
      ? t("notRegistered")
      : status === 401
        ? t("signedOut")
        : // NETWORK_ERROR: no answer at all. 502-530: the gateway answered,
          // but the service behind it is down. Both mean "try again later".
          errorCode === "NETWORK_ERROR" || status >= 502
          ? t("offline")
          : t("other");

  return (
    <div className="max-w-content mx-auto w-full">
      <div className="rounded-card border-line bg-card flex flex-col items-center border px-6 py-20 text-center">
        <span className="bg-danger-tint rounded-card-sm flex size-16 items-center justify-center">
          <TriangleAlert className="text-danger-text size-8" aria-hidden />
        </span>
        <h1 className="text-h3 text-ink mt-6">{title}</h1>
        <p className="text-p3 text-ink-secondary mt-2 max-w-md">{message}</p>
        <Button
          asChild
          className="rounded-input bg-inverse text-on-inverse text-btn-md mt-8 h-12 px-6 transition-opacity hover:opacity-90"
        >
          {/* A plain link, so the page is loaded again from the server. */}
          <a href={signedOut ? SIGN_IN_URL : retryHref}>
            {signedOut ? t("signIn") : t("retry")}
          </a>
        </Button>
      </div>
    </div>
  );
}
