// Turns the outline of an SVG icon into exactly `count` points, normalised to
// [-0.5, 0.5] around the icon centre (24x24 viewBox). The outline is read from
// the room's own lucide <svg> in the page, so the dots always form the icon the
// room really has. Results are cached by the icon's geometry, not the room id:
// swapping a room's icon must never draw the old shape from the cache.
const VIEWBOX = 24;
const SVG_NS = "http://www.w3.org/2000/svg";
// Only geometry is copied: a class or transform on the source (hover motion) must not change the shape.
const GEOMETRY_ATTRS = ["d", "cx", "cy", "r", "rx", "ry", "x", "y", "width", "height", "x1", "y1", "x2", "y2", "points"];

const cache = new Map();
let scratch = null;

const scratchSvg = () => {
  if (scratch?.isConnected) return scratch;
  scratch = document.createElementNS(SVG_NS, "svg");
  scratch.setAttribute("aria-hidden", "true");
  scratch.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;visibility:hidden";
  document.body.appendChild(scratch);
  return scratch;
};

/** @param {SVGElement} source an icon <svg>; @param {number} count @returns {Float32Array} */
export function sampleShape(source, count) {
  const geometry = [...source.children]
    .map((child) => GEOMETRY_ATTRS.map((name) => child.getAttribute(name) ?? "").join(","))
    .join("|");
  const key = `${count}:${geometry}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const svg = scratchSvg();
  const els = [...source.children].map((child) => {
    const el = document.createElementNS(SVG_NS, child.tagName.toLowerCase());
    for (const name of GEOMETRY_ATTRS) if (child.hasAttribute(name)) el.setAttribute(name, child.getAttribute(name));
    svg.appendChild(el);
    return el;
  });
  const lengths = els.map((el) => el.getTotalLength());
  const total = lengths.reduce((a, b) => a + b, 0);
  const raw = [];
  for (let i = 0; i < count; i++) {
    let l = ((i + 0.5) / count) * total;
    let k = 0;
    while (k < els.length - 1 && l > lengths[k]) l -= lengths[k++];
    const pt = els[k].getPointAtLength(Math.min(l, lengths[k]));
    raw.push(pt.x, pt.y);
  }
  els.forEach((el) => el.remove());

  // Sorted left to right, so a morph between two shapes travels coherently.
  const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => raw[a * 2] - raw[b * 2] || raw[a * 2 + 1] - raw[b * 2 + 1]);
  const pts = new Float32Array(count * 2);
  order.forEach((src, i) => {
    pts[i * 2] = raw[src * 2] / VIEWBOX - 0.5;
    pts[i * 2 + 1] = raw[src * 2 + 1] / VIEWBOX - 0.5;
  });
  cache.set(key, pts);
  return pts;
}
