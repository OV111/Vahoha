// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track; it covers SQL and MongoDB, since both use
// B-tree indexes the same way. Runnable examples model the idea in JS.
export default {
  topicId: "db-indexes",
  title: "Indexes",
  mystery: "The same query took 2 ms in development and 9 seconds in production. Nothing in the code changed. What differed?",
  minutes: 35,
  lang: "js",
  requires: ["db-schema-design"],

  shortAnswer:
    "Without an index, the database reads every row to find the ones you asked for, so the cost grows with the table. An index keeps a column's values sorted, so equality, ranges and sorting take a few steps instead. Composite indexes work from the left. Every index slows down writes, so add the ones your real queries need, and check with EXPLAIN.",

  ideas: [
    { id: "scan", text: "Without an index, the database reads every row to find matches, so the cost grows with the table" },
    { id: "btree", text: "A B-tree index keeps values sorted, so equality, ranges and ORDER BY find rows in a few steps" },
    { id: "composite-order", text: "A composite index works from the left: (user_id, created_at) helps WHERE user_id = ?, not created_at alone" },
    { id: "write-cost", text: "Every index makes writes slower and takes space, so add the ones your queries need" },
    { id: "explain", text: "EXPLAIN shows the plan: a full scan of a big table in a frequent query is the thing to fix" },
  ],

  misconceptions: [
    {
      id: "index-everything",
      belief: "Indexing every column makes everything fast",
      correction: "Each index must be updated on every insert, update and delete, and it takes memory. Unused indexes only make writes slower.",
    },
    {
      id: "dev-is-prod",
      belief: "If a query is fast in development, it will be fast in production",
      correction: "A full scan of 100 rows is instant. The same scan over 10 million rows isn't. Test with realistic amounts of data, or read the plan.",
    },
    {
      id: "any-column-order",
      belief: "A composite index helps a query on any of its columns",
      correction: "It's sorted by the first column, then by the second inside each value of the first. A query on the second column alone can't use that order.",
    },
  ],

  sections: [
    {
      id: "scan",
      title: "Reading every row",
      simpler:
        "Finding a word in a book without an index means reading every page. A thin book is quick; an encyclopedia takes all day. The index at the back sends you to the right page.",
      blocks: [
        {
          id: "scan-1",
          type: "text",
          body: `When you ask \`SELECT * FROM users WHERE email = 'ada@example.com'\` and there is no index on \`email\`, the database has one option: read **every row** and check it. That's a **sequential scan** (in MongoDB, a \`COLLSCAN\`).

Its cost grows with the table. In development you have 200 users, so it's instant. In production you have 10 million, and the same query reads 10 million rows, every time someone logs in.

That's the mystery. The code is the same; the **amount of data** isn't. And it gets worse quietly, week by week, as the table grows.`,
        },
        {
          id: "scan-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Counting the steps: a scan, and a search in sorted values like an index",
          source: `const rows = Array.from({ length: 100000 }, (_, i) => ({ id: i }));

let steps = 0;
rows.find((r) => { steps++; return r.id === 99999; });
console.log("scan:", steps);

// an index keeps the values sorted, so each step can halve the search
const ids = rows.map((r) => r.id);
let lo = 0, hi = ids.length - 1, looks = 0;
while (lo <= hi) {
  const mid = (lo + hi) >> 1;
  looks++;
  if (ids[mid] === 99999) break;
  if (ids[mid] < 99999) lo = mid + 1; else hi = mid - 1;
}
console.log("sorted:", looks);`,
          output: ["scan: 100000", "sorted: 17"],
        },
        {
          id: "scan-case",
          type: "realCase",
          title: "Login got slower every week",
          situation: "A login query looked up users by email. In development it took 2 ms, and nobody thought about indexes.",
          problem: "A year after launch, with 3 million users, login took 4 seconds, and the database CPU was at 100% every morning.",
          cause: "There was no index on email, so every login read the whole users table. The cost had grown with every signup.",
          fix: "A unique index on email: login lookups dropped to under a millisecond. The team now runs EXPLAIN on new queries against a copy of production-sized data.",
        },
        {
          id: "q-grow",
          type: "question",
          ideaId: "scan",
          kind: "choice",
          prompt: "A query without a usable index takes 5 ms on a table of 100,000 rows. Roughly how long on 10 million rows?",
          options: [
            { id: "same", text: "About 5 ms: queries don't depend on table size", misconceptionId: "dev-is-prod" },
            { id: "x100", text: "About 100 times longer, because it reads every row" },
            { id: "half", text: "Faster, thanks to caching" },
          ],
          answerId: "x100",
          why: "A scan reads every row, so its cost grows with the row count: 100 times the rows, roughly 100 times the work.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "btree",
      title: "How an index finds rows",
      simpler:
        "A phone book is sorted by name. You open it in the middle, see you're too far, go back half, and after a few jumps you're there. That's what a B-tree does.",
      blocks: [
        {
          id: "btree-1",
          type: "text",
          body: `The usual index is a **B-tree**: the column's values, **kept sorted**, in a shallow tree. Each value points to its row. Finding one value among millions takes a handful of steps, because each step skips most of what's left.

Because the values are sorted, a B-tree helps with:

- **Equality**: \`WHERE email = ?\`
- **Ranges**: \`WHERE created_at >= '2026-12-01'\`, \`BETWEEN\`, \`<\`, \`>\`
- **Sorting**: \`ORDER BY created_at\` can read the index in order instead of sorting everything
- **Prefixes**: \`LIKE 'ada%'\`

It can't help with \`LIKE '%ada'\` (the start is unknown), and it can't help when you wrap the column in a function: \`WHERE lower(email) = ?\` needs an index on \`lower(email)\` itself.

\`\`\`sql
CREATE INDEX orders_created_at_idx ON orders (created_at);
-- MongoDB: db.orders.createIndex({ createdAt: 1 })
\`\`\``,
        },
        { id: "btree-pic", type: "picture", diagram: "btree-index", alt: "A sorted index: a few jumps from the root reach the right value, which points to its row in the table" },
        {
          id: "q-range",
          type: "question",
          ideaId: "btree",
          kind: "choice",
          prompt: "There's a B-tree index on products.name. Which query can NOT use it to find rows?",
          options: [
            { id: "suffix", text: "WHERE name LIKE '%phone'" },
            { id: "prefix", text: "WHERE name LIKE 'phone%'" },
            { id: "eq", text: "WHERE name = 'phone case'" },
          ],
          answerId: "suffix",
          why: "The index is sorted from the first letter. Without a known start, there is no place in the sorted list to jump to.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "composite",
      title: "Composite indexes work from the left",
      simpler:
        "A phone book sorted by last name, then first name, is great for \"Smith, John\" and for \"all the Smiths\". It's useless for \"everyone called John\".",
      blocks: [
        {
          id: "composite-1",
          type: "text",
          body: `An index can cover several columns: \`(user_id, created_at)\`. It's sorted by \`user_id\` first, and by \`created_at\` **inside** each user.

So it helps:
- \`WHERE user_id = 7\`
- \`WHERE user_id = 7 AND created_at >= '2026-12-01'\`
- \`WHERE user_id = 7 ORDER BY created_at DESC\` (a user's latest orders, already in order)

It does **not** help \`WHERE created_at >= '2026-12-01'\` alone, because dates are only sorted within each user, not overall.

How to pick the order: columns you compare with \`=\` first, then the one you use for a range or for sorting. Build indexes for the queries you actually run, like "a user's latest orders", which is one of the most common queries in any app.`,
        },
        {
          id: "composite-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "What an index on (userId, createdAt) looks like inside",
          source: `const index = [
  [1, "2026-01-03"], [1, "2026-02-10"],
  [2, "2026-01-05"], [2, "2026-03-01"],
  [3, "2026-02-20"],
];
const sortedByUser = index.every((row, i) => i === 0 || index[i - 1][0] <= row[0]);
const dates = index.map((row) => row[1]);
const sortedByDate = dates.every((d, i) => i === 0 || dates[i - 1] <= d);

console.log("sorted by userId:", sortedByUser);
console.log("sorted by createdAt:", sortedByDate);
console.log("user 2, in date order:", index.filter((r) => r[0] === 2).map((r) => r[1]).join(" "));`,
          output: ["sorted by userId: true", "sorted by createdAt: false", "user 2, in date order: 2026-01-05 2026-03-01"],
        },
        {
          id: "q-composite",
          type: "question",
          ideaId: "composite-order",
          kind: "choice",
          prompt: "There's an index on orders (user_id, created_at). Which query can use it best?",
          options: [
            { id: "user-date", text: "WHERE user_id = 7 ORDER BY created_at DESC LIMIT 10" },
            { id: "date", text: "WHERE created_at > '2026-12-01'", misconceptionId: "any-column-order" },
            { id: "status", text: "WHERE status = 'paid'" },
          ],
          answerId: "user-date",
          why: "It starts with user_id, and inside each user the dates are already sorted, so the latest 10 are read straight from the index.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "cost",
      title: "Indexes aren't free",
      simpler:
        "Every index is another list you must keep in order. Each new book in the library means updating every catalogue. More catalogues, slower shelving.",
      blocks: [
        {
          id: "cost-1",
          type: "text",
          body: `Every index has to be updated on **every insert, update and delete** that touches its columns. It also takes disk and memory, and the database wants hot indexes in memory.

So don't index every column "to be safe". Index:

- Columns you **search** by often (\`WHERE email = ?\`).
- Foreign keys you **join** on (\`orders.user_id\`).
- Columns you **sort** by in frequent queries, usually as part of a composite index.

And remove indexes no query uses. PostgreSQL shows how often each index is used in \`pg_stat_user_indexes\`; MongoDB has \`$indexStats\`.

A table that gets far more writes than reads, like a log of events, should have very few indexes.`,
        },
        {
          id: "q-write",
          type: "question",
          ideaId: "write-cost",
          kind: "choice",
          prompt: "A table of tracking events gets 5,000 inserts a second and is read once a day for a report. Someone adds 8 indexes. What happens?",
          options: [
            { id: "slow-writes", text: "Every insert updates 8 indexes, so writes get much slower for a once-a-day read" },
            { id: "faster", text: "Everything gets faster", misconceptionId: "index-everything" },
            { id: "nothing", text: "Nothing: indexes only affect reads" },
          ],
          answerId: "slow-writes",
          why: "Indexes speed up reads by doing work on every write. For a write-heavy table, that trade is usually bad.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "explain",
      title: "Read the plan",
      simpler:
        "Before a trip, you can ask the map app which roads it will take. EXPLAIN is that question for a query: it tells you the route before you complain about the traffic.",
      blocks: [
        {
          id: "explain-1",
          type: "text",
          body: `Don't guess whether a query uses an index. Ask:

\`\`\`sql
EXPLAIN ANALYZE
SELECT * FROM orders WHERE user_id = 7 ORDER BY created_at DESC LIMIT 10;
\`\`\`

Look for:

- **Seq Scan** on a big table: it reads every row. Fine for tiny tables; a problem for big ones in frequent queries.
- **Index Scan** or **Index Only Scan**: the index is used.
- **rows**: the estimate versus the actual count. Large differences mean the planner is guessing badly.
- **actual time**: where the time really goes.

In MongoDB, \`db.orders.find({...}).explain("executionStats")\` shows \`COLLSCAN\` (every document) or \`IXSCAN\` (an index), and \`totalDocsExamined\` versus \`nReturned\`. Examining 2 million documents to return 10 is the red flag.

Run EXPLAIN on data of realistic size. On a tiny table, the planner may choose a scan because it really is faster there.`,
        },
        {
          id: "explain-case",
          type: "realCase",
          title: "The index that was never used",
          situation: "Search was slow, so a developer added an index on users.email. Searches still took seconds.",
          problem: "The new index made writes slower, and searches stayed exactly as slow.",
          cause: "The query was WHERE lower(email) = lower(?). EXPLAIN showed a Seq Scan: an index on email can't find values of lower(email).",
          fix: "An index on lower(email) itself, checked with EXPLAIN, which now showed an Index Scan. The unused index was dropped.",
        },
        {
          id: "q-explain",
          type: "question",
          ideaId: "explain",
          kind: "choice",
          prompt: "EXPLAIN ANALYZE shows `Seq Scan on orders (rows=4000000)` for a query that runs on every page load. What does it tell you?",
          options: [
            { id: "scan", text: "It reads all 4 million rows each time; an index for this condition is likely missing or unusable" },
            { id: "fine", text: "Everything is fine: sequential reads are fast" },
            { id: "cache", text: "The query was served from cache" },
          ],
          answerId: "scan",
          why: "A full scan of a big table in a frequent query is the classic sign of a missing index.",
          difficulty: 1,
        },
        {
          id: "q-dev",
          type: "question",
          ideaId: "scan",
          kind: "choice",
          prompt: "How do you catch a missing index before production does?",
          options: [
            { id: "real-size", text: "Run EXPLAIN on new queries against data of realistic size" },
            { id: "dev", text: "Time the query in development", misconceptionId: "dev-is-prod" },
            { id: "all", text: "Index every column" },
          ],
          answerId: "real-size",
          why: "With 200 rows, every plan is fast. The plan and the timing only mean something on realistic data.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Indexes on columns you search, join or sort by in frequent queries",
      "Composite indexes ordered: equality columns first, then the range or sort column",
      "EXPLAIN on realistic data before and after adding an index",
    ],
    avoid: [
      "An index on every column",
      "Wrapping an indexed column in a function in WHERE",
      "Trusting timings from a tiny development database",
    ],
  },

  explain: {
    prompt: "A query is fast in development and takes 9 seconds in production. Explain what is probably happening, how indexes help, and how you would confirm and fix it.",
    modelAnswer:
      "Without a usable index the database scans every row, so the query's cost grows with the table: instant on development data, seconds on millions of rows. A B-tree index keeps values sorted, so equality, ranges and ORDER BY find rows in a few steps. I'd run EXPLAIN ANALYZE on realistic data; a Seq Scan (or COLLSCAN in MongoDB) on a big table in a frequent query confirms it. Then I'd add an index that fits the query: equality columns first and the range or sort column last, since composite indexes work from the left, and on the expression itself if the query uses a function like lower(email). Indexes cost writes and space, so I'd only add what queries need and drop unused ones.",
  },

  reviewQuestions: [
    {
      id: "r-order-by",
      ideaId: "btree",
      kind: "choice",
      prompt: "Why can an index make `ORDER BY created_at LIMIT 20` fast?",
      options: [
        { id: "sorted", text: "The index is already sorted, so the database reads the first 20 entries in order" },
        { id: "cache", text: "Indexes cache query results" },
        { id: "no", text: "It can't: sorting always reads every row" },
      ],
      answerId: "sorted",
      why: "A B-tree keeps values in order, so sorting becomes reading the index from one end.",
      difficulty: 2,
    },
    {
      id: "r-composite",
      ideaId: "composite-order",
      kind: "choice",
      prompt: "Queries filter by status = ? and sort by created_at. Which composite index fits best?",
      options: [
        { id: "status-date", text: "(status, created_at)" },
        { id: "date-status", text: "(created_at, status)", misconceptionId: "any-column-order" },
        { id: "two", text: "Two separate indexes are always just as good" },
      ],
      answerId: "status-date",
      why: "Equality first: inside each status, rows are already sorted by date.",
      difficulty: 3,
    },
    {
      id: "r-cost",
      ideaId: "write-cost",
      kind: "choice",
      prompt: "What does an extra index cost?",
      options: [
        { id: "writes", text: "Slower inserts, updates and deletes, plus disk and memory" },
        { id: "reads", text: "Slower reads" },
        { id: "nothing", text: "Nothing, once it's built", misconceptionId: "index-everything" },
      ],
      answerId: "writes",
      why: "Every write must also update every index on the changed columns.",
      difficulty: 1,
    },
  ],

  summary: [
    "Without an index, the database reads every row; the cost grows with the table",
    "A B-tree keeps values sorted: equality, ranges, sorting and prefixes get fast",
    "Composite indexes work from the left: equality columns first",
    "Every index slows writes, so index for real queries only",
    "EXPLAIN on realistic data shows whether an index is used",
  ],

  sources: [
    { label: "PostgreSQL: Indexes", url: "https://www.postgresql.org/docs/current/indexes.html" },
    { label: "PostgreSQL: Using EXPLAIN", url: "https://www.postgresql.org/docs/current/using-explain.html" },
    { label: "MongoDB: Indexes", url: "https://www.mongodb.com/docs/manual/indexes/" },
    { label: "Use The Index, Luke", url: "https://use-the-index-luke.com/" },
  ],
};
