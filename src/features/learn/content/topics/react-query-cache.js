// Same shape as server-state.js (learn_topics). React Query cache knobs.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "react-query-cache",
  title: "React Query cache: staleTime, gcTime, invalidation",
  mystery: "The dashboard refetched all 40 widgets on every tab switch — each query had staleTime: 0, so 'fresh' data was thrown away the instant the component unmounted.",
  minutes: 30,
  lang: "jsx",
  requires: ["server-state", "react-fetching"],

  shortAnswer:
    "React Query stores each query's data in a cache keyed by queryKey. staleTime is how long data is trusted without refetching; gcTime (formerly cacheTime) is how long an unused entry is kept before garbage collection. Data older than staleTime refetches on mount/focus/reconnect by default. After mutations, invalidateQueries marks keys stale so subscribers refetch — that's how writes propagate to every reader.",

  ideas: [
    { id: "key", text: "queryKey identifies a cache entry — ['posts'], ['post', id], ['posts', { status }] are different entries" },
    { id: "stale-time", text: "staleTime = how long fetched data counts as fresh; 0 means 'always stale, refetch on every trigger'" },
    { id: "gc-time", text: "gcTime = how long an unused cache entry survives before being dropped (default 5 min)" },
    { id: "auto-refetch", text: "Stale queries refetch on mount, window focus and reconnect unless you disable those triggers" },
    { id: "invalidate", text: "invalidateQueries marks keys stale — mounted observers refetch, unmounted ones refetch on next mount" },
    { id: "granularity", text: "Invalidation can be exact or prefix-based: ['posts'] matches ['posts', 1] too — keys are arrays, matched from the left" },
  ],

  misconceptions: [
    {
      id: "stale-is-error",
      belief: "Stale data means wrong data — you should always refetch",
      correction: "Stale just means 'old enough that a refetch is allowed'. With a sane staleTime, returning cached data instantly while revalidating in the background is the feature, not a bug.",
    },
    {
      id: "cache-forever",
      belief: "gcTime keeps data forever if components stay mounted",
      correction: "gcTime only applies to UNUSED entries — once no observer is subscribed, the countdown to garbage collection starts. Mounted queries keep their data regardless.",
    },
    {
      id: "key-anything",
      belief: "The queryKey can be any unique string, like a URL",
      correction: "Keys are arrays compared structurally — ['posts', 1] and ['posts', '1'] are different entries. Include every input that changes the response (filters, ids, pagination) in the key.",
    },
    {
      id: "invalidate-all",
      belief: "You must call invalidateQueries() with no arguments after every write",
      correction: "Invalidating everything refetches the world. Target the specific keys your mutation affects — ['posts'] for a new post, ['post', id] for an edit.",
    },
  ],

  sections: [
    {
      id: "knobs",
      title: "staleTime and gcTime",
      simpler:
        "staleTime is how long milk stays 'fresh' in the fridge; gcTime is how long an opened carton sits on the counter before it's thrown out. Fresh milk gets used instantly; old milk gets checked again.",
      blocks: [
        text(
          "knobs-1",
          `Two timers govern every cached query:

\`\`\`jsx
useQuery({
  queryKey: ["posts"],
  queryFn: fetchPosts,
  staleTime: 60_000,  // 1 min: data is 'fresh' — no auto refetch
  gcTime: 10 * 60_000, // 10 min: keep unused data this long
});
\`\`\`

- **staleTime** — after this much time, data is *stale*: still shown instantly, but eligible for background refetch on mount/focus/reconnect. Default is **0** (immediately stale).
- **gcTime** (called \`cacheTime\` before v5) — once NO component observes the query, its data survives this long, then it's garbage-collected. Default **5 minutes**.

The dashboard mystery: every widget had \`staleTime: 0\` and remounted on tab switch → refetch storm. A 30–60s staleTime on slow-changing data kills it.`,
        ),
        {
          id: "knobs-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Fresh vs stale vs collected",
          source: `// A tiny model of the two timers
const entry = { data: [1, 2], updatedAt: 0, observers: 0 };
const now = () => Date.now();

function isStale(e, staleTime) { return now() - e.updatedAt > staleTime; }
function isCollected(e, gcTime) { return e.observers === 0 && now() - e.updatedAt > gcTime; }

entry.updatedAt = now();
console.log(isStale(entry, 30_000));       // false — fresh
entry.updatedAt = now() - 60_000;
console.log(isStale(entry, 30_000));       // true — stale but still served
console.log(isCollected(entry, 300_000));  // false — gcTime not exceeded`,
          output: ["false", "true", "false"],
        },
        question(
          "q-stale",
          "stale-time",
          "staleTime: 30_000 means…",
          {
            fresh: "Data is trusted as fresh for 30s; after that it refetches in the background",
            delete: "Data is deleted after 30s",
            block: "Queries block for 30s waiting",
          },
          "fresh",
          "Stale doesn't mean hidden — stale data renders instantly while a background refetch runs.",
        ),
        question(
          "q-gc",
          "gc-time",
          "gcTime starts counting when…",
          {
            unused: "No component is observing the query anymore",
            stale: "The data becomes stale",
            mount: "The component first mounts",
          },
          "unused",
          "gcTime is the retention window for unobserved entries. Observed queries keep their data.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "keys",
      title: "queryKey is the cache address",
      simpler:
        "The queryKey is the library call number: ['posts', 7, {status:'draft'}] and ['posts', 8] are different books on different shelves — get the address wrong and you read the wrong copy.",
      blocks: [
        text(
          "keys-1",
          `The key must contain **every input that changes the response**:

\`\`\`
["posts"]                          // all posts
["posts", { status: "draft" }]     // filtered — DIFFERENT entry
["post", postId]                   // one post
["post", postId, "comments"]       // its comments — different entry
\`\`\`

Rules:

- Keys are **arrays compared structurally** — object key order doesn't matter, but \`1\` vs \`'1'\` does.
- Missing an input = wrong cache hits: \`["posts", { page }]\` forgotten means page 2 serves page 1's data.
- \`queryKey\` doubles as the invalidation target — the same array identifies what to refetch.

\`\`\`jsx
// WRONG: page not in the key — every page shares one cache entry
useQuery({ queryKey: ["posts"], queryFn: () => fetchPosts(page) });

// RIGHT
useQuery({ queryKey: ["posts", { page }], queryFn: () => fetchPosts(page) });
\`\`\``,
        ),
        question(
          "q-key-inputs",
          "key",
          "A paginated list uses queryKey ['posts'] for every page. What breaks?",
          {
            share: "All pages share one cache entry — page 2 can serve page 1's data",
            nothing: "Nothing — the key is just a label",
            slow: "It only makes things slower",
          },
          "share",
          "The key IS the cache identity. Every response-changing input (page, filter, id) must be in it.",
          { difficulty: 2 },
        ),
        realCase(
          "keys-case",
          "The filter that showed yesterday's results",
          "A search page cached results under ['search'] but the queryFn read the search text from component state. Typing a new query reused the old cache entry until staleTime passed.",
          "Users saw results for their previous search term.",
          "The query input (search text) wasn't part of the queryKey, so different inputs collided on one cache entry.",
          "Moved the term into the key — ['search', term] — and into the URL so each search is its own entry.",
        ),
      ],
    },
    {
      id: "invalidation",
      title: "Invalidation: telling the cache a write happened",
      simpler:
        "Invalidation is putting a 'check again' sticky note on the bulletin board — every reader who looks at that section fetches the fresh copy.",
      blocks: [
        text(
          "invalidation-1",
          `Queries don't know the server changed — you tell them:

\`\`\`jsx
const queryClient = useQueryClient();

const mutation = useMutation({
  mutationFn: createPost,
  onSuccess: () => {
    // mark every query whose key starts with ['posts'] as stale
    queryClient.invalidateQueries({ queryKey: ["posts"] });
    // or surgically: queryClient.setQueryData(["posts", id], newPost)
  },
});
\`\`\`

How matching works: \`queryKey: ["posts"]\` invalidates \`["posts"]\`, \`["posts", 1]\`, \`["posts", {status:'draft'}]\` — **prefix match from the left**. To hit only one post: \`["post", id]\` won't touch \`["posts"]\` (different first element).

What invalidation does NOT do: it doesn't refetch queries with no mounted observers — they refetch lazily on next mount. And it doesn't update the cache with your response — for that use \`setQueryData\`.`,
        ),
        {
          id: "invalidation-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Prefix matching, simulated",
          source: `const keys = [
  ["posts"],
  ["posts", 1],
  ["posts", { status: "draft" }],
  ["post", 1],
  ["comments", 1],
];

const matches = (key, prefix) =>
  prefix.every((p, i) => JSON.stringify(key[i]) === JSON.stringify(p));

for (const k of keys) console.log(JSON.stringify(k), "<- ['posts']?", matches(k, ["posts"]));`,
          output: [
            '["posts"] <- [\'posts\']? true',
            '["posts",1] <- [\'posts\']? true',
            '["posts",{"status":"draft"}] <- [\'posts\']? true',
            '["post",1] <- [\'posts\']? false',
            '["comments",1] <- [\'posts\']? false',
          ],
        },
        question(
          "q-prefix",
          "granularity",
          "invalidateQueries({ queryKey: ['post', 7] }) affects which entries?",
          {
            exact: "Only ['post', 7] and keys starting with it — NOT ['posts']",
            all: "Every query in the cache",
            posts: "['posts'] and all post lists",
          },
          "exact",
          "Matching is a left-prefix on array elements: 'post' ≠ 'posts', so lists are untouched.",
          { difficulty: 3 },
        ),
        question(
          "q-setdata",
          "invalidate",
          "You have the server's response from a mutation. Fastest way to update the cache without a refetch?",
          {
            set: "queryClient.setQueryData(key, response)",
            invalidate: "invalidateQueries then wait",
            reload: "location.reload()",
          },
          "set",
          "setQueryData writes the response straight into the cache entry — instant, no extra request.",
        ),
      ],
    },
    {
      id: "defaults",
      title: "Refetch triggers and sensible defaults",
      simpler:
        "The cache refetches stale data on its own at three moments: when a component mounts, when you tab back to the window, and when the network comes back. Tune those, don't fight them.",
      blocks: [
        text(
          "defaults-1",
          `Default refetch triggers (all only fire when data is **stale**):

| Trigger | Option | Default |
| --- | --- | --- |
| Component mounts | \`refetchOnMount\` | true |
| Window regains focus | \`refetchOnWindowFocus\` | true |
| Network reconnects | \`refetchOnReconnect\` | true |

Global defaults live on the QueryClient:

\`\`\`jsx
new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,   // most data: fresh for 30s
      gcTime: 10 * 60_000,
      retry: 2,           // failed queries retry twice
    },
  },
});
\`\`\`

Per-query overrides handle exceptions: \`staleTime: Infinity\` for data that rarely changes (feature flags), \`refetchOnWindowFocus: false\` for expensive queries. The rule: pick staleTime by **how often the data actually changes**, not by guesswork.`,
        ),
        realCase(
          "defaults-case",
          "The focus-refetch storm",
          "A data-heavy admin page fired 30 queries on every window focus because refetchOnWindowFocus defaulted to true and every staleTime was 0.",
          "Tab-switching hammered the API and made the UI feel laggy.",
          "Defaults (stale on mount + focus + reconnect) collided with staleTime: 0 — everything was always stale.",
          "Set a global staleTime of 60s and disabled focus refetch for the heaviest queries; kept it on for the ones users actually watch.",
        ),
        question(
          "q-focus",
          "auto-refetch",
          "refetchOnWindowFocus: false does what?",
          {
            nofocus: "Stops refetching when the user tabs back — other triggers still apply",
            never: "The query never refetches again",
            slow: "Slows down all refetches",
          },
          "nofocus",
          "It disables one trigger. Mount/reconnect refetches and manual invalidateQueries still work.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Setting staleTime per data type (static config vs live feed)",
      "Including every response-changing input in queryKey",
      "Invalidating specific key prefixes after mutations",
      "Using setQueryData when the mutation response is authoritative",
    ],
    avoid: [
      "staleTime: 0 everywhere — every mount/focus refetches",
      "Keys missing filter/page/id inputs",
      "invalidateQueries() with no key after every write",
    ],
  },

  explain: {
    prompt: "How do staleTime, gcTime and invalidation work in React Query?",
    modelAnswer:
      "React Query caches each query's data under its queryKey — an array that must contain every input changing the response (ids, filters, page), since keys are compared structurally and used for both cache identity and invalidation targeting. staleTime is how long data counts as fresh: while fresh, no auto-refetch; once stale, the query still serves cached data instantly but refetches in the background on mount, window focus, or reconnect (each disable-able). gcTime is how long an unobserved entry survives before garbage collection — irrelevant while components subscribe. After a mutation, invalidateQueries({ queryKey }) marks matching keys stale by left-prefix match: mounted observers refetch immediately, unmounted ones lazily on next mount. When the mutation response is authoritative, setQueryData writes it directly. Pick staleTime by how often data actually changes, set sane global defaults on the QueryClient, and override per-query for exceptions.",
  },

  reviewQuestions: [
    reviewQuestion("r-stale", "stale-time", "staleTime: 60_000 means…", { fresh: "Trusted fresh for 60s, then background-refetchable", delete: "Deleted after 60s", block: "Blocks 60s" }, "fresh", "Stale data still renders; it just becomes eligible for refetch."),
    reviewQuestion("r-gc", "gc-time", "gcTime counts down when…", { unused: "No observers remain", stale: "Data goes stale", mount: "Component mounts" }, "unused", "It's retention for unused cache entries."),
    reviewQuestion("r-key", "key", "What must a queryKey contain?", { inputs: "Every input that changes the response", url: "Just the endpoint URL", random: "A random id per call" }, "inputs", "Missing inputs cause cache collisions across different queries."),
    reviewQuestion("r-prefix", "granularity", "invalidateQueries(['posts']) hits…", { prefix: "['posts'], ['posts',1], ['posts',{...}] — left-prefix match", exact: "Only ['posts'] exactly", all: "All queries" }, "prefix", "Keys match as arrays from the left."),
    reviewQuestion("r-set", "invalidate", "Server returned the updated object — update cache without refetch via…", { set: "setQueryData(key, data)", inv: "invalidateQueries", reload: "location.reload" }, "set", "setQueryData writes the authoritative response directly."),
  ],

  summary: [
    "queryKey = cache identity; include every input that changes the response",
    "staleTime = trust window; stale data renders instantly + background refetches",
    "gcTime = retention for unobserved entries (default 5 min)",
    "Auto-refetch on mount/focus/reconnect — only when stale",
    "invalidateQueries prefix-matches keys; setQueryData writes responses directly",
  ],

  sources: [
    { label: "TanStack Query — Queries", url: "https://tanstack.com/query/latest/docs/framework/react/guides/queries" },
    { label: "TanStack Query — Invalidations", url: "https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation" },
    { label: "TkDodo — React Query Cache", url: "https://tkdodo.eu/blog/react-query-fa-qs" },
  ],
};
