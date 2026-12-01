// All landing page text in one place. Edit copy here, not in the components.

import { SIGN_IN_URL, SIGN_UP_URL } from "@/constants/auth";

export const nav = {
  links: [
    { label: "How it works", href: "#how-it-works" },
    { label: "Settings", href: "#settings" },
    { label: "Features", href: "#features" },
    { label: "Channels", href: "#channels" },
    { label: "Solutions", href: "#solutions" },
  ],
};

export const hero = {
  eyebrow: "< Cited answers • Your documents only",
  title: "Try our chatbot now?",
  subtitle:
    "You can start with questions related to your admissions, policies, contracts, or engineering APIs.",
  placeholder:
    "You can start with the question relates to our policies and products...",
  actions: ["Upload files", "Import a URL", "Connect Telegram", "More"],
};

export const demo = {
  url: "rag.studio // playground // admissions-v2",
  model: "Active model: grounded-4",
  bot: { name: "Admissions Assistant", meta: "Academic Year 2026-2027" },
  question: "When do applications close?",
  answer:
    "The closing date is listed in the admissions calendar [1]. Late applications follow the fee rules [2].",
  sources: [
    { type: "PDF", name: "admissions-calendar" },
    { type: "DOC", name: "fees" },
  ],
  followUp: "Ask a follow-up question...",
  viewer: { file: "admissions-calendar.pdf", page: "Page 4" },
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
  grounded: "100% Grounded Answer",
  match: "Exact vector match",
  formats: ["PDF", "DOCX", "TXT", "MD", "XLSX", "Web pages"],
};

export const howItWorks = {
  eyebrow: "How it works",
  title: "From documents to a live assistant.",
  subtitle:
    "Four steps, zero manual fine-tuning. We index your files, preserve citations, and ship.",
  steps: [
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
  ],
};

export const tune = {
  eyebrow: "Precision control",
  title: "Tune every answer",
  text: "Pick a tone, answer length and reply language. Adjust retrieval and generation strictly within limits your admin sets.",
  points: [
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
  ],
};

export const threeSteps = {
  title: "Live in three steps",
  subtitle: "A guided wizard, then publish when the checklist is green.",
  steps: [
    {
      step: "Step 1",
      title: "Name it, pick a model",
      text: "Choose a tone, answer length, language, and select between OpenAI, Claude, or local Ollama runners.",
      link: "Configured in 30 seconds",
    },
    {
      step: "Step 2",
      title: "Add knowledge",
      text: "Upload files or import URLs. Automatic vector segmentation slices documents into coherent, cited blocks.",
      link: "Syncs on change",
    },
    {
      step: "Step 3",
      title: "Publish",
      text: "Needs one document, a model and one channel. Pause or redeploy anytime with real-time confidence filters.",
      cta: "Go Live",
    },
  ],
};

export const capabilities = {
  eyebrow: "Core capabilities",
  title: "Everything a grounded bot needs.",
  subtitle:
    "Engineered for strict accuracy, zero hallucinations, and high compliance.",
  items: [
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
  ],
};

export const channels = {
  eyebrow: "Distribution",
  title: "Publish wherever your users are.",
  subtitle:
    "Reach your customers on web, messaging platforms, or integrate directly with your product.",
  items: [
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
  ],
};

export const footer = {
  brand: "RAG Studio",
  copyright: "© 2026 Sovereign Document Ingestion",
  columns: [
    {
      title: "Product",
      links: [
        { label: "How it works", href: "#how-it-works" },
        { label: "Features", href: "#features" },
        { label: "Channels", href: "#channels" },
      ],
    },
    {
      title: "Account",
      links: [
        { label: "Sign in", href: SIGN_IN_URL },
        { label: "Sign up", href: SIGN_UP_URL },
        { label: "Docs", href: "#" },
      ],
    },
    {
      title: "Legal",
      links: [
        { label: "Terms of Service", href: "#" },
        { label: "Privacy Policy", href: "#" },
        { label: "Compliance", href: "#" },
      ],
    },
  ],
};
