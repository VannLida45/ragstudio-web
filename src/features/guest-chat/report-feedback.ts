// What became of a report. No imports, so the unit tests can load this file
// on its own; the words for each outcome live in constants/guest-chat.ts.

/** The outcome of reporting one answer. */
export type ReportOutcome = "SENT" | "ALREADY" | "RATE_LIMITED" | "FAILED";

/**
 * What the chat service made of a report, from the code it answered with.
 *
 * "Already reported" is not a failure: the same answer cannot be reported
 * twice (409 REPORT_ALREADY_EXISTS), and the owner has it either way. Every
 * other code is a failure, and never says the report was sent.
 */
export function reportOutcome(errorCode?: string): ReportOutcome {
  if (!errorCode) return "SENT";
  if (errorCode === "REPORT_ALREADY_EXISTS") return "ALREADY";
  if (errorCode === "RATE_LIMITED") return "RATE_LIMITED";
  return "FAILED";
}

/** True when the answer counts as reported, so its button stays marked. */
export function wasReported(outcome: ReportOutcome): boolean {
  return outcome === "SENT" || outcome === "ALREADY";
}
