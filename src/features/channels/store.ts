// MOCK STORE: the page title and theme color of one guest channel —
// the public link and the web widget both keep theirs here.
//
// The channel endpoints have no field for either (Swagger: PublicLinkResponse
// is channelId, enabled, token, url, expiresAt, createdAt), and the guest
// session carries no branding. Keeping them in the owner's browser, as
// use-local-setting.ts does, means no guest ever sees them, so they are kept
// here instead: one JSON file on the server (.data/public-link-branding.json),
// by link token, which is all a guest page knows about a chatbot.
//
// Delete this file and the action in actions.ts when the API carries them:
// the owner's card and the guest session then read the real fields.
//
// Server side only: never import it from a "use client" file.

import { promises as fs } from "node:fs";
import path from "node:path";
import type { ChannelBranding } from "./types";

const FILE = path.join(process.cwd(), ".data", "public-link-branding.json");

type Saved = Record<string, ChannelBranding>;

async function readAll(): Promise<Saved> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8")) as Saved;
  } catch {
    // No file yet: nobody has set a title or a color.
    return {};
  }
}

/** What the owner set for this link or widget, or null when they set nothing. */
export async function getChannelBranding(
  token: string,
): Promise<ChannelBranding | null> {
  if (!token) return null;
  return (await readAll())[token] ?? null;
}

/**
 * Writes the parts given and keeps the rest: the title and color come from
 * the link or widget card, the source visibility from the Configuration tab,
 * and neither should wipe the other.
 *
 * `previousToken`: the link was regenerated. Everything moves to the new
 * token and the old entry goes, because that link no longer works.
 */
export async function saveChannelBranding(
  token: string,
  branding: Partial<ChannelBranding>,
  previousToken?: string,
): Promise<void> {
  const all = await readAll();
  const moving = previousToken && previousToken !== token;
  const current = moving ? all[previousToken] : all[token];
  if (moving) delete all[previousToken];
  all[token] = { ...current, ...branding };
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(all, null, 2), "utf8");
}
