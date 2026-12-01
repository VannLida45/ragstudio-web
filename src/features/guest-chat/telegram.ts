/**
 * The Telegram bot behind a public link, for the button in the chat header.
 *
 * A guest reads this from the session, so it is a value from the API that
 * ends up both in an `href` and in a QR code a phone will follow. It is
 * checked against Telegram's own rule for usernames before either: 5 to 32
 * letters, digits or underscores. Anything else gives null and the button is
 * not shown, so no other address can ever be put in front of a reader.
 */
const BOT_USERNAME = /^[A-Za-z0-9_]{5,32}$/;

/**
 * `https://t.me/<bot>` for this chatbot, or null when there is no Telegram
 * bot connected or the name does not look like one.
 *
 * A leading "@" is accepted, because that is how a bot name is written and
 * how an owner is likely to have typed it.
 */
export function telegramBotLink(username: string | null | undefined): string | null {
  if (!username) return null;
  const name = username.trim().replace(/^@/, "");
  if (!BOT_USERNAME.test(name)) return null;
  return `https://t.me/${name}`;
}

/** "@name", the way Telegram writes it, for the text under the QR code. */
export function telegramHandle(username: string | null | undefined): string | null {
  if (!username) return null;
  const name = username.trim().replace(/^@/, "");
  return BOT_USERNAME.test(name) ? `@${name}` : null;
}
