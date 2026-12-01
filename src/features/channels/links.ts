// Guest link of the public share link. No imports, so the unit tests can load it.

/** Path of the guest chat page for one link key: "/c/cs-8f3k2x". */
export function guestLinkPath(slug: string) {
  return `/c/${encodeURIComponent(slug)}`;
}

/** Full guest URL: "https://app.example.com/c/cs-8f3k2x". `origin` may end with "/". */
export function guestUrl(origin: string, slug: string) {
  return `${origin.replace(/\/+$/, "")}${guestLinkPath(slug)}`;
}

/** Path of the widget chat page for one widget key: "/w/wk-8f3k2x". */
export function widgetPagePath(widgetKey: string) {
  return `/w/${encodeURIComponent(widgetKey)}`;
}

/**
 * The embed code the owner pastes on their own website.
 *
 * The script is served by this app (public/widget.js) and opens
 * <origin>/w/<widgetKey> in an iframe, so both halves come from `origin`.
 * `origin` may end with "/".
 */
export function widgetSnippet(origin: string, widgetKey: string) {
  const base = origin.replace(/\/+$/, "");
  return `<script src="${base}/widget.js" data-ragstudio-token="${widgetKey}" async></script>`;
}
