// Days and sources for the moderation screens. Only type imports, so the tests can load this file.

import type { ApiReport, ApiReportSource } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-10-11T20:00:00Z" → "12 Oct 2026" in "Asia/Phnom_Penh": the day as it falls in the time zone. */
export function formatDayInZone(iso: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("day").padStart(2, "0")} ${MONTHS[Number(get("month")) - 1]} ${get("year")}`;
}

export type CitedSource = {
  documentId: string;
  documentName: string;
  /** Every place cited in this document, such as "Page 4". */
  locations: string[];
  /** How many reported answers cite it. */
  citedIn: number;
};

/** The documents cited across the reports, most cited first. */
export function citedSources(reports: Pick<ApiReport, "sources">[]): CitedSource[] {
  const byDocument = new Map<string, CitedSource>();
  for (const report of reports) {
    const seen = new Set<string>();
    for (const source of report.sources ?? ([] as ApiReportSource[])) {
      const entry = byDocument.get(source.documentId) ?? {
        documentId: source.documentId,
        documentName: source.documentName,
        locations: [],
        citedIn: 0,
      };
      if (source.locationLabel && !entry.locations.includes(source.locationLabel)) {
        entry.locations.push(source.locationLabel);
      }
      if (!seen.has(source.documentId)) {
        entry.citedIn += 1;
        seen.add(source.documentId);
      }
      byDocument.set(source.documentId, entry);
    }
  }
  return [...byDocument.values()].sort((a, b) => b.citedIn - a.citedIn);
}
