// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model query aggregation in
// JS; SQL is shown as plain code.
export default {
  topicId: "mysql-performance",
  title: "Finding slow queries: slow log and performance_schema",
  mystery:
    "The slow query log showed nothing over one second, yet the page took nine seconds to load. The worst query ran two million times at forty milliseconds each.",

  minutes: 35,
  lang: "js",
  requires: ["mysql-config"],

  shortAnswer:
    "The slow query log records statements that exceed long_query_time, so a fast query called millions of times never appears. performance_schema groups normalized statements by digest and sums their count, latency and rows examined, which exposes total cost rather than a single slow call. Sort by total latency, then use EXPLAIN to read the plan and EXPLAIN ANALYZE to compare estimated and actual rows. A function wrapped around a column, or a missing index, shows up as a full scan. The sys schema formats these counters into ready views.",

  ideas: [
    { id: "threshold", text: "The slow log records one execution over a time threshold, not a query that is slow in total" },
    { id: "digest", text: "performance_schema normalizes literals and groups every call under one digest row" },
    { id: "metrics", text: "Sort by total latency and rows examined, not by the slowest single execution" },
    { id: "explain-plan", text: "EXPLAIN shows estimates; EXPLAIN ANALYZE runs the query and shows actual time and rows" },
    { id: "overhead", text: "Instrumentation and logging cost money, so enable the detail you need on the host where you need it" },
  ],

  misconceptions: [
    {
      id: "slowest",
      belief: "The query with the highest single execution time is the one to fix",
      correction:
        "A forty-millisecond query run two million times a day can consume more database time than a one-second report run a hundred times. Rank by total time.",
    },
    {
      id: "always-on",
      belief: "Leave every instrument and the slow log at full detail, forever",
      correction:
        "Logging writes files and instrumentation adds memory and CPU. Use a sensible threshold, rotate logs, and turn on deep detail temporarily on the host you are investigating.",
    },
    {
      id: "estimate",
      belief: "The row count in EXPLAIN is what the query actually does",
      correction:
        "EXPLAIN estimates from statistics, which can be stale or wrong for correlated columns. EXPLAIN ANALYZE reports actual rows and loops.",
    },
  ],

  sections: [
    {
      id: "slow-log",
      title: "The slow query log only sees individual calls",
      simpler:
        "A camera set to record only when someone sprints through the door misses the person who walks in and out all day. Frequency matters as much as speed.",
      blocks: [
        {
          id: "slow-log-1",
          type: "text",
          body: `The slow query log writes statements that take longer than \`long_query_time\`:

\`\`\`ini
[mysqld]
slow_query_log = ON
long_query_time = 0.1
log_output = FILE
slow_query_log_file = /var/log/mysql/slow.log
\`\`\`

\`long_query_time\` accepts fractions of a second. A query that takes 90 ms and a threshold of 100 ms never appears, no matter how many times it runs.

Useful companions:

- \`log_queries_not_using_indexes\` logs statements that scan, but can flood the file. Pair it with \`min_examined_row_limit\`.
- \`log_slow_extra\` (MySQL 8.0.14+) adds rows examined, rows sent, temporary tables and sort rows to each entry.
- \`slow_query_log\` can be toggled at runtime with \`SET GLOBAL\`, which is handy for a short investigation.

The threshold is **per execution**. That is the trap:

\`\`\`text
endpoint -> 80 queries -> 30 ms each -> 2.4 s per page
each query: far below long_query_time = 1
log: empty
\`\`\`

A page built from many fast queries is invisible to a per-statement threshold, and it is a very common cause of a slow page.

When you do read the log, aggregate it. \`mysqldumpslow -s t\` sorts by total time; Percona's \`pt-query-digest\` groups and ranks. Read logs on a replica where possible, rotate them, and remember the file grows fastest exactly when you can least afford it.

Sort by total time:

\`\`\`bash
mysqldumpslow -s t -t 20 /var/log/mysql/slow.log
\`\`\`

One more limit: a statement that waits on a lock or a client is not necessarily slow on the CPU, but it still counts. Read \`Lock_time\` and \`Rows_examined\` next to \`Query_time\`.`,
        },
        {
          id: "slow-log-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Total cost is calls times duration, not the slowest call",
          source: `const lookup = { name: "point lookup", ms: 40, callsPerDay: 2000000 };
const report = { name: "monthly report", ms: 900, callsPerDay: 100 };

const secondsPerDay = (query) => (query.ms / 1000) * query.callsPerDay;

console.log("point lookup total:", secondsPerDay(lookup), "seconds per day");
console.log("report total:", secondsPerDay(report), "seconds per day");
console.log("slowest single query:", report.ms > lookup.ms ? "report" : "lookup");`,
          output: [
            "point lookup total: 80000 seconds per day",
            "report total: 90 seconds per day",
            "slowest single query: report",
          ],
        },
        {
          id: "slow-log-case",
          type: "realCase",
          title: "The log was clean and the page was slow",
          situation:
            "A dashboard took nine seconds to load. The slow query log had a threshold of one second and contained nothing from the previous day.",
          problem:
            "Each page load ran about sixty small queries, one per widget. Every query took 40 to 80 ms, so none crossed the threshold, and the total was never measured.",
          cause:
            "The team trusted a per-statement threshold as a complete picture. The cost was spread across many fast calls, which the log cannot see.",
          fix:
            "They queried performance_schema by digest, found the repeated statement at the top by total latency, and batched the widget data into a few queries. The page dropped below one second, and the digest view became the weekly check.",
        },
        {
          id: "q-threshold",
          type: "question",
          ideaId: "threshold",
          kind: "choice",
          prompt: "A query runs 50 ms, 100,000 times a day. long_query_time is 1 second. What does the slow log show?",
          options: [
            { id: "nothing", text: "Nothing, because each call is below the threshold" },
            { id: "all", text: "All 100,000 calls" },
            { id: "one", text: "One grouped entry with the total" },
          ],
          answerId: "nothing",
          why: "The log evaluates each execution against the threshold. A fast query called often stays invisible.",
          difficulty: 1,
        },
        {
          id: "q-total",
          type: "question",
          ideaId: "metrics",
          kind: "choice",
          prompt: "Two queries: 40 ms called 2,000,000 times, and 900 ms called 100 times. Which costs more database time?",
          options: [
            { id: "many", text: "The 40 ms query, because the calls multiply" },
            { id: "slow", text: "The 900 ms query, because it is slowest" },
            { id: "equal", text: "They cost about the same" },
          ],
          answerId: "many",
          why: "80,000 seconds beats 90 seconds. Rank by total time, not peak time.",
          difficulty: 2,
          misconceptionId: "slowest",
        },
      ],
    },
    {
      id: "digests",
      title: "performance_schema groups calls by digest",
      simpler:
        "A complaint box counts notes by type instead of reading each one. The tally tells you which problem to fix first.",
      blocks: [
        {
          id: "digests-1",
          type: "text",
          body: `\`performance_schema\` records every statement and normalizes it into a **digest**: literals become placeholders, so every call of the same shape lands in one row.

\`\`\`sql
SELECT DIGEST_TEXT,
       COUNT_STAR AS calls,
       ROUND(SUM_TIMER_WAIT / 1e12, 1) AS total_seconds,
       ROUND(AVG_TIMER_WAIT / 1e9, 2) AS avg_ms,
       SUM_ROWS_EXAMINED AS rows_examined,
       SUM_NO_INDEX_USED AS no_index
FROM performance_schema.events_statements_summary_by_digest
ORDER BY SUM_TIMER_WAIT DESC
LIMIT 10;
\`\`\`

Timers are in **picoseconds**, which is why the query divides by \`1e12\` for seconds and \`1e9\` for milliseconds.

Columns worth reading:

- \`COUNT_STAR\`: how many times the shape ran.
- \`SUM_TIMER_WAIT\`: total time across all calls.
- \`SUM_ROWS_EXAMINED\`: rows the engine touched. High next to \`SUM_ROWS_SENT\` means scanning.
- \`SUM_NO_INDEX_USED\`: calls that used no index.
- \`SUM_CREATED_TMP_DISK_TABLES\`: spills to disk, often a sort or grouping problem.
- \`FIRST_SEEN\`, \`LAST_SEEN\`: when the shape started and last ran.

The table is bounded. \`performance_schema_digests_size\` caps the number of digests, and \`performance_schema_max_digest_length\` truncates the text. A digest ending in \`...\` still groups correctly, but the text is shortened.

Reset the counters after a change so old load does not hide the result:

\`\`\`sql
TRUNCATE TABLE performance_schema.events_statements_summary_by_digest;
\`\`\`

Or use the \`sys\` schema, which renames the columns into plain units:

\`\`\`sql
SELECT query, exec_count, total_latency, avg_latency, rows_examined_avg
FROM sys.statement_analysis
ORDER BY total_latency DESC
LIMIT 10;
\`\`\`

Caveat: the digest table covers whatever the enabled consumers record. If someone disabled statement instrumentation for overhead, the numbers are partial. Check \`setup_consumers\` before trusting an empty result.`,
        },
        {
          id: "digests-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Normalizing literals collapses many calls into one digest",
          source: `const queries = [
  { text: "SELECT * FROM orders WHERE id = 1", ms: 40 },
  { text: "SELECT * FROM orders WHERE id = 2", ms: 40 },
  { text: "SELECT * FROM orders WHERE id = 3", ms: 40 },
  { text: "SELECT * FROM orders WHERE status = 'paid'", ms: 900 },
];

const digestOf = (text) =>
  text.replace(/\\b\\d+\\b/g, "?").replace(/'[^']*'/g, "?");

const groups = new Map();
for (const query of queries) {
  const key = digestOf(query.text);
  const group = groups.get(key) ?? { calls: 0, totalMs: 0 };
  group.calls += 1;
  group.totalMs += query.ms;
  groups.set(key, group);
}

const rows = [...groups].sort((a, b) => b[1].totalMs - a[1].totalMs);

console.log("digests:", rows.length);
console.log("top digest:", rows[0][0]);
console.log("top total ms:", rows[0][1].totalMs);
console.log("top calls:", rows[0][1].calls);`,
          output: [
            "digests: 2",
            "top digest: SELECT * FROM orders WHERE status = ?",
            "top total ms: 900",
            "top calls: 1",
          ],
        },
        {
          id: "q-digest",
          type: "question",
          ideaId: "digest",
          kind: "choice",
          prompt: "What does a digest do with the literal values in a statement?",
          options: [
            { id: "replace", text: "Replaces them with placeholders so the same shape groups together" },
            { id: "hash", text: "Hashes and discards the whole statement" },
            { id: "keep", text: "Keeps them, so each ID is a separate row" },
          ],
          answerId: "replace",
          why: "Normalization is what turns millions of calls into one countable row.",
          difficulty: 1,
        },
        {
          id: "q-units",
          type: "question",
          ideaId: "metrics",
          kind: "choice",
          prompt: "SUM_TIMER_WAIT is in picoseconds. What does dividing by 1e9 give?",
          options: [
            { id: "ms", text: "Milliseconds" },
            { id: "s", text: "Seconds" },
            { id: "us", text: "Microseconds" },
          ],
          answerId: "ms",
          why: "One nanosecond is 1e3 picoseconds and one millisecond is 1e9, so 1e9 gives milliseconds.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "explain",
      title: "EXPLAIN estimates, EXPLAIN ANALYZE measures",
      simpler:
        "A recipe claims it serves four and takes twenty minutes. Cooking it tells you what actually happened.",
      blocks: [
        {
          id: "explain-1",
          type: "text",
          body: `\`EXPLAIN\` shows the chosen plan without running the query. Read it left to right in \`FORMAT=TREE\`, or row by row in the classic table.

Columns that matter:

- \`type\`: \`const\`, \`eq_ref\`, \`ref\` and \`range\` are usually fine. \`index\` scans the whole index; \`ALL\` scans the whole table.
- \`key\`: the index used, or \`NULL\`.
- \`rows\`: an **estimate** of rows examined.
- \`filtered\`: the estimated percentage left after the condition.
- \`Extra\`: \`Using index\` is a covering read; \`Using filesort\` and \`Using temporary\` signal work you may be able to remove.

\`EXPLAIN ANALYZE\` (8.0.18+) actually runs the statement and prints estimated and actual rows and time for each iterator:

\`\`\`sql
EXPLAIN ANALYZE
SELECT id, total FROM orders WHERE customer_id = 42 ORDER BY created_at DESC LIMIT 20;
\`\`\`

Compare \`rows=\` estimates with \`actual rows=\`. A large gap means stale statistics, a correlated predicate, or a plan chosen from a wrong assumption. \`ANALYZE TABLE orders;\` refreshes the statistics; MySQL 8 histograms help when one column's distribution is skewed.

\`EXPLAIN ANALYZE\` executes the query. On a write, wrap it and roll back:

\`\`\`sql
START TRANSACTION;
EXPLAIN ANALYZE UPDATE orders SET status = 'seen' WHERE id = 42;
ROLLBACK;
\`\`\`

The most common reason an index is ignored is an expression wrapped around the column:

\`\`\`sql
-- index on created_at cannot be used as a range
WHERE DATE(created_at) = '2026-01-01'

-- same rows, index-friendly
WHERE created_at >= '2026-01-01' AND created_at < '2026-01-02'
\`\`\`

Keep the column bare in the predicate, and the optimizer can use the index.`,
        },
        {
          id: "explain-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "An estimate can be far from the actual row count",
          source: `const plannedRows = 1000;
const actualRows = 48000;
const loops = 1;

const ratio = (actualRows * loops) / plannedRows;

console.log("planned rows:", plannedRows);
console.log("actual rows:", actualRows * loops);
console.log("estimate off by:", ratio.toFixed(1) + "x");`,
          output: [
            "planned rows: 1000",
            "actual rows: 48000",
            "estimate off by: 48.0x",
          ],
        },
        {
          id: "explain-compare",
          type: "compare",
          wrong: `SELECT id FROM orders
WHERE DATE(created_at) = '2026-01-01';`,
          right: `SELECT id FROM orders
WHERE created_at >= '2026-01-01'
  AND created_at <  '2026-01-02';`,
          why: "The left wraps the indexed column in a function, so the index cannot answer the range. The right keeps the column bare and lets the index do the work.",
        },
        {
          id: "q-plan",
          type: "question",
          ideaId: "explain-plan",
          kind: "choice",
          prompt: "Which EXPLAIN type means the whole table is scanned?",
          options: [
            { id: "all", text: "ALL" },
            { id: "ref", text: "ref" },
            { id: "range", text: "range" },
          ],
          answerId: "all",
          why: "ALL is a full table scan. ref and range use an index.",
          difficulty: 1,
        },
        {
          id: "q-actual",
          type: "question",
          ideaId: "explain-plan",
          kind: "choice",
          prompt: "How do you see the actual rows a query read, rather than the estimate?",
          options: [
            { id: "analyze", text: "EXPLAIN ANALYZE, which runs the query" },
            { id: "plain", text: "Plain EXPLAIN already shows actual rows" },
            { id: "status", text: "SHOW STATUS LIKE 'rows'" },
          ],
          answerId: "analyze",
          why: "EXPLAIN estimates from statistics. EXPLAIN ANALYZE measures by executing.",
          difficulty: 2,
          misconceptionId: "estimate",
        },
        {
          id: "q-ai-date",
          type: "question",
          ideaId: "explain-plan",
          kind: "find-bug",
          prompt:
            "AI added an index on created_at but this query still scans the table. What is wrong?",
          code: `SELECT id, total
FROM orders
WHERE YEAR(created_at) = 2026
  AND status = 'paid';`,
          options: [
            { id: "function", text: "YEAR() wraps the column, so the index cannot be used as a range" },
            { id: "order", text: "The columns must be listed in index order" },
            { id: "status", text: "status must be first in every index" },
          ],
          answerId: "function",
          why: "A function on the column hides its values from the index. Filter with a range on created_at instead.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "sys",
      title: "Turn counters into answers with the sys schema",
      simpler:
        "A car dashboard turns a hundred sensor readings into one warning light. You act on the light, not on the raw numbers.",
      blocks: [
        {
          id: "sys-1",
          type: "text",
          body: `The \`sys\` schema is a set of views over \`performance_schema\` with readable names and units. It ships with MySQL 8.

Find the expense:

\`\`\`sql
SELECT query, exec_count, total_latency, avg_latency, rows_examined_avg
FROM sys.statement_analysis
ORDER BY total_latency DESC
LIMIT 10;
\`\`\`

Find tables that are scanned:

\`\`\`sql
SELECT * FROM sys.schema_tables_with_full_table_scans
ORDER BY rows_fetched DESC;
\`\`\`

Check tables that take the most I/O:

\`\`\`sql
SELECT table_schema, table_name, rows_fetched, rows_inserted, io_read_requests
FROM sys.schema_table_statistics
ORDER BY io_read_requests DESC
LIMIT 10;
\`\`\`

Find indexes nobody uses:

\`\`\`sql
SELECT * FROM sys.schema_unused_indexes;
\`\`\`

An unused index is not free: it takes space and slows every write. Confirm over a full business cycle before dropping one, including month-end reports that may run rarely.

Other useful views:

- \`sys.innodb_buffer_stats_by_table\`: what the buffer pool holds and the hit ratio per table.
- \`sys.user_summary\`: connections, statements and I/O per user, useful when one client misbehaves.
- \`sys.latest_file_io\`: recent I/O by file, useful for a suspected disk bottleneck.
- \`sys.processlist\`: sessions with the current statement, a friendlier \`SHOW PROCESSLIST\`.

Remember the cost. Instrumentation consumes memory and CPU, and \`performance_schema\` can be tuned:

\`\`\`sql
SELECT * FROM performance_schema.setup_consumers;
SELECT * FROM performance_schema.setup_instruments WHERE NAME LIKE 'statement/%';
\`\`\`

On a host under heavy load you might disable some consumers, but do it deliberately and record why. An empty performance_schema is worse than a slightly slower server when you are debugging at 3 a.m.

Finally, measure one change at a time. Capture the top digests, change the query or index, reset the counters, and compare the same window of traffic. A tuning change judged from a different workload proves nothing.`,
        },
        {
          id: "sys-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Share of total latency points at the real culprit",
          source: `const statements = [
  { digest: "SELECT orders WHERE id = ?", totalMs: 80000 },
  { digest: "SELECT monthly report", totalMs: 900 },
];

const total = statements.reduce((sum, s) => sum + s.totalMs, 0);

for (const s of statements) {
  const share = ((s.totalMs / total) * 100).toFixed(1);
  console.log(s.digest + " -> " + share + "%");
}`,
          output: [
            "SELECT orders WHERE id = ? -> 98.9%",
            "SELECT monthly report -> 1.1%",
          ],
        },
        {
          id: "q-share",
          type: "question",
          ideaId: "metrics",
          kind: "choice",
          prompt: "Why sort digests by total latency instead of average latency?",
          options: [
            { id: "total", text: "Total shows what consumes the server, which includes frequent fast queries" },
            { id: "avg", text: "Average hides fast queries, so it is wrong" },
            { id: "count", text: "Count alone always ranks correctly" },
          ],
          answerId: "total",
          why: "A fast query called constantly can dominate total time. Average alone hides that.",
          difficulty: 2,
        },
        {
          id: "q-index",
          type: "question",
          ideaId: "overhead",
          kind: "choice",
          prompt: "What does sys.schema_unused_indexes report?",
          options: [
            { id: "unused", text: "Indexes with no recorded reads since the server started" },
            { id: "missing", text: "Indexes the optimizer wishes existed" },
            { id: "invalid", text: "Indexes that failed to build" },
          ],
          answerId: "unused",
          why: "It reads performance_schema index usage. An unused index still costs space and write time.",
          difficulty: 2,
        },
        {
          id: "q-ai-overhead",
          type: "question",
          ideaId: "overhead",
          kind: "find-bug",
          prompt:
            "AI turned on every instrument and the slow log at 0 seconds on a busy primary to 'get full visibility'. What is the problem?",
          options: [
            { id: "cost", text: "Full instrumentation and logging add load and grow files on the host serving traffic" },
            { id: "syntax", text: "long_query_time cannot be 0" },
            { id: "perm", text: "performance_schema requires the root account" },
          ],
          answerId: "cost",
          why: "Diagnostics are not free. Capture detail with a sensible threshold or on a replica, then turn it down.",
          difficulty: 2,
          misconceptionId: "always-on",
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "performance_schema digests to rank queries by total latency and rows examined",
      "EXPLAIN before and EXPLAIN ANALYZE after a rewrite",
      "The slow log with a low threshold for a short, focused investigation",
      "sys.schema_unused_indexes before adding another index",
    ],
    avoid: [
      "Trusting a one-second slow log as a complete list of expensive queries",
      "Leaving every instrument and full logging on a busy primary forever",
      "Dropping a query because it is below the threshold while it runs millions of times",
    ],
  },

  explain: {
    prompt:
      "A page takes nine seconds, the slow log is empty, and MySQL looks healthy. Explain how you would find the cost and what you would change.",
    modelAnswer:
      "An empty slow log only means no single statement crossed long_query_time. The page probably runs many fast queries. I would query performance_schema.events_statements_summary_by_digest, sorted by SUM_TIMER_WAIT, and compare SUM_ROWS_EXAMINED with SUM_ROWS_SENT to find scans. Then I would run EXPLAIN on the top shape and EXPLAIN ANALYZE to compare estimated and actual rows. If the page issues one query per widget, I would batch them or add the index the plan wants, then reset the digest table and compare the same traffic window. I would keep instrumentation on with a sensible threshold, avoid full logging on the primary, and watch for a function wrapped around an indexed column or a missing composite index.",
  },

  reviewQuestions: [
    {
      id: "r-threshold",
      ideaId: "threshold",
      kind: "choice",
      prompt: "What does long_query_time compare against?",
      options: [
        { id: "one", text: "Each individual execution" },
        { id: "total", text: "The total time for one digest" },
        { id: "cpu", text: "CPU time only" },
      ],
      answerId: "one",
      why: "The threshold is per execution. Many fast calls never appear.",
      difficulty: 1,
    },
    {
      id: "r-digest",
      ideaId: "digest",
      kind: "choice",
      prompt: "Where does performance_schema keep per-shape totals?",
      options: [
        { id: "digest", text: "events_statements_summary_by_digest" },
        { id: "slow", text: "The slow query log file" },
        { id: "binlog", text: "The binary log" },
      ],
      answerId: "digest",
      why: "The digest table aggregates normalized statements with counts and total timers.",
      difficulty: 1,
    },
    {
      id: "r-analyze",
      ideaId: "explain-plan",
      kind: "choice",
      prompt: "What extra does EXPLAIN ANALYZE give over plain EXPLAIN?",
      options: [
        { id: "actual", text: "Actual rows and time from running the query" },
        { id: "index", text: "A list of missing indexes" },
        { id: "lock", text: "The locks the statement would take" },
      ],
      answerId: "actual",
      why: "It executes the statement, so it reports measured rows and loops alongside the estimate.",
      difficulty: 2,
    },
    {
      id: "r-unused",
      ideaId: "overhead",
      kind: "choice",
      prompt: "Why can an unused index still hurt?",
      options: [
        { id: "write", text: "It costs storage and must be maintained on every write" },
        { id: "read", text: "It forces every read to use it" },
        { id: "lock", text: "It blocks the optimizer from using other indexes" },
      ],
      answerId: "write",
      why: "Index maintenance is paid on writes even if no query reads it.",
      difficulty: 2,
    },
    {
      id: "r-rank",
      ideaId: "metrics",
      kind: "choice",
      prompt: "Which ranking finds the query that consumes the most server time?",
      options: [
        { id: "sum", text: "Sort by total latency, then inspect rows examined" },
        { id: "max", text: "Sort by maximum single latency" },
        { id: "first", text: "Take the first entry in the slow log" },
      ],
      answerId: "sum",
      why: "Total latency accounts for frequency. Peak latency finds only the most dramatic single call.",
      difficulty: 1,
      misconceptionId: "slowest",
    },
  ],

  summary: [
    "The slow log records single executions over a threshold, so frequent fast queries stay invisible",
    "performance_schema groups normalized statements by digest with counts, total time and rows",
    "Rank by total latency and rows examined, not by the slowest single call",
    "EXPLAIN estimates the plan; EXPLAIN ANALYZE runs it and reports actual rows",
    "Use the sys schema views, and keep instrumentation costs in mind on a busy primary",
  ],

  sources: [
    { label: "MySQL: The Slow Query Log", url: "https://dev.mysql.com/doc/refman/8.0/en/slow-query-log.html" },
    { label: "MySQL: Statement Summary Tables", url: "https://dev.mysql.com/doc/refman/8.0/en/performance-schema-statement-summary-tables.html" },
    { label: "MySQL: EXPLAIN Output Format", url: "https://dev.mysql.com/doc/refman/8.0/en/explain-output.html" },
    { label: "MySQL: The sys Schema", url: "https://dev.mysql.com/doc/refman/8.0/en/sys-schema.html" },
  ],
};
