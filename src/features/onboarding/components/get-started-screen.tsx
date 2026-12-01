import { CircleCheck } from "lucide-react";
import { USER_HOME_URL } from "@/constants/auth";
import { AuthCard } from "@/features/auth-demo/components/auth-card";
import { AuthShell } from "@/features/auth-demo/components/auth-shell";
import { ButtonLink } from "@/features/auth-demo/components/button";
import { PageHeader } from "@/features/auth-demo/components/page-header";

const CREATE_CHATBOT_URL = "/chatbots/new";

const STEPS = [
  { title: "Name your chatbot", text: "Pick a name, model and tone" },
  { title: "Add knowledge", text: "Upload PDFs, docs or URLs" },
  { title: "Test in Playground", text: "Check answers and source citations" },
];

/** First page after a new user verifies their email: create a chatbot or skip. */
export function GetStartedScreen() {
  return (
    <AuthShell>
      <AuthCard>
        <PageHeader
          icon={CircleCheck}
          title="Get Started"
          subtitle="Your email is verified. Let’s create your first chatbot — it only takes a few minutes."
        />
        <ol className="mb-6 space-y-3 text-left">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="rounded-input border-line bg-card flex items-center gap-4 border px-4 py-3"
            >
              <span aria-hidden className="text-c2 text-ink-muted font-mono">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <p className="text-p4 text-ink font-bold">{step.title}</p>
                <p className="text-p3 text-ink-secondary">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="space-y-4">
          <ButtonLink href={CREATE_CHATBOT_URL}>
            Create your first chatbot
          </ButtonLink>
          <ButtonLink href={USER_HOME_URL} variant="secondary">
            Skip for now
          </ButtonLink>
        </div>
      </AuthCard>
    </AuthShell>
  );
}
