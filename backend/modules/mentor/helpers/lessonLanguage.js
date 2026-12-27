// Which language's lessons a learner should get, by the names searchTopics uses.

const PATHS = {
  js: [
    "javascript", "frontend-dev", "mern", "pern", "t3", "fullstack-engineer", "mean", "jamstack", "next-fullstack",
    "sveltekit-dev", "nuxt-dev", "astro-dev", "remix-dev", "node-dev", "react-native", "web-game",
  ],
  ts: ["typescript", "nestjs-dev"],
  python: ["python", "python-backend"],
  go: ["go", "go-dev"],
  rust: ["rust", "rust-dev", "solana-dev"],
  java: ["java", "java-spring"],
  cpp: ["cpp", "unreal"],
  c: ["c"],
  php: ["php"],
  ruby: ["ruby", "rails-dev"],
};
const LANGUAGE_OF_PATH = new Map(Object.entries(PATHS).flatMap(([language, paths]) => paths.map((path) => [path, language])));

const ALIASES = { javascript: "js", node: "js", "node.js": "js", nodejs: "js", typescript: "ts", py: "python", golang: "go", "c++": "cpp", rb: "ruby" };

/**
 * The language the question names wins over the learner's path. Null (search every
 * language) for a path that has no single one, such as devops or django-react.
 */
export const lessonLanguage = (named, activePath) => {
  const asked = typeof named === "string" ? named.trim().toLowerCase().slice(0, 20) : "";
  if (asked) return ALIASES[asked] ?? asked;
  return LANGUAGE_OF_PATH.get(activePath) ?? null;
};
