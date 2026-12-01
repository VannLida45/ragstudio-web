"use client";

import Image from "next/image";
import { GithubIcon } from "@/components/icons/github-icon";

// Copied from the Keycloak theme (src/login/components/social-buttons.tsx).
// In the demo the buttons call onGoogle / onGithub instead of opening Keycloak.

/** Google / GitHub buttons + "or sign in with email" divider. */
export function SocialButtons(props: {
  dividerText: string;
  onGoogle: () => void;
  onGithub: () => void;
}) {
  const buttonClass =
    "rounded-pill border-line bg-card text-p4 text-ink hover:bg-subtle flex h-12 w-full items-center justify-center gap-2 border transition-colors";

  return (
    <div className="mb-5 tall:mb-6">
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <li>
          <button
            type="button"
            id="social-google"
            onClick={props.onGoogle}
            className={buttonClass}
          >
            <Image
              src="/logos/google.svg"
              alt=""
              width={18}
              height={18}
              className="size-4.5"
            />
            Google
          </button>
        </li>
        <li>
          <button
            type="button"
            id="social-github"
            onClick={props.onGithub}
            className={buttonClass}
          >
            <GithubIcon className="size-4.5" />
            GitHub
          </button>
        </li>
      </ul>
      <div className="mt-5 flex items-center gap-4 tall:mt-6">
        <span aria-hidden className="bg-line h-px flex-1" />
        <span className="text-p3 text-ink-muted">{props.dividerText}</span>
        <span aria-hidden className="bg-line h-px flex-1" />
      </div>
    </div>
  );
}
