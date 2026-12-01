import { intlLocale } from "@/i18n/locales";
import { CountUp } from "@/components/ui/count-up";
import Link from "next/link";
import {
  ArrowRight,
  FileText,
  Link as LinkIcon,
  MessageCircleQuestionMark,
  MessageSquare,
  MessageSquareText,
} from "lucide-react";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { StatusPill } from "@/components/ui/status-pill";
import { CHANNEL_ORDER } from "@/constants/channels";
import {
  CHATBOT_STATUS_TONE,
  STARTER_QUESTIONS_MAX,
} from "@/constants/chatbot";
import { DOCUMENT_STATUS_TONE } from "@/constants/knowledge-base";
import { formatMegabytes } from "@/features/analytics/format";
import { ChannelIcon } from "@/features/channels/components/channel-ui";
import { getLocale, getTranslations } from "@/i18n/server";
import type { Translator } from "@/i18n/translator";
import { cn } from "@/lib/utils";
import type { ChatbotChannel } from "@/types/chatbot";
import type { KnowledgeSource } from "@/types/knowledge-base";
import type {
  ChatbotDetail,
  ChatbotDetailConfig,
  ChatbotOverviewData as Overview,
} from "../types";
import { OVERVIEW_RANGE_DAYS } from "../overview";
import { DangerZoneCard } from "./danger-zone-card";
import { MessagesChartCard } from "./messages-chart-card";

const PREVIEW_ROWS = 3;

/** The texts of this screen, and a number in the user's language. */
type Texts = {
  t: Translator<"chatbots">;
  number: (value: number) => string;
};

/** The Overview tab: counts, the message trend, and a summary of each tab. */
export async function ChatbotOverview({
  chatbot,
  connected,
  overview,
  documents,
  chatModelName,
  embeddingModelName,
}: {
  chatbot: ChatbotDetail;
  /** Channels that are switched on, from GET /api/chatbots/{id}/channels. */
  connected: ChatbotChannel[];
  overview: Overview;
  documents: KnowledgeSource[];
  /** The chat model's name, looked up from GET /api/models. */
  chatModelName: string;
  /** The embedding model's name. It is read-only after creation. */
  embeddingModelName: string;
}) {
  const base = `/chatbots/${chatbot.id}`;
  const config = chatbot.config;
  const [t, tStatus, locale] = await Promise.all([
    getTranslations("chatbots"),
    getTranslations("common.chatbotStatus"),
    getLocale(),
  ]);
  const texts: Texts = {
    t,
    number: (value) => value.toLocaleString(intlLocale(locale)),
  };

  return (
    <div className="space-y-6">
      <OverviewStats
        chatbot={chatbot}
        connected={connected}
        overview={overview}
        texts={texts}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-6">
          <MessagesChartCard overview={overview} />
          <KnowledgeBaseCard
            documents={documents}
            total={documents.length}
            href={`${base}/knowledge-base`}
            texts={texts}
          />
          <StarterQuestionsCard
            questions={chatbot.starterQuestions}
            href={`${base}/configuration`}
            texts={texts}
          />
        </div>

        <div className="min-w-0 space-y-6">
          <ChannelsCard
            chatbot={chatbot}
            connected={connected}
            overview={overview}
            statusLabel={tStatus(chatbot.status)}
            texts={texts}
          />
          <ConfigurationCard
            config={config}
            chatModelName={chatModelName}
            embeddingModelName={embeddingModelName}
            starterQuestionCount={chatbot.starterQuestions.length}
            href={`${base}/configuration`}
            texts={texts}
          />
          <DangerZoneCard chatbot={chatbot} />
        </div>
      </div>
    </div>
  );
}

/** The four counts in one bordered row, each with its own icon. */
function OverviewStats({
  chatbot,
  connected,
  overview,
  texts: { t, number },
}: {
  chatbot: ChatbotDetail;
  connected: ChatbotChannel[];
  overview: Overview;
  texts: Texts;
}) {
  // The API counts the documents that finished indexing. It does not say how
  // many are still being indexed, so this card counts the ready ones only.
  const readyCount = chatbot.readyDocumentCount;
  const cards = [
    {
      icon: MessageSquareText,
      tone: "text-info-text",
      label: t("overview.stats.messages"),
      value: chatbot.messageCount,
      hint:
        chatbot.messageCount === 0
          ? t("overview.stats.noMessages")
          : t("overview.stats.vsLastWeek", {
              percent: overview.ranges["7d"].deltaPercent,
            }),
    },
    {
      icon: FileText,
      tone: "text-accent",
      label: t("overview.stats.documentsReady"),
      value: readyCount,
      hint:
        readyCount === 0
          ? t("overview.stats.noneYet")
          : t("overview.stats.readyToAnswer"),
    },
    {
      icon: LinkIcon,
      tone: "text-success",
      label: t("overview.stats.channels"),
      value: connected.length,
      // Hint under the Channels count.
      hint:
        connected.length === 0
          ? t("overview.channelHint.notConnected")
          : t(`overview.channelHint.${chatbot.status}`),
    },
    {
      icon: MessageCircleQuestionMark,
      tone: "text-warning",
      label: t("overview.stats.unanswered"),
      value: chatbot.messageCount === 0 ? 0 : overview.unansweredCount,
      hint:
        chatbot.messageCount === 0
          ? t("overview.stats.noQuestions")
          : t("overview.stats.ofQuestions", {
              percent: overview.unansweredPercent,
            }),
    },
  ];

  // One cell per count, split by thin lines: stacked, then two, then four.
  const divider = [
    "",
    "border-t @xl:border-t-0 @xl:border-l",
    "border-t @xl:border-l-0 @4xl:border-t-0 @4xl:border-l",
    "border-t @xl:border-l @4xl:border-t-0",
  ];

  return (
    <Card className="py-0">
      <dl className="grid grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-4">
        {cards.map(({ icon: Icon, tone, label, value, hint }, index) => (
          <div key={label} className={cn("border-line p-7", divider[index])}>
            <dt className="text-p4 text-ink-body flex items-center gap-2">
              <Icon aria-hidden className={cn("size-4", tone)} />
              {label}
            </dt>
            <dd className="text-h2 text-ink tabular mt-3">
              <CountUp value={number(value)} />
            </dd>
            <p className="text-c1 text-ink-secondary mt-1">{hint}</p>
          </div>
        ))}
      </dl>
    </Card>
  );
}

/** First few documents, with a link to the full tab. */
function KnowledgeBaseCard({
  documents,
  total,
  href,
  texts: { t, number },
}: {
  documents: KnowledgeSource[];
  /** How many documents the chatbot has in all. */
  total: number;
  href: string;
  texts: Texts;
}) {
  const rows = documents.slice(0, PREVIEW_ROWS);

  const columns: DataTableColumn<KnowledgeSource>[] = [
    {
      key: "name",
      header: t("overview.knowledgeBase.name"),
      // max-w-0 next to w-full lets the cell shrink, so a long name is cut
      // with an ellipsis instead of pushing the table sideways.
      className: "w-full max-w-0",
      cell: (doc) => (
        <span className="text-ink block truncate" title={doc.name}>
          {doc.name}
        </span>
      ),
    },
    {
      key: "type",
      header: t("overview.knowledgeBase.type"),
      cell: (doc) => doc.typeLabel,
    },
    {
      key: "size",
      header: t("overview.knowledgeBase.size"),
      cell: (doc) =>
        doc.sizeBytes === null
          ? "—"
          : formatMegabytes(doc.sizeBytes / 1_000_000),
    },
    {
      key: "chunks",
      header: t("overview.knowledgeBase.chunks"),
      cell: (doc) => <span className="tabular">{doc.chunks}</span>,
    },
    {
      key: "status",
      header: t("overview.knowledgeBase.status"),
      cell: (doc) => (
        <StatusPill tone={DOCUMENT_STATUS_TONE[doc.status]} plain>
          <span className="rounded-pill size-1.5 bg-current" aria-hidden />
          {t(`documentStatus.${doc.status}`)}
        </StatusPill>
      ),
    },
  ];

  return (
    <Card>
      <CardHeader>
        <h2 className="text-s1 text-ink">{t("overview.knowledgeBase.title")}</h2>
        <CardAction>
          <CardLink href={href}>{t("overview.knowledgeBase.manage")}</CardLink>
        </CardAction>
      </CardHeader>
      <CardContent className="mt-5">
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(doc) => doc.id}
          caption={t("overview.knowledgeBase.caption")}
          emptyText={t("overview.knowledgeBase.empty")}
        />
        {total > rows.length && (
          <p className="text-c1 text-ink-secondary mt-4">
            {t("overview.knowledgeBase.showing", {
              shown: number(rows.length),
              total: number(total),
            })}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/** The questions a guest sees before they type anything. */
function StarterQuestionsCard({
  questions,
  href,
  texts: { t },
}: {
  questions: string[];
  href: string;
  texts: Texts;
}) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-s1 text-ink">{t("overview.starter.title")}</h2>
        <CardAction>
          <CardLink href={href}>{t("overview.starter.edit")}</CardLink>
        </CardAction>
      </CardHeader>
      <CardContent className="mt-5">
        {questions.length === 0 ? (
          <p className="text-p4 text-ink-muted">{t("overview.starter.empty")}</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {questions.map((question) => (
              <li
                key={question}
                className="rounded-pill bg-subtle text-p4 text-ink-body flex items-center gap-2 px-4 py-2.5"
              >
                <MessageSquare
                  aria-hidden
                  className="text-ink-muted size-3.5 shrink-0"
                />
                {question}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/** One row per channel, whether it is connected or not. */
function ChannelsCard({
  chatbot,
  connected,
  overview,
  statusLabel,
  texts: { t },
}: {
  chatbot: ChatbotDetail;
  connected: ChatbotChannel[];
  overview: Overview;
  /** The chatbot's status in the user's language, for a channel that is on. */
  statusLabel: string;
  texts: Texts;
}) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-s1 text-ink">
          {t("overview.channels.title", {
            connected: connected.length,
            total: CHANNEL_ORDER.length,
          })}
        </h2>
        <CardAction>
          <CardLink href={`/channels?chatbot=${chatbot.id}`}>
            {t("overview.channels.manage")}
          </CardLink>
        </CardAction>
      </CardHeader>
      <CardContent className="mt-5 space-y-3">
        {CHANNEL_ORDER.map((channel) => {
          const isOn = connected.includes(channel);

          return (
            <div
              key={channel}
              className="rounded-small border-line flex items-center gap-4 border p-4"
            >
              <ChannelIcon
                channel={channel}
                tone="subtle"
                iconSet="overview"
              />
              <div className="min-w-0 flex-1">
                <p className="text-s2 text-ink font-bold">
                  {t(`channelName.${channel}`)}
                </p>
                <p className="text-c1 text-ink-secondary">
                  {isOn
                    ? t("overview.channels.messages", {
                        count: overview.channelMessages[channel],
                        days: OVERVIEW_RANGE_DAYS["7d"],
                      })
                    : t("overview.channels.notConnected")}
                </p>
              </div>
              <StatusPill
                tone={isOn ? CHATBOT_STATUS_TONE[chatbot.status] : "neutral"}
                className="text-c3 min-w-0 shrink-0 px-2.5 py-0.5 font-sans tracking-normal"
              >
                <span className="rounded-pill size-1.5 bg-current" aria-hidden />
               
                {!isOn
                  ? t("overview.channels.notConnected")
                  : chatbot.status === "ACTIVE"
                    ? t("overview.channels.live")
                    : statusLabel}
              </StatusPill>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

/** Read-only summary of the Configuration tab. */
function ConfigurationCard({
  config,
  chatModelName,
  embeddingModelName,
  starterQuestionCount,
  href,
  texts: { t, number },
}: {
  config: ChatbotDetailConfig;
  chatModelName: string;
  embeddingModelName: string;
  starterQuestionCount: number;
  href: string;
  texts: Texts;
}) {
  const rows = [
    { label: t("overview.config.chatModel"), value: chatModelName },
    {
      label: t("overview.config.embeddingModel"),
      value: t("overview.config.locked", { name: embeddingModelName }),
    },
    { label: t("overview.config.tone"), value: t(`tone.${config.tone}`) },
    {
      label: t("overview.config.answerLength"),
      value: t(`answerLength.${config.answerLength}`),
    },
    {
      label: t("overview.config.formatting"),
      value: t(`formatting.${config.formatting}`),
    },
    {
      label: t("overview.config.language"),
      value:
        config.language === "AUTO"
          ? t("overview.config.autoDetect")
          : t(`language.${config.language}`),
    },
    {
      label: t("overview.config.temperature"),
      value: config.temperature.toFixed(2),
    },
    {
      label: t("overview.config.topKSearch"),
      value: `${config.topK} · ${t(`searchMode.${config.searchMode}`)}`,
    },
    {
      label: t("overview.config.maxResponse"),
      value: t("overview.config.tokens", {
        value: number(config.maxResponseTokens),
      }),
    },
    {
      label: t("overview.config.maxContext"),
      value: t("overview.config.tokens", {
        value: number(config.maxContextTokens),
      }),
    },
    {
      label: t("overview.config.chunking"),
      value: t("overview.config.chunkingValue", {
        size: config.chunkSize,
        overlap: config.chunkOverlap,
      }),
    },
    {
      label: t("overview.config.starterQuestions"),
      value: t("overview.config.starterCount", {
        used: starterQuestionCount,
        max: STARTER_QUESTIONS_MAX,
      }),
    },
  ];

  return (
    <Card>
      <CardHeader>
        <h2 className="text-s1 text-ink">{t("overview.config.title")}</h2>
        <CardAction>
          <CardLink href={href}>{t("overview.config.edit")}</CardLink>
        </CardAction>
      </CardHeader>
      <CardContent className="mt-4">
        <dl>
          {rows.map(({ label, value }) => (
            <div
              key={label}
              className="border-line flex items-center justify-between gap-4 border-b py-3.5 last:border-b-0"
            >
              <dt className="text-p4 text-ink-body">{label}</dt>
              <dd className="text-p4 text-ink truncate font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

/** "Label →" link in a card header. */
function CardLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="text-p4 text-ink hover:text-accent flex shrink-0 items-center gap-1.5 transition-colors"
    >
      {children}
      <ArrowRight aria-hidden className="size-4" />
    </Link>
  );
}
