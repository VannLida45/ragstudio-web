"use client";

import { Check } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import { cn } from "@/lib/utils";

export type WizardStep = {
  title: string;
  hint: string;
};

type WizardStepperProps = {
  steps: WizardStep[];
  /** Index of the step the owner is on, starting at 0. */
  current: number;
};

/**
 * The step bar above the create form.
 *
 * It only shows where the owner is. The steps are not clickable: the wizard is
 * moved with the Back and Continue buttons in the form footer.
 */
export function WizardStepper({ steps, current }: WizardStepperProps) {
  const t = useTranslations("chatbots.wizard.stepper");

  return (
    <ol className="@2xl:grid-cols-3 grid w-full gap-5">
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;

        return (
          <li
            key={step.title}
            aria-current={active ? "step" : undefined}
            className="flex w-full flex-col items-start gap-4"
          >
            {/* green = done, black = doing it, grey = will do it */}
            <span
              className={cn(
                "rounded-pill h-1 w-full transition-colors",
                done ? "bg-success" : active ? "bg-inverse" : "bg-muted",
              )}
              aria-hidden
            />

            <span className="flex w-full items-start gap-3">
              <span
                className={cn(
                  "rounded-small text-p4 flex size-8 shrink-0 items-center justify-center font-bold transition-colors",
                  done
                    ? "bg-success text-on-inverse"
                    : active
                      ? "bg-inverse text-on-inverse"
                      : "bg-muted text-ink-muted",
                )}
                aria-hidden
              >
                {done ? <Check className="size-4" /> : index + 1}
              </span>

              <span className="flex min-w-0 flex-col">
                <span className="text-eyebrow text-ink-muted font-mono uppercase">
                  {t(active ? "current" : "step", { number: index + 1 })}
                </span>
                <span
                  className={cn(
                    "text-s2",
                    active ? "text-ink" : "text-ink-secondary",
                  )}
                >
                  {step.title}
                </span>
                <span className="text-c1 text-ink-muted">{step.hint}</span>
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
