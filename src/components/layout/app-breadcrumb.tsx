"use client";

import { Fragment } from "react";
import Link from "next/link";
import { CircleArrowLeft } from "lucide-react";
import { useTranslations } from "@/i18n/client";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

export type BreadcrumbItemData = { label: string; href?: string };

export function AppBreadcrumb({ items }: { items: BreadcrumbItemData[] }) {
  const t = useTranslations("layout.breadcrumb");
  const backHref = items[0]?.href;

  return (
    <div className="flex items-center gap-2">
      {backHref && (
        <Link
          href={backHref}
          aria-label={t("back")}
          className="text-ink-muted hover:text-ink"
        >
          <CircleArrowLeft className="size-4" aria-hidden />
        </Link>
      )}
      <Breadcrumb>
        <BreadcrumbList>
          {items.map((item, i) => {
            const last = i === items.length - 1;
            // The separator is its own <li>, so it sits next to the item.
            return (
              <Fragment key={item.label}>
                <BreadcrumbItem>
                  {item.href && !last ? (
                    <BreadcrumbLink asChild>
                      <Link href={item.href}>{item.label}</Link>
                    </BreadcrumbLink>
                  ) : (
                    <BreadcrumbPage>{item.label}</BreadcrumbPage>
                  )}
                </BreadcrumbItem>
                {!last && <BreadcrumbSeparator />}
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  );
}
