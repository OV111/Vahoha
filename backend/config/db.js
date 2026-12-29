import dns from "node:dns";
import { MongoClient } from "mongodb";
import process from "process";

// Explicit instead of driver defaults (30 s to pick a server, 100 connections).
// A dead database should fail a boot or a request in 10 s, and one instance has
// no use for a pool of 100. No socketTimeoutMS on purpose: a long aggregation
// must not be cut mid-way. Retry behaviour stays at the driver's defaults.
export const MONGO_OPTIONS = {
  serverSelectionTimeoutMS: 10_000,
  connectTimeoutMS: 10_000,
  maxPoolSize: 20,
  minPoolSize: 0,
  appName: "vahoha-api",
};

let db;
let client;

const connectDB = async () => {
  if (db) return db; // reuse existing connection

  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      throw new Error("MONGO_URI is missing");
    }

    // Local-dev escape hatch: some machines expose a dead resolver (127.0.0.1)
    // to Node, which breaks mongodb+srv lookups. Example: DNS_SERVERS=1.1.1.1,8.8.8.8
    if (process.env.DNS_SERVERS) {
      dns.setServers(process.env.DNS_SERVERS.split(",").map((s) => s.trim()));
    }

    client = new MongoClient(mongoUri, MONGO_OPTIONS);
    await client.connect();
    console.log("MongoDB connected successfully!");
    db = client.db("DevsBlog"); // store reference to DB

    // allSettled, not all: one index that can't be built (for example over
    // existing duplicate data) is logged, but must not stop the server from
    // starting or leave it half connected.
    const indexResults = await Promise.allSettled([
      // Unique accounts. findUniqueUsername / the email check in signUp are
      // check-then-insert races on their own; these indexes are the guard.
      // Email is unique only where it is a string: GitHub users may have none.
      db.collection("users").createIndex({ username: 1 }, { unique: true }),
      // Reset links are looked up by token hash. The TTL index lets Mongo
      // delete expired links on its own (it sweeps about once a minute; the
      // query still checks expiresAt, so a not-yet-swept link never works).
      db.collection("passwordResets").createIndex({ tokenHash: 1 }, { unique: true }),
      db.collection("passwordResets").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection("refreshTokens").createIndex({ jtiHash: 1 }, { unique: true }),
      db.collection("refreshTokens").createIndex({ userId: 1 }),
      db.collection("refreshTokens").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      // Magic sign-in links: looked up by token hash, expired by TTL, and by
      // email + createdAt for the resend cooldown.
      db.collection("loginLinks").createIndex({ tokenHash: 1 }, { unique: true }),
      db.collection("loginLinks").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection("loginLinks").createIndex({ email: 1, createdAt: -1 }),
      db.collection("users").createIndex(
        { email: 1 },
        { unique: true, partialFilterExpression: { email: { $type: "string" } } },
      ),
      db.collection("follows").createIndex({ followerId: 1, followingId: 1 }, { unique: true }),
      db.collection("notifications").createIndex({ targetUserId: 1, createdAt: -1 }),
      // Chat blocks: unique pair so a repeated block can't duplicate; the
      // reverse index backs the "did the other side block me" check.
      db.collection("blocks").createIndex({ blockerId: 1, blockedId: 1 }, { unique: true }),
      db.collection("blocks").createIndex({ blockedId: 1, blockerId: 1 }),
      db.collection("blogs").createIndex({ status: 1, category: 1, createdAt: -1 }),
      // "Posts for this layer" in the roadmap drawer (blogService getBlogsService).
      db.collection("blogs").createIndex({ layerIds: 1, status: 1, createdAt: -1 }),
      // Digest concepts: one per book + key. Known-state: one row per learner, book and concept.
      db.collection("system_maps").createIndex({ userId: 1, updatedAt: -1 }),
      db.collection("system_map_checks").createIndex({ userId: 1, mapId: 1, createdAt: -1 }),
      db.collection("system_map_cases").createIndex({ userId: 1, mapId: 1, createdAt: -1 }),
      // A team map's comments, oldest first (commentService list, count and delete-with-map).
      db.collection("system_map_comments").createIndex({ mapId: 1, createdAt: 1 }),
      // One version per map revision (keepVersionBefore relies on the 11000), listed newest first.
      db.collection("system_map_versions").createIndex({ mapId: 1, revision: -1 }, { unique: true }),
      // What each save touched, read by revision range when merging; dropped after a week,
      // after which a save that old is a conflict instead of a merge.
      db.collection("system_map_edits").createIndex({ mapId: 1, revision: 1 }, { unique: true }),
      db.collection("system_map_edits").createIndex({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 }),
      // One capstone map per learner per track, one map per team (the 409 "exists" in createOwnerMapService).
      db.collection("system_maps").createIndex(
        { ownerType: 1, ownerId: 1, userId: 1 },
        { unique: true, partialFilterExpression: { ownerType: "capstone" } },
      ),
      db.collection("system_maps").createIndex(
        { ownerType: 1, ownerId: 1 },
        { unique: true, partialFilterExpression: { ownerType: "team" } },
      ),
      db.collection("system_maps").createIndex(
        { publicId: 1 },
        { unique: true, partialFilterExpression: { publicId: { $type: "string" } } },
      ),
      db.collection("libraryConcepts").createIndex({ sourceId: 1, key: 1 }, { unique: true }),
      db.collection("libraryConceptStates").createIndex({ userId: 1, sourceId: 1, conceptKey: 1 }, { unique: true }),
      db.collection("libraryConceptChecks").createIndex({ userId: 1, sourceId: 1, conceptKey: 1 }, { unique: true }),
      db.collection("exam_attempts").createIndex({ userId: 1, path: 1, layer: 1, startedAt: -1 }),
      db.collection("teach_back_rubrics").createIndex({ path: 1, layer: 1, topic: 1 }, { unique: true }),
      db.collection("teach_back_sessions").createIndex({ userId: 1, path: 1, layer: 1, startedAt: -1 }),
      db.collection("companies").createIndex({ emailDomain: 1 }),
      db.collection("companies").createIndex({ createdBy: 1 }),
      db.collection("companies").createIndex({ "trust.level": 1, createdAt: -1 }),
      db.collection("hiring_email_codes").createIndex({ userId: 1 }, { unique: true }),
      db.collection("saved_candidates").createIndex({ companyId: 1, candidateId: 1 }, { unique: true }),
      db.collection("saved_candidates").createIndex({ companyId: 1, updatedAt: -1 }),
      db.collection("jobs").createIndex({ companyId: 1, status: 1, updatedAt: -1 }),
      db.collection("hiring_email_codes").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      // Intro requests: one open request per company and developer (two sends at
      // once can't both land), the company's list, the developer's inbox, and the
      // recent-reports count that can limit a company.
      db.collection("intro_requests").createIndex(
        { companyId: 1, candidateId: 1 },
        { unique: true, partialFilterExpression: { status: "pending" }, name: "one_pending_intro" },
      ),
      db.collection("intro_requests").createIndex({ companyId: 1, createdAt: -1 }),
      db.collection("intro_requests").createIndex({ candidateId: 1, status: 1, createdAt: -1 }),
      db.collection("intro_requests").createIndex(
        { companyId: 1, "reported.at": -1 },
        { partialFilterExpression: { "reported.at": { $exists: true } } },
      ),
      db.collection("intro_blocks").createIndex({ candidateId: 1, companyId: 1 }, { unique: true }),
      db.collection("voice_exam_rubrics").createIndex({ layer: 1 }, { unique: true }),
      db.collection("voice_exam_attempts").createIndex({ userId: 1, startedAt: -1 }),
      db.collection("voice_exam_attempts").createIndex({ startedAt: -1 }),
      db.collection("voice_exam_attempts").createIndex({ userId: 1, layer: 1, finishedAt: -1 }),
      // LearnerContext runs these five reads on every mentor turn, so they
      // need to be index-backed rather than collection scans.
      // Challenge catalog: detail by slug, list filters by track/layer and by tag.
      // Created here, not only by the seeder, so a fresh database is never unindexed.
      db.collection("challenges").createIndex({ slug: 1 }, { unique: true }),
      db.collection("challenges").createIndex({ status: 1, trackId: 1, layerId: 1 }),
      db.collection("challenges").createIndex({ status: 1, tags: 1 }),
      // Catalog search is a substring regex, so this text index was never used and
      // only slowed writes. Already gone is fine. Async so any throw becomes a
      // rejection allSettled can report, never a failed connect.
      (async () => {
        try {
          await db.collection("challenges").dropIndex("challenge_text_search");
        } catch (err) {
          if (err?.codeName !== "IndexNotFound" && err?.codeName !== "NamespaceNotFound") throw err;
        }
      })(),
      db.collection("weakSpots").createIndex({ userId: 1, resolvedAt: 1 }),
      db.collection("weakSpots").createIndex({ userId: 1, slug: 1 }),
      db.collection("examHistory").createIndex({ userId: 1, takenAt: -1 }),
      db.collection("challengeResults").createIndex({ userId: 1, solvedAt: -1 }),
      // One result row per learner per challenge: saveChallengeResult upserts it,
      // and two first submissions racing must not both insert one.
      db.collection("challengeResults").createIndex({ userId: 1, challengeId: 1 }, { unique: true }),
      db.collection("teach_back_sessions").createIndex({ userId: 1, startedAt: -1 }),
      // One mastery row per learner per topic — unique so a concurrent recompute
      // upserts rather than duplicating, which would give readers two statuses
      // for the same topic.
      db.collection("learnerMastery").createIndex({ userId: 1, slug: 1 }, { unique: true }),
      // Teaching log is always read as "recent attempts for these topics".
      db.collection("mentor_teaching_log").createIndex({ userId: 1, slug: 1, at: -1 }),
      // Mentor usage ledger: read per user over a date window, and expired after
      // 90 days (the longest window the usage page offers).
      // The sidebar pages a learner's chats newest-first (and title search sorts the same way).
      db.collection("agent_sessions").createIndex({ userId: 1, updatedAt: -1 }),
      db.collection("agent_usage_events").createIndex({ userId: 1, at: -1 }),
      // One rating per answer (re-voting overwrites it); reviewed newest 👎 first.
      db.collection("agent_feedback").createIndex({ userId: 1, sessionId: 1, messageId: 1 }, { unique: true }),
      db.collection("agent_feedback").createIndex({ vote: 1, at: -1 }),
      db.collection("agent_usage_events").createIndex({ at: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 }),
      // The daily counters are read as "this user since <date>".
      db.collection("agent_usage").createIndex({ userId: 1, date: -1 }),
      // One counter per learner per day. reserveDailyMessage upserts it, and two
      // simultaneous first-messages of the day must not both create one.
      db.collection("agent_usage").createIndex({ userId: 1, date: 1 }, { unique: true }),
      // One redirect target per freed-up handle; renaming or reclaiming a
      // username upserts/deletes this row rather than duplicating it.
      db.collection("usernameHistory").createIndex({ oldUsername: 1 }, { unique: true }),
      // Pilot analytics (eventService.js): per-user timelines and per-type counts.
      db.collection("userEvents").createIndex({ userId: 1, createdAt: -1 }),
      db.collection("userEvents").createIndex({ type: 1, createdAt: -1 }),
      // Backs trackActiveDay's upsert; unique so two concurrent token refreshes
      // on the same day can't both insert.
      db.collection("userEvents").createIndex(
        { userId: 1, day: 1 },
        { unique: true, partialFilterExpression: { type: "active_day" } },
      ),
      // One weekly email per learner per week: the claim in weeklySummaryService
      // relies on this to stop two runs from both sending.
      db.collection("weeklySummaries").createIndex({ userId: 1, weekKey: 1 }, { unique: true }),
    ]);
    for (const r of indexResults) {
      if (r.status === "rejected") console.error("MongoDB index creation failed:", r.reason?.message);
    }

    return db;
  } catch (err) {
    console.error("MongoDB connection error", err);
    throw err;
  }
};
/**
 * Close the shared client. Used on shutdown so in-flight operations finish and
 * the connection pool is released cleanly instead of being cut by process exit.
 */
export const closeDB = async () => {
  if (!client) return;
  const closing = client;
  client = undefined;
  db = undefined;
  await closing.close();
};

export default connectDB;
