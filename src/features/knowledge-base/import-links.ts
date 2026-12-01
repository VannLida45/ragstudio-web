// The address check the import dialog does before anything is sent.
// Reading the pages themselves is the knowledge service's job (see
// import.ts): this only turns away what is not a web address at all.

/** Why one link cannot be imported. null means it is fine. */
export type LinkProblem = "INVALID_URL" | "NOT_FOUND";

export type LinkCheck = {
  url: string;
  problem: LinkProblem | null;
};

/** A full web address: http(s), a host with a dot, and no spaces. */
function isWebAddress(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  return url.hostname.includes(".") && !url.hostname.endsWith(".");
}

export function checkLink(raw: string): LinkCheck {
  const url = raw.trim();
  if (!isWebAddress(url)) return { url, problem: "INVALID_URL" };
  return { url, problem: null };
}

export function checkLinks(urls: string[]): LinkCheck[] {
  return urls.map(checkLink);
}

/** Only the links that cannot be imported. */
export function failedLinks(checks: LinkCheck[]): LinkCheck[] {
  return checks.filter((check) => check.problem !== null);
}
