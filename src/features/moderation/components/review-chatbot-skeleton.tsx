import Link from "next/link";
import { CircleArrowLeft, Cpu, FileText } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SkeletonBlock } from "@/components/ui/skeleton-block";

// Loading screen for the admin "Review chatbot" page. Fixed text shows right
// away; the chatbot, owner, reports and sources are grey blocks.

const REPORTS = ["w-3/5", "w-4/5", "w-1/2", "w-2/3"];
const SOURCES = ["w-40", "w-48", "w-36"];

export function ReviewChatbotSkeleton() {
  return (
    <div role="status" aria-label="Loading chatbot review…" aria-busy="true">
      <PageHeader
        title="Review chatbot"
        description="Reported answers and the documents used as sources."
      />

      <div className="mt-8 flex flex-col gap-6">
        {/* Same look as AppBreadcrumb; the chatbot name is a block. */}
        <div className="flex items-center gap-2">
          <Link
            href="/admin/moderation"
            aria-label="Go back"
            className="text-ink-muted hover:text-ink"
          >
            <CircleArrowLeft className="size-4" aria-hidden />
          </Link>
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/admin/moderation">Moderation</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <SkeletonBlock className="h-4 w-28" />
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        {/* Chatbot card: icon, name + status, counts, owner, action buttons */}
        <section className="bg-card rounded-card-sm border-line shadow-subtle flex flex-wrap items-center justify-between gap-6 border p-6">
          <div className="flex flex-wrap items-center gap-5">
            <span className="bg-info-tint text-info-text rounded-small flex size-14 shrink-0 items-center justify-center">
              <Cpu className="size-7" aria-hidden />
            </span>
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <SkeletonBlock className="h-6 w-40" />
                <SkeletonBlock className="rounded-pill h-6 w-18" />
              </div>
              <SkeletonBlock className="h-4 w-72 max-w-full" />
            </div>
            <div className="flex items-center gap-3">
              <SkeletonBlock className="rounded-pill size-10 shrink-0" />
              <span className="flex flex-col gap-1.5">
                <SkeletonBlock className="h-4 w-28" />
                <SkeletonBlock className="bg-muted h-3 w-36" />
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <SkeletonBlock className="rounded-pill h-12 w-36" />
            <SkeletonBlock className="rounded-pill h-12 w-52" />
          </div>
        </section>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_28rem]">
          <section className="bg-card rounded-card-sm border-line shadow-subtle border p-8">
            <h2 className="text-h5 text-ink">Reported answers</h2>
            <SkeletonBlock className="mt-2 h-4 w-72 max-w-full" />

            <ul className="mt-6 flex flex-col gap-3" aria-hidden>
              {REPORTS.map((width, row) => (
                <li
                  key={row}
                  className="border-line rounded-small border px-5 py-4"
                >
                  <div className="flex items-center justify-between gap-4">
                    <SkeletonBlock className="h-3.5 w-24" />
                    <SkeletonBlock className="h-3.5 w-32" />
                  </div>
                  <SkeletonBlock className={`mt-3 h-4 ${width}`} />
                  <SkeletonBlock className="mt-3 h-4 w-full" />
                  <SkeletonBlock className="bg-muted mt-3 h-4 w-1/3" />
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-card rounded-card-sm border-line shadow-subtle border p-8">
            <h2 className="text-s1 text-ink">Documents used as sources</h2>
            <p className="text-p3 text-ink-secondary mt-1">
              Sources cited in the reported answers
            </p>

            <ul className="mt-6 flex flex-col gap-3" aria-hidden>
              {SOURCES.map((width, row) => (
                <li
                  key={row}
                  className="border-line rounded-small flex items-center gap-3 border p-3"
                >
                  <span className="bg-info-tint text-info-text rounded-small flex size-11 shrink-0 items-center justify-center">
                    <FileText className="size-5" aria-hidden />
                  </span>
                  <span className="flex min-w-0 flex-col gap-1.5">
                    <SkeletonBlock className={`h-4 ${width}`} />
                    <SkeletonBlock className="bg-muted h-3 w-32" />
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
