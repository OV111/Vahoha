/**
 * Reads the authored learn topics (src/features/learn/content/topics/*.js) for the
 * build scripts: `topicId`, `requires`, `minutes` and `mystery` of each file.
 *
 * Topic files import through the `@/` alias, which Node can't resolve, so the
 * fields are read as text instead of importing the modules.
 */
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

export const TOPICS_DIR = "src/features/learn/content/topics";

const quoted = (src, field) => {
  const m = src.match(new RegExp(`${field}:\\s*"((?:[^"\\\\]|\\\\.)*)"`));
  return m ? JSON.parse(`"${m[1]}"`) : undefined;
};

/** Map of file name (without .js) -> { id, requires, minutes, mystery }. */
export const readTopicFiles = () =>
  new Map(
    readdirSync(TOPICS_DIR)
      .filter((f) => f.endsWith(".js") && f !== "index.js")
      .map((f) => {
        const src = readFileSync(join(TOPICS_DIR, f), "utf8");
        const id = src.match(/topicId:\s*"([^"]+)"/)?.[1];
        const requires = [...(src.match(/requires:\s*\[([^\]]*)\]/)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1]);
        const minutes = Number(src.match(/minutes:\s*(\d+)/)?.[1]);
        return [basename(f, ".js"), { id, requires, minutes, mystery: quoted(src, "mystery") }];
      }),
  );
