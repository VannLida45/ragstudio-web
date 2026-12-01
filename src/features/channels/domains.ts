// Allowed domains of the web widget: clean-up, validation and matching.
// No imports on purpose, so the same rules can run in src/proxy.ts later
// and in the unit tests (node --test).

const PORT = /^\d{1,5}$/;
const HOST = /^(\*\.)?(?=.{1,253}$)([a-z0-9-]+\.)+[a-z]{2,}$/;

/**
 * "https://Shop.Example.com/page" -> "shop.example.com", keeps a port ("shop.example.com:3000").
 * Allows example.com, sub.example.com, *.example.com, localhost and host:port.
 * null for IP addresses, empty values and anything else that is not a domain.
 *
 * localhost still passes here, because this function only reads an address.
 * Whether it may be saved is decided by `isLocalhost` below.
 */
export function normalizeDomain(input: string) {
  const value = input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split(/[/?#]/)[0];

  const [host, port, ...rest] = value.split(":");
  if (rest.length > 0) return null;
  if (port !== undefined && (!PORT.test(port) || Number(port) < 1 || Number(port) > 65535)) {
    return null;
  }
  if (host !== "localhost" && !HOST.test(host)) return null;
  return value;
}

/**
 * The API will not store these, and answers ALLOWED_DOMAIN_INVALID for them.
 * Checked before saving, so the owner is told what to use instead.
 */
export function isLocalhost(domain: string) {
  const name = domain.toLowerCase().split(":")[0];
  return (
    name === "localhost" ||
    name.endsWith(".localhost") ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(name) ||
    name === "[::1]"
  );
}

/**
 * True when `host` ("www.example.com" or "shop.example.com:3000") is covered by
 * one allowed domain. example.com also covers www.example.com. *.example.com
 * covers every subdomain but not example.com itself.
 *
 * The port is ignored, which is what the API does: an entry of "shop.example.com"
 * covers the site on any port, so one entry works for 443 and for a dev port.
 */
export function domainMatches(allowed: string, host: string) {
  const allowedName = allowed.toLowerCase().split(":")[0];
  const hostName = host.toLowerCase().split(":")[0];

  if (allowedName.startsWith("*.")) return hostName.endsWith(allowedName.slice(1));
  return hostName === allowedName || hostName === `www.${allowedName}`;
}

/** True when the page at `origin` ("https://shop.example.com") may show the widget. */
export function isOriginAllowed(origin: string, domains: string[]) {
  let host: string;
  try {
    host = new URL(origin).host;
  } catch {
    return false;
  }
  return domains.some((domain) => domainMatches(domain, host));
}
