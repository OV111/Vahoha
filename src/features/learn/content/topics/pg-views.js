// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model saved queries in JS;
// SQL is shown as plain code.
export default {
  topicId: "pg-views",
  title: "Views and materialized views",
  mystery: "The dashboard got slower every month — the view was a saved query, so every page load recomputed a year of totals. What should have been stored instead?",

  minutes: 35,
  lang: "js",
  requires: ["db-query-execution"],

  shortAnswer:
    "A view is a named query; it runs every time you select from it. A materialized view stores the result, so reads are fast and the data is only as fresh as the last refresh. Plain views keep permissions and logic in one place and can be inlined into the outer query. Materialized views need a refresh schedule, and REFRESH ... CONCURRENTLY needs a unique index but lets readers continue. Neither is a cache you can forget about.",

  ideas: [
    { id: "plain", text: "A view is a saved query, not saved rows; every select re-runs it" },
    { id: "matview", text: "A materialized view stores the result, trading freshness for read speed" },
    { id: "refresh", text: "REFRESH rewrites the stored result; CONCURRENTLY avoids blocking readers but needs a unique index" },
    { id: "planner", text: "The planner can inline a simple view and push outer filters into it" },
    { id: "security", text: "A view can narrow columns and rows, but permissions and RLS still decide access" },
  ],

  misconceptions: [
    {
      id: "view-cache",
      belief: "A view caches its result",
      correction:
        "A plain view is a stored query. Every read executes it, so a view over a large join costs what the join costs on every page load.",
    },
    {
      id: "matview-auto",
      belief: "A materialized view updates itself",
      correction:
        "It does not. It stays at the result of the last REFRESH until something refreshes it. You own the schedule and the staleness.",
    },
    {
      id: "view-index",
      belief: "You can put an index on a view to make it faster",
      correction:
        "Indexes belong to tables. To index a view's result, the view must be materialized, and the index is created on the materialized view.",
    },
  ],

  sections: [
    {
      id: "plain",
      title: "A view is a saved query",
      simpler:
        "A recipe card is not a cooked meal. Every time you want dinner, you still have to cook. A view saves the instructions, not the result.",
      blocks: [
        {
          id: "plain-1",
          type: "text",
          body: `A view names a query:

\`\`\`sql
CREATE VIEW order_totals AS
SELECT o.id, o.customer_id, SUM(i.price * i.quantity) AS total
FROM orders o
JOIN order_items i ON i.order_id = o.id
GROUP BY o.id, o.customer_id;
\`\`\`

\`SELECT * FROM order_totals WHERE customer_id = 7\` expands the view and runs the join and aggregate now. The view did not store a number.

Two things follow:

1. **The cost is the query's cost.** A view over a big join is a big join on every read.
2. **The planner can often help.** A simple view is inlined, so a filter in the outer query can be pushed into the view's tables and use an index.

Views are good for:

- one definition of a business rule, used by several queries;
- hiding a complicated join from application code;
- limiting which columns a role can see;
- renaming or reshaping a table for a stable API.

They are not a performance tool by themselves. If a view is slow, the query inside it is slow.` ,
        },
        {
          id: "plain-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Every page load re-runs the saved query",
          source: `const events = [{ amount: 10 }, { amount: 20 }];
const pageLoads = 3;
let rowsRead = 0;

function revenueView() {
  rowsRead += events.length;
  return events.reduce((sum, event) => sum + event.amount, 0);
}

for (let i = 0; i < pageLoads; i++) revenueView();

console.log("rows read for", pageLoads, "page loads:", rowsRead);
console.log("one stored result would read:", events.length);`,
          output: ["rows read for 3 page loads: 6", "one stored result would read: 2"],
        },
        {
          id: "plain-compare",
          type: "compare",
          wrong: `-- a view that hides the join, then filters outside
CREATE VIEW recent_orders AS
SELECT * FROM orders JOIN customers ON customers.id = orders.customer_id;

SELECT * FROM recent_orders WHERE created_at >= '2026-03-01';`,
          right: `CREATE VIEW recent_orders AS
SELECT * FROM orders JOIN customers ON customers.id = orders.customer_id;

SELECT * FROM recent_orders WHERE created_at >= '2026-03-01';
-- check the plan: a simple view is usually inlined, so this uses the index`,
          why: "The SQL is the same; the point is to read the plan. A simple view is usually flattened, but a view with LIMIT, DISTINCT, GROUP BY or a set operation may not be, and then the outer filter arrives too late.",
        },
        {
          id: "q-view",
          type: "question",
          ideaId: "plain",
          kind: "choice",
          prompt: "What does a plain view store?",
          options: [
            { id: "query", text: "The query definition, not the rows" },
            { id: "rows", text: "A copy of the result rows" },
            { id: "index", text: "An index over the result" },
          ],
          answerId: "query",
          why: "The result is produced when the view is queried. Storing rows is a materialized view's job.",
          difficulty: 1,
        },
        {
          id: "q-view-cost",
          type: "question",
          ideaId: "planner",
          kind: "choice",
          prompt: "Why can a simple view still use an index on the base table?",
          options: [
            { id: "inline", text: "The planner can inline the view and push the outer filter down" },
            { id: "cache", text: "The view caches the matching rows" },
            { id: "index-view", text: "Views have their own indexes", misconceptionId: "view-index" },
          ],
          answerId: "inline",
          why: "A view is expanded into the query. When it is simple, the planner sees the base tables and their indexes.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "matview",
      title: "Storing the result costs freshness",
      simpler:
        "A printed price list is fast to read and wrong the moment prices change. Someone has to reprint it, and that takes time.",
      blocks: [
        {
          id: "matview-1",
          type: "text",
          body: `A materialized view stores the result of its query on disk:

\`\`\`sql
CREATE MATERIALIZED VIEW daily_revenue AS
SELECT date_trunc('day', created_at) AS day, SUM(total) AS revenue
FROM orders
GROUP BY 1;
\`\`\`

Reads are now a table scan of a small result, not an aggregate over every order. You can index it:

\`\`\`sql
CREATE UNIQUE INDEX daily_revenue_day_idx ON daily_revenue (day);
\`\`\`

The price is **staleness**. The view shows the data as of the last refresh, and PostgreSQL does not refresh it for you:

\`\`\`sql
REFRESH MATERIALIZED VIEW daily_revenue;
\`\`\`

That plain refresh locks the view against reads while it recomputes. On a dashboard that is a visible pause.

Use a materialized view when:

- the query is expensive and the result is read far more often than it changes;
- a little staleness is acceptable, for example a leaderboard or yesterday's totals;
- the read pattern benefits from an index on the stored result.

Do not use one for data that must be current to the second. That is a cache with a correctness problem, not a view.` ,
        },
        {
          id: "matview-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A stored result does not see later rows",
          source: `const events = [{ amount: 10 }, { amount: 20 }];
const stored = events.reduce((sum, event) => sum + event.amount, 0);
events.push({ amount: 5 });

console.log("materialized result:", stored);
console.log("live query result:", events.reduce((sum, event) => sum + event.amount, 0));`,
          output: ["materialized result: 30", "live query result: 35"],
        },
        {
          id: "matview-case",
          type: "realCase",
          title: "The dashboard that recomputed a year",
          situation: "A dashboard showed revenue by day for the last year. It read from a view that grouped the full orders table, and the page loaded it on every visit.",
          problem: "The view took six seconds and grew with every month of history. The dashboard was the most-visited page, so the same aggregate ran thousands of times a day.",
          cause: "The view was a saved query. Nothing was stored, so each page load re-read the whole history to produce the same numbers until the next order arrived.",
          fix: "The view became a materialized view refreshed every ten minutes, with an index on day. Page loads read a few hundred rows, and the aggregate ran once per refresh instead of once per visit.",
        },
        {
          id: "q-matview",
          type: "question",
          ideaId: "matview",
          kind: "choice",
          prompt: "What does a materialized view guarantee about freshness?",
          options: [
            { id: "last", text: "It shows the data as of the last refresh" },
            { id: "live", text: "It is always current", misconceptionId: "matview-auto" },
            { id: "eventual", text: "It refreshes itself within a minute" },
          ],
          answerId: "last",
          why: "Nothing updates it in the background. Staleness is the price of stored results.",
          difficulty: 1,
        },
        {
          id: "q-matview-index",
          type: "question",
          ideaId: "matview",
          kind: "choice",
          prompt: "How do you make a materialized view's result indexable?",
          options: [
            { id: "index", text: "Create the index on the materialized view itself" },
            { id: "view", text: "Create an index on the view definition", misconceptionId: "view-index" },
            { id: "none", text: "It cannot be indexed" },
          ],
          answerId: "index",
          why: "A materialized view is a physical relation, so it can carry indexes. A plain view cannot.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "refresh",
      title: "Refresh without stopping the readers",
      simpler:
        "Replacing a shop's price list by taking the old one down first leaves customers waiting. Printing the new list and swapping it in is slower to prepare but never closes the shop.",
      blocks: [
        {
          id: "refresh-1",
          type: "text",
          body: `\`REFRESH MATERIALIZED VIEW\` takes an exclusive lock: readers wait until it finishes.

\`\`\`sql
REFRESH MATERIALIZED VIEW CONCURRENTLY daily_revenue;
\`\`\`

\`CONCURRENTLY\` builds the new result while the old one is still readable, then swaps it in. It needs a **unique index** on the materialized view, and it is slower and uses more disk.

The usual setup:

\`\`\`sql
CREATE UNIQUE INDEX daily_revenue_day_idx ON daily_revenue (day);
REFRESH MATERIALIZED VIEW CONCURRENTLY daily_revenue;
\`\`\`

Add a schedule and a lock guard:

\`\`\`sql
SELECT pg_try_advisory_lock(42);
-- refresh only if the lock was acquired, then release it
\`\`\`

Without the guard, two schedulers can refresh at once, and on a large view that is wasted work and lock contention.

\`CONCURRENTLY\` does not make the data fresh; it only makes the refresh less disruptive. Decide the acceptable staleness first, then pick the interval. A five-minute-old leaderboard is fine; a five-minute-old balance is not.` ,
        },
        {
          id: "refresh-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A plain refresh blocks readers; a concurrent one does not",
          source: `const readers = ["dashboard", "report", "api"];
let blocked = 0;

const refresh = (concurrent) => {
  if (!concurrent) blocked = readers.length;
  else blocked = 0;
};

refresh(false);
console.log("readers blocked by a plain refresh:", blocked);
refresh(true);
console.log("readers blocked by CONCURRENTLY:", blocked);`,
          output: ["readers blocked by a plain refresh: 3", "readers blocked by CONCURRENTLY: 0"],
        },
        {
          id: "q-ai-refresh",
          type: "question",
          ideaId: "refresh",
          kind: "find-bug",
          prompt: "AI scheduled this refresh every minute on a busy dashboard. Users report the dashboard freezes at the top of each minute. What should change?",
          code: `REFRESH MATERIALIZED VIEW daily_revenue;`,
          options: [
            { id: "concurrently", text: "Use REFRESH ... CONCURRENTLY with a unique index, or refresh less often" },
            { id: "index", text: "Add an index on the base table" },
            { id: "lock", text: "Drop the unique index" },
          ],
          answerId: "concurrently",
          why: "A plain refresh takes an exclusive lock. Concurrent refresh keeps the old result readable while the new one is built.",
          difficulty: 2,
        },
        {
          id: "q-concurrent",
          type: "question",
          ideaId: "refresh",
          kind: "choice",
          prompt: "What does `REFRESH MATERIALIZED VIEW CONCURRENTLY` require?",
          options: [
            { id: "unique", text: "A unique index on the materialized view" },
            { id: "partition", text: "The view must be partitioned" },
            { id: "empty", text: "The view must be empty" },
          ],
          answerId: "unique",
          why: "The concurrent refresh compares the old and new results by a unique key, so it needs one.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "security",
      title: "Views and permissions are different tools",
      simpler:
        "A reception window lets visitors see the lobby without entering the offices. It is not the lock on the front door, and it does not decide who is allowed in.",
      blocks: [
        {
          id: "security-1",
          type: "text",
          body: `A view can limit **columns** and **rows**:

\`\`\`sql
CREATE VIEW public_profiles AS
SELECT id, display_name, avatar_url
FROM users;
\`\`\`

Grant \`SELECT\` on the view and not on \`users\`, and the application cannot read the email column through that path. That is useful, but it is not the whole story.

By default a view runs with the **owner's** permissions. PostgreSQL 15 added \`security_invoker = true\`, which makes the view run with the caller's permissions and respect the caller's row-level security:

\`\`\`sql
CREATE VIEW my_orders WITH (security_invoker = true) AS
SELECT * FROM orders WHERE customer_id = current_setting('app.user_id')::bigint;
\`\`\`

Row-level security on the base table is the stronger control. A view is a convenience and a narrow interface; permissions and RLS are the enforcement.

Two more traps:

- A view created before a column change can keep working while the application assumes the old shape. Check dependent views before a migration.
- An updatable view is only automatically updatable for simple selects. Aggregates, DISTINCT and set operations make it read-only; use rules or a trigger if writes are needed.` ,
        },
        {
          id: "q-view-security",
          type: "question",
          ideaId: "security",
          kind: "choice",
          prompt: "A view omits the `email` column. Does that stop a role from reading emails?",
          options: [
            { id: "only-view", text: "Only if the role has no permission on the base table" },
            { id: "yes", text: "Yes: the column does not exist in the view" },
            { id: "rls", text: "Yes, because views always enforce row-level security" },
          ],
          answerId: "only-view",
          why: "The view hides the column on that path. Direct table access is a separate permission.",
          difficulty: 2,
        },
        {
          id: "q-updatable",
          type: "question",
          ideaId: "security",
          kind: "choice",
          prompt: "Which view is automatically updatable in PostgreSQL?",
          options: [
            { id: "simple", text: "A simple select from one table with no aggregate" },
            { id: "grouped", text: "A view with GROUP BY" },
            { id: "union", text: "A view with UNION" },
          ],
          answerId: "simple",
          why: "Aggregates and set operations lose the one-to-one mapping a write needs, so those views are read-only.",
          difficulty: 3,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "A view to name a business rule or hide a join from application code",
      "A materialized view for an expensive aggregate read far more often than it changes",
      "CONCURRENTLY plus a unique index when a refresh must not block readers",
      "security_invoker and row-level security when a view is a permission boundary",
    ],
    avoid: [
      "Expecting a plain view to make a slow query fast",
      "Treating a materialized view as always current",
      "Refreshing a large materialized view during peak traffic without CONCURRENTLY",
    ],
  },

  explain: {
    prompt: "A dashboard reads a view that aggregates a year of orders and is slow. Explain the difference between a view and a materialized view, and how you would fix it without breaking freshness requirements.",
    modelAnswer:
      "A plain view is a saved query, so every read runs the join and aggregate again; it caches nothing. A materialized view stores the result and can be indexed, but it is only as fresh as the last refresh, and a plain REFRESH locks readers. I would first decide how stale the dashboard can be. If minutes are acceptable, I would create a materialized view for the aggregate, index the columns the dashboard filters on, and schedule REFRESH ... CONCURRENTLY with a unique index so readers are not blocked. If the data must be current, I would keep the view but work on the query and indexes underneath it, because a view cannot make a slow query fast.",
  },

  reviewQuestions: [
    {
      id: "r-plain",
      ideaId: "plain",
      kind: "choice",
      prompt: "When does a plain view's query run?",
      options: [
        { id: "read", text: "Every time the view is selected from" },
        { id: "create", text: "Once, when the view is created" },
        { id: "refresh", text: "On a scheduled refresh", misconceptionId: "view-cache" },
      ],
      answerId: "read",
      why: "The view stores the definition. The work happens at read time.",
      difficulty: 1,
    },
    {
      id: "r-matview",
      ideaId: "matview",
      kind: "choice",
      prompt: "What does a materialized view trade away?",
      options: [
        { id: "freshness", text: "Freshness: it shows the last refresh's result" },
        { id: "columns", text: "The ability to select columns" },
        { id: "permissions", text: "All permission checks" },
      ],
      answerId: "freshness",
      why: "Stored rows are fast and stale. Refreshing is what makes them newer.",
      difficulty: 1,
    },
    {
      id: "r-refresh",
      ideaId: "refresh",
      kind: "choice",
      prompt: "Why add CONCURRENTLY to a refresh?",
      options: [
        { id: "readers", text: "Readers can keep using the old result while the new one is built" },
        { id: "faster", text: "It always finishes faster" },
        { id: "auto", text: "It refreshes automatically after that", misconceptionId: "matview-auto" },
      ],
      answerId: "readers",
      why: "It avoids the exclusive lock, at the cost of more work and a required unique index.",
      difficulty: 2,
    },
    {
      id: "r-security",
      ideaId: "security",
      kind: "choice",
      prompt: "What actually enforces which rows a user may see?",
      options: [
        { id: "rls", text: "Row-level security and grants on the base table" },
        { id: "view", text: "The view definition alone" },
        { id: "column", text: "Omitting the column from the view" },
      ],
      answerId: "rls",
      why: "A view is a path. Permissions and RLS apply to the underlying data.",
      difficulty: 2,
    },
  ],

  summary: [
    "A plain view is a saved query and runs on every read",
    "A materialized view stores the result, so reads are fast and data is stale",
    "REFRESH CONCURRENTLY needs a unique index and keeps readers unblocked",
    "Simple views are usually inlined, so indexes on base tables can still help",
    "Views narrow a path; grants and row-level security enforce access",
  ],

  sources: [
    { label: "PostgreSQL: Views", url: "https://www.postgresql.org/docs/current/sql-createview.html" },
    { label: "PostgreSQL: Materialized Views", url: "https://www.postgresql.org/docs/current/sql-creatematerializedview.html" },
    { label: "PostgreSQL: REFRESH MATERIALIZED VIEW", url: "https://www.postgresql.org/docs/current/sql-refreshmaterializedview.html" },
    { label: "PostgreSQL: Row Security Policies", url: "https://www.postgresql.org/docs/current/ddl-rowsecurity.html" },
  ],
};
