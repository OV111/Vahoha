/**
 * Checks the links between roadmap lessons and learn topics, and reports coverage.
 *
 *   node scripts/checkTopics.js                      fail on a broken link (runs before dev and build)
 *   node scripts/checkTopics.js --report [domain..]  how much of each track has written topics
 *
 * A lesson opens a topic through `topic` in src/data/roadmaps/*.json. Topics are
 * shared by id across tracks, so a typo there or in a topic's `requires` would
 * silently show "coming soon" or a dead prerequisite. This stops that at build time.
 */
import process from "node:process";
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { buildLessons } from "../src/features/learn/lib/curriculum.js";
import { readTopicFiles } from "./topicFiles.js";

const ROADMAPS = "src/data/roadmaps";
const DEFAULT_DOMAINS = ["fullstack", "backend", "languages"];

const fileTopics = readTopicFiles();
const registered = new Set(fileTopics.keys());

const domains = readdirSync(ROADMAPS)
  .filter((f) => f.endsWith(".json"))
  .map((f) => [basename(f, ".json"), JSON.parse(readFileSync(join(ROADMAPS, f), "utf8"))]);

const errors = [];

for (const [file, { id, requires, minutes, mystery }] of fileTopics) {
  if (id !== file) errors.push(`topics/${file}.js: topicId is "${id}", must match the file name`);
  // splitRoadmaps.js copies these onto each lesson, so lists show them without loading the topic.
  if (!minutes || !mystery) errors.push(`topics/${file}.js needs minutes and mystery`);
  for (const r of requires) if (!fileTopics.has(r)) errors.push(`topics/${file}.js requires unknown topic "${r}"`);
}

for (const [domain, tracks] of domains)
  for (const [trackId, layers] of Object.entries(tracks))
    for (const layer of layers)
      for (const lesson of buildLessons(layer))
        if (lesson.topic && !registered.has(lesson.topic))
          errors.push(`${domain}.json ${trackId}/${layer.id}/${lesson.slug}: unknown topic "${lesson.topic}"`);

if (errors.length) {
  console.error(`checkTopics: ${errors.length} broken link(s)\n  ${errors.join("\n  ")}`);
  process.exit(1);
}

const args = process.argv.slice(2);
if (!args.includes("--report")) {
  console.log(`checkTopics: ${registered.size} topics, all links valid`);
  process.exit(0);
}

const wanted = args.filter((a) => a !== "--report");
const pick = wanted.length ? wanted : DEFAULT_DOMAINS;
const pct = (n, d) => `${d ? Math.round((n / d) * 100) : 0}%`.padStart(4);
for (const [domain, tracks] of domains.filter(([d]) => pick.includes(d))) {
  console.log(`\n${domain}`);
  for (const [trackId, layers] of Object.entries(tracks)) {
    const perLayer = layers.map((layer) => {
      const lessons = buildLessons(layer);
      return { lessons: lessons.length, written: lessons.filter((l) => registered.has(l.topic)).length };
    });
    const total = perLayer.reduce((n, l) => n + l.lessons, 0);
    const written = perLayer.reduce((n, l) => n + l.written, 0);
    const full = perLayer.filter((l) => l.lessons && l.written === l.lessons).length;
    console.log(`  ${trackId.padEnd(22)} ${pct(written, total)}  ${String(written).padStart(3)}/${total} lessons  ${full}/${layers.length} layers full`);
  }
}
