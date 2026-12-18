// Where a topic's content comes from. In production it is the API, cached on
// Vercel's CDN (vercel.json), so topics don't grow the bundle or the build. In dev
// it is the authored file, so a topic shows up without seeding a database.
// Vite drops the DEV branch, and with it every topic file, from the production build.
const files = import.meta.env.DEV
  ? import.meta.glob(["../content/topics/*.js", "!../content/topics/index.js"])
  : null;

// Plain fetch, no auth header: the CDN only caches requests without Authorization.
const fetchTopic = async (topicId) => {
  const res = await fetch(`/api/learn/topics/${encodeURIComponent(topicId)}`);
  if (!res.ok) throw Object.assign(new Error(`Topic ${topicId}: HTTP ${res.status}`), { status: res.status });
  return (await res.json()).data;
};

const fromFile = async (topicId) => {
  const load = files[`../content/topics/${topicId}.js`];
  if (!load) throw new Error(`Topic ${topicId}: no file`);
  return (await load()).default;
};

const loaded = new Map();

/** The topic's content, fetched once per page load. A failed load is retried next time. */
export const loadTopic = (topicId) => {
  if (!loaded.has(topicId)) {
    const promise = files ? fromFile(topicId) : fetchTopic(topicId);
    promise.catch(() => loaded.delete(topicId));
    loaded.set(topicId, promise);
  }
  return loaded.get(topicId);
};
