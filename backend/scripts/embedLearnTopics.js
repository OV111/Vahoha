/**
 * Writes one vector per lesson section into `learn_topic_vectors`, from the lessons
 * in `learn_topics` (run the learn seeder first).
 *
 * Usage:
 *   npm run embed:learn                 dry run: says what would change, calls no model
 *   npm run embed:learn -- --write      sends new and changed sections to Voyage and saves them
 *   npm run embed:learn -- --only js-closures [--write]     just that lesson
 *
 * A section is sent only when its text or the model changed, and each batch is saved
 * before the next one, so a run that stops can simply be started again.
 */
import { createHash } from "node:crypto";
import dns from "node:dns";
import process from "node:process";
import { setTimeout as sleep } from "node:timers/promises";
import dotenv from "dotenv";
import { MongoClient } from "mongodb";
import { MONGO_OPTIONS } from "../config/db.js";
// Not from the module's index.js: that also loads its routes, and with them Redis.
import { chunksOf } from "../modules/learn/lib/topicChunks.js";
import { topicVectors } from "../modules/learn/services/learnData.js";
import { readerTopics } from "../modules/learn/services/topicSearchService.js";
import { EMBEDDING_DIMENSIONS, EMBEDDING_MODEL, EmbeddingError, embedTexts } from "../services/ai/voyageEmbeddings.js";

dotenv.config({ path: "./backend/.env", quiet: true });

// Without a payment method Voyage allows 10k tokens a minute, so one batch must stay under that.
const MAX_BATCH_TOKENS = 7000;
const CHARS_PER_TOKEN = 3; // a low guess, so the estimate errs on the high side
const RETRY_WAIT_MS = 30_000;
const MAX_RETRIES = 5;

const onlyAt = process.argv.indexOf("--only");
const onlyTopic = onlyAt === -1 ? null : process.argv[onlyAt + 1];

const tokensOf = (text) => Math.ceil(text.length / CHARS_PER_TOKEN);
const hashOf = (text) =>
  createHash("sha256").update(`${EMBEDDING_MODEL}:${EMBEDDING_DIMENSIONS}\n${text}`).digest("hex");

const batchesOf = (sections) => {
  const batches = [];
  let size = Infinity;
  for (const section of sections) {
    const tokens = tokensOf(section.text);
    if (size + tokens > MAX_BATCH_TOKENS) {
      batches.push([]);
      size = 0;
    }
    batches.at(-1).push(section);
    size += tokens;
  }
  return batches;
};

/** Why a failed call is worth repeating, or null for one that would fail again (a bad key, a bad request). */
const retryReason = (err) => {
  if (!(err instanceof EmbeddingError)) return "connection problem";
  if (err.status === 429) return "rate limit";
  return err.status >= 500 ? "Voyage is having trouble" : null;
};

const embedBatch = async (texts) => {
  for (let waits = 0; ; waits++) {
    try {
      return await embedTexts(texts, { inputType: "document" });
    } catch (err) {
      const reason = retryReason(err);
      if (!reason || waits === MAX_RETRIES) throw err;
      console.log(`  ${reason}, waiting ${RETRY_WAIT_MS / 1000}s`);
      await sleep(RETRY_WAIT_MS);
    }
  }
};

const saveBatch = (db, batch, vectors) =>
  topicVectors(db).bulkWrite(
    batch.map(({ chunk, textHash }, i) => ({
      replaceOne: {
        filter: { _id: chunk.id },
        replacement: {
          topicId: chunk.topicId,
          topicVersion: chunk.version,
          // The index filter can't match a missing language, so lessons for everyone get a name.
          language: chunk.language ?? "general",
          model: EMBEDDING_MODEL,
          textHash,
          vector: vectors[i],
          updatedAt: new Date(),
        },
        upsert: true,
      },
    })),
  );

const run = async (db) => {
  const all = await readerTopics(db);
  if (!all.length) throw new Error("learn_topics is empty: run the learn seeder first");
  const lessons = onlyAt === -1 ? all : all.filter((lesson) => lesson.topicId === onlyTopic);
  if (!lessons.length) throw new Error(`--only needs a lesson id from learn_topics, not "${onlyTopic ?? ""}"`);

  const sections = lessons
    .flatMap(chunksOf)
    .map(({ chunk, embedText }) => ({ chunk, text: embedText, textHash: hashOf(embedText) }));
  // Limited to the chosen lesson, or every other lesson's vectors would look removed.
  const stored = await topicVectors(db).find(onlyTopic ? { topicId: onlyTopic } : {}, { projection: { textHash: 1 } }).toArray();
  const hashes = new Map(stored.map((v) => [v._id, v.textHash]));
  const current = new Set(sections.map((s) => s.chunk.id));

  const changed = sections.filter((s) => hashes.get(s.chunk.id) !== s.textHash);
  const removed = stored.map((v) => v._id).filter((id) => !current.has(id));
  const batches = batchesOf(changed);
  const tokens = changed.reduce((sum, s) => sum + tokensOf(s.text), 0);

  console.log(`${lessons.length} lessons, ${sections.length} sections, ${stored.length} vectors stored`);
  console.log(`to embed: ${changed.length} sections, at most ~${tokens} tokens, ${batches.length} requests`);
  console.log(`to remove: ${removed.length} vectors whose section is gone`);
  if (!process.argv.includes("--write")) return console.log("Dry run. Add --write to save them.");

  let used = 0;
  for (const [i, batch] of batches.entries()) {
    const { vectors, tokens: spent } = await embedBatch(batch.map((s) => s.text));
    await saveBatch(db, batch, vectors);
    used += spent;
    console.log(`${i + 1}/${batches.length} saved`);
  }
  if (removed.length) await topicVectors(db).deleteMany({ _id: { $in: removed } });
  console.log(`Done: ${await topicVectors(db).countDocuments()} vectors, ${used} tokens used`);
};

if (!process.env.MONGO_URI) throw new Error("MONGO_URI is missing");
if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(",").map((s) => s.trim()));

const client = new MongoClient(process.env.MONGO_URI, MONGO_OPTIONS);
try {
  await client.connect();
  await run(client.db("DevsBlog"));
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await client.close();
}
