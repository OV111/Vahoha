export const GITHUB_API = "https://api.github.com";
export const GITHUB_RAW = "https://raw.githubusercontent.com";
export const GITHUB_API_VERSION = "2022-11-28";
export const USER_AGENT = "vahoha-ai";
export const GITHUB_TIMEOUT_MS = 10_000;

// Bigger files are generated or vendored.
export const MAX_FILE_BYTES = 200_000;

export const SKIP_DIRS: ReadonlySet<string> = new Set([
  "node_modules", "dist", "build", "out", "coverage", ".git", "vendor", ".next", ".nuxt", ".cache", "tmp",
  ".turbo", ".vercel", "__pycache__", ".venv", "venv", "target", ".gradle", ".idea", "Pods", ".dart_tool", "obj",
]);

export const SKIP_FILES: ReadonlySet<string> = new Set([
  "package-lock.json", "yarn.lock", "pnpm-lock.yaml", "npm-shrinkwrap.json", "composer.lock", "cargo.lock",
  "poetry.lock", "gemfile.lock", "go.sum",
]);

// No "env": a committed .env holds secrets, and its values say nothing about the design.
export const TEXT_EXTENSIONS: ReadonlySet<string> = new Set([
  "js", "jsx", "mjs", "cjs", "ts", "tsx", "vue", "svelte", "json", "md", "yml", "yaml", "toml", "sql", "prisma",
  "graphql", "sh", "html", "css", "scss", "py", "go", "rs", "java", "kt", "rb", "php", "cs", "swift", "dart",
  "c", "h", "cc", "cpp", "hpp", "sol", "proto",
]);

export const TEXT_BASENAMES: ReadonlySet<string> = new Set(["dockerfile", "makefile", "procfile", "gemfile", "go.mod"]);
