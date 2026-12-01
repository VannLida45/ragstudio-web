/**
 * The Telegram mark: the white plane on its blue disc.
 *
 * This is the one place a colour is written into an icon instead of taken
 * from a token. Telegram's blue belongs to Telegram, so it must not follow
 * our theme: a guest recognises the badge by its colour, and a mark that
 * turned black in dark mode would not be their logo any more. Our own icons
 * still use `currentColor` (see ragstudio-icon.tsx).
 *
 * #229ED9 is Telegram's own brand blue.
 */
export function TelegramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" aria-hidden className={className}>
      <circle cx="120" cy="120" r="120" fill="#229ED9" />
      <path
        fill="#ffffff"
        d="M50.4 118.8c35-15.2 58.3-25.3 70-30.2 33.3-13.9 40.3-16.3 44.8-16.4 1 0 3.2.2 4.7 1.4 1.2 1 1.5 2.3 1.7 3.3.2 1 .4 3.1.2 4.8-1.8 19.3-9.8 66.1-13.9 87.7-1.7 9.1-5.1 12.2-8.4 12.5-7.2.7-12.6-4.8-19.5-9.3-10.8-7.1-16.9-11.5-27.4-18.4-12.1-8-4.3-12.4 2.7-19.6 1.8-1.9 33.2-30.4 33.8-33 .1-.3.1-1.5-.6-2.1-.7-.6-1.7-.4-2.5-.2-1.1.2-18.3 11.6-51.8 34.2-4.9 3.4-9.3 5-13.3 4.9-4.4-.1-12.8-2.5-19.1-4.5-7.7-2.5-13.8-3.8-13.3-8 .3-2.2 3.3-4.5 9-6.8z"
      />
    </svg>
  );
}
