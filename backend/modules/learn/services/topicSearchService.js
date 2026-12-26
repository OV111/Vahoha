import { setImmediate as nextTick } from "node:timers/promises";
import { fail } from "../../../utils/httpErrors.js";
import { createTtlCache } from "../../../utils/ttlCache.js";
import { TOPIC_STATUS } from "../lib/constants.js";
import { createKeywordIndex } from "../lib/keywordIndex.js";
import { chunksOf } from "../lib/topicChunks.js";
import { topics } from "./learnData.js";

const MAX_LESSONS = 3;
const MAX_SOURCES = 2;
// The mentor cuts a tool result at 6000 characters of JSON; this leaves room for a wrapper.
const MAX_JSON_CHARS = 5600;
// A general lesson often shares words with the learner's own language, which should win a close call.
const OWN_LANGUAGE_BOOST = 1.3;
// Below this a section shares only common words with the query: the library doesn't cover it.
const MIN_COVERAGE = 0.4;
const MAX_QUERY_CHARS = 300;
// TypeScript lessons teach only the types; the language underneath is in the JavaScript ones.
const ALSO_SEARCH = { ts: "js" };

// Left out: what is not indexed, above all model answers and review questions.
const INDEXED_FIELDS = { _id: 0, explain: 0, reviewQuestions: 0, whenToUse: 0, summary: 0, reviewedBy: 0 };

const indexCache = createTtlCache({ name: "learn-topic-search", ttlMs: 60 * 60 * 1000, maxEntries: 1 });

/** One version per topic, by the same rule as getReaderTopic: published, else the newest that isn't archived. */
export const readerTopics = async (db) => {
  const chosen = new Map();
  const cursor = topics(db).find({ status: { $ne: TOPIC_STATUS.ARCHIVED } }, { projection: INDEXED_FIELDS, sort: { version: 1 } });
  for await (const topic of cursor) {
    if (chosen.get(topic.topicId)?.status !== TOPIC_STATUS.PUBLISHED) chosen.set(topic.topicId, topic);
  }
  return [...chosen.values()];
};

const buildIndex = async (db) => {
  const all = await readerTopics(db);
  // An empty library is a setup fault, not "nothing matched", and must not be cached.
  if (!all.length) fail(503, "Lesson search is unavailable right now.");

  const index = createKeywordIndex();
  const chunks = [];
  for (const topic of all) {
    for (const { chunk, searchText } of chunksOf(topic)) {
      index.add(searchText);
      chunks.push(chunk);
    }
    // Indexing the library takes about a second of CPU: let other requests in between topics.
    await nextTick();
  }
  return { index, chunks, titles: new Map(all.map((t) => [t.topicId, t.title])) };
};

const toResult = ({ requires, sources, ...chunk }, titles) => ({
  ...chunk,
  sources: sources.slice(0, MAX_SOURCES),
  prerequisites: requires.map((topicId) => ({ topicId, title: titles.get(topicId) ?? topicId })),
});

/** Best first, so when space runs out it is a later section that keeps only its short, simpler text. */
const fitToSize = (results) => {
  let used = 0;
  return results.flatMap((result) => {
    const { text: _text, ...short } = result;
    for (const version of [result, short]) {
      const size = JSON.stringify(version).length;
      if (used + size > MAX_JSON_CHARS) continue;
      used += size;
      return [version];
    }
    return [];
  });
};

/**
 * The lesson sections that best answer `query`, one per lesson, or [] when the
 * library doesn't cover it.
 *
 * With `language` ("js", "python"...), lessons that teach another language are left
 * out; general ones (HTTP, SQL) always stay. The learner's level is never a filter.
 *
 * @param {import("mongodb").Db} db
 * @param {{ query: string, language?: string | null }} options
 */
export const searchTopics = async (db, { query, language = null }) => {
  const { index, chunks, titles } = await indexCache.wrap("all", () => buildIndex(db));

  const searched = [null, language, ALSO_SEARCH[language]];
  const allowed = (entry) => !language || searched.includes(chunks[entry].language);
  const ranked = index
    .search(query.slice(0, MAX_QUERY_CHARS), allowed)
    .filter((hit) => hit.coverage >= MIN_COVERAGE)
    .map(({ entry, score }) => ({
      chunk: chunks[entry],
      score: language && chunks[entry].language === language ? score * OWN_LANGUAGE_BOOST : score,
    }))
    .sort((a, b) => b.score - a.score);

  const best = new Map(); // topicId -> its best section
  for (const { chunk } of ranked) {
    if (best.size === MAX_LESSONS) break;
    if (!best.has(chunk.topicId)) best.set(chunk.topicId, toResult(chunk, titles));
  }
  return fitToSize([...best.values()]);
};
