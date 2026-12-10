// The 10 lab-room icons, drawn as one set: 24px grid, 1.75 line, round ends,
// outline only, no fills. Outline only is also what lets the dot swarm
// (components/dots) trace them: it samples these <path>s, so keep each icon to
// plain paths and give every path real length (no zero-length dots).
const icon = (paths, strokeWidth = 1.75) => {
  const Icon = ({ size = 20, className = "" }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
  return Icon;
};

// Foundations: blocks stacked on a base.
export const FoundationsIcon = icon(["M3.5 15h7v5.5h-7z", "M13.5 15h7v5.5h-7z", "M8.5 8.5h7V14h-7z"]);

// Build Software: code brackets with a slash.
export const BuildIcon = icon(["M8 7l-5 5 5 5", "M16 7l5 5-5 5", "M14 4l-4 16"]);

// Data Storage: a database.
export const DataStorageIcon = icon([
  "M4 6c0-1.66 3.58-3 8-3s8 1.34 8 3-3.58 3-8 3-8-1.34-8-3z",
  "M4 6v12c0 1.66 3.58 3 8 3s8-1.34 8-3V6",
  "M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3",
]);

// Data & AI: two sparkles.
export const DataAiIcon = icon([
  "M10 3c.6 3.6 2.4 5.4 6 6-3.6.6-5.4 2.4-6 6-.6-3.6-2.4-5.4-6-6 3.6-.6 5.4-2.4 6-6z",
  "M18 14c.3 1.8 1.2 2.7 3 3-1.8.3-2.7 1.2-3 3-.3-1.8-1.2-2.7-3-3 1.8-.3 2.7-1.2 3-3z",
]);

// Infrastructure & Cloud: a cloud.
export const InfraCloudIcon = icon(["M7 18a4 4 0 0 1-.4-7.98A6 6 0 0 1 18.2 9.6 4.2 4.2 0 0 1 17.5 18z"]);

// Security: a shield with a check.
export const SecurityIcon = icon(["M12 3l7.5 3v5.5c0 4.7-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.8-7.5-9.5V6z", "M8.8 12l2.4 2.4 4-4.4"]);

// Quality & Testing: a bug.
export const QualityIcon = icon([
  "M9 7.5a3 3 0 0 1 6 0",
  "M7 11.5a5 5 0 0 1 10 0V14a5 6 0 0 1-10 0z",
  "M12 11.5v8",
  "M3 11.5h4",
  "M17 11.5h4",
  "M3.5 18l3.5-2",
  "M20.5 18l-3.5-2",
]);

// Blockchain & Web3: a cube.
export const Web3Icon = icon(["M12 3l8 4.5v9L12 21l-8-4.5v-9z", "M4 7.5l8 4.5 8-4.5", "M12 12v9"]);

// Quantum: two crossing orbits around a nucleus.
export const QuantumIcon = icon([
  "M18.72 18.72C17.27 20.16 13.09 18.33 9.38 14.62C5.67 10.91 3.84 6.73 5.28 5.28C6.73 3.84 10.91 5.67 14.62 9.38C18.33 13.09 20.16 17.27 18.72 18.72z",
  "M18.72 5.28C20.16 6.73 18.33 10.91 14.62 14.62C10.91 18.33 6.73 20.16 5.28 18.72C3.84 17.27 5.67 13.09 9.38 9.38C13.09 5.67 17.27 3.84 18.72 5.28z",
  "M12 10.6a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 1 0 0-2.8z",
]);

// Games & Graphics: a gamepad, drawn taller than lucide's so it fills the box like the
// other room icons, at lucide's 2px line so it sits with them.
export const GamesIcon = icon(
  [
    "M6.5 5.5h11A4.5 4.5 0 0 1 22 10l-.8 6A3 3 0 0 1 15.6 17.2L14.4 15.2H9.6L8.4 17.2A3 3 0 0 1 2.8 16L2 10A4.5 4.5 0 0 1 6.5 5.5z",
    "M7.5 9.5v4",
    "M5.5 11.5h4",
    "M15.5 10.5h1.5",
    "M17.5 12.5h1.5",
  ],
  2,
);
