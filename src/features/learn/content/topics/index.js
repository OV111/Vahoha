import { buildLessons } from "@/features/learn/lib/curriculum";
import { loadTopic } from "@/features/learn/lib/loadTopic";

// Which topic a lesson opens is authored on the lesson in the roadmap JSON
// (`topic` on a map child or on a steps entry), so tracks share a topic by naming
// the same id. scripts/splitRoadmaps.js adds `topicInfo` (minutes, mystery) to every
// lesson whose topic file exists, so a lesson is "written" when it has topicInfo.
// scripts/checkTopics.js fails the build on an unknown id.
const lessonsByLayer = new WeakMap();

const writtenLesson = (layer, slug) => {
  if (!layer) return undefined;
  let lessons = lessonsByLayer.get(layer);
  if (!lessons) {
    lessons = new Map(buildLessons(layer).filter((l) => l.topic && l.topicInfo).map((l) => [l.slug, l]));
    lessonsByLayer.set(layer, lessons);
  }
  return lessons.get(slug);
};

// One function per topic, so hooks that depend on the loader see a stable value.
const loaders = new Map();
const loaderFor = (topicId) => {
  if (!loaders.has(topicId)) loaders.set(topicId, () => loadTopic(topicId));
  return loaders.get(topicId);
};

/** Whether the lesson has a written topic page. */
export const hasTopic = (layer, slug) => Boolean(writtenLesson(layer, slug));

/** `() => Promise<topic>`, or null when the lesson has no written topic. */
export const topicLoader = (layer, slug) => {
  const lesson = writtenLesson(layer, slug);
  return lesson ? loaderFor(lesson.topic) : null;
};

/** `{ topicId, minutes, mystery }` without downloading the topic, or null when it isn't written. */
export const topicMeta = (layer, slug) => {
  const lesson = writtenLesson(layer, slug);
  return lesson ? { topicId: lesson.topic, ...lesson.topicInfo } : null;
};
