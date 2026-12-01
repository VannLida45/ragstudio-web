"use client"; // needed for the interactive retrieval-settings card

import { SIGN_UP_URL } from "@/constants/auth";
import { useState } from "react";
import { Link2, Send, Upload } from "lucide-react";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { ExpandableSpeedDial } from "@/components/ui/expandable-speed-dial";
import { WaveBackground } from "@/components/ui/wave-background";
import { useLandingAnimations } from "@/features/landing/use-landing-animations";
import { useStartAtTop } from "@/features/landing/use-start-at-top";

/* ============================================================================
   Landing page. All text is in the CONTENT block below — edit copy there.
   ========================================================================= */

// ---------------------------------------------------------------- CONTENT
const HERO = {
  eyebrow: "Cited answers · Your documents only",
  title: "Try our chatbot now?",
  subtitle:
    "You can start with questions related to your admissions, policies, contracts, or engineering APIs.",
  placeholder:
    "You can start with the question relates to our policies and products...",
  actions: ["Upload files", "Import a URL", "Connect Telegram", "More"],
  dial: [
    { label: "Upload files", icon: Upload },
    { label: "Import a URL", icon: Link2 },
    { label: "Connect Telegram", icon: Send },
  ],
  // TODO: change to the demo chatbot's public link ("/c/your-slug") when it is ready
  publicLink: "/get-started",
};

const DEMO = {
  url: "rag.studio // playground // admissions-v2",
  model: "Active model: grounded-4",
  bot: "Admissions Assistant",
  botMeta: "Academic Year 2026-2027",
  question: "When do applications close?",
  answer:
    "The closing date is listed in the admissions calendar [1]. Late applications follow the fee rules [2].",
  sources: [
    { type: "PDF", name: "admissions-calendar" },
    { type: "DOC", name: "fees" },
  ],
  file: "admissions-calendar.pdf",
  page: "Page 4",
  chunks: [
    {
      id: "[Chunk #1042 - Confidence 99.4%]",
      section: "§ 4.2 Application Timetable",
      text: "“Regular registration closes officially on October 15, 2026 at 23:59 GMT. After this threshold, applications enter priority review only with authorized department clearance.”",
      active: true,
    },
    {
      id: "[Chunk #1043 - Confidence 96.0%]",
      section: "§ 4.3 Late Fee Addendum",
      text: "“Late submissions submitted within the 5-day grace window incur an administrative processing charge of $45 payable upon dossier validation.”",
      active: false,
    },
  ],
  formats: ["PDF", "DOCX", "TXT", "MD", "XLSX", "Web pages"],
};

const HOW_IT_WORKS = [
  {
    title: "Add documents",
    text: "Upload local PDFs, docs, CSVs, or crawl your entire knowledge base URL.",
    link: "Instant parser",
  },
  {
    title: "Configure",
    text: "Pick tone of voice, define response length limits, and enforce strictly grounded prompt guardrails.",
    link: "Tone & bounds",
  },
  {
    title: "Test in Playground",
    text: "Verify vector similarity scores, check citation coordinates, and benchmark answers side-by-side.",
    link: "Verify citations",
  },
  {
    title: "Publish Anywhere",
    text: "Embed as a web widget, publish a public link, or sync via Telegram bot with one click.",
    link: "Embed widget",
  },
];

const TUNE_POINTS = [
  {
    label: "Persona:",
    text: "Professional, Friendly, Casual, Formal, or Custom.",
  },
  {
    label: "Multilingual:",
    text: "Khmer, English, Korean, or auto-detect user guest locale.",
  },
  {
    label: "Zero hallucination fallback:",
    text: "Strict bounding when similarity drops below cutoff.",
  },
];

const THREE_STEPS = [
  {
    title: "Name it, pick a model",
    text: "Choose a tone, answer length, language, and select between OpenAI, Claude, or local Ollama runners.",
    link: "Configured in 30 seconds",
  },
  {
    title: "Add knowledge",
    text: "Upload files or import URLs. Automatic vector segmentation slices documents into coherent, cited blocks.",
    link: "Syncs on change",
  },
  {
    title: "Publish",
    text: "Needs one document, a model and one channel. Pause or redeploy anytime with real-time confidence filters.",
    link: "",
  },
];

const CAPABILITIES = [
  {
    title: "Automate ops",
    text: "Automatic web re-crawling, scheduled document re-indexing, and instant vector versioning.",
  },
  {
    title: "Secure & private",
    text: "Your proprietary docs are never used to train global public models. SOC2 Type II compliance ready.",
  },
  {
    title: "No-cost hosting",
    text: "Deploy to our managed edge network with zero server config, or export Docker compose for on-prem.",
  },
  {
    title: "Analytics",
    text: "Track user search queries, unanswered questions, chunk engagement stats, and feedback scores.",
  },
  {
    title: "API & Integration",
    text: "RESTful endpoints and streaming SSE support. Query with python or node in three lines of code.",
  },
  {
    title: "Natural agent",
    text: "Multi-turn conversation memories with context compression to save token budgets seamlessly.",
  },
  {
    title: "Supported formats",
    text: "Native OCR table parser for scanned PDFs, multi-tab Excel workbooks, markdown, and Notion pages.",
  },
  {
    title: "Model OS (GPT, Claude)",
    text: "Switch effortlessly between Claude 3.5 Sonnet, GPT-4o, Llama 3, or your proprietary models.",
  },
];

const CHANNELS = [
  {
    title: "Web widget",
    text: "Embed a customized floating chat or inline iframe on any web app with a single script tag.",
    tag: "1-line JS snippet",
  },
  {
    title: "Telegram & WhatsApp",
    text: "Connect bot tokens to instantly respond to community inquiries and support messages with citations.",
    tag: "Zero webhook configuration",
  },
  {
    title: "Public link & API",
    text: "Share a dedicated, publicly indexed URL with your domain name and custom branding.",
    tag: "Custom CNAME support",
  },
];

// ---------------------------------------------------------------- PAGE
export default function LandingPage() {
  useStartAtTop();
  // TRIAL: GSAP motion (see the hook file to remove it)
  const scope = useLandingAnimations();

  return (
    <>
      <WaveBackground />
      {/* overflow-x-clip: cards that animate in from the side never make the page scroll sideways */}
      <div ref={scope} className="relative z-10 overflow-x-clip">
        <Navbar />
        <main>
          <Hero />
          <HowItWorks />
          <TuneAnswer />
          <ThreeSteps />
          <Capabilities />
          <Channels />
        </main>
        <Footer />
      </div>
    </>
  );
}

// ---------------------------------------------------------------- SECTIONS
function Hero() {
  const goToPublicLink = () => window.location.assign(HERO.publicLink);

  return (
    <section className="pb-12 sm:pb-20">
      <div className="max-w-content mx-auto px-4 sm:px-6">
        {/* One full screen tall, so the demo card starts below the fold. pb-16 = navbar height, so the content sits in the middle of the space under the navbar. */}
        <div
          data-anim="hero"
          className="mx-auto flex min-h-dvh max-w-4xl flex-col justify-center pb-16 text-center"
        >
          <p className="rounded-pill border-line bg-card text-eyebrow text-ink-secondary inline-flex items-center gap-2 self-center border px-3 py-1.5 font-mono uppercase sm:px-4">
            <span aria-hidden className="rounded-pill bg-ink size-1.5" />
            {HERO.eyebrow}
          </p>
          <h1 className="glass-text text-h4 sm:text-h2 md:text-display mt-6">
            {HERO.title}
          </h1>
          <p className="text-p3 sm:text-p1 text-ink-secondary mx-auto mt-4 max-w-lg sm:mt-5">
            {HERO.subtitle}
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              goToPublicLink();
            }}
            className="rounded-card-sm sm:rounded-input border-line bg-card shadow-subtle mx-auto mt-8 w-full max-w-2xl border p-4 text-left sm:mt-10 sm:p-5"
          >
            <label htmlFor="hero-question" className="sr-only">
              Your question
            </label>
            <textarea
              id="hero-question"
              rows={2}
              placeholder={HERO.placeholder}
              className="text-p3 sm:text-p1 text-ink max-h-24 w-full resize-none overflow-y-auto bg-transparent px-0.5 outline-none sm:max-h-32"
            />
            <div className="mt-3 flex items-center justify-between">
              <ExpandableSpeedDial
                direction="right"
                size="sm"
                label="Add a file"
                actions={HERO.dial.map(({ label, icon: DialIcon }) => ({
                  label,
                  icon: <DialIcon aria-hidden className="size-4" />,
                  onClick: goToPublicLink,
                }))}
              />
              <button
                type="submit"
                aria-label="Send"
                className="rounded-pill bg-inverse text-on-inverse flex size-9 cursor-pointer items-center justify-center transition hover:opacity-85 active:scale-95 sm:size-10"
              >
                <Icon d="M12 19V5M5 12l7-7 7 7" size={18} />
              </button>
            </div>
          </form>

          <div className="mt-5 flex flex-wrap justify-center gap-1.5 sm:mt-6 sm:gap-2">
            {HERO.actions.map((label) => (
              <button
                key={label}
                type="button"
                className="rounded-pill border-line bg-card text-c2 sm:text-p3 text-ink-body hover:bg-subtle border px-3 py-1.5 transition-colors sm:px-4 sm:py-2"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <DemoPreview />
      </div>
    </section>
  );
}

function DemoPreview() {
  return (
    <div
      data-anim="demo"
      className="rounded-card border-line bg-card shadow-elevated mx-auto mt-10 max-w-4xl overflow-hidden border sm:mt-16"
    >
      {/* browser bar */}
      <div className="border-line flex items-center gap-2 border-b px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3">
        <div className="flex gap-1.5" aria-hidden>
          <span className="bg-skeleton size-2.5 rounded-full" />
          <span className="bg-skeleton size-2.5 rounded-full" />
          <span className="bg-skeleton size-2.5 rounded-full" />
        </div>
        <span className="text-c3 text-ink-muted truncate font-mono">{DEMO.url}</span>
        <span className="rounded-pill border-line bg-subtle text-c3 text-ink ml-auto hidden items-center gap-1.5 border px-2.5 py-1 font-mono uppercase sm:inline-flex">
          <span className="bg-success size-1.5 rounded-full" />
          {DEMO.model}
        </span>
      </div>

      <div className="grid gap-3 p-3 sm:gap-4 sm:p-4 md:grid-cols-2 md:p-6">
        {/* chat */}
        <div
          data-anim="panel"
          className="rounded-card-sm border-line bg-page flex flex-col border p-4"
        >
          <div className="flex items-start gap-3">
            <span className="rounded-pill bg-inverse text-c2 text-on-inverse flex size-8 items-center justify-center">
              A
            </span>
            <div>
              <p className="text-p4 text-ink">{DEMO.bot}</p>
              <p className="text-c3 text-ink-muted">{DEMO.botMeta}</p>
            </div>
            <span className="rounded-pill border-line bg-card text-c3 text-ink-secondary ml-auto border px-2 py-0.5">
              LIVE
            </span>
          </div>

          <div className="mt-6 flex justify-end">
            <p
              data-anim="question"
              className="rounded-input bg-inverse text-c2 text-on-inverse rounded-br-xs px-3 py-2"
            >
              {DEMO.question}
            </p>
          </div>

          <div className="mt-4 flex gap-2">
            <span className="text-c3 text-ink-muted mt-1">AI</span>
            <div
              data-anim="answer"
              className="rounded-small border-line bg-card border p-3"
            >
              <p data-anim="answer-text" className="text-c2 text-ink-body">
                {DEMO.answer}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {DEMO.sources.map((s) => (
                  <span
                    key={s.name}
                    data-anim="source"
                    className="rounded-tag border-line bg-subtle text-c3 text-ink inline-flex items-center gap-1 border px-1.5 py-0.5"
                  >
                    <span className="rounded-xs bg-inverse text-on-inverse px-1 font-mono">
                      {s.type}
                    </span>
                    {s.name}
                  </span>
                ))}
                <span className="text-c3 text-ink-secondary underline underline-offset-2">
                  All Sources
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-input border-line bg-card mt-6 flex items-center border py-1.5 pr-1.5 pl-3 md:mt-auto">
            <span className="text-c3 text-ink-muted">
              Ask a follow-up question...
            </span>
            <span className="rounded-pill bg-inverse text-on-inverse ml-auto flex size-7 items-center justify-center">
              <Icon d="M12 19V5M5 12l7-7 7 7" size={14} />
            </span>
          </div>
        </div>

        {/* document viewer */}
        <div
          data-anim="panel"
          className="rounded-card-sm border-line bg-page flex flex-col border p-4"
        >
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="text-c3 text-ink font-mono uppercase">
              Document viewer •
            </span>
            <span className="text-c3 text-ink-secondary font-mono">
              {DEMO.file}
            </span>
            <span className="text-c3 text-ink-muted ml-auto font-mono uppercase">
              {DEMO.page}
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {DEMO.chunks.map((c) => (
              <div
                key={c.id}
                className={`rounded-small border-line bg-card border p-3 ${c.active ? "border-l-ink border-l-2" : "opacity-60"}`}
              >
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                  <span className="text-c3 text-ink-secondary font-mono uppercase">
                    {c.id}
                  </span>
                  <span className="text-c3 text-ink-muted">{c.section}</span>
                </div>
                <p
                  className={`text-c2 mt-2 ${c.active ? "text-ink font-semibold" : "text-ink-secondary"}`}
                >
                  {/* The landing animation draws a highlighter stroke on the active quote */}
                  <span
                    data-anim={c.active ? "marker" : undefined}
                    className="box-decoration-clone"
                  >
                    {c.text}
                  </span>
                </p>
              </div>
            ))}
          </div>

          <div className="border-line mt-6 flex items-center justify-between border-t pt-3 md:mt-auto">
            <span className="text-c3 text-ink">100% Grounded Answer</span>
            <span className="text-c3 text-ink-muted">Exact vector match</span>
          </div>
        </div>
      </div>

      <div className="border-line flex flex-wrap items-center justify-center gap-1.5 border-t px-3 py-3 sm:gap-2 sm:px-4 sm:py-4">
        <span className="text-c3 text-ink-muted mr-1 font-mono uppercase">
          Works with:
        </span>
        {DEMO.formats.map((f) => (
          <span
            key={f}
            className="rounded-pill border-line bg-subtle text-c3 text-ink-secondary border px-2.5 py-0.5 font-mono uppercase"
          >
            {f}
          </span>
        ))}
      </div>
    </div>
  );
}

function HowItWorks() {
  return (
    <Section id="how-it-works">
      <Heading
        eyebrow="How it works"
        title="From documents to a live assistant."
        subtitle="Four steps, zero manual fine-tuning. We index your files, preserve citations, and ship."
      />
      {/* Progress line: the landing animation fills it while scrolling */}
      <div aria-hidden className="bg-line mb-6 hidden h-0.5 lg:block">
        <div data-anim="progress" className="bg-ink h-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {HOW_IT_WORKS.map((s, i) => (
          <article
            key={s.title}
            data-anim="step"
            className={`${CARD} group flex flex-col p-5`}
          >
            <div className="flex items-center justify-between">
              <span
                data-anim="step-badge"
                className="rounded-small bg-inverse text-c2 text-on-inverse flex size-8 items-center justify-center font-mono"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="text-c3 text-ink-muted">Step {i + 1}</span>
            </div>
            <h3 className="text-s2 text-ink mt-6">{s.title}</h3>
            <p className="text-c1 text-ink-secondary mt-2">{s.text}</p>
            <div className="mt-auto pt-8">
              <CardLink>{s.link}</CardLink>
            </div>
          </article>
        ))}
      </div>
    </Section>
  );
}

const SEARCH_MODES = ["Semantic", "Keyword", "Hybrid(Default)"] as const;

function TuneAnswer() {
  const [temperature, setTemperature] = useState(0.38);
  const [topK, setTopK] = useState(5);
  const [mode, setMode] =
    useState<(typeof SEARCH_MODES)[number]>("Hybrid(Default)");

  return (
    <Section id="settings">
      <div className="grid items-center gap-8 sm:gap-12 lg:grid-cols-2">
        <div data-anim="heading">
          <Eyebrow>Precision control</Eyebrow>
          <h2 className="text-h4 md:text-h3 text-ink mt-3">
            Tune every answer
          </h2>
          <p className="text-p3 text-ink-secondary mt-4 max-w-md">
            Pick a tone, answer length and reply language. Adjust retrieval and
            generation strictly within limits your admin sets.
          </p>
          <ul className="mt-6 space-y-2">
            {TUNE_POINTS.map((p) => (
              <li key={p.label} className="text-c2 text-ink-body">
                <strong className="text-ink font-semibold">{p.label}</strong>{" "}
                {p.text}
              </li>
            ))}
          </ul>
        </div>

        <div data-anim="settings" className={`${CARD} p-6`}>
          <div className="flex items-center justify-between">
            <span className="text-c3 text-ink font-mono uppercase">
              Retrieval settings
            </span>
            <span className="text-c3 text-ink-muted font-mono uppercase">
              Real-time sync
            </span>
          </div>

          <Slider
            id="temperature"
            label="Temperature (Strictness)"
            value={temperature}
            display={temperature.toFixed(2)}
            min={0}
            max={1}
            step={0.01}
            onChange={setTemperature}
          />
          <Slider
            id="top-k"
            label="Top K Results (Chunks)"
            value={topK}
            display={String(topK)}
            min={1}
            max={20}
            step={1}
            onChange={setTopK}
          />

          <p className="text-c2 text-ink mt-6">Search Mode</p>
          <div className="rounded-small bg-subtle mt-2 grid grid-cols-3 gap-0.5 p-1 sm:gap-1">
            {SEARCH_MODES.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                className={`rounded-tag text-c2 py-1.5 transition-colors ${
                  mode === m
                    ? "bg-inverse text-on-inverse"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}

function ThreeSteps() {
  return (
    <Section id="solutions">
      <Heading
        title="Live in three steps"
        subtitle="A guided wizard, then publish when the checklist is green."
      />
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        {THREE_STEPS.map((s, i) => {
          const last = i === THREE_STEPS.length - 1;
          return (
            <article
              key={s.title}
              data-anim="slide"
              className={`rounded-card-sm group flex min-h-44 flex-col border p-5 sm:min-h-56 sm:p-6 ${
                last
                  ? "bg-inverse border-transparent"
                  : "border-line bg-card shadow-subtle"
              }`}
            >
              <span
                className={`text-c3 font-mono uppercase ${last ? "text-on-inverse/60" : "text-ink-muted"}`}
              >
                Step {i + 1}
              </span>
              <h3
                className={`text-s1 mt-2 ${last ? "text-on-inverse" : "text-ink"}`}
              >
                {s.title}
              </h3>
              <p
                className={`text-c1 mt-2 ${last ? "text-on-inverse/70" : "text-ink-secondary"}`}
              >
                {s.text}
              </p>
              <div className="mt-auto pt-8">
                {last ? (
                  <a
                    href={SIGN_UP_URL}
                    className="rounded-pill bg-page text-btn-sm text-ink block py-2.5 text-center transition-opacity hover:opacity-90"
                  >
                    Go Live
                  </a>
                ) : (
                  <CardLink>{s.link}</CardLink>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </Section>
  );
}

function Capabilities() {
  return (
    <Section id="features">
      <Heading
        eyebrow="Core capabilities"
        title="Everything a grounded bot needs."
        subtitle="Engineered for strict accuracy, zero hallucinations, and high compliance."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CAPABILITIES.map((c) => (
          <article key={c.title} data-anim="tile" className={`${CARD} p-5`}>
            <h3 className="text-p4 text-ink font-semibold">{c.title}</h3>
            <p className="text-c1 text-ink-secondary mt-2">{c.text}</p>
          </article>
        ))}
      </div>
    </Section>
  );
}

function Channels() {
  return (
    <Section id="channels">
      <Heading
        eyebrow="Distribution"
        title="Publish wherever your users are."
        subtitle="Reach your customers on web, messaging platforms, or integrate directly with your product."
      />
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        {CHANNELS.map((c) => (
          <article
            key={c.title}
            data-anim="channel"
            className={`${CARD} flex min-h-40 flex-col p-5 sm:min-h-48 sm:p-6`}
          >
            <h3 className="text-s2 text-ink">{c.title}</h3>
            <p className="text-c1 text-ink-secondary mt-2">{c.text}</p>
            <span className="rounded-pill border-line text-c3 text-ink-secondary mt-auto self-start border px-2.5 py-1">
              {c.tag}
            </span>
          </article>
        ))}
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------- SMALL PIECES
const CARD = "rounded-card-sm border border-line bg-card shadow-subtle";

function Section({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <section
      id={id}
      className="border-line scroll-mt-20 border-t py-14 sm:py-20 md:py-24"
    >
      <div className="max-w-content mx-auto px-4 sm:px-6">{children}</div>
    </section>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-eyebrow text-ink-muted font-mono uppercase">
      {children}
    </p>
  );
}

function Heading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div data-anim="heading" className="mx-auto mb-12 max-w-xl text-center">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="text-h4 md:text-h3 text-ink mt-3">{title}</h2>
      <p className="text-p3 text-ink-secondary mt-4">{subtitle}</p>
    </div>
  );
}

function CardLink({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-c2 text-ink-secondary group-hover:text-ink inline-flex items-center gap-1 transition-colors">
      {children} <span aria-hidden>→</span>
    </span>
  );
}

function Slider(props: {
  id: string;
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="mt-6">
      <div className="flex items-center justify-between">
        <label htmlFor={props.id} className="text-c2 text-ink">
          {props.label}
        </label>
        <span className="text-c2 text-ink tabular font-mono">
          {props.display}
        </span>
      </div>
      <input
        id={props.id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
        className="accent-ink mt-2 w-full"
      />
    </div>
  );
}

function Icon({ d, size = 16 }: { d: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}
