import { useId } from "react";

// Chrome gradients are shared by all three drawings; ids are per-instance so two tiles on one page don't collide.
function ChromeDefs({ id }) {
  return (
    <defs>
      <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f4f4f5" />
        <stop offset="0.35" stopColor="#9a9aa2" />
        <stop offset="0.6" stopColor="#2a2a30" />
        <stop offset="1" stopColor="#6b6b73" />
      </linearGradient>
      <radialGradient id={`${id}-sphere`} cx="0.35" cy="0.3" r="0.85">
        <stop offset="0" stopColor="#f4f4f5" />
        <stop offset="0.3" stopColor="#8d8d95" />
        <stop offset="0.7" stopColor="#1c1c21" />
        <stop offset="1" stopColor="#050506" />
      </radialGradient>
      <radialGradient id={`${id}-led`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#fca5a5" />
        <stop offset="1" stopColor="#7f1d1d" />
      </radialGradient>
    </defs>
  );
}

function ServerArt({ id }) {
  const slabs = [26, 50, 74];
  return (
    <>
      {slabs.map((y, i) => (
        <g key={y}>
          <rect x="18" y={y} width="84" height="20" rx="6" fill={`url(#${id}-metal)`} />
          <rect x="18.5" y={y + 0.5} width="83" height="19" rx="5.5" fill="none" stroke="#fff" strokeOpacity="0.25" />
          <rect x="28" y={y + 8} width="34" height="4" rx="2" fill="#000" fillOpacity="0.55" />
          <circle cx="88" cy={y + 10} r="3.5" fill={i === 1 ? `url(#${id}-led)` : "#3f3f46"} />
        </g>
      ))}
    </>
  );
}

function GlobeArt({ id }) {
  return (
    <>
      <circle cx="60" cy="60" r="38" fill={`url(#${id}-sphere)`} />
      <g fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="1.2">
        <ellipse cx="60" cy="60" rx="38" ry="14" />
        <ellipse cx="60" cy="60" rx="16" ry="38" />
        <line x1="22" y1="60" x2="98" y2="60" />
      </g>
      <line x1="30" y1="90" x2="90" y2="30" stroke="#050506" strokeWidth="9" strokeLinecap="round" />
      <line x1="30" y1="90" x2="90" y2="30" stroke="#d4d4d8" strokeWidth="2.5" strokeLinecap="round" />
    </>
  );
}

function GearArt({ id }) {
  const teeth = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <>
      {teeth.map((deg) => (
        <rect key={deg} x="53" y="16" width="14" height="20" rx="3" fill={`url(#${id}-metal)`} transform={`rotate(${deg} 60 60)`} />
      ))}
      <circle cx="60" cy="60" r="32" fill={`url(#${id}-sphere)`} />
      <circle cx="60" cy="60" r="12" fill="#050506" stroke="#fff" strokeOpacity="0.3" />
    </>
  );
}

const ART = { down: ServerArt, offline: GlobeArt, maintenance: GearArt };

/** Glossy tile with a chrome object, one drawing per server-status kind. */
export default function ServerDownArt({ kind }) {
  const id = useId().replace(/:/g, "");
  const Art = ART[kind] ?? ServerArt;
  return (
    <div
      aria-hidden="true"
      className="relative flex size-28 items-center justify-center rounded-[28px] border border-white/10 bg-gradient-to-b from-neutral-800/80 to-neutral-950 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.12)]"
    >
      <svg viewBox="0 0 120 120" className="size-24 drop-shadow-[0_6px_10px_rgba(0,0,0,0.6)]">
        <ChromeDefs id={id} />
        <Art id={id} />
      </svg>
    </div>
  );
}
