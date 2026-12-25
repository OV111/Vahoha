// Loose pixels around an icon as [x, y, size], in the step's 56px box with the icon at
// 0,0. Uneven on purpose: at one distance they read as a frame. Kept off the axes,
// where the lines come in.
const PIXELS = [
  [-24, -17, 4], [-33, -10, 3], [-16, -26, 3], [15, -25, 3], [21, -18, 4], [32, -12, 3],
  [-22, 13, 3], [-30, 20, 4], [-15, 24, 3], [18, 17, 3], [27, 11, 3], [22, 25, 4],
];

/** Twinkles around every step the beam has reached. */
export function PixelSparks({ className }) {
  return (
    <svg viewBox="-28 -28 56 56" aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible ${className}`}>
      {PIXELS.map(([x, y, size], i) => (
        <rect
          key={i}
          x={x}
          y={y}
          width={size}
          height={size}
          className="hiw-twinkle"
          style={{ animationDelay: `${((i * 7) % PIXELS.length) * 150}ms` }}
        />
      ))}
    </svg>
  );
}
