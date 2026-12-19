// Same shape as react-fetching.js (learn_topics). The mental model behind
// server state; the libraries come later.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "server-state",
  title: "Server state: async, shared, and stale",
  mystery: "Two components showed different prices for the same product — one fetched on mount, one read a prop copied an hour ago, and a third had its own copy in useState. Three truths, one product.",
  minutes: 30,
  lang: "jsx",
  requires: ["react-fetching", "react-state"],

  shortAnswer:
    "Server state is data your UI doesn't own: it lives on the server, arrives asynchronously, is shared by many components, and can be stale the moment it's fetched. Client state (useState/Zustand) is what the UI owns — form input, open panels, local UI flags. Mixing them up causes duplicate fetches, stale renders, and cache-invalidation bugs. Fetch server data through a cache layer (React Query) or a single store slice, keep it out of component state, and treat every copy as potentially outdated.",

  ideas: [
    { id: "not-yours", text: "Server state lives on the server — your UI holds a cached copy that can be stale at any moment" },
    { id: "async-loading", text: "Server state is always async: loading, error and empty are three different states to render" },
    { id: "shared", text: "Many components need the same server data — fetching per component duplicates requests and creates divergent copies" },
    { id: "client-vs-server", text: "Client state = what the UI owns (forms, toggles); server state = what the backend owns (users, posts, prices)" },
    { id: "invalidation", text: "After a mutation the cache is a lie until refetched — invalidation is the mechanism that re-syncs it" },
  ],

  misconceptions: [
    {
      id: "usestate-server",
      belief: "Fetching data into useState is fine — it's just state",
      correction: "useState copies server data into component state: no sharing, no cache, manual refetch on every mount, and stale copies everywhere. Server state wants a cache layer, not local state.",
    },
    {
      id: "fetch-once",
      belief: "If I fetch on mount, the data is fresh",
      correction: "Fresh at mount — possibly stale seconds later when someone else edits it. Server state needs a staleness policy (refetch on focus, invalidate after mutations), not a one-time fetch.",
    },
    {
      id: "one-source",
      belief: "Each component should fetch exactly what it needs",
      correction: "Two components fetching /api/product/1 get two requests and two copies that can disagree. Share the fetch through a cache keyed by the resource.",
    },
    {
      id: "mutate-local",
      belief: "After POST /api/posts I can just update my local state",
      correction: "The server is the source of truth — it may normalize, reject, or transform your input. Update via the cache's mutation flow so the server response becomes the new truth.",
    },
  ],

  sections: [
    {
      id: "model",
      title: "Two kinds of state",
      simpler:
        "Client state is your notebook — you write in it and it's yours. Server state is the library catalog — you can read a copy, but the real book lives elsewhere and can change.",
      blocks: [
        text(
          "model-1",
          `React state answers 'what does THIS component remember?'. Server state answers 'what does the BACKEND currently say?'. They behave differently:

| | Client state | Server state |
| --- | --- | --- |
| Source of truth | The component/store | The server |
| Freshness | Always current (you set it) | Can be stale instantly |
| Shape | Any value you choose | Whatever the API returns |
| Lifecycle | Dies with the component | Shared, cached, persisted |
| Examples | open menu, form draft, theme | users, posts, prices, permissions |

The mistake is treating server data like client state — copying it into \`useState\` on mount. That copy has no cache, no sharing, no invalidation story, and goes stale silently.`,
        ),
        question(
          "q-classify",
          "client-vs-server",
          "Which of these is SERVER state?",
          {
            posts: "The list of blog posts fetched from /api/posts",
            open: "Whether the dropdown menu is open",
            draft: "The text in a comment form",
            theme: "The user's dark-mode preference stored locally",
          },
          "posts",
          "Posts live on the server — your UI only holds a copy. The rest are things the UI itself owns.",
        ),
        question(
          "q-stale",
          "not-yours",
          "You fetched /api/price an hour ago and cached it in useState. The price changed 5 minutes ago. Your UI shows…",
          {
            old: "The old price — your copy has no way to know it changed",
            new: "The new price — React auto-refreshes",
            error: "An error — stale data throws",
          },
          "old",
          "A local copy can't know the server changed. Staleness is inherent to server state — you need a policy to re-sync.",
        ),
      ],
    },
    {
      id: "async",
      title: "Async means three render states",
      simpler:
        "Every server read has a beginning (loading), a maybe-failure (error), and an end (data or empty). UI that only handles 'data' breaks on the other two.",
      blocks: [
        text(
          "async-1",
          `A server read isn't 'value or nothing' — it's a lifecycle:

\`\`\`jsx
function Posts() {
  const { data, isPending, isError, error } = useQuery({
    queryKey: ["posts"],
    queryFn: fetchPosts,
  });

  if (isPending) return <Spinner />;        // 1. nothing yet
  if (isError) return <ErrorBox error={error} />; // 2. it failed
  if (data.length === 0) return <Empty />;  // 3. it worked, there's just none
  return <PostList posts={data} />;          // 4. the happy path
}
\`\`\`

Hand-rolled fetch code usually collapses these: \`useEffect\` + \`useState\` gives you \`null\` (loading OR error OR empty — indistinguishable) and forgets the race where a slow response overwrites a newer one.`,
        ),
        {
          id: "async-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Three states, not one null",
          source: `// The classic hand-rolled version loses information:
let state = null; // loading, error and empty all look the same

// A tiny state machine keeps them apart:
const STATES = { LOADING: "loading", ERROR: "error", EMPTY: "empty", OK: "ok" };
function classify(result) {
  if (result === null) return STATES.LOADING;
  if (result instanceof Error) return STATES.ERROR;
  if (result.length === 0) return STATES.EMPTY;
  return STATES.OK;
}
console.log(classify(null));
console.log(classify(new Error("boom")));
console.log(classify([]));
console.log(classify([1, 2]));`,
          output: ["loading", "error", "empty", "ok"],
        },
        question(
          "q-states",
          "async-loading",
          "Why is 'data is null' ambiguous in hand-rolled fetch code?",
          {
            all: "null can mean loading, error, or genuinely empty — you can't tell which",
            slow: "null is slower to render",
            never: "null never happens with fetch",
          },
          "all",
          "Without explicit flags you can't distinguish 'still loading' from 'failed' from 'no results' — each needs different UI.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "sharing",
      title: "Shared, cached, and invalidated",
      simpler:
        "Server state is like a bulletin board: everyone reads the same copy, someone updates it, and a bell rings so readers know to look again.",
      blocks: [
        text(
          "sharing-1",
          `Because server data is shared, fetching it per-component is wasteful and inconsistent. The fix is a **cache keyed by the resource**:

\`\`\`jsx
// Header and PostList both ask for ["posts"] — ONE fetch, ONE copy
const { data } = useQuery({ queryKey: ["posts"], queryFn: fetchPosts });
\`\`\`

Three properties make a server-state cache different from a plain object:

- **Dedup**: ten components asking for \`["posts"]\` trigger one request.
- **Staleness**: the copy has an age; \`staleTime\` decides when it's too old to trust.
- **Invalidation**: after \`POST /api/posts\`, mark \`["posts"]\` stale so every subscriber refetches — one write updates all readers.

Without this, you get the mystery's bug: three components, three copies, three different prices.`,
        ),
        realCase(
          "sharing-case",
          "The cart total that wouldn't update",
          "A cart page showed the old total after checkout. The CartItem components each fetched /api/cart into local state; the 'place order' mutation cleared the server cart but nothing told the mounted components.",
          "Users saw stale totals and 'ghost' items until a manual refresh.",
          "Server state was copied into per-component useState — no shared cache, no invalidation path.",
          "Moved the cart to a shared query cache; the mutation now invalidates ['cart'] and every component refetches the server's truth.",
        ),
        question(
          "q-dedup",
          "shared",
          "Ten components call useQuery({ queryKey: ['posts'] }). How many network requests?",
          {
            one: "One — the cache dedupes by key",
            ten: "Ten — each component fetches independently",
            two: "Two — React batches them",
          },
          "one",
          "Identical query keys share one cache entry and one in-flight request.",
        ),
        question(
          "q-invalidate",
          "invalidation",
          "After creating a post, the posts list still shows old data. What's missing?",
          {
            invalidate: "Invalidating the ['posts'] query so subscribers refetch",
            refetchall: "Reloading the whole page",
            usestate: "Copying the new post into every component's state",
          },
          "invalidate",
          "The cache is stale after a write — invalidation marks it so the next read refetches from the server.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "boundary",
      title: "Where each kind of state lives",
      simpler:
        "UI state stays local (or in a small client store); server state lives in one cache. Trying to put server data in the client store recreates the same staleness bugs.",
      blocks: [
        text(
          "boundary-1",
          `A clean split keeps the two from tangling:

\`\`\`jsx
// CLIENT state — component-local, instant, yours
const [menuOpen, setMenuOpen] = useState(false);
const [draft, setDraft] = useState("");

// SERVER state — cached, async, shared
const { data: user } = useQuery({ queryKey: ["me"], queryFn: fetchMe });
const { data: posts } = useQuery({ queryKey: ["posts"], queryFn: fetchPosts });
\`\`\`

Rules of thumb:

- **Server data never goes into useState as the source of truth** — read it from the query cache.
- **Client stores (Zustand) hold UI state** — theme, session UI, filters — not copies of API responses.
- **Derived values** (filtered lists, totals) compute from query data at render time — don't store derived server state.
- If you must persist server-ish data client-side (offline), that's a separate problem with its own sync rules.`,
        ),
        question(
          "q-boundary",
          "client-vs-server",
          "Where should 'the current user's profile from /api/me' live?",
          {
            query: "In the server-state cache (useQuery / store slice fed by fetch)",
            usestate: "In useState inside the Profile component",
            redux: "Duplicated into every component that needs it",
          },
          "query",
          "It's server state — shared, cacheable, invalidatable. Local state copies go stale and don't share.",
        ),
        {
          id: "boundary-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Client vs server state in one sketch",
          source: `// Client state: you own it, it's instant
const client = { menuOpen: false, draft: "" };

// Server state: a cache entry with an age — trust it only while fresh
const cache = { data: null, fetchedAt: 0 };
const isFresh = (entry, staleTime) =>
  entry.data !== null && Date.now() - entry.fetchedAt < staleTime;

console.log(isFresh(cache, 30_000)); // false — nothing fetched yet
cache.data = ["post-1"]; cache.fetchedAt = Date.now();
console.log(isFresh(cache, 30_000)); // true — inside staleTime`,
          output: ["false", "true"],
        },
        realCase(
          "boundary-case",
          "The filter that reset on every click",
          "A product list kept 'category' and 'sort' filters in component state while the products came from a query cache. Navigating away and back reset the filters but kept showing cached products — two sources of truth disagreeing.",
          "Users complained filters 'randomly' reset; support couldn't reproduce it.",
          "Filter state (client) and list data (server) lived in different lifecycles with no shared owner.",
          "Moved filters into the URL/search params — client state with a shareable source of truth — and kept only server data in the query cache.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Deciding whether data belongs in client state or a server-state cache",
      "Designing loading/error/empty render states for every fetch",
      "Planning cache keys and invalidation for mutations",
    ],
    avoid: [
      "Copying API responses into useState as the source of truth",
      "Fetching the same resource independently in many components",
      "Assuming fetched data stays fresh without an invalidation/refetch policy",
    ],
  },

  explain: {
    prompt: "What is server state and how is it different from client state?",
    modelAnswer:
      "Server state is data owned by the backend — users, posts, prices, permissions — that your UI holds only as a cached copy. It is asynchronous (loading/error/empty are distinct states), shared across components (many views need the same resource), and can be stale the moment it's fetched. Client state is what the UI owns — form drafts, open menus, theme — always current because you set it. The failure mode is copying server data into useState: no sharing, no cache, manual refetch per mount, and silent staleness (the 'three prices' bug). Server state belongs in a cache layer keyed by resource — React Query or a store slice — with a staleness policy and invalidation after mutations. Rules: never useState API responses as truth, derive views at render time, and keep client stores for UI concerns only.",
  },

  reviewQuestions: [
    reviewQuestion("r-class", "client-vs-server", "Which is server state?", { posts: "Blog posts from /api/posts", menu: "Dropdown open flag", draft: "Form input text" }, "posts", "Server state lives on the backend; the UI holds a copy."),
    reviewQuestion("r-states", "async-loading", "A fetch can be in which states?", { tri: "Loading, error, empty, or data — all distinct", two: "Loading or data only", one: "Just data or null" }, "tri", "Async reads have a lifecycle; collapse them and you can't render correctly."),
    reviewQuestion("r-dedup", "shared", "Same queryKey in 10 components → ?", { one: "One request via cache dedup", ten: "Ten requests", five: "Five requests" }, "one", "Identical keys share one cache entry."),
    reviewQuestion("r-inv", "invalidation", "After a mutation, stale cache is fixed by…", { inv: "Invalidating the query key so subscribers refetch", reload: "Full page reload", state: "Manual useState updates everywhere" }, "inv", "Invalidation re-syncs the shared cache with the server."),
    reviewQuestion("r-stale", "not-yours", "Why can cached server data be wrong?", { remote: "The server may have changed it since you fetched", never: "It can't — cache is truth", bug: "Only if there's a bug" }, "remote", "Your copy has an age; staleness is inherent."),
  ],

  summary: [
    "Server state = backend-owned data your UI caches; client state = UI-owned values",
    "Server reads are async: loading, error, empty, data are distinct render states",
    "Share fetches via a keyed cache — dedup beats per-component fetching",
    "Cache goes stale on writes — invalidate query keys after mutations",
    "Never copy API responses into useState as the source of truth",
  ],

  sources: [
    { label: "TanStack Query — Server State", url: "https://tanstack.com/query/latest/docs/framework/react/overview" },
    { label: "React — Fetching Data", url: "https://react.dev/learn/synchronizing-with-effects" },
    { label: "TkDodo — Practical React Query", url: "https://tkdodo.eu/blog/practical-react-query" },
  ],
};
