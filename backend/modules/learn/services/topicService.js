import { fail } from "../../../utils/httpErrors.js";
import { TOPIC_STATUS } from "../lib/constants.js";
import { topics } from "./learnData.js";

// Review bookkeeping stays on the server; the page needs only the content and its version.
const READER_FIELDS = { _id: 0, status: 0, reviewedBy: 0, publishedAt: 0, createdAt: 0, updatedAt: 0 };

/**
 * The version of a topic learners read: the published one, or until a topic is
 * published, its newest draft or reviewed version. Archived versions are never served.
 */
export const getReaderTopic = async (db, topicId) => {
  const published = await topics(db).findOne(
    { topicId, status: TOPIC_STATUS.PUBLISHED },
    { projection: READER_FIELDS },
  );
  if (published) return published;

  const latest = await topics(db).findOne(
    { topicId, status: { $ne: TOPIC_STATUS.ARCHIVED } },
    { projection: READER_FIELDS, sort: { version: -1 } },
  );
  if (!latest) fail(404, "This lesson isn't written yet.");
  return latest;
};
