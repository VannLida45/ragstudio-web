// A ring of loose arcs drawn around a round photo, like fast brush strokes.
// It uses `currentColor`, so set the color with a text class.

const CENTER = 100;

/** A point on a circle around the middle. 0° is the right side, 90° is the bottom. */
function point(radius: number, degrees: number) {
  const angle = (degrees * Math.PI) / 180;
  const x = CENTER + radius * Math.cos(angle);
  const y = CENTER + radius * Math.sin(angle);
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
}

/** A line that follows the circle from one angle to another, clockwise. */
function arc(radius: number, from: number, to: number) {
  const large = to - from > 180 ? 1 : 0;
  return `M ${point(radius, from)} A ${radius} ${radius} 0 ${large} 1 ${point(radius, to)}`;
}

/**
 * A stroke that is thin at both ends and thicker in the middle. It is the
 * shape between two arcs that share their end points: one follows the circle,
 * the other is a little flatter.
 */
function taper(radius: number, from: number, to: number, flatter: number) {
  const inner = radius + flatter;
  return `M ${point(radius, from)} A ${radius} ${radius} 0 0 1 ${point(radius, to)} A ${inner} ${inner} 0 0 0 ${point(radius, from)} Z`;
}

/** Arcs with one line width each: [radius, from, to, width]. */
const STROKES: [number, number, number, number][] = [
  // top
  [93, 252, 316, 2.4],
  [90, 262, 304, 1.2],
  // right
  [94, 308, 18, 2.8],
  [91, 318, 350, 1.4],
  // bottom left
  [94, 112, 198, 2.8],
  [91, 100, 150, 1.4],
];

/** Thin strokes that fade out at their ends: [radius, from, to, flatter]. */
const TAPERS: [number, number, number, number][] = [
  [87, 322, 58, 4],
  [92, 24, 66, 3],
  [92, 200, 246, 3],
  [87, 160, 214, 4],
];

export function PhotoFrame({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" fill="none" aria-hidden className={className}>
      {STROKES.map(([radius, from, to, width]) => (
        <path
          key={`${radius}-${from}`}
          // An arc that passes 360° (the right side) ends after a full turn.
          d={arc(radius, from, to < from ? to + 360 : to)}
          stroke="currentColor"
          strokeWidth={width}
        />
      ))}
      {TAPERS.map(([radius, from, to, flatter]) => (
        <path
          key={`${radius}-${from}`}
          d={taper(radius, from, to < from ? to + 360 : to, flatter)}
          fill="currentColor"
        />
      ))}
    </svg>
  );
}
