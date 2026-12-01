// An id for one message in the browser. No imports, so the unit tests can load it.

let counter = 0;

/**
 * An id used only inside one open page, to tell its messages apart in React.
 *
 * Not `crypto.randomUUID()` on its own: that one exists only in a secure
 * context, and an iframe inherits that from the page it sits on. A widget
 * embedded on an `http://` website is therefore not secure, even though the
 * widget itself is served from somewhere safe, and the call would throw
 * "crypto.randomUUID is not a function" the first time a guest asks anything.
 *
 * The fallback does not have to be unguessable. Nothing is stored under this
 * id and the API never sees it: it only has to be different from the other
 * ids on the same page, which a counter guarantees.
 */
export function localId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  counter += 1;
  return `id-${Date.now().toString(36)}-${counter}`;
}
