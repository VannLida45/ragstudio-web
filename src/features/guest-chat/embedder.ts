// The website a widget is embedded on. No imports, so the unit tests can load it.

/**
 * Origin of the page this widget iframe sits on, e.g. "https://shop.example.com".
 *
 * "" when there is no such website: the page is not in an iframe (opened
 * directly), the parent is this app itself (the owner's own preview), or the
 * browser will not say. The caller then sends no origin at all, rather than
 * a wrong one.
 *
 * The API checks this against the chatbot's allowed domains and answers
 * ORIGIN_NOT_ALLOWED when it does not match, so it has to be the real parent.
 * `ancestorOrigins` is the exact answer where the browser has it (Chrome,
 * Safari); the referrer is the fallback (Firefox).
 */
export function embedderOrigin(): string {
  if (typeof window === "undefined") return "";

  try {
    if (window.self === window.top) return "";

    const ancestor = window.location.ancestorOrigins?.[0];
    const parent = ancestor
      ? ancestor
      : document.referrer
        ? new URL(document.referrer).origin
        : "";

    if (!parent) return "";

    // Our own app is the parent, which is the owner previewing the widget on
    // the Channels screen. The preview says which of the chatbot's own
    // allowed domains it stands in for, so the chat answers there the way it
    // will on that website.
    if (parent === window.location.origin) return previewOrigin();

    return parent;
  } catch {
    return "";
  }
}

/**
 * The domain the owner's preview is standing in for, from `?preview=`.
 *
 * Read only when our own app is the parent frame (see above). A widget on
 * someone else's website, or a page opened on its own, never reaches this,
 * so adding `?preview=` to a widget address wins nothing.
 */
function previewOrigin(): string {
  const asked = new URLSearchParams(window.location.search || "").get("preview");
  if (!asked) return "";

  try {
    // A saved allowed domain is a bare host ("shop.example.com"), but a full
    // address is accepted too. Either way the API is sent an origin.
    return new URL(asked.includes("://") ? asked : `https://${asked}`).origin;
  } catch {
    return "";
  }
}

/** The header our own routes carry it in, on the way to the Gateway. */
export const EMBED_ORIGIN_HEADER = "x-embed-origin";
