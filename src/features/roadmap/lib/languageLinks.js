import { SiCplusplus, SiGo, SiJavascript, SiOpenjdk, SiPython, SiTypescript } from "react-icons/si";

// Only languages whose lessons are all written, so the link never opens an empty
// track. Check coverage with: node scripts/checkTopics.js --report
const LANGUAGES = {
  TypeScript: { href: "/learn/typescript/typescript-1", Icon: SiTypescript, color: "#3b8eea" },
  JavaScript: { href: "/learn/javascript/javascript-1", Icon: SiJavascript, color: "#f7df1e" },
  Python: { href: "/learn/python/python-1", Icon: SiPython, color: "#5a9fd4" },
  Go: { href: "/learn/go/go-1", Icon: SiGo, color: "#00add8" },
  Java: { href: "/learn/java/java-1", Icon: SiOpenjdk, color: "#f89820" },
  "C++": { href: "/learn/cpp/cpp-1", Icon: SiCplusplus, color: "#659ad2" },
};

/**
 * Language links for each layer, by layer id. A language appears only on the
 * first layer that uses it, so the same link doesn't repeat down the track.
 */
export const languageLinksByLayer = (layers) => {
  const seen = new Set();
  const byLayer = {};
  for (const layer of layers ?? []) {
    const names = (layer.techs ?? []).filter((name) => Object.hasOwn(LANGUAGES, name) && !seen.has(name));
    names.forEach((name) => seen.add(name));
    if (names.length > 0) byLayer[layer.id] = names.map((name) => ({ name, ...LANGUAGES[name] }));
  }
  return byLayer;
};
