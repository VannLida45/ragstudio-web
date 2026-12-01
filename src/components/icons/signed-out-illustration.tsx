// A closed padlock between a laptop that was signed out and, on the right,
// what ended the sign-in: a phone tapping "Log out", or a clock (expired).
// Same style as the 404 picture. Colors come from the design tokens, so dark mode works by itself.

function Sparkle(props: { x: number; y: number; scale: number }) {
  const { x, y, scale } = props;
  return (
    <path
      transform={`translate(${x} ${y}) scale(${scale})`}
      d="M0 -14 C2 -5 5 -2 14 0 C5 2 2 5 0 14 C-2 5 -5 2 -14 0 C-5 -2 -2 -5 0 -14 Z"
      className="fill-accent stroke-ink"
    />
  );
}

/** The laptop that was signed out: its screen shows a "sign out" arrow leaving a door. */
function Laptop() {
  return (
    <g>
      <rect x="70" y="190" width="120" height="80" rx="8" className="fill-card stroke-ink" />
      <rect x="80" y="200" width="100" height="60" rx="4" className="fill-inverse stroke-ink" />
      <g strokeWidth={3} className="stroke-on-inverse fill-none">
        <path d="M120 214 H108 V246 H120" />
        <path d="M116 230 H152 M142 220 L152 230 L142 240" />
      </g>
      <path d="M56 270 H204 L216 286 H44 Z" className="fill-card stroke-ink" />
      <path d="M112 279 H148" className="stroke-ink-muted" />
    </g>
  );
}

/** Closed padlock, drawn like the 404 magnifying glass: a thick ring with an outline. */
function Padlock() {
  return (
    <g>
      <ellipse cx="280" cy="288" rx="64" ry="5" className="fill-accent/20" />
      <path d="M246 160 V126 a34 34 0 0 1 68 0 V160" strokeWidth={16} className="fill-none stroke-ink" />
      <path d="M246 160 V126 a34 34 0 0 1 68 0 V160" strokeWidth={10} className="fill-none stroke-card" />
      <rect x="222" y="156" width="116" height="104" rx="18" className="fill-accent stroke-ink" />
      <rect x="236" y="170" width="10" height="44" rx="5" className="fill-on-inverse/40" />
      <circle cx="280" cy="198" r="12" className="fill-inverse stroke-ink" />
      <path d="M274 206 L270 234 H290 L286 206 Z" className="fill-inverse stroke-ink" />
    </g>
  );
}

/** Another device logged this one out: a phone tapping a red "Log out" button. */
function Phone() {
  return (
    <g>
      {/* The log out travels from the phone to the lock */}
      <path d="M396 192 Q374 146 346 162" strokeDasharray="5 6" className="fill-none stroke-ink-muted" />
      <path d="M356 154 L346 162 L357 168" className="fill-none stroke-ink-muted" />

      <rect x="400" y="170" width="66" height="116" rx="12" className="fill-card stroke-ink" />
      <rect x="408" y="184" width="50" height="86" rx="4" className="fill-inverse stroke-ink" />
      <path d="M416 198 H450 M416 210 H440" className="stroke-on-inverse/60" />
      {/* The "Log out" button, with a tap ripple around it */}
      <ellipse cx="433" cy="240" rx="21" ry="11" className="fill-none stroke-accent" />
      <rect x="419" y="234" width="28" height="12" rx="6" className="fill-danger-tint stroke-danger-text" />
      <path d="M425 278 H441" className="stroke-ink-muted" />
    </g>
  );
}

/** The session ran out of time: a clock, with "z z" for inactive. */
function Clock() {
  const ticks = [0, 90, 180, 270];
  return (
    <g>
      <circle cx="432" cy="236" r="48" className="fill-card stroke-ink" />
      <circle cx="432" cy="236" r="40" strokeWidth={6} className="fill-none stroke-accent" />
      {ticks.map((angle) => (
        <path
          key={angle}
          transform={`rotate(${angle} 432 236)`}
          d="M432 204 V212"
          strokeWidth={3}
          className="stroke-ink"
        />
      ))}
      <path d="M432 236 V210 M432 236 L450 248" strokeWidth={4} className="fill-none stroke-ink" />
      <circle cx="432" cy="236" r="4" className="fill-inverse" />
      <text x="372" y="132" className="fill-ink-muted font-mono text-h5 font-bold">z</text>
      <text x="390" y="110" className="fill-ink-muted font-mono text-h4 font-bold">Z</text>
    </g>
  );
}

export function SignedOutIllustration(props: {
  /** What ended the sign-in. */
  variant: "logged-out" | "expired" | "email-changed";
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 560 310"
      aria-hidden
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={props.className}
    >
      {/* Soft shape behind, the same as on the 404 page */}
      <path
        d="M60 290 C28 236 30 150 74 112 C118 76 196 112 262 92 C316 74 346 18 416 16 C486 14 532 74 526 146 C522 202 500 248 486 290 Z"
        className="fill-accent/20"
      />
      <Sparkle x={150} y={128} scale={1} />
      <Sparkle x={182} y={158} scale={0.5} />

      <Laptop />
      <Padlock />
      {props.variant === "expired" ? <Clock /> : <Phone />}

      {/* Floor */}
      <path d="M30 290 H530" className="stroke-ink" />
    </svg>
  );
}
