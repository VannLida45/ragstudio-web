// The RAGStudio robot on a desk, with document pages knocked to the floor.
// Colors come from the design tokens, so dark mode works by itself.

/** The digit 4 with its inner hole, drawn as one shape so its outline stays clean. */
const FOUR =
  "M18 0 V-16 H-30 V-30 L14 -80 H34 V-30 H44 V-16 H34 V0 Z M18 -30 V-58 L-6 -30 Z";

/** One document page with a folded corner. Drawn around (0, 0). */
function DocumentPage(props: {
  transform: string;
  /** Solid accent page instead of a white one */
  accent?: boolean;
}) {
  const { transform, accent } = props;
  return (
    <g transform={transform}>
      <path
        d="M-18 -24 H8 L18 -14 V24 H-18 Z"
        className={accent ? "fill-accent stroke-ink" : "fill-card stroke-ink"}
      />
      <path d="M8 -24 V-14 H18" className="fill-none stroke-ink" />
      {!accent && (
        <path d="M-10 -4 H10 M-10 5 H10 M-10 14 H3" className="stroke-ink-muted" />
      )}
    </g>
  );
}

/** Same shape as the RAGStudio logo: tilted head, antenna, side ears, dark visor. */
function Robot() {
  return (
    <g transform="translate(352 92) rotate(-14)">
      {/* Antenna */}
      <path d="M-14 -50 V-72" className="stroke-ink" />
      <circle cx="-14" cy="-78" r="9" className="fill-card stroke-ink" />
      {/* Ears */}
      <rect x="-78" y="-12" width="20" height="38" rx="9" className="fill-card stroke-ink" />
      <rect x="58" y="-26" width="20" height="38" rx="9" className="fill-card stroke-ink" />
      {/* Head */}
      <rect x="-66" y="-54" width="132" height="106" rx="46" className="fill-card stroke-ink" />
      {/* Visor and eyes */}
      <rect x="-48" y="-30" width="96" height="62" rx="22" className="fill-inverse stroke-ink" />
      <rect x="-22" y="-10" width="11" height="24" rx="5.5" className="fill-on-inverse" />
      <rect x="11" y="-18" width="11" height="32" rx="5.5" className="fill-on-inverse" />
    </g>
  );
}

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

export function NotFoundIllustration(props: { className?: string }) {
  return (
    <svg
      viewBox="0 0 560 310"
      aria-hidden
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={props.className}
    >
      {/* Soft shape behind the desk */}
      <path
        d="M60 290 C28 236 30 150 74 112 C118 76 196 112 262 92 C316 74 346 18 416 16 C486 14 532 74 526 146 C522 202 500 248 486 290 Z"
        className="fill-accent/20"
      />

      {/* Monitor: an answer with no source */}
      <path d="M166 124 H182 L188 148 H160 Z" className="fill-inverse stroke-ink" />
      <rect x="126" y="62" width="96" height="64" rx="8" className="fill-card stroke-ink" />
      <path d="M138 78 H210 M138 90 H192" className="stroke-ink-muted" />
      <text x="174" y="115" textAnchor="middle" className="fill-accent font-mono text-c1 font-bold">
        [?]
      </text>

      {/* Keyboard */}
      <rect x="236" y="142" width="42" height="6" rx="2" className="fill-inverse stroke-ink" />

      <Robot />
      <Sparkle x={448} y={46} scale={1} />
      <Sparkle x={476} y={80} scale={0.5} />

      {/* Desk */}
      <rect x="92" y="148" width="376" height="18" rx="2" className="fill-card stroke-ink" />
      <rect x="104" y="166" width="352" height="12" className="fill-inverse stroke-ink" />
      <rect x="104" y="178" width="14" height="112" className="fill-card stroke-ink" />
      <rect x="442" y="178" width="14" height="112" className="fill-card stroke-ink" />

      {/* Robot hands over the desk edge */}
      <ellipse cx="316" cy="153" rx="17" ry="11" className="fill-card stroke-ink" />
      <ellipse cx="388" cy="151" rx="17" ry="11" className="fill-card stroke-ink" />

      {/* "404", the 0 is a magnifying glass still searching */}
      <path transform="translate(188 272)" d={FOUR} fillRule="evenodd" className="fill-accent stroke-ink" />
      <path transform="translate(372 272)" d={FOUR} fillRule="evenodd" className="fill-accent stroke-ink" />
      <path d="M302 258 L322 280" strokeWidth={12} className="stroke-ink" />
      <circle cx="280" cy="234" r="31" strokeWidth={12} className="fill-card stroke-accent" />
      <circle cx="280" cy="234" r="37" className="fill-none stroke-ink" />
      <circle cx="280" cy="234" r="25" className="fill-none stroke-ink" />

      {/* Pages knocked off the desk */}
      <DocumentPage transform="translate(70 266) rotate(-24)" />
      <DocumentPage transform="translate(130 272) rotate(68)" accent />
      <DocumentPage transform="translate(494 264) rotate(18)" />

      {/* Floor */}
      <path d="M30 290 H530" className="stroke-ink" />
    </svg>
  );
}
