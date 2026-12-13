// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track, whatever the ORM. Runnable examples count
// queries against a fake database.
export default {
  topicId: "db-n-plus-one",
  title: "The N+1 query problem",
  mystery: "The page shows 50 posts and makes 51 database queries. Each query is fast. Why is the page slow?",
  minutes: 30,
  lang: "js",
  requires: ["sql-joins"],

  shortAnswer:
    "N+1 is one query for a list, then one more query for every item in it. Each query is quick, but each one is a round trip, and the count grows with the list. ORMs hide it behind a property or a populate call in a loop. The fix is to load the related data for the whole list at once: a JOIN, WHERE id IN (...), include or populate on the list, or a DataLoader.",

  ideas: [
    { id: "pattern", text: "N+1: one query for a list, then one more query per item to load something related" },
    { id: "latency", text: "Each query costs a round trip, so 50 fast queries are still 50 waits" },
    { id: "hidden", text: "ORMs hide it: a property, an await or a populate inside a loop sends a query each time" },
    { id: "batch", text: "Load related data for the whole list at once: a JOIN, WHERE id IN (...), include or populate, or a DataLoader" },
    { id: "measure", text: "Find it by counting queries per request; a count that grows with the data is the sign" },
  ],

  misconceptions: [
    {
      id: "fast-queries-fine",
      belief: "If each query is fast, many of them are fine",
      correction: "Each one waits for the network and the database. 500 queries of 1 ms each, plus 2 ms of round trip each, is 1.5 seconds before the page can answer.",
    },
    {
      id: "orm-batches",
      belief: "The ORM batches related queries for me",
      correction: "Most ORMs load related data lazily, one query at a time, unless you ask for it on the list query (include, populate, joinedload, with).",
    },
    {
      id: "load-everything",
      belief: "The safe fix is to always load every relation",
      correction: "That trades N+1 for loading data no page uses. Load what this page needs, for the whole list at once.",
    },
  ],

  sections: [
    {
      id: "pattern",
      title: "One query, then N more",
      simpler:
        "You ask the library for a list of 50 books. Then, for each book, you walk back to the desk to ask who wrote it. 51 trips. One question, \"who wrote all of these?\", would have done it in two.",
      blocks: [
        {
          id: "pattern-1",
          type: "text",
          body: `A blog page shows 50 posts with their author's name. The natural code:

\`\`\`js
const posts = await db.posts.findMany({ take: 50 });       // 1 query
for (const post of posts) {
  post.author = await db.users.findUnique({ where: { id: post.authorId } }); // 50 queries
}
\`\`\`

That's **1 + N** queries: one for the list, one per post. With 50 posts it's 51; with 500 it's 501.

Each query might take a millisecond in the database. But each one also travels to the database and back, waits its turn and pays for its own overhead. That's the mystery: nothing is slow, there's just **a lot** of it. And it grows with the data, so it shows up in production, not on your laptop.`,
        },
        {
          id: "pattern-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Counting queries, one by one and batched",
          source: `let queries = 0;
const db = {
  posts: () => { queries++; return Array.from({ length: 50 }, (_, i) => ({ id: i, authorId: i % 5 })); },
  author: (id) => { queries++; return { id, name: "author " + id }; },
  authors: (ids) => { queries++; return ids.map((id) => ({ id, name: "author " + id })); },
};

const posts = db.posts();
for (const p of posts) p.author = db.author(p.authorId);
console.log("one by one:", queries, "queries");

queries = 0;
const list = db.posts();
const ids = [...new Set(list.map((p) => p.authorId))];
const byId = new Map(db.authors(ids).map((a) => [a.id, a]));
for (const p of list) p.author = byId.get(p.authorId);
console.log("batched:", queries, "queries for", ids.length, "authors");`,
          output: ["one by one: 51 queries", "batched: 2 queries for 5 authors"],
        },
        { id: "pattern-pic", type: "picture", diagram: "n-plus-one", alt: "One query for the list, then a separate query per item, compared with one query for the list and one for all related items" },
        {
          id: "q-count",
          type: "question",
          ideaId: "pattern",
          kind: "predict",
          prompt: "A page lists 20 orders and, in a loop, loads each order's customer with its own query. How many queries does it make?",
          options: [
            { id: "21", text: "21" },
            { id: "2", text: "2" },
            { id: "20", text: "20" },
          ],
          answerId: "21",
          why: "One for the list, plus one per order: 1 + 20.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "latency",
      title: "Fast queries, slow page",
      simpler:
        "Fetching one glass of water is quick. Fetching 500 glasses one at a time takes all afternoon, even though each trip was quick.",
      blocks: [
        {
          id: "latency-1",
          type: "text",
          body: `The time of a query isn't only the database's work. Each query also pays:

- a **round trip** over the network to the database and back, often 1-5 ms between cloud servers,
- **overhead**: parsing, planning, sending the result, and waiting for a free connection from the pool.

With N+1 you pay that N+1 times, one after another, because each loop step waits for its query. And the requests compete with everyone else's for the same connection pool, so one N+1 page can slow down other pages too.

Two queries that each return more rows are almost always much faster than hundreds that return one row each.`,
        },
        {
          id: "latency-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The cost of round trips",
          source: `const roundTripMs = 2; // network + overhead, per query
const queryMs = 0.5;  // the database's own work
const cost = (count) => count * (roundTripMs + queryMs);

console.log("N+1 with 50 posts:", cost(51), "ms");
console.log("N+1 with 500 posts:", cost(501), "ms");
console.log("batched:", cost(2), "ms");`,
          output: ["N+1 with 50 posts: 127.5 ms", "N+1 with 500 posts: 1252.5 ms", "batched: 5 ms"],
        },
        {
          id: "q-latency",
          type: "question",
          ideaId: "latency",
          kind: "choice",
          prompt: "Each of 300 queries takes 0.3 ms in the database. Why can the page still take a second?",
          options: [
            { id: "trips", text: "Each query also pays a network round trip and overhead, and they run one after another" },
            { id: "fine", text: "It can't: 300 × 0.3 ms is only 90 ms", misconceptionId: "fast-queries-fine" },
            { id: "index", text: "The database has no indexes" },
          ],
          answerId: "trips",
          why: "The database time is small; the waiting around each query is what adds up.",
          difficulty: 2,
        },
        {
          id: "latency-case",
          type: "realCase",
          title: "One export took the whole site down",
          situation: "An admin export loaded 5,000 orders, then each order's customer with Promise.all, \"to make it parallel\".",
          problem: "Every time an admin clicked Export, the rest of the site timed out for half a minute.",
          cause: "5,000 queries hit a connection pool of 10 at once. Normal page requests waited in the same queue behind them.",
          fix: "The export loads customers with one WHERE id IN (...) query per 1,000 orders. It now makes 6 queries, and the site doesn't notice it.",
        },
      ],
    },
    {
      id: "hidden",
      title: "How ORMs hide it",
      simpler:
        "The code looks like you're just reading a property. Behind it, each read walks to the database. The loop doesn't show the trips.",
      blocks: [
        {
          id: "hidden-1",
          type: "text",
          body: `ORMs make related data look like it's already there, so N+1 doesn't look like a loop of queries:

\`\`\`js
// Mongoose: populate inside a loop
for (const post of posts) await post.populate("author");

// Prisma: a query per item, hidden in map
await Promise.all(posts.map((p) => prisma.user.findUnique({ where: { id: p.authorId } })));
\`\`\`

\`\`\`python
# SQLAlchemy / Django: lazy loading on attribute access
for post in posts:
    print(post.author.name)   # each .author is a query
\`\`\`

\`Promise.all\` doesn't fix it: the queries run at the same time instead of one after another, but there are still N of them fighting for the connection pool.

The tell: an \`await\`, a relation property or a \`populate\` **inside a loop over query results**.`,
        },
        {
          id: "q-orm",
          type: "question",
          ideaId: "hidden",
          kind: "find-bug",
          prompt: "How many queries does this Python template code make for 100 posts?",
          code: `posts = session.query(Post).limit(100).all()
for post in posts:
    print(post.title, post.author.name)  # author is a lazy relationship`,
          options: [
            { id: "101", text: "101: one for the posts, one per post.author" },
            { id: "1", text: "1: the ORM loads authors together", misconceptionId: "orm-batches" },
            { id: "2", text: "2" },
          ],
          answerId: "101",
          why: "A lazy relationship loads on first access, one query per post. Ask for it up front with joinedload or selectinload.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "batch",
      title: "Load it for the whole list",
      simpler:
        "Write down every author you need, then ask once: \"tell me about all of these\". Two trips, however long the list is.",
      blocks: [
        {
          id: "batch-1",
          type: "text",
          body: `Load related data for **all items at once**. The tools differ, the idea doesn't:

| Way | Example |
| --- | --- |
| A JOIN | \`SELECT p.*, u.name FROM posts p JOIN users u ON u.id = p.author_id\` |
| One IN query | \`SELECT * FROM users WHERE id IN (1, 2, 3, ...)\`, then match in code |
| Prisma | \`prisma.post.findMany({ include: { author: true } })\` |
| Mongoose | \`Post.find().populate("author")\`, on the query, not in a loop |
| SQLAlchemy | \`select(Post).options(selectinload(Post.author))\` |
| GraphQL | a **DataLoader** collects all ids asked for in one tick and loads them in one query |

Mongoose's \`populate\` and Prisma's \`include\` each make one extra query for the whole list (an IN query), not one per item, as long as you call them on the list query.

Load only what the page shows. Including every relation "just in case" moves the problem from too many queries to too much data.`,
        },
        {
          id: "batch-case",
          type: "realCase",
          title: "The dashboard that made 2,400 queries",
          situation: "A team dashboard listed 200 tasks, each with its assignee, its project and the project's owner, loaded through ORM relations in the template.",
          problem: "The page took 6 seconds. Each query was under 1 ms, so the slow-query log showed nothing.",
          cause: "Each task loaded its assignee, project and owner lazily, several queries per task, for 200 tasks: about 2,400 queries per page view.",
          fix: "The list query asked for the three relations up front (include in Prisma). The page now makes 4 queries and loads in 120 ms. A test fails if the page makes more than 10 queries.",
        },
        {
          id: "q-fix",
          type: "question",
          ideaId: "batch",
          kind: "choice",
          prompt: "Which change fixes N+1 for a list of posts with authors in Mongoose?",
          options: [
            { id: "query", text: "Post.find().populate(\"author\"): populate on the list query" },
            { id: "loop", text: "await post.populate(\"author\") for each post, in a loop" },
            { id: "all", text: "Promise.all over posts, loading each author" },
          ],
          answerId: "query",
          why: "Populate on the query loads all authors in one extra query. The other two still make one query per post.",
          difficulty: 1,
        },
        {
          id: "q-dataloader",
          type: "question",
          ideaId: "batch",
          kind: "choice",
          prompt: "In a GraphQL API, each post's author field is resolved on its own. What does a DataLoader do?",
          options: [
            { id: "collect", text: "Collects all author ids asked for at the same moment and loads them with one query" },
            { id: "cache-forever", text: "Caches every author forever" },
            { id: "parallel", text: "Runs the N queries in parallel" },
          ],
          answerId: "collect",
          why: "It batches the separate requests into one IN query, and caches them for that one request.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "measure",
      title: "Catch it before users do",
      simpler:
        "Count the trips, not the time of each trip. If the count grows when the list grows, you found it.",
      blocks: [
        {
          id: "measure-1",
          type: "text",
          body: `The slow-query log won't show N+1, because no single query is slow. Count **queries per request** instead:

- Turn on query logging in development (Prisma's \`log: ["query"]\`, \`mongoose.set("debug", true)\`, SQLAlchemy's \`echo=True\`) and look at one page load.
- Watch whether the count **grows with the data**. 3 queries for 10 posts and 3 for 100 is fine. 11 and then 101 is N+1.
- Tracing tools (Sentry, OpenTelemetry) show each request's queries as a waterfall; N+1 looks like a long staircase of identical queries.
- A test can assert a maximum number of queries for an important page.`,
        },
        {
          id: "q-find",
          type: "question",
          ideaId: "measure",
          kind: "choice",
          prompt: "A page makes 12 queries with 10 items and 102 with 100 items. What does that suggest?",
          options: [
            { id: "n1", text: "An N+1: one query per item" },
            { id: "fine", text: "Nothing: more items need more queries" },
            { id: "index", text: "A missing index" },
          ],
          answerId: "n1",
          why: "A query count that grows with the number of items is the signature of N+1. A batched page stays at the same count.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "include, populate, joinedload or a JOIN on the list query",
      "WHERE id IN (...) and a Map when loading related data by hand",
      "Counting queries per request in development",
    ],
    avoid: [
      "await, relation properties or populate inside a loop over results",
      "Promise.all over per-item queries as a fix",
      "Loading every relation on every page",
    ],
  },

  explain: {
    prompt: "A page with 50 posts makes 51 queries and is slow, though every query is fast. Explain the N+1 problem, why it's slow and how you'd fix and catch it.",
    modelAnswer:
      "It's the N+1 pattern: one query loads the list, then each item loads its author with its own query. Every query pays a network round trip and overhead, and they run one after another, so many fast queries add up, and the count grows with the list. ORMs hide it because a relation property, an await or populate inside a loop each send a query. The fix is to load the related data for the whole list at once: a JOIN, one WHERE id IN (...) query, include or populate on the list query, or a DataLoader in GraphQL. To catch it, I'd log and count queries per request in development and check that the count doesn't grow with the number of items.",
  },

  reviewQuestions: [
    {
      id: "r-promise-all",
      ideaId: "hidden",
      kind: "choice",
      prompt: "Does wrapping per-item queries in Promise.all fix N+1?",
      options: [
        { id: "no", text: "No: there are still N queries competing for the connection pool" },
        { id: "yes", text: "Yes: they run in parallel, so it's as good as one" },
        { id: "worse", text: "It makes it a single query" },
      ],
      answerId: "no",
      why: "Running them at once can shorten the wait, but the database still does N queries, and the pool can run dry.",
      difficulty: 2,
    },
    {
      id: "r-in",
      ideaId: "batch",
      kind: "choice",
      prompt: "You have 50 posts with 12 different authors. How many queries does the IN approach need?",
      options: [
        { id: "2", text: "2: the posts, then all 12 authors with WHERE id IN (...)" },
        { id: "13", text: "13" },
        { id: "51", text: "51" },
      ],
      answerId: "2",
      why: "Collect the distinct ids, load them in one query, and match them in code.",
      difficulty: 1,
    },
    {
      id: "r-slowlog",
      ideaId: "measure",
      kind: "choice",
      prompt: "Why doesn't the slow-query log show an N+1 problem?",
      options: [
        { id: "fast", text: "Each query is fast; the problem is how many there are" },
        { id: "off", text: "Because the log is usually off" },
        { id: "orm", text: "ORM queries aren't logged" },
      ],
      answerId: "fast",
      why: "Count queries per request; that's where N+1 shows.",
      difficulty: 1,
    },
  ],

  summary: [
    "N+1: one query for a list, then one per item",
    "Fast queries still add up: each pays a round trip",
    "ORMs hide it in loops, properties and populate calls",
    "Load related data for the whole list at once",
    "Count queries per request; a count that grows with the data is the sign",
  ],

  sources: [
    { label: "Prisma: Query optimization and the n+1 problem", url: "https://www.prisma.io/docs/orm/prisma-client/queries/query-optimization-performance" },
    { label: "Mongoose: Populate", url: "https://mongoosejs.com/docs/populate.html" },
    { label: "SQLAlchemy: Relationship loading techniques", url: "https://docs.sqlalchemy.org/en/20/orm/queryguide/relationships.html" },
    { label: "GraphQL DataLoader", url: "https://github.com/graphql/dataloader" },
  ],
};
