import { dbOf, respond } from "../../../utils/respond.js";
import { getReaderTopic } from "../services/topicService.js";

// The same for every reader, so Vercel's CDN keeps it (see vercel.json) and
// MongoDB sees about one read per topic per hour. A reseeded topic shows up
// within the hour; stale copies are served meanwhile instead of waiting on Render.
const CDN_CACHE = { "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" };

export const getTopic = respond((req) => getReaderTopic(dbOf(req), req.params.topicId), { headers: CDN_CACHE });
