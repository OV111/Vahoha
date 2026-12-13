// Lab for the db-engineer-8 lesson "The N+1 Query Problem" (topic db-n-plus-one).
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.
// The runner has no database, so each test file builds a small in-memory one
// that counts queries and rows read, the two numbers this lesson is about.

const BLOG_DB = `// A tiny in-memory database that counts every query and every row it reads.
function makeDb({ users, posts }) {
  const stats = { queries: 0, rows: 0 };
  const tick = () => Promise.resolve();
  const read = (rows) => {
    stats.queries += 1;
    stats.rows += rows.length;
    return rows.map((row) => ({ ...row }));
  };
  return {
    stats,
    async findPosts() {
      await tick();
      return read(posts);
    },
    async findUser(id) {
      await tick();
      return read(users.filter((u) => u.id === id))[0] ?? null;
    },
    async findUsersByIds(ids) {
      await tick();
      return read(users.filter((u) => ids.includes(u.id)));
    },
    async findAllUsers() {
      await tick();
      return read(users);
    },
  };
}

const makeUsers = (n) => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: "user" + (i + 1) }));
// 50 posts written by 5 authors.
const makePosts = () => Array.from({ length: 50 }, (_, i) => ({ id: i + 1, title: "post " + (i + 1), authorId: (i % 5) + 1 }));
`;

const BATCH_FEED = `async function loadFeed(db) {
  const posts = await db.findPosts();
  // One query for exactly the authors on this page.
  const ids = [...new Set(posts.map((post) => post.authorId))];
  const users = await db.findUsersByIds(ids);
  const byId = new Map(users.map((user) => [user.id, user]));
  return posts.map((post) => ({ title: post.title, author: byId.get(post.authorId).name }));
}

module.exports = loadFeed;
`;

export default {
  minutes: 20,
  status: "draft",
  tasks: [
    {
      id: "n-plus-one-fix-feed",
      type: "fix",
      title: "The feed that makes 51 queries",
      prompt:
        "`loadFeed(db)` returns every post with its author's name. Each query is fast, but the page is slow, and the database graph shows **51 queries** per page view. Find out where they come from, then fix it so the feed takes at most 2 queries however many posts there are.\n\nThe database has `findPosts()`, `findUser(id)` and `findUsersByIds(ids)`.",
      goals: ["Every post shows its author", "At most 2 queries per feed", "Name the bug in one line"],
      file: "feed.js",
      starter: `async function loadFeed(db) {
  const posts = await db.findPosts();
  const feed = [];
  for (const post of posts) {
    const author = await db.findUser(post.authorId);
    feed.push({ title: post.title, author: author.name });
  }
  return feed;
}

module.exports = loadFeed;
`,
      tests: `const loadFeed = require("./feed");
${BLOG_DB}
test("every post shows its author", async () => {
  const feed = await loadFeed(makeDb({ users: makeUsers(10), posts: makePosts() }));
  expect([feed.length, feed[0], feed[6]]).toEqual([50, { title: "post 1", author: "user1" }, { title: "post 7", author: "user2" }]);
});

test("at most 2 queries, however many posts", async () => {
  const db = makeDb({ users: makeUsers(10), posts: makePosts() });
  await loadFeed(db);
  expect(db.stats.queries).toBeLessThan(3);
});
`,
      solution: BATCH_FEED,
      cause:
        "One query loads the posts (the 1), then the loop runs one more query per post for its author (the N). 50 posts means 51 round trips, each fast, together slow. Collect the author ids and load them all in one `findUsersByIds` query.",
      hints: [
        "Count the queries: one before the loop, and how many inside it?",
        "The loop asks the database once per post. The author ids are all known right after `findPosts()`.",
        "Collect the unique `authorId`s, call `db.findUsersByIds(ids)` once, build a Map by id, then build the feed from it.",
      ],
    },
    {
      id: "n-plus-one-write-loader",
      type: "write",
      title: "Build a batching user loader",
      prompt:
        "Deep in a request, different pieces of code each ask for one user, so they can't share a loop. Write `createUserLoader(db)`, returning `{ load(id) }`. `load` returns a promise of that user (or `null`). Every `load` called **in the same tick** must be answered by **one** `db.findUsersByIds(ids)` query, with each id asked for only once. This is the DataLoader pattern.",
      goals: ["Each load resolves to the right user", "Loads in the same tick share one query", "Duplicate ids are only queried once", "A missing user resolves to null"],
      file: "userLoader.js",
      starter: `function createUserLoader(db) {
  // your code here
}

module.exports = createUserLoader;
`,
      tests: `const createUserLoader = require("./userLoader");
${BLOG_DB}
test("resolves each user", async () => {
  const loader = createUserLoader(makeDb({ users: makeUsers(5), posts: [] }));
  const [a, b] = await Promise.all([loader.load(1), loader.load(3)]);
  expect([a.name, b.name]).toEqual(["user1", "user3"]);
});

test("loads in the same tick share one query", async () => {
  const db = makeDb({ users: makeUsers(5), posts: [] });
  const loader = createUserLoader(db);
  await Promise.all([loader.load(1), loader.load(2), loader.load(3)]);
  expect(db.stats.queries).toBe(1);
});

test("duplicate ids are read once", async () => {
  const db = makeDb({ users: makeUsers(5), posts: [] });
  const loader = createUserLoader(db);
  const [a, b] = await Promise.all([loader.load(2), loader.load(2)]);
  expect([a.name, b.name, db.stats.rows]).toEqual(["user2", "user2", 1]);
});

test("a missing user is null", async () => {
  const loader = createUserLoader(makeDb({ users: makeUsers(2), posts: [] }));
  expect(await loader.load(99)).toBe(null);
});
`,
      solution: `function createUserLoader(db) {
  let batch = null; // id -> resolvers waiting for it

  return {
    load(id) {
      if (!batch) {
        batch = new Map();
        const current = batch;
        // Runs after every load() of this tick has joined the batch.
        Promise.resolve().then(async () => {
          batch = null;
          const users = await db.findUsersByIds([...current.keys()]);
          const byId = new Map(users.map((user) => [user.id, user]));
          for (const [key, waiters] of current) for (const resolve of waiters) resolve(byId.get(key) ?? null);
        });
      }
      return new Promise((resolve) => {
        if (!batch.has(id)) batch.set(id, []);
        batch.get(id).push(resolve);
      });
    },
  };
}

module.exports = createUserLoader;
`,
      hints: [
        "Don't query inside `load`. Collect the ids first, and query once everyone in this tick has asked.",
        "Keep a Map of id -> resolve functions. On the first `load` of a tick, schedule the query with `Promise.resolve().then(...)`.",
        "In that callback: reset the batch, call `findUsersByIds([...ids])` once, then resolve every waiter with its user or `null`.",
      ],
    },
    {
      id: "n-plus-one-review-whole-table",
      type: "review",
      title: "The AI's fix reads the whole users table",
      request: "Our feed has an N+1 problem. Fix it so it doesn't run a query per post.",
      prompt:
        "An AI fixed the N+1: now the feed runs only **2 queries**, and its tests pass. In production the users table has **millions** of rows, and a feed page shows 50 posts by a handful of authors. Look at what those 2 queries read. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "how many rows each query reads, not just how many queries" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "feed.js",
      starter: `async function loadFeed(db) {
  const [posts, users] = await Promise.all([db.findPosts(), db.findAllUsers()]);
  const byId = new Map(users.map((user) => [user.id, user]));
  return posts.map((post) => ({ title: post.title, author: byId.get(post.authorId).name }));
}

module.exports = loadFeed;
`,
      happyTests: `const loadFeed = require("./feed");
${BLOG_DB}
test("every post shows its author", async () => {
  const feed = await loadFeed(makeDb({ users: makeUsers(10), posts: makePosts() }));
  expect([feed.length, feed[1]]).toEqual([50, { title: "post 2", author: "user2" }]);
});

test("no N+1: at most 2 queries", async () => {
  const db = makeDb({ users: makeUsers(10), posts: makePosts() });
  await loadFeed(db);
  expect(db.stats.queries).toBeLessThan(3);
});
`,
      tests: `const loadFeed = require("./feed");
${BLOG_DB}
test("reads only the authors on the page, not the whole table", async () => {
  const db = makeDb({ users: makeUsers(10000), posts: makePosts() });
  await loadFeed(db);
  // 50 posts + 5 authors
  expect(db.stats.rows).toBeLessThan(56);
});

test("still at most 2 queries", async () => {
  const db = makeDb({ users: makeUsers(10000), posts: makePosts() });
  await loadFeed(db);
  expect(db.stats.queries).toBeLessThan(3);
});
`,
      solution: BATCH_FEED,
      testFile: "feed.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const loadFeed = require("./feed");
${BLOG_DB}
test("a feed page doesn't read the whole users table", async () => {
  // your test here (db.stats.rows counts every row read)
});
`,
      proofTest: `const loadFeed = require("./feed");
${BLOG_DB}
test("a feed page doesn't read the whole users table", async () => {
  const db = makeDb({ users: makeUsers(10000), posts: makePosts() });
  await loadFeed(db);
  expect(db.stats.rows).toBeLessThan(56);
});
`,
      risk: "performance",
      riskNote:
        "Two queries looks fixed, but one of them reads EVERY user to show five names. With millions of users, each page view pulls the whole table over the network into memory, so it gets slower as the site grows and can take the database down. Load only the ids on the page: `findUsersByIds(ids)`.",
      hints: [
        "Count rows, not queries: how many users does `findAllUsers()` return in production?",
        "Use 10,000 users and check `db.stats.rows` after loading one feed page.",
        "Collect the unique author ids from the posts and call `db.findUsersByIds(ids)` instead of `findAllUsers()`.",
      ],
    },
  ],
};
