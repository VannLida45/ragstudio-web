// Validation for the channel settings forms.
// The message of every check is a code, not a sentence. The screen turns it
// into text in the user's language: t(code) from "channels.errors".
import { z } from "zod";
import { PAGE_TITLE_MAX, PAGE_TITLE_PATTERN } from "@/constants/channels";
import { isLocalhost, normalizeDomain } from "./domains";
import { isExpired } from "./status";

/** A key of "errors" in src/messages/<locale>/channels.json. */
export type ChannelErrorCode =
  | "domainInvalid"
  | "domainLocalhost"
  | "domainRequired"
  | "domainSpaces"
  | "domainWww"
  | "expiryInPast"
  | "titleRequired"
  | "titleCharacters"
  | "titleTooLong";

/** Keeps a typo in a code from compiling. */
const code = (value: ChannelErrorCode) => value;

/** The code of the first failed check. */
export function firstErrorCode(error: z.ZodError) {
  return error.issues[0].message as ChannelErrorCode;
}

/** The heading guests see at the top of the public chat page. */
export const pageTitleSchema = z
  .string()
  .trim()
  .min(1, code("titleRequired"))
  .max(PAGE_TITLE_MAX, code("titleTooLong"))
  .regex(PAGE_TITLE_PATTERN, code("titleCharacters"));

/** No date means the link never expires. A date must still be ahead of now. */
export const expiresAtSchema = z
  .string()
  .nullable()
  .refine(
    (value) => !isExpired(value, Date.now()),
    code("expiryInPast"),
  );

/**
 * Everything the owner can change under "Link settings".
 *
 * The page title and the theme colour are gone: the API has nowhere to save
 * them. `pageTitleSchema` stays for the guest page, which still shows one.
 */
export const publicLinkSettingsSchema = z.object({
  expiresAt: expiresAtSchema,
});

export type PublicLinkSettingsValues = z.infer<typeof publicLinkSettingsSchema>;

/** A first label made only of w's, so "ww." and "wwww." are caught, not "web.". */
const W_ONLY_LABEL = /^w+$/;

/**
 * True unless the domain starts with a near miss of "www.". Three w's is the
 * real prefix; "w." and "ww." are typing mistakes that would never match.
 */
function startsWithRealWww(domain: string) {
  const host = domain.replace(/^\*\./, "").split(":")[0];
  const first = host.split(".")[0];
  return !W_ONLY_LABEL.test(first) || first === "www";
}

/**
 * One entry of the web widget's allowed-domains list. The value is cleaned up
 * before it is checked, so "  https://WWW.Example.com/page  " is stored as
 * "www.example.com".
 */
export const allowedDomainSchema = z
  .string()
  .trim()
  // abort stops the chain at the first failure. Without it Zod keeps going and
  // hands the next check the value a failed one produced, such as the null
  // normalizeDomain returns for a domain it cannot read.
  .min(1, { message: code("domainRequired"), abort: true })
  .refine((value) => !/\s/.test(value), {
    message: code("domainSpaces"),
    abort: true,
  })
  .transform((value) => normalizeDomain(value))
  .refine((value): value is string => value !== null, {
    message: code("domainInvalid"),
    abort: true,
  })
  .refine(startsWithRealWww, { message: code("domainWww"), abort: true })
  // Last, so "localhost" is answered with what to use instead rather than with
  // the general "enter a domain like example.com" message.
  .refine((value) => !isLocalhost(value), code("domainLocalhost"));
