import { register } from "node:module";
import { readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const TOPICS_DIR = join(dirname(fileURLToPath(import.meta.url)), "../../../src/features/learn/content/topics");

// Topic files import their helpers through the frontend's `@/` alias.
register("../srcAliasHooks.js", import.meta.url);

/** Every authored topic, straight from its file: `[{ file, topic }]`. */
export const loadLearnTopics = async () => {
  const files = (await readdir(TOPICS_DIR)).filter((f) => f.endsWith(".js") && f !== "index.js");
  return Promise.all(
    files.map(async (file) => ({ file, topic: (await import(pathToFileURL(join(TOPICS_DIR, file)))).default })),
  );
};
