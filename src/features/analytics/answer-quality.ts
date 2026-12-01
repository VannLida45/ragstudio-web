// Turns the API answers into what the Answer quality tab shows.
// Only pure logic here (no imports that run), so it can be tested with `npm test`.

import type {
  AnswerQuality,
  ChannelKey,
  ChannelType,
  QuestionStatPage,
  ReportPage,
  ReportedAnswer,
  TrendsResponse,
  UnansweredEntry,
} from "./types";

/** Same channel names as overview.ts uses. */
const CHANNEL_KEY: Record<ChannelType, ChannelKey> = {
  PUBLIC_LINK: "public-link",
  WIDGET: "web-widget",
  TELEGRAM: "telegram",
  PLAYGROUND: "playground",
};

/** Date such as "Oct 9", in the viewer's language. */
function dayLabelFor(locale: string) {
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export type AnswerQualityInput = {
  /** Daily trends for the feedback days, one for each chatbot. Null means it failed to load. */
  feedback: TrendsResponse[] | null;
  /** Unanswered questions, one page for each chatbot. */
  unanswered: QuestionStatPage[] | null;
  /** Reports, one page for each chatbot. */
  reports: ReportPage[] | null;
  /** How many unanswered questions the card lists. */
  topCount: number;
  /** Language of the date labels, such as "km". English when not given. */
  locale?: string;
};

/** Most often unanswered first. The same question in two chatbots counts as one. */
function topUnanswered(pages: QuestionStatPage[], count: number) {
  const counts = new Map<string, number>();
  for (const item of pages.flatMap((page) => page.items)) {
    counts.set(
      item.questionText,
      (counts.get(item.questionText) ?? 0) + item.unansweredCount,
    );
  }
  return [...counts.entries()]
    .map(([question, times]) => ({ question, count: times }))
    .sort((a, b) => b.count - a.count)
    .slice(0, count);
}

function toReportedAnswers(
  pages: ReportPage[],
  locale: string,
): ReportedAnswer[] {
  const dayLabel = dayLabelFor(locale);
  return pages
    .flatMap((page) => page.items)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((report) => ({
      id: report.reportId,
      chatbotId: report.chatbotId,
      question: report.question,
      botAnswer: report.answer,
      comment: report.comment ?? "",
      reason: report.type,
      channel: CHANNEL_KEY[report.channelType],
      dateLabel: dayLabel.format(new Date(report.createdAt)),
      status: report.status,
    }));
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Rows of the "All unanswered questions" page, last asked first.
 * Each page comes with the chatbot it belongs to, because the items do not say.
 */
export function toUnansweredEntries(
  pages: { chatbotId: string; page: QuestionStatPage }[],
  /** Language of the date labels, such as "km". */
  locale = "en-US",
): UnansweredEntry[] {
  const dayLabel = dayLabelFor(locale);
  return pages
    .flatMap(({ chatbotId, page }) =>
      page.items.map((item) => ({
        id: `${chatbotId}:${item.questionText}`,
        chatbotId,
        question: item.questionText,
        times: item.unansweredCount,
        lastAskedAt: item.lastAskedAt,
        dateLabel: dayLabel.format(new Date(item.lastAskedAt)),
        channel: (item.channel && CHANNEL_KEY[item.channel]) ?? null,
        lastBotReply: item.lastBotReply || null,
      })),
    )
    .sort((a, b) => b.lastAskedAt.localeCompare(a.lastAskedAt));
}

/** True when the question was last asked within the last `days` days. */
export function askedWithin(entry: UnansweredEntry, days: number, now: Date) {
  return now.getTime() - new Date(entry.lastAskedAt).getTime() <= days * DAY_MS;
}

/** Builds the Answer quality tab data. With several chatbots, their numbers are added up. */
export function buildAnswerQuality(input: AnswerQualityInput): AnswerQuality {
  const points = input.feedback?.flatMap((r) => r.points) ?? [];

  return {
    feedback: input.feedback && {
      helpful: points.reduce((sum, p) => sum + p.totals.helpful, 0),
      notHelpful: points.reduce((sum, p) => sum + p.totals.notHelpful, 0),
    },
    unanswered: input.unanswered && {
      total: input.unanswered.reduce((sum, page) => sum + page.totalItems, 0),
      top: topUnanswered(input.unanswered, input.topCount),
    },
    reports:
      input.reports && toReportedAnswers(input.reports, input.locale ?? "en-US"),
  };
}
