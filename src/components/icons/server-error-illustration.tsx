// A small server room drawn in isometric view: racks, a laptop and a network
// with one broken link. Colors come from the design tokens, so dark mode works by itself.

type Point = readonly [number, number];

function points(...list: Point[]) {
  return list.map(([x, y]) => `${x},${y}`).join(" ");
}

/** Flat diamond on the floor. (x, y) is its center, `half` is half its width. */
function Floor(props: { x: number; y: number; half: number; className: string }) {
  const { x, y, half, className } = props;
  return (
    <polygon
      points={points(
        [x - half, y],
        [x, y - half / 2],
        [x + half, y],
        [x, y + half / 2],
      )}
      className={className}
    />
  );
}

/** A box standing on the floor. (x, y) is the center of its base. */
function Box(props: {
  x: number;
  y: number;
  half: number;
  height: number;
  rightClass?: string;
}) {
  const { x, y, half, height, rightClass = "fill-accent" } = props;
  const top = y - height;
  return (
    <>
      <polygon
        points={points(
          [x - half, top],
          [x, top + half / 2],
          [x, y + half / 2],
          [x - half, y],
        )}
        className="fill-card stroke-ink"
      />
      <polygon
        points={points(
          [x + half, top],
          [x, top + half / 2],
          [x, y + half / 2],
          [x + half, y],
        )}
        className={`${rightClass} stroke-ink`}
      />
      <polygon
        points={points(
          [x - half, top],
          [x, top - half / 2],
          [x + half, top],
          [x, top + half / 2],
        )}
        className="fill-accent-tint stroke-ink"
      />
    </>
  );
}

/** A server rack: a box with drive slots and status lights on its left face. */
function Rack(props: {
  x: number;
  y: number;
  half: number;
  height: number;
  slots: number;
  /** Index of the slot whose light shows an error */
  failedSlot?: number;
}) {
  const { x, y, half, height, slots, failedSlot } = props;
  const gap = (height - 12) / slots;
  const slotTops = Array.from({ length: slots }, (_, i) => y - height + 10 + i * gap);
  return (
    <g>
      <Floor x={x + 6} y={y + 3} half={half + 10} className="fill-accent/20" />
      <Box x={x} y={y} half={half} height={height} />
      {slotTops.map((slotTop, i) => (
        <g key={slotTop}>
          {/* The slot runs along the face, so it follows the same slope */}
          <path
            d={`M${x - half + 13} ${slotTop + 6.5} L${x - 4} ${slotTop + (half - 4) / 2}`}
            strokeWidth={3}
            className="stroke-ink-muted"
          />
          <circle
            cx={x - half + 7}
            cy={slotTop + 3.5}
            r={2.5}
            className={i === failedSlot ? "fill-danger-text" : "fill-accent"}
          />
        </g>
      ))}
      {/* Air vents on the right face */}
      {slotTops.map((slotTop) => (
        <path
          key={slotTop}
          d={`M${x + 6} ${slotTop + half / 2 - 3} L${x + half - 6} ${slotTop + 6}`}
          strokeWidth={2}
          className="stroke-on-inverse/40"
        />
      ))}
    </g>
  );
}

/** A laptop on the floor, its screen showing a graph that falls. */
function Laptop(props: { x: number; y: number; half: number }) {
  const { x, y, half } = props;
  const base = y - 7;
  const screenHeight = 66;
  // The screen stands on the back left edge of the laptop base
  const along = (t: number, up: number): Point => [
    x - half + t * half,
    base - (t * half) / 2 - up,
  ];
  const graph: Point[] = [
    along(0.12, 22),
    along(0.28, 34),
    along(0.42, 28),
    along(0.56, 42),
    along(0.7, 36),
    along(0.8, 16),
    along(0.9, 12),
  ];
  return (
    <g>
      <Floor x={x + 6} y={y + 3} half={half + 12} className="fill-accent/20" />
      <Box x={x} y={y} half={half} height={7} />
      <polygon
        points={points(along(0, 0), along(1, 0), along(1, screenHeight), along(0, screenHeight))}
        className="fill-inverse stroke-ink"
      />
      <polyline
        points={points(...graph)}
        strokeWidth={2.5}
        className="stroke-on-inverse fill-none"
      />
      <circle cx={graph[6][0]} cy={graph[6][1]} r={3.5} className="fill-danger-text stroke-on-inverse" />
      {/* Keyboard keys */}
      {[0.28, 0.5, 0.72].map((t) => (
        <path
          key={t}
          d={`M${x - half * (1 - t) + 6} ${base + (t * half) / 2 - 1} L${x + t * half - 6} ${base - half / 2 + (t * half) / 2 + (half / 2) * 0.72 - 1}`}
          strokeWidth={3}
          strokeDasharray="4 3"
          className="stroke-ink-muted"
        />
      ))}
    </g>
  );
}

function Cloud(props: { x: number; y: number }) {
  const { x, y } = props;
  return (
    <path
      d={`M${x - 34} ${y} a9 9 0 0 1 3 -17 a15 15 0 0 1 26 -7 a13 13 0 0 1 22 6 a9 9 0 0 1 16 18 Z`}
      className="fill-accent/15"
    />
  );
}

/** Lines between servers. One link is cut, and its end shows the error color. */
function Network() {
  const nodes: Point[] = [
    [150, 58],
    [226, 28],
    [316, 42],
  ];
  return (
    <g className="stroke-ink-muted">
      <path d="M150 58 L226 28 L316 42" className="fill-none" />
      <path d="M150 58 V81 M226 28 V41" className="fill-none" />
      <path d="M316 42 L368 62" className="fill-none" />
      <path d="M396 72 L420 84 V104" strokeDasharray="4 5" className="fill-none" />
      {nodes.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={5} className="fill-accent stroke-ink" />
      ))}
      <circle cx={382} cy={67} r={6} className="fill-danger-text stroke-ink" />
    </g>
  );
}

export function ServerErrorIllustration(props: { className?: string }) {
  return (
    <svg
      viewBox="0 0 560 320"
      aria-hidden
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={props.className}
    >
      <Cloud x={70} y={84} />
      <Cloud x={490} y={70} />
      <Cloud x={510} y={170} />

      {/* Floor of the server room */}
      <Floor x={280} y={208} half={220} className="fill-accent/10" />
      <Floor x={280} y={208} half={176} className="fill-accent/10" />

      <Network />

      {/* Drawn from back to front */}
      <Rack x={226} y={150} half={30} height={94} slots={5} />
      <Rack x={150} y={190} half={30} height={94} slots={5} />
      <Rack x={420} y={196} half={28} height={78} slots={3} failedSlot={1} />
      <Rack x={190} y={268} half={26} height={62} slots={3} />
      <Laptop x={326} y={254} half={56} />
    </svg>
  );
}
