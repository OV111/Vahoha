/**
 * Must match toTopicSlug in backend/utils/topicKey.js: slugs are the join key
 * between exams, weak spots, mastery and concepts.
 */
export function toTopicSlug(value: string): string {
  return value
    .trim()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
