import { useSyncExternalStore } from "react";

// The photo the user changed on this visit, shared by the Profile page and the sidebar.
// undefined: not changed, so each screen shows the photo it got from the server.
// null: the user removed the photo.
let changedPhoto: string | null | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Call this after the photo is saved or removed. Every screen that shows it updates. */
export function setProfilePhoto(url: string | null) {
  changedPhoto = url;
  listeners.forEach((listener) => listener());
}

/** The photo to show now. Pass the photo from the server as the starting value. */
export function useProfilePhoto(serverPhoto: string | null = null) {
  const changed = useSyncExternalStore(
    subscribe,
    () => changedPhoto,
    () => undefined,
  );
  return changed === undefined ? serverPhoto : changed;
}
