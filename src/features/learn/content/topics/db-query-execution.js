// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model the planner in JS;
// SQL is shown as plain code.
export default {
  topicId: "db-query-execution",
  title: "How databases execute queries",
  mystery: "A query with a WHERE clause read the whole table, while a nearly identical one used an index. Nobody changed the SQL. The planner made the choice.",
  minutes: 35,
  lang: "js",
  requires: ["db-schema-design", "db-indexes"],

  shortAnswer:
    "A database parses a query, plans it, then executes the plan. The planner compares estimated costs using statistics about the data, so the same SQL can get different plans as the table grows. An index is only used when the planner estimates it is cheaper. EXPLAIN shows the plan, and a large gap between estimated and actual rows usually means stale statistics or a query that matches too much.",

  ideas: [
    { id: "pipeline", text: "Every query goes through parse, plan, execute; the planner decides how before a single row is read" },
    { id: "cost", text: "The planner compares estimated costs, so a sequential scan is sometimes the right choice" },
    { id: "stats", text: "Plans are only as good as the statistics; stale estimates produce bad plans" },
    { id: "tree", text: "A plan is a tree of nodes: scans feed joins, sorts and limits, and the expensive node is where time goes" },
    { id: "rows", text: "The gap between estimated and actual rows is the first thing to read in EXPLAIN ANALYZE" },
  ],

  misconceptions: [
    {
      id: "written-order",
      belief: "The database runs a query in the order it is written",
      correction: "SELECT is written first but evaluated after FROM, WHERE and GROUP BY. The planner may also reorder joins and push filters down.",
    },
    {
      id: "index-always",
      belief: "If an index exists, the database will use it",
      correction: "An index has a cost per row fetched. When a query matches a large share of the table, reading the table once in order is cheaper, so the planner ignores the index on purpose.",
    },
    {
      id: "stats-monitoring",
      belief: "Statistics are just a monitoring detail",
      correction: "The planner uses them to estimate row counts. Wrong statistics mean wrong costs and a plan chosen for data that does not exist.",
    },
  ],

  sections: [
    {
      id: "stages",
      title: "Three stages, one plan",
      simpler:
        "A courier reads the address, plans the route, then drives. Complaining about traffic is useless if the route was planned for last week's roads.",
      blocks: [
        {
          id: "stages-1",
          type: "text",
          body: `Every SQL statement goes through the same stages:

1. **Parse**: is this valid SQL, and do the tables and columns exist?
2. **Plan**: which indexes, join methods and join order? The planner compares estimated costs.
3. **Execute**: run the chosen plan and return rows.

The planner is why the same query can be fast on Monday and slow on Friday with no deploy. It uses **statistics** about the tables, not the query text, to guess how many rows each step will produce.

SQL's written order is not the execution order. Logically the database reads \`FROM\`, filters with \`WHERE\`, groups in \`GROUP BY\`, filters groups with \`HAVING\`, computes \`SELECT\`, then sorts and limits. The planner is free to reorder joins and apply filters earlier, as long as the result is the same.

This is also why "the index is there" is not an answer. The plan is.`,
        },
        {
          id: "stages-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The same query, two estimates, two plans",
          source: `const rows = 1_000_000;
const scanCost = rows;

function indexCost(matches) {
  return Math.round(Math.log2(rows) * 4 + matches * 2);
}

for (const matches of [40, 600000]) {
  const plan = indexCost(matches) < scanCost ? "index scan" : "sequential scan";
  console.log(matches, "matches ->", plan);
}
console.log("scan cost:", scanCost);`,
          output: ["40 matches -> index scan", "600000 matches -> sequential scan", "scan cost: 1000000"],
        },
        {
          id: "q-written",
          type: "question",
          ideaId: "pipeline",
          kind: "choice",
          prompt: "In `SELECT name FROM users WHERE active = true`, which part is evaluated before the other?",
          options: [
            { id: "where", text: "WHERE, because you must filter rows before choosing columns" },
            { id: "select", text: "SELECT, because it comes first in the text", misconceptionId: "written-order" },
            { id: "same", text: "They are always evaluated at the same time" },
          ],
          answerId: "where",
          why: "The written order is for people. Logically, rows are selected and filtered before the projection list is computed.",
          difficulty: 1,
        },
        {
          id: "q-stage",
          type: "question",
          ideaId: "pipeline",
          kind: "choice",
          prompt: "A query is valid SQL and the index exists, but it runs slowly. Which stage made that happen?",
          options: [
            { id: "plan", text: "The planner chose a plan the executor then followed" },
            { id: "parse", text: "The parser rejected the index" },
            { id: "network", text: "The network rearranged the query" },
          ],
          answerId: "plan",
          why: "Validation happens at parse time. The slow part is the chosen plan, and EXPLAIN shows it.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "cost",
      title: "The planner reads costs, not intentions",
      simpler:
        "A shortcut through small streets is faster for one delivery and slower for a thousand. The planner picks the route by the size of the job.",
      blocks: [
        {
          id: "cost-1",
          type: "text",
          body: `An index lookup has two costs: finding the entry in the index, then fetching each matching row from the table. A sequential scan has one cost: read every row once, in storage order.

That trade changes with **selectivity**, the share of rows a condition matches:

| Condition matches | Likely plan | Why |
| --- | --- | --- |
| A few rows | Index scan | Few fetches, and the index narrows the work |
| Most rows | Sequential scan | Reading the table once beats thousands of scattered fetches |

So an index on \`status\` is useful when almost nothing has that status, and useless when 95% of rows do. The planner will still use it for a rare status, which is why the same index can help one query and not another.

\`EXPLAIN\` shows the estimate. \`EXPLAIN ANALYZE\` adds the real rows and time, and can be run on a read-only query or wrapped in a transaction you roll back.`,
        },
        {
          id: "cost-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "An index that helps a rare value, and one the planner skips",
          source: `const rows = 500_000;
const scan = rows;

const viaIndex = (matches) => Math.round(Math.log2(rows) * 4 + matches * 3);

for (const [label, matches] of [["failed payments", 200], ["active orders", 450_000]]) {
  const cost = viaIndex(matches);
  console.log(label, "->", cost < scan ? "index scan" : "sequential scan");
}`,
          output: ["failed payments -> index scan", "active orders -> sequential scan"],
        },
        {
          id: "cost-ai",
          type: "question",
          ideaId: "cost",
          kind: "find-bug",
          prompt: "AI wrote this query and this index, then said the report would be fast. It still scans the table. What did the AI get wrong?",
          code: `CREATE INDEX orders_status_idx ON orders (status);

SELECT *
FROM orders
WHERE status = 'active';  -- 95% of orders are active`,
          options: [
            { id: "selectivity", text: "The query matches almost every row, so a scan is cheaper than the index" },
            { id: "table", text: "The index is on the wrong table" },
            { id: "analyze", text: "An index is never used until ANALYZE runs" },
          ],
          answerId: "selectivity",
          why: "An index pays off when it removes most of the table. Here it removes 5%, so the planner correctly reads the table once instead.",
          difficulty: 3,
        },
        {
          id: "q-partial",
          type: "question",
          ideaId: "cost",
          kind: "choice",
          prompt: "A report needs 80% of a large table. Someone adds an index on the filter column. What should you expect?",
          options: [
            { id: "scan", text: "A sequential scan; the index does not narrow the work enough" },
            { id: "fast", text: "A fast index scan, because the column is indexed", misconceptionId: "index-always" },
            { id: "error", text: "The planner will refuse to run the query" },
          ],
          answerId: "scan",
          why: "Reading 80% of the table through an index means many scattered fetches. One ordered pass is cheaper.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "stats",
      title: "Stale statistics, wrong plan",
      simpler:
        "A map printed before the new road opened sends you the old way. The map is not broken; it is out of date.",
      blocks: [
        {
          id: "stats-1",
          type: "text",
          body: `The planner does not count rows for every query. It samples the table and stores **statistics**: roughly how many rows there are, how many distinct values a column has, and how values are spread.

When those numbers are wrong, the estimated cost is wrong. A plan that looked cheap for 100 matching rows becomes a nested loop over 300,000 rows.

Statistics go stale after a large import or a sudden change in data distribution. PostgreSQL's autovacuum normally refreshes them; a bulk load can finish before it catches up, or a table can change faster than the sampling notices.

The fixes are unglamorous:

\`\`\`sql
ANALYZE orders;                 -- refresh statistics for one table
EXPLAIN ANALYZE SELECT ...;     -- compare estimate with reality
\`\`\`

If a specific plan is still wrong, look at indexes and query shape before forcing a plan. Hints and planner settings are a last resort, because they keep applying after the data changes again.`,
        },
        {
          id: "stats-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A plan built on an old estimate",
          source: `const estimate = 100;      // from statistics taken before the import
const actual = 300_000;    // rows the WHERE really matches

const nestedLoop = estimate * 1;
const hashJoin = 5_000;

console.log("planner expects:", estimate, "rows");
console.log("chooses:", nestedLoop < hashJoin ? "nested loop" : "hash join");
console.log("actual loops:", actual);`,
          output: ["planner expects: 100 rows", "chooses: nested loop", "actual loops: 300000"],
        },
        {
          id: "stats-case",
          type: "realCase",
          title: "The query that flipped after a bulk import",
          situation: "A nightly query joined orders to users and took 200 ms for months. One evening a 2-million-row import finished, and the same query started taking 40 seconds.",
          problem: "The plan changed from a hash join to a nested loop. Nothing in the query or the code had changed, and the database CPU was low.",
          cause: "The planner still estimated a few hundred matching orders from statistics taken before the import. It chose a nested loop that was cheap for that guess and terrible for the real count.",
          fix: "ANALYZE refreshed the estimates and the hash join came back. The team now runs ANALYZE after every bulk load and checks EXPLAIN ANALYZE for estimates that are off by more than ten times.",
        },
        {
          id: "q-estimate",
          type: "question",
          ideaId: "rows",
          kind: "choice",
          prompt: "EXPLAIN ANALYZE shows `rows=100` estimated and `actual rows=250000`. What does that tell you?",
          options: [
            { id: "stats", text: "The planner's estimate is badly off, so the chosen plan is probably wrong" },
            { id: "cache", text: "The result came from cache" },
            { id: "index", text: "The query must have used an index" },
          ],
          answerId: "stats",
          why: "The estimate drives the cost. A 2,500x gap means the plan was chosen for data that does not match reality.",
          difficulty: 2,
        },
        {
          id: "q-first-fix",
          type: "question",
          ideaId: "stats",
          kind: "choice",
          prompt: "A query picks a bad plan right after a large data load. What is the first thing to try?",
          options: [
            { id: "analyze", text: "Run ANALYZE on the table and re-read the plan" },
            { id: "hint", text: "Force the plan with a setting and leave it" },
            { id: "rewrite", text: "Rewrite the query before looking" },
          ],
          answerId: "analyze",
          why: "If the estimates are stale, every decision after that is made on wrong numbers. Refresh them first.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "tree",
      title: "Reading the plan as a tree",
      simpler:
        "A recipe has steps inside steps. If the sauce takes an hour, the whole dinner takes an hour, whatever the other steps say.",
      blocks: [
        {
          id: "tree-1",
          type: "text",
          body: `An execution plan is a tree. Leaves read data, and parents combine it:

- **Scan** nodes read a table or an index.
- **Join** nodes combine two inputs: nested loop, hash join or merge join.
- **Sort**, **Aggregate**, **Limit** and **Gather** shape the rows.

Read it from the inside out. The node with the highest actual time, or the largest gap between estimated and actual rows, is where the problem is.

Three join shapes explain most surprises:

- **Nested loop**: for each outer row, find matches in the inner input. Great with an index on the inner side, disastrous over two large unindexed tables.
- **Hash join**: build a hash table from the smaller input, then scan the larger one. Good for large sets with equality joins.
- **Merge join**: both sides sorted, then walked together. Good when both inputs are already ordered.

A **Limit** node can stop early when the input is already sorted. That is why \`ORDER BY indexed_column LIMIT 20\` reads a few entries instead of sorting the table.`,
        },
        {
          id: "tree-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The same join, three shapes",
          source: `const users = 1_000;
const orders = 200_000;

console.log("nested loop with index:", orders, "lookups");
console.log("nested loop without index:", users * orders, "comparisons");
console.log("hash join:", users + orders, "rows read once");`,
          output: ["nested loop with index: 200000 lookups", "nested loop without index: 200000000 comparisons", "hash join: 201000 rows read once"],
        },
        {
          id: "tree-compare",
          type: "compare",
          wrong: `// read every order, then keep the latest 20 in the app
const rows = await db.query("SELECT * FROM orders ORDER BY created_at DESC");
const latest = rows.slice(0, 20);`,
          right: `const rows = await db.query(
  "SELECT * FROM orders ORDER BY created_at DESC LIMIT 20"
);`,
          why: "With LIMIT, the executor can stop after 20 rows when the plan reads the index in order. The left one sorts and ships the whole table for nothing.",
        },
        {
          id: "q-join",
          type: "question",
          ideaId: "tree",
          kind: "choice",
          prompt: "A nested loop join runs for 40 seconds. The outer side has 500,000 rows and the inner side has no usable index. What is happening?",
          options: [
            { id: "quadratic", text: "For every outer row it scans the inner side, so the work grows with both sizes" },
            { id: "memory", text: "The join needs more memory than the server has" },
            { id: "lock", text: "The join waits for a lock on every row" },
          ],
          answerId: "quadratic",
          why: "Without an index, each outer row triggers a full inner scan. A hash join or an index on the inner key changes the shape.",
          difficulty: 3,
        },
        {
          id: "q-limit",
          type: "question",
          ideaId: "tree",
          kind: "choice",
          prompt: "Why can `ORDER BY created_at DESC LIMIT 20` be fast with an index on created_at?",
          options: [
            { id: "early", text: "The limit node stops after 20 entries, reading the index in order" },
            { id: "cache", text: "The limit caches the result" },
            { id: "sort", text: "The database sorts only 20 rows" },
          ],
          answerId: "early",
          why: "The index already provides the order, so the executor walks it backwards and stops at 20. Without the index it must sort everything first.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "EXPLAIN ANALYZE before guessing why a query is slow",
      "ANALYZE after a bulk load or a big change in data",
      "Filters that match a small share of the table when you want an index used",
    ],
    avoid: [
      "Assuming an existing index is being used",
      "Forcing a plan permanently instead of fixing statistics or the query",
      "Judging a plan on a tiny development table",
    ],
  },

  explain: {
    prompt: "A query was fast, then changed plan after a data import and became slow. Explain how a database runs a query and how you would find and fix this.",
    modelAnswer:
      "A database parses a query, plans it, then executes the plan. The planner estimates the cost of each option from table statistics, so the same SQL can get a different plan as the data changes. After a big import the statistics can be stale, so the planner thinks a filter matches a few hundred rows and picks a nested loop that is cheap for that guess and terrible for the real 300,000 rows. I'd run EXPLAIN ANALYZE and compare estimated with actual rows; a large gap points at statistics. Then ANALYZE the table and re-read the plan. If the estimate is right and the plan is still bad, I'd look at indexes and join shape, but I wouldn't force a plan, because the data will change again.",
  },

  reviewQuestions: [
    {
      id: "r-stage",
      ideaId: "pipeline",
      kind: "choice",
      prompt: "Which stage decides whether an index is used?",
      options: [
        { id: "plan", text: "Planning, which compares estimated costs" },
        { id: "parse", text: "Parsing, which reads the SQL text" },
        { id: "execute", text: "Execution, which picks a method per row" },
      ],
      answerId: "plan",
      why: "The planner picks the access path before execution starts.",
      difficulty: 1,
    },
    {
      id: "r-selectivity",
      ideaId: "cost",
      kind: "choice",
      prompt: "When does a sequential scan usually beat an index scan?",
      options: [
        { id: "many", text: "When the query matches a large share of the table" },
        { id: "few", text: "When the query matches a handful of rows" },
        { id: "never", text: "Never: an index is always faster", misconceptionId: "index-always" },
      ],
      answerId: "many",
      why: "The index saves work only when it skips most rows. For a broad match, scattered fetches cost more than one pass.",
      difficulty: 2,
    },
    {
      id: "r-stats",
      ideaId: "stats",
      kind: "choice",
      prompt: "What refreshes the estimates the planner uses?",
      options: [
        { id: "analyze", text: "ANALYZE, which samples the table" },
        { id: "index", text: "Creating another index" },
        { id: "restart", text: "Restarting the database", misconceptionId: "stats-monitoring" },
      ],
      answerId: "analyze",
      why: "Planner statistics come from sampling the data. ANALYZE rereads it; a restart does not.",
      difficulty: 1,
    },
    {
      id: "r-tree",
      ideaId: "tree",
      kind: "choice",
      prompt: "In EXPLAIN ANALYZE output, where do you look first?",
      options: [
        { id: "expensive", text: "The node with the highest actual time or the biggest estimate gap" },
        { id: "top", text: "The top line only" },
        { id: "first", text: "The first row returned" },
      ],
      answerId: "expensive",
      why: "The plan is a tree. The expensive node is where the time goes, and the estimate gap explains a bad choice.",
      difficulty: 2,
    },
  ],

  summary: [
    "A query is parsed, planned, then executed; the planner chooses the method",
    "The planner compares estimated costs from table statistics, not the SQL text",
    "An index is skipped when a query matches enough rows that one scan is cheaper",
    "Stale statistics after a bulk load cause bad plans; ANALYZE refreshes them",
    "EXPLAIN ANALYZE shows the plan tree and the gap between estimated and actual rows",
  ],

  sources: [
    { label: "PostgreSQL: Using EXPLAIN", url: "https://www.postgresql.org/docs/current/using-explain.html" },
    { label: "PostgreSQL: Planner/Optimizer", url: "https://www.postgresql.org/docs/current/planner-optimizer.html" },
    { label: "PostgreSQL: Performance Tips", url: "https://www.postgresql.org/docs/current/performance-tips.html" },
    { label: "MySQL: Optimization", url: "https://dev.mysql.com/doc/refman/8.0/en/optimization.html" },
  ],
};
