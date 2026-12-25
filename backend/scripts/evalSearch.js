/**
 * Checks lesson search against questions with known lessons.
 *
 * Usage:
 *   npm run eval:search
 *   npm run eval:search -- --verbose     also lists what each miss returned
 *
 * Free and repeatable: it reads the authored topic files, with no database and no
 * model. Exits with 1 when search gets worse than MIN_FOUND, returns a result too
 * large for the mentor, or lets a quiz answer through.
 *
 * Groups in cases.json: "tuned" questions were used to choose the ranking, "check"
 * and "fresh" were not. New questions go in a group of their own, answers first.
 */
import { readFile } from "node:fs/promises";
import process from "node:process";
// Not from the module's index.js: that also loads its routes, and with them .env and Redis.
import { searchTopics } from "../modules/learn/services/topicSearchService.js";
import { loadLearnTopics } from "../seeders/lib/loadLearnTopics.js";

const MIN_FOUND = 0.8;
const MAX_RESULT_CHARS = 6000; // MAX_TOOL_RESULT_CHARS in ai/orchestration/execution/agent-loop.ts

const verbose = process.argv.includes("--verbose");
const { covered, notCovered } = JSON.parse(await readFile(new URL("../evals/search/cases.json", import.meta.url), "utf8"));
const topics = (await loadLearnTopics()).map(({ topic }) => ({ version: 1, status: "draft", ...topic }));
const db = { collection: () => ({ find: () => topics }) };

const unknown = covered.flatMap((c) => c.lessons).filter((id) => !topics.some((t) => t.topicId === id));
if (unknown.length) throw new Error(`cases.json names lessons that don't exist: ${unknown.join(", ")}`);

const answersOf = ({ sections, explain }) => [
  explain.modelAnswer,
  ...sections.flatMap((s) => s.blocks.filter((b) => b.type === "question").map((b) => b.why)),
];
const answers = new Map(topics.map((t) => [t.topicId, answersOf(t)]));

const groups = new Map();
const problems = [];
for (const { group, question, language, lessons } of covered) {
  const results = await searchTopics(db, { query: question, language });
  const place = results.findIndex((r) => lessons.includes(r.topicId));

  const tally = groups.get(group) ?? { total: 0, first: 0, found: 0, misses: [] };
  groups.set(group, tally);
  tally.total += 1;
  if (place === 0) tally.first += 1;
  if (place >= 0) tally.found += 1;
  else tally.misses.push(`${question} -> ${results.map((r) => r.id).join(", ") || "nothing"}`);

  if (JSON.stringify(results).length > MAX_RESULT_CHARS) problems.push(`too large: ${question}`);
  for (const { id, topicId, text = "", simpler } of results)
    if (answers.get(topicId).some((answer) => text.includes(answer) || simpler.includes(answer))) problems.push(`shows an answer: ${id}`);
}

for (const [group, { total, first, found, misses }] of groups) {
  console.log(`${group.padEnd(6)} found ${found}/${total}, first ${first}/${total}`);
  if (verbose) for (const miss of misses) console.log(`   ${miss}`);
}

let empty = 0;
for (const query of notCovered) if (!(await searchTopics(db, { query, language: "js" })).length) empty += 1;
console.log(`not covered: ${empty}/${notCovered.length} return nothing (the mentor must judge the rest)`);

const found = [...groups.values()].reduce((n, g) => n + g.found, 0) / covered.length;
console.log(`\nfound in the top 3: ${Math.round(found * 100)}% (needs ${MIN_FOUND * 100}%)`);
for (const problem of problems) console.log(`PROBLEM ${problem}`);
process.exit(found >= MIN_FOUND && !problems.length ? 0 : 1);
