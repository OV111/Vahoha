import { Link } from "react-router-dom";

// The brand name is a logo, so it must render identically everywhere: same
// typeface as the hero headline (Geist), same weight, same tracking. Only the
// size changes per placement, and only through these presets.
const SIZES = {
  sm: "text-xl",
  md: "text-2xl",
};

const NAME = "vahoha";

// Colour and hover. A placement that wants its own passes `look`, which
// replaces this whole set: plain concatenation can't resolve two colours or two
// hovers, and that's all tailwind-merge was here for (it is the largest piece
// of the first-load bundle).
const DEFAULT_LOOK = "text-white transition-opacity hover:opacity-80";

// `className` is for layout (margins, line height, breakpoint sizes) only.
const Wordmark = ({ size = "md", look = DEFAULT_LOOK, className = "" }) => (
  <Link
    to="/"
    aria-label="Vahoha home"
    className={`font-bold tracking-[-0.04em] ${SIZES[size]} ${look} ${className}`}
    style={{ fontFamily: '"Geist Variable", system-ui, sans-serif' }}
  >
    {NAME}
  </Link>
);

export default Wordmark;
