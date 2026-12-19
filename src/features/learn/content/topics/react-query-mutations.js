// Same shape as react-query-cache.js (learn_topics). Writes, mutations and
// optimistic updates in React Query.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "react-query-mutations",
  title: "useMutation and optimistic updates",
  mystery: "A 'like' button took 900ms to respond because it waited for the server round-trip before changing — users clicked it five times and ended up with five likes, because each click fired a new mutation.",
  minutes: 30,
  lang: "jsx",
  requires: ["react-query-cache", "server-state"],

  shortAnswer:
    "useMutation wraps a write (POST/PUT/DELETE): it tracks isPending, isError and the response, and its callbacks (onSuccess/onError/onSettled) are where cache updates belong. invalidateQueries refetches affected reads; setQueryData writes the response directly. Optimistic updates apply the change to the cache BEFORE the request via onMutate + a rollback snapshot, so the UI feels instant — at the cost of complexity when the server disagrees.",

  ideas: [
    { id: "mutation-shape", text: "useMutation({ mutationFn }) returns mutate()/mutateAsync plus isPending/isError/data — writes are as stateful as reads" },
    { id: "callbacks", text: "onSuccess/onError/onSettled run after the write settles — the right place to invalidate or setQueryData" },
    { id: "invalidate-vs-set", text: "invalidate refetches (safe, costs a request); setQueryData trusts the response (instant, must match server shape)" },
    { id: "optimistic", text: "Optimistic update = write to cache in onMutate, fire request, roll back on error — instant UI, needs a snapshot" },
    { id: "rollback", text: "Every optimistic update needs a cancel + snapshot in onMutate so onError can restore the previous cache state" },
    { id: "double-submit", text: "Disable the trigger while isPending — without it, impatient clicks fire duplicate mutations" },
  ],

  misconceptions: [
    {
      id: "mutation-usestate",
      belief: "A POST is just an async function — call it in onClick and update state yourself",
      correction: "That skips pending/error states, duplicate-submit protection, and the cache-sync story. useMutation gives you all three plus the invalidation hooks.",
    },
    {
      id: "optimistic-always",
      belief: "Optimistic updates are always better UX",
      correction: "They lie until the server answers. For payments, deletes that might fail, or anything irreversible, wait for confirmation — optimism is for low-stakes, high-frequency actions like likes.",
    },
    {
      id: "setdata-shape",
      belief: "setQueryData can store whatever the mutation returns",
      correction: "The cached entry must match the shape the queryFn returns — readers destructure it. Storing a different shape breaks every consumer of that key.",
    },
    {
      id: "invalidate-everything",
      belief: "onSuccess: invalidateQueries() with no args is the safe default",
      correction: "It refetches every active query — a sledgehammer that melts the API on busy pages. Target the keys your write actually affects.",
    },
  ],

  sections: [
    {
      id: "basics",
      title: "useMutation basics",
      simpler:
        "A query is borrowing a book; a mutation is checking one out — it changes the world, so it needs a receipt (pending state), a return policy (error handling), and a note to reshelve related books (invalidation).",
      blocks: [
        text(
          "basics-1",
          `Reads use \`useQuery\`; writes use \`useMutation\`:

\`\`\`jsx
const queryClient = useQueryClient();

const createPost = useMutation({
  mutationFn: (data) => api.post("/posts", data),
  onSuccess: (saved) => {
    queryClient.invalidateQueries({ queryKey: ["posts"] });
  },
});

<button
  disabled={createPost.isPending}
  onClick={() => createPost.mutate({ title: "Hello" })}
>
  {createPost.isPending ? "Saving…" : "Publish"}
</button>
\`\`\`

What you get for free:

- \`isPending\` — disable the button; prevents the five-clicks-five-likes bug
- \`isError\` / \`error\` — render the failure inline
- \`data\` — the server's response
- \`mutate\` (fire and forget) vs \`mutateAsync\` (awaitable, throws)

Callbacks: \`onSuccess(data, vars, ctx)\`, \`onError(err, vars, ctx)\`, \`onSettled\` — all receive the mutation variables and whatever \`onMutate\` returned as \`ctx\`.`,
        ),
        question(
          "q-pending",
          "double-submit",
          "Why disable the button while isPending?",
          {
            dup: "Impatient clicks fire duplicate mutations — the server sees N writes",
            style: "It makes the button look nicer",
            speed: "It speeds up the request",
          },
          "dup",
          "Nothing stops a second click by default — each fires its own mutation. isPending is your guard.",
        ),
        question(
          "q-async",
          "mutation-shape",
          "mutate() vs mutateAsync()?",
          {
            fire: "mutate is fire-and-forget via callbacks; mutateAsync returns a promise you can await/try-catch",
            same: "They're identical",
            slow: "mutateAsync is slower",
          },
          "fire",
          "Use mutate + callbacks for UI-driven writes; mutateAsync when surrounding code needs the result or error.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "cache-sync",
      title: "Syncing the cache after a write",
      simpler:
        "After a write, either re-ask the server (invalidate) or trust the response you already have (setQueryData). Both beat doing nothing — which is how ghost data is born.",
      blocks: [
        text(
          "cache-sync-1",
          `Two ways to make reads reflect a write:

\`\`\`jsx
// OPTION A — invalidate: mark stale, refetch from server
onSuccess: () =>
  queryClient.invalidateQueries({ queryKey: ["posts"] }),

// OPTION B — setQueryData: write the response straight in
onSuccess: (saved) =>
  queryClient.setQueryData(["posts"], (old = []) => [...old, saved]),
\`\`\`

Choose by trust:

- **Invalidate** when the server transforms your input (defaults, slugs, permissions) or other queries are affected — costs one refetch per active observer.
- **setQueryData** when the response IS the new truth and you want zero latency — but the shape must match what queryFn returns.

A common combo: \`setQueryData\` for the instant update, \`invalidateQueries\` for the affected lists — optimistic feel without waiting, correctness without a refetch of everything.`,
        ),
        {
          id: "cache-sync-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The two sync strategies",
          source: `const cache = { posts: ["a", "b"] };

// setQueryData: surgical, instant, trusts your shape
cache.posts = [...cache.posts, "c"];
console.log(cache.posts);

// invalidate: mark for refetch — server decides the new truth
const stale = new Set(["posts"]);
console.log([...stale]); // observers of 'posts' will refetch`,
          output: [
            '[ "a", "b", "c" ]',
            '[ "posts" ]',
          ],
        },
        question(
          "q-inv-vs-set",
          "invalidate-vs-set",
          "The server adds a 'slug' field your client didn't send. Best cache update?",
          {
            inv: "invalidateQueries — let the server produce the canonical shape",
            set: "setQueryData with your request body",
            both: "Both are equally safe",
          },
          "inv",
          "If the server transforms data, trusting your request shape writes a wrong-shaped entry into the cache.",
          { difficulty: 3 },
        ),
        realCase(
          "cache-sync-case",
          "The deleted comment that came back",
          "A delete mutation called the API successfully but only removed the comment from local component state. The ['comments'] query cache still held it — navigating away and back resurrected the 'deleted' comment.",
          "Users reported deleted comments reappearing.",
          "The write never invalidated the query cache — the server was right, the cache was lying.",
          "Added invalidateQueries({ queryKey: ['comments', postId] }) in onSuccess; ghosts stopped.",
        ),
      ],
    },
    {
      id: "optimistic",
      title: "Optimistic updates and rollback",
      simpler:
        "Optimistic UI writes the answer on the chalkboard before the teacher grades it — if the grade comes back wrong, you erase and rewrite. The snapshot is your 'before' photo.",
      blocks: [
        text(
          "optimistic-1",
          `For instant-feeling writes, update the cache in \`onMutate\` — BEFORE the request resolves:

\`\`\`jsx
const like = useMutation({
  mutationFn: (id) => api.post(\`/posts/\${id}/like\`),
  onMutate: async (id) => {
    await queryClient.cancelQueries({ queryKey: ["post", id] });
    const previous = queryClient.getQueryData(["post", id]);
    queryClient.setQueryData(["post", id], (old) => ({
      ...old, likes: old.likes + 1,
    }));
    return { previous };              // snapshot for rollback
  },
  onError: (err, id, ctx) => {
    queryClient.setQueryData(["post", id], ctx.previous); // roll back
  },
  onSettled: (data, err, id) => {
    queryClient.invalidateQueries({ queryKey: ["post", id] }); // resync truth
  },
});
\`\`\`

The three-step contract: **cancel in-flight reads → snapshot → setQueryData optimistically → rollback on error → invalidate on settle.** Skip the snapshot and a failed like leaves a phantom count forever.`,
        ),
        question(
          "q-snapshot",
          "rollback",
          "What does onMutate return and why?",
          {
            ctx: "A context object (the snapshot) passed to onError/onSettled for rollback",
            data: "The mutation's response data",
            nothing: "Nothing — it's optional decoration",
          },
          "ctx",
          "Whatever onMutate returns becomes ctx in later callbacks — that's where the 'before' cache state lives for rollback.",
          { difficulty: 3 },
        ),
        question(
          "q-cancel",
          "optimistic",
          "Why cancelQueries before the optimistic setQueryData?",
          {
            race: "An in-flight refetch could resolve AFTER your optimistic write and overwrite it with stale data",
            speed: "It speeds up the mutation",
            cleanup: "It cleans up old queries",
          },
          "race",
          "Without cancelling, a pending GET resolving late clobbers your optimistic update — classic race.",
          { difficulty: 3 },
        ),
        realCase(
          "optimistic-case",
          "The like count that drifted",
          "A team shipped optimistic likes but no rollback: failed requests (rate limit, flaky network) left inflated counts that only a refresh fixed.",
          "Like counts crept upward with no matching server-side likes.",
          "onMutate updated the cache but onError had nothing to restore — no snapshot was kept.",
          "Added the previous-data snapshot and rollback; drift stopped because failures now revert visibly.",
        ),
      ],
    },
    {
      id: "when",
      title: "When NOT to be optimistic",
      simpler:
        "Optimism is for reversible, low-stakes clicks — likes, toggles, reordering. It's wrong for payments, deletes, and anything where 'it looked done but wasn't' causes real harm.",
      blocks: [
        text(
          "when-1",
          `Decision guide:

| Write | Optimistic? | Why |
| --- | --- | --- |
| Like / favorite | Yes | Reversible, high-frequency, low stakes |
| Toggle a setting | Yes | Instantly revertible |
| Reorder a list (drag) | Yes | Feels broken if it lags |
| Create a post | Maybe | Only if you can show a pending placeholder |
| Delete a file/account | No | 'Deleted' that isn't is terrifying |
| Payment / transfer | Never | Irreversible — wait for the server |

Even when optimistic, keep the pending affordance subtle (the count updates, a small spinner on the button) and ALWAYS roll back on error — silence is the bug, not the latency.`,
        ),
        question(
          "q-when",
          "optimistic",
          "Which write should NOT be optimistic?",
          {
            pay: "Charging a credit card",
            like: "Liking a post",
            toggle: "Toggling a theme",
          },
          "pay",
          "Irreversible, high-stakes writes must wait for server confirmation — showing 'paid' before it is a lie with consequences.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "useMutation for every POST/PUT/DELETE with isPending guards",
      "invalidateQueries for affected lists; setQueryData for authoritative responses",
      "Optimistic updates for likes/toggles/reorders with snapshot + rollback",
    ],
    avoid: [
      "Hand-rolled fetch + setState for writes",
      "Optimistic updates without onError rollback",
      "invalidateQueries() with no key — refetches the world",
      "Optimism on payments, deletes, or irreversible actions",
    ],
  },

  explain: {
    prompt: "How do mutations and optimistic updates work in React Query?",
    modelAnswer:
      "useMutation wraps a write function and exposes isPending/isError/data plus lifecycle callbacks — the write-side counterpart to useQuery. After a write settles, sync the cache in onSuccess: invalidateQueries marks matching query keys stale so observers refetch (safe when the server transforms data), while setQueryData writes the response directly (instant, but the shape must match what readers expect). For instant-feeling UI, optimistic updates apply the change in onMutate before the request resolves — the required contract is cancelQueries to stop in-flight reads from overwriting you, snapshot the previous cache entry and return it as context, setQueryData optimistically, roll back with the snapshot in onError, and invalidate in onSettled to resync with server truth. Optimism fits reversible low-stakes actions (likes, toggles, reordering) — never payments, deletes, or anything irreversible — and the button should still be disabled while isPending to prevent duplicate submissions.",
  },

  reviewQuestions: [
    reviewQuestion("r-pending", "double-submit", "Why disable the trigger during isPending?", { dup: "Prevent duplicate mutations from repeated clicks", style: "It's required by React", speed: "It makes requests faster" }, "dup", "Each click fires a mutation unless you guard it."),
    reviewQuestion("r-inv", "invalidate-vs-set", "Server transforms your input — best cache sync?", { inv: "invalidateQueries", set: "setQueryData with request body", none: "Do nothing" }, "inv", "Let the server produce the canonical cached shape."),
    reviewQuestion("r-rollback", "rollback", "What enables optimistic rollback?", { ctx: "The snapshot returned from onMutate as ctx", data: "The mutation response", cache: "The queryKey" }, "ctx", "onMutate returns context passed to onError/onSettled."),
    reviewQuestion("r-cancel", "optimistic", "Why cancelQueries in onMutate?", { race: "Stops in-flight reads overwriting the optimistic write", clean: "Frees memory", speed: "Speeds the mutation" }, "race", "A late-resolving GET would clobber your optimistic update."),
    reviewQuestion("r-when", "optimistic", "Never optimistic for…", { pay: "Payments/deletes — irreversible", like: "Likes", toggle: "Theme toggles" }, "pay", "Wait for server truth on high-stakes writes."),
  ],

  summary: [
    "useMutation wraps writes: isPending guard, isError, mutate/mutateAsync",
    "Sync cache in onSuccess — invalidateQueries to refetch, setQueryData for authoritative responses",
    "Optimistic = cancel + snapshot + setQueryData in onMutate, rollback in onError, invalidate in onSettled",
    "Optimism only for reversible low-stakes actions; never payments or deletes",
    "Disable triggers while pending — duplicate clicks = duplicate writes",
  ],

  sources: [
    { label: "TanStack Query — Mutations", url: "https://tanstack.com/query/latest/docs/framework/react/guides/mutations" },
    { label: "TanStack Query — Optimistic Updates", url: "https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates" },
    { label: "TkDodo — Mastering Mutations", url: "https://tkdodo.eu/blog/mastering-mutations-in-react-query" },
  ],
};
