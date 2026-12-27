import { COMMUNITY_SPACES, findSpace, spaceOfTrack, trackOfLayer, trackTitle } from "#shared/communitySpaces.js";
import { currentStreak } from "../../../services/activity/learningActivity.js";
import { fail } from "../../../utils/httpErrors.js";
import { createTtlCache } from "../../../utils/ttlCache.js";

const PEOPLE_PAGE_SIZE = 24;
const LEADERBOARD_SIZE = 50;

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const withUserAndProgress = [
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user",
      pipeline: [{ $project: { username: 1, firstName: 1, lastName: 1 } }],
    },
  },
  { $unwind: "$user" },
  {
    $lookup: {
      from: "userProgress",
      localField: "userId",
      foreignField: "userId",
      as: "progress",
      pipeline: [{ $project: { activePath: 1, currentLayer: 1, xpTotal: 1, streak: 1, lastLearningDay: 1, streakTimeZone: 1 } }],
    },
  },
  { $set: { progress: { $first: "$progress" } } },
];

const listedMembers = (db, stages) =>
  db
    .collection("usersStats")
    .aggregate([{ $match: { communityListed: true } }, ...withUserAndProgress, ...stages])
    .toArray();

const toTrack = (trackId) => (trackId ? { id: trackId, title: trackTitle(trackId) ?? trackId } : null);

const toMember = (doc, viewerId) => ({
  id: String(doc.userId),
  username: doc.user.username,
  name: [doc.user.firstName, doc.user.lastName].filter(Boolean).join(" ") || doc.user.username,
  picture: doc.profileImage || null,
  bio: doc.bio ?? "",
  track: toTrack(doc.progress?.activePath),
  layer: doc.progress?.currentLayer ?? null,
  isMe: String(doc.userId) === String(viewerId),
});

const loadSpaceCounts = async (db) => {
  const [posts, learners] = await Promise.all([
    db
      .collection("blogs")
      .find({ status: "published", "layerIds.0": { $exists: true } }, { projection: { layerIds: 1 } })
      .toArray(),
    db
      .collection("userProgress")
      .aggregate([{ $match: { activePath: { $type: "string" } } }, { $group: { _id: "$activePath", count: { $sum: 1 } } }])
      .toArray(),
  ]);

  const counts = Object.fromEntries(COMMUNITY_SPACES.map((space) => [space.id, { posts: 0, learners: 0 }]));

  for (const post of posts) {
    const spaces = new Set(post.layerIds.map((id) => spaceOfTrack(trackOfLayer(id))).filter(Boolean));
    spaces.forEach((id) => counts[id].posts++);
  }

  for (const row of learners) {
    const space = spaceOfTrack(row._id);
    if (space) counts[space].learners += row.count;
  }

  return counts;
};

const spaceCountsCache = createTtlCache({ name: "communitySpaces", ttlMs: 60_000, maxEntries: 1 });
const getSpaceCounts = (db) => spaceCountsCache.wrap("counts", () => loadSpaceCounts(db));

export const listSpacesService = async (db) => {
  const counts = await getSpaceCounts(db);
  return COMMUNITY_SPACES.map((space) => ({
    id: space.id,
    title: space.title,
    trackCount: space.tracks.length,
    ...counts[space.id],
  }));
};

export const getSpaceService = async (db, id) => {
  const space = findSpace(id);
  if (!space) fail(404, "That space doesn't exist.");

  const counts = await getSpaceCounts(db);
  return { ...space, ...counts[space.id] };
};

export const listPeopleService = async (db, viewerId, { q, space, page }) => {
  const filters = [];

  if (q) {
    const match = { $regex: escapeRegex(q), $options: "i" };
    filters.push({ $match: { $or: [{ "user.username": match }, { "user.firstName": match }, { "user.lastName": match }] } });
  }

  if (space) {
    const found = findSpace(space);
    if (!found) fail(400, "That space doesn't exist.");
    filters.push({ $match: { "progress.activePath": { $in: found.tracks.map((track) => track.id) } } });
  }

  const [result] = await listedMembers(db, [
    ...filters,
    { $sort: { followersCount: -1, _id: 1 } },
    {
      $facet: {
        rows: [{ $skip: (page - 1) * PEOPLE_PAGE_SIZE }, { $limit: PEOPLE_PAGE_SIZE }],
        total: [{ $count: "count" }],
      },
    },
  ]);

  const follows = await db
    .collection("follows")
    .find({ followerId: viewerId, followingId: { $in: result.rows.map((doc) => doc.userId) } })
    .toArray();
  const followingIds = new Set(follows.map((follow) => String(follow.followingId)));

  const total = result.total[0]?.count ?? 0;

  return {
    rows: result.rows.map((doc) => ({ ...toMember(doc, viewerId), isFollowing: followingIds.has(String(doc.userId)) })),
    total,
    hasMore: page * PEOPLE_PAGE_SIZE < total,
  };
};

const rankByXp = async (db) => {
  const docs = await listedMembers(db, [
    { $match: { "progress.xpTotal": { $gt: 0 } } },
    { $sort: { "progress.xpTotal": -1, _id: 1 } },
    { $limit: LEADERBOARD_SIZE },
  ]);
  return docs.map((doc) => ({ doc, value: doc.progress.xpTotal }));
};

const rankByStreak = async (db) => {
  const docs = await listedMembers(db, [
    { $match: { "progress.streak": { $gt: 0 } } },
    { $sort: { "progress.streak": -1, _id: 1 } },
    { $limit: LEADERBOARD_SIZE * 4 },
  ]);
  return docs
    .map((doc) => ({ doc, value: currentStreak(doc.progress) }))
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, LEADERBOARD_SIZE);
};

export const getLeaderboardService = async (db, viewerId, by) => {
  const ranked = by === "streak" ? await rankByStreak(db) : await rankByXp(db);
  return ranked.map(({ doc, value }, index) => ({ rank: index + 1, ...toMember(doc, viewerId), value }));
};

export const getMyCommunityService = async (db, userId) => {
  const [stats, progress, postsCount, followingCount] = await Promise.all([
    db.collection("usersStats").findOne({ userId }),
    db.collection("userProgress").findOne({ userId }),
    db.collection("blogs").countDocuments({ author: userId, status: "published" }),
    db.collection("follows").countDocuments({ followerId: userId }),
  ]);

  return {
    listed: stats?.communityListed === true,
    track: toTrack(progress?.activePath),
    layer: progress?.currentLayer ?? null,
    streak: progress ? currentStreak(progress) : 0,
    xp: progress?.xpTotal ?? 0,
    postsCount,
    followingCount,
  };
};

export const setListingService = async (db, userId, listed) => {
  const result = await db.collection("usersStats").updateOne({ userId }, { $set: { communityListed: listed } });
  if (!result.matchedCount) fail(404, "We couldn't find your profile. Try signing in again.");
  return { listed };
};
