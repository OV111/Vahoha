// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model row versions in JS; SQL
// is shown as plain code.
export default {
  topicId: "pg-vacuum",
  title: "VACUUM, ANALYZE and autovacuum",
  mystery:
    "A table held twenty thousand orders and used forty gigabytes. Every row had been updated a dozen times, and none of the old versions had ever been removed.",

  minutes: 35,
  lang: "js",
  requires: ["db-indexes"],

  shortAnswer:
    "An UPDATE in PostgreSQL writes a new row version and leaves the old one dead. VACUUM marks that space reusable; it does not return it to the operating system. VACUUM FULL rewrites the table and returns disk, but it takes an exclusive lock, so it is not routine maintenance. ANALYZE samples rows to update planner statistics, and stale statistics cause bad plans. Autovacuum runs both automatically, but long transactions, replication slots and per-table thresholds can hold it back. Monitor dead tuples, last autovacuum and transaction age.",

  ideas: [
    { id: "versions", text: "An UPDATE writes a new row version; the old version is dead until vacuum removes it" },
    { id: "reuse", text: "Plain VACUUM marks space reusable inside the table but does not shrink the file on disk" },
    { id: "stats", text: "ANALYZE samples rows so the planner can estimate selectivity and choose a plan" },
    { id: "blockers", text: "Long transactions and replication slots keep old versions visible and block cleanup" },
    { id: "freeze", text: "Vacuum freezes old row versions so transaction ids can be reused without wraparound" },
  ],

  misconceptions: [
    {
      id: "full-routine",
      belief: "VACUUM FULL is just a stronger VACUUM, so run it regularly",
      correction:
        "VACUUM FULL rewrites the whole table under an exclusive lock and needs free disk equal to the table. It is a maintenance operation for severe bloat, not a scheduled task.",
    },
    {
      id: "autovacuum-off",
      belief: "Autovacuum can be disabled to reduce load",
      correction:
        "Without it, dead tuples accumulate, plans degrade and transaction ids approach wraparound, which forces a shutdown to protect data. Tune it per table instead of turning it off.",
    },
    {
      id: "analyze-rebuild",
      belief: "ANALYZE rebuilds indexes or removes dead rows",
      correction:
        "ANALYZE only refreshes statistics. VACUUM removes dead rows, and REINDEX rebuilds an index.",
    },
  ],

  sections: [
    {
      id: "versions",
      title: "Updates leave old versions behind",
      simpler:
        "Editing a page in a notebook by gluing a new page on top. Readers can still see the old page until someone removes the glue and the old sheet.",
      blocks: [
        {
          id: "versions-1",
          type: "text",
          body: `PostgreSQL uses **MVCC**: a reader sees a consistent snapshot while writers keep working. The cost is that an \`UPDATE\` does not edit a row in place.

\`\`\`sql
UPDATE orders SET status = 'paid' WHERE id = 42;
\`\`\`

That writes a new row version and marks the previous one dead. The old version stays on disk until \`VACUUM\` removes it, because a transaction that started earlier may still need to see it.

\`\`\`sql
SELECT relname, n_live_tup, n_dead_tup, last_autovacuum, last_autoanalyze
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 10;
\`\`\`

A high \`n_dead_tup\` on a churning table is normal between vacuums. The problem is when it keeps growing.

A **HOT update** is cheaper: if no indexed column changed and the page has free space, the new version goes on the same page and indexes do not need new entries. Leaving some free space per page, for example \`fillfactor = 90\`, makes HOT updates more likely on update-heavy tables.

Delete behaves the same way: the row disappears from new snapshots but the space is still occupied.

So a table's physical size is not its row count. It is live rows plus dead versions plus free space reserved for future versions.`,
        },
        {
          id: "versions-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Live rows plus dead versions on disk",
          source: `const liveRows = 20000;
const updatesPerRow = 12;

const deadVersions = liveRows * (updatesPerRow - 1);
const versionsOnDisk = liveRows + deadVersions;

console.log("live rows:", liveRows);
console.log("dead versions:", deadVersions);
console.log("versions on disk before vacuum:", versionsOnDisk);`,
          output: [
            "live rows: 20000",
            "dead versions: 220000",
            "versions on disk before vacuum: 240000",
          ],
        },
        {
          id: "q-version",
          type: "question",
          ideaId: "versions",
          kind: "choice",
          prompt: "What happens to the old row when an UPDATE commits?",
          options: [
            { id: "dead", text: "It is marked dead and stays until vacuum removes it" },
            { id: "gone", text: "It is deleted from disk immediately" },
            { id: "index", text: "It is moved into the index" },
          ],
          answerId: "dead",
          why: "An older transaction may still need to see it. The version is reclaimed later, not at commit.",
          difficulty: 1,
        },
        {
          id: "q-hot",
          type: "question",
          ideaId: "versions",
          kind: "choice",
          prompt: "What makes a HOT update cheaper?",
          options: [
            { id: "no-index", text: "No indexed column changes and the page has free space" },
            { id: "small", text: "The row has fewer than ten columns" },
            { id: "vacuum", text: "A VACUUM runs before every update" },
          ],
          answerId: "no-index",
          why: "A HOT update keeps the new version on the same page and adds no index entries. Leaving fillfactor room helps.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "vacuum",
      title: "What VACUUM does, and what it does not",
      simpler:
        "Clearing a storeroom makes the space usable again. It does not make the building smaller. Knocking down a wall to build a smaller room is a different job.",
      blocks: [
        {
          id: "vacuum-1",
          type: "text",
          body: `\`\`\`sql
VACUUM orders;
\`\`\`

Plain \`VACUUM\` removes dead versions and marks their space reusable by future rows **in the same table**. The file size usually does not change, because the space stays allocated. That is fine: the next inserts and updates reuse it.

\`\`\`sql
VACUUM (VERBOSE, ANALYZE) orders;
\`\`\`

Adding \`ANALYZE\` also refreshes statistics. \`VERBOSE\` reports dead rows removed and pages visited.

\`VACUUM FULL\` is a different operation:

\`\`\`sql
VACUUM FULL orders;
\`\`\`

It rewrites the table into a new file with no dead space, then replaces the old one. It takes an **ACCESS EXCLUSIVE** lock, so reads and writes wait. It also needs free disk roughly equal to the table. On a large busy table that is an outage, not maintenance.

When you need the disk back without a long lock:

- **\`pg_repack\`** rebuilds a table online with triggers to capture changes.
- **A new table plus a swap** in a controlled migration, if the application can pause briefly.
- **Partitioning**, so old data can be dropped instead of vacuumed.

Vacuum also **freezes** old versions. PostgreSQL transaction ids are finite, and freezing marks a row as old enough that it is visible to everyone. If freezing falls behind, the database approaches wraparound and stops accepting writes to protect itself.

\`\`\`sql
SELECT relname, age(relfrozenxid) AS xid_age
FROM pg_class
WHERE relkind = 'r'
ORDER BY xid_age DESC
LIMIT 5;
\`\`\`

A rising \`xid_age\` on one table is a vacuum problem, not a disk problem.`,
        },
        {
          id: "vacuum-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Vacuum makes space reusable; it does not shrink the file",
          source: `let pages = 100;
let reusablePages = 0;

for (let i = 0; i < 30; i++) {
  reusablePages++;
}

console.log("pages in the file after vacuum:", pages);
console.log("pages reusable for new rows:", reusablePages);
console.log("file shrinks to:", pages - reusablePages);`,
          output: [
            "pages in the file after vacuum: 100",
            "pages reusable for new rows: 30",
            "file shrinks to: 70",
          ],
        },
        {
          id: "vacuum-compare",
          type: "compare",
          wrong: `VACUUM FULL orders;
-- run every night at 02:00`,
          right: `VACUUM (ANALYZE) orders;
-- routine: reclaim space for reuse
-- VACUUM FULL only for measured bloat, during a window,
-- or use pg_repack for an online rebuild`,
          why: "VACUUM FULL locks the table and rewrites it. Plain VACUUM plus ANALYZE is the routine job; a full rewrite is a deliberate maintenance operation.",
        },
        {
          id: "q-full",
          type: "question",
          ideaId: "reuse",
          kind: "choice",
          prompt: "After a plain VACUUM removes 80,000 dead rows, what happens to the disk file?",
          options: [
            { id: "same", text: "It usually stays the same size; the space becomes reusable" },
            { id: "shrink", text: "It shrinks by exactly 80,000 rows" },
            { id: "delete", text: "It is deleted and recreated" },
          ],
          answerId: "same",
          why: "Plain VACUUM keeps the allocated space for future rows. VACUUM FULL is what rewrites the file smaller.",
          difficulty: 1,
        },
        {
          id: "q-lock",
          type: "question",
          ideaId: "reuse",
          kind: "choice",
          prompt: "Why is VACUUM FULL dangerous at peak time?",
          options: [
            { id: "lock", text: "It takes an ACCESS EXCLUSIVE lock and rewrites the table" },
            { id: "stats", text: "It deletes the statistics" },
            { id: "index", text: "It drops every index" },
          ],
          answerId: "lock",
          why: "The rewrite blocks reads and writes for its duration and needs extra disk. Schedule it or use an online rebuild.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "analyze",
      title: "ANALYZE feeds the planner",
      simpler:
        "A delivery driver estimates the route from a sample of addresses. If the sample is old and the city has changed, the estimate is wrong and the route is bad.",
      blocks: [
        {
          id: "analyze-1",
          type: "text",
          body: `The planner chooses a join order and an index by estimating how many rows a condition returns. Those estimates come from **statistics**:

\`\`\`sql
ANALYZE orders;
\`\`\`

\`ANALYZE\` samples rows and records things like how many distinct values a column has, how skewed they are, and the most common values. With good statistics, the planner knows that \`status = 'paid'\` matches most rows and chooses a sequential scan, while \`status = 'refunded'\` matches few and uses an index.

With stale statistics, both look the same. The result is a plan that is valid but slow: a nested loop over a million rows, or an index scan that reads more pages than the table.

Statistics go stale when:

- a bulk load adds many rows and nobody runs \`ANALYZE\`;
- data distribution changes, such as a new status that becomes common;
- a table is truncated and refilled;
- a migration copies data into a new table.

Autovacuum includes an analyze pass, triggered by \`autovacuum_analyze_threshold\` plus \`autovacuum_analyze_scale_factor\`. On a large table the default 10 percent can be a long wait, so run \`ANALYZE\` yourself after a big change.

\`\`\`sql
ANALYZE VERBOSE orders;
\`\`\`

A frequent question is why a query suddenly changed plan after a deploy. Often the data changed, autovacuum analyzed at a different moment, or a new column has no statistics yet. Compare \`EXPLAIN (ANALYZE, BUFFERS)\` with the estimates, not only the actual time.`,
        },
        {
          id: "analyze-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Stale estimates choose the wrong plan",
          source: `const actualMatches = 900000;
const staleEstimate = 100;
const freshEstimate = 900000;
const indexThreshold = 1000;

const choosePlan = (estimate) =>
  estimate < indexThreshold ? "index scan" : "sequential scan";

console.log("plan from stale statistics:", choosePlan(staleEstimate));
console.log("plan from fresh statistics:", choosePlan(freshEstimate));
console.log("rows actually matched:", actualMatches);`,
          output: [
            "plan from stale statistics: index scan",
            "plan from fresh statistics: sequential scan",
            "rows actually matched: 900000",
          ],
        },
        {
          id: "q-analyze",
          type: "question",
          ideaId: "stats",
          kind: "choice",
          prompt: "When should you run ANALYZE manually?",
          options: [
            { id: "bulk", text: "After a bulk load or a migration that changes row counts" },
            { id: "never", text: "Never; autovacuum handles every case immediately" },
            { id: "index", text: "Only after creating an index" },
          ],
          answerId: "bulk",
          why: "Autovacuum analyzes eventually. A large change needs statistics now, before the next important query.",
          difficulty: 1,
        },
        {
          id: "q-stats",
          type: "question",
          ideaId: "stats",
          kind: "choice",
          prompt: "A query got slower after a deploy but the SQL did not change. What is a likely cause?",
          options: [
            { id: "plan", text: "Changed data or statistics led the planner to a different plan" },
            { id: "cache", text: "PostgreSQL forgot how to parse the query" },
            { id: "index", text: "Indexes stop working after a deploy" },
          ],
          answerId: "plan",
          why: "Plans depend on estimates. New data distribution or a fresh analyze can flip the chosen plan.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "operate",
      title: "Keep autovacuum working",
      simpler:
        "A cleaner comes every night, but if a door is jammed open, the room is never really empty. Fix the door before blaming the cleaner.",
      blocks: [
        {
          id: "operate-1",
          type: "text",
          body: `Autovacuum is on by default and runs several workers. The common failures are not "autovacuum is off" but "autovacuum cannot finish".

**Long transactions.** A transaction that stays open keeps its snapshot, and vacuum cannot remove row versions that snapshot can still see.

\`\`\`sql
SELECT pid, state, xact_start, now() - xact_start AS age, query
FROM pg_stat_activity
WHERE xact_start IS NOT NULL
ORDER BY xact_start
LIMIT 5;
\`\`\`

An idle-in-transaction connection from a reporting tool, or a forgotten \`BEGIN\`, can hold cleanup back for hours. Set \`idle_in_transaction_session_timeout\` and close reporting connections.

**Replication slots.** A slot that no consumer is advancing retains WAL and old catalogs. Check \`pg_replication_slots\` and \`restart_lsn\`.

**Thresholds.** The default trigger is 50 dead rows plus 20 percent of the table. On a 50-million-row table that is 10 million dead rows before autovacuum starts. Per-table settings are better:

\`\`\`sql
ALTER TABLE orders SET (
  autovacuum_vacuum_scale_factor = 0.02,
  autovacuum_analyze_scale_factor = 0.01
);
\`\`\`

**Monitoring.** Watch dead tuples per table, the age of \`relfrozenxid\`, and whether \`last_autovacuum\` is recent on tables that churn. Alert before wraparound, not after.

**Index bloat.** Vacuum leaves space in indexes too. A bloated index reads more pages per lookup; \`REINDEX CONCURRENTLY\` rebuilds it without blocking writes.

Autovacuum is not a background detail you can ignore. It is one of the mechanisms that keeps the database correct as well as fast.`,
        },
        {
          id: "operate-case",
          type: "realCase",
          title: "The reporting connection that filled the disk",
          situation:
            "A nightly report opened a transaction, read a large table and then waited for a user to download the file, sometimes for hours. The orders table was updated all day.",
          problem:
            "Disk usage grew every week and queries slowed. Autovacuum ran, but dead tuples on orders kept climbing and the table reached terabyte size for a few million rows.",
          cause:
            "The open report transaction held an old snapshot. Vacuum could not remove any row version newer than that snapshot, so a day of updates stayed on disk.",
          fix:
            "The report was changed to read from a replica or a materialized view and to close its transaction. `idle_in_transaction_session_timeout` was set, and the team added an alert on transaction age and dead tuples per table.",
        },
        {
          id: "q-ai-autovacuum",
          type: "question",
          ideaId: "blockers",
          kind: "find-bug",
          prompt:
            "AI disabled autovacuum on a busy table to reduce CPU, and a few weeks later the database refused writes with a wraparound warning. What was wrong?",
          code: `ALTER TABLE events SET (autovacuum_enabled = false);`,
          options: [
            { id: "wraparound", text: "Without vacuum, transaction ids age toward wraparound and dead tuples pile up" },
            { id: "index", text: "The table loses its indexes when autovacuum is off" },
            { id: "backup", text: "Backups cannot run without autovacuum" },
          ],
          answerId: "wraparound",
          why: "Autovacuum also freezes old rows. Disabling it removes both cleanup and protection, and wraparound forces the server to stop writes.",
          difficulty: 2,
        },
        {
          id: "q-blocker",
          type: "question",
          ideaId: "blockers",
          kind: "choice",
          prompt: "A long idle-in-transaction session is open. What does it do to vacuum?",
          options: [
            { id: "blocks", text: "It keeps an old snapshot visible, so vacuum cannot remove newer dead rows" },
            { id: "speeds", text: "It makes vacuum faster by caching pages" },
            { id: "nothing", text: "Nothing; vacuum ignores open transactions" },
          ],
          answerId: "blocks",
          why: "Cleanup must preserve rows that any open snapshot can still see. Long transactions are a common cause of bloat.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Per-table autovacuum thresholds on large or high-churn tables",
      "ANALYZE after a bulk load, migration or large data change",
      "Monitoring dead tuples, last autovacuum and relfrozenxid age",
      "REINDEX CONCURRENTLY or pg_repack for measured index or table bloat",
    ],
    avoid: [
      "Scheduling VACUUM FULL on a busy table",
      "Disabling autovacuum to save CPU",
      "Leaving reporting or admin sessions idle in transaction",
    ],
  },

  explain: {
    prompt:
      "A table with a few million rows is hundreds of gigabytes, and queries slow down each week. Explain what you would check and what you would do.",
    modelAnswer:
      "I would start with pg_stat_user_tables for dead tuples, last autovacuum and last autoanalyze, and pg_stat_activity for long or idle transactions that hold back cleanup. If dead tuples are high and vacuum is recent, a snapshot or replication slot is probably blocking removal. I would also check the autovacuum thresholds, because 20 percent of a large table is a lot of dead rows. For a one-off reclaim I would avoid VACUUM FULL during traffic and use pg_repack or a scheduled window. Then I would set per-table scale factors, close or time out the long sessions, run ANALYZE after any large data change, and alert on dead tuples and relfrozenxid age so the next growth is visible early.",
  },

  reviewQuestions: [
    {
      id: "r-dead",
      ideaId: "versions",
      kind: "choice",
      prompt: "Why does an UPDATE leave the old row version on disk?",
      options: [
        { id: "snapshot", text: "An older transaction may still need to see it" },
        { id: "backup", text: "It is kept for the next backup" },
        { id: "index", text: "Indexes cannot store a changed value" },
      ],
      answerId: "snapshot",
      why: "MVCC keeps a consistent view for readers. The old version becomes removable once no snapshot needs it.",
      difficulty: 1,
    },
    {
      id: "r-reuse",
      ideaId: "reuse",
      kind: "choice",
      prompt: "What does plain VACUUM do with the space it frees?",
      options: [
        { id: "reuse", text: "Marks it reusable for future rows in the same table" },
        { id: "os", text: "Returns it to the operating system immediately" },
        { id: "index", text: "Moves it into the indexes" },
      ],
      answerId: "reuse",
      why: "The file keeps the space. That is why the table does not shrink after a normal vacuum.",
      difficulty: 1,
    },
    {
      id: "r-analyze",
      ideaId: "stats",
      kind: "choice",
      prompt: "What does ANALYZE update?",
      options: [
        { id: "stats", text: "Planner statistics from a sample of rows" },
        { id: "rows", text: "The table's row versions" },
        { id: "indexes", text: "The index files" },
      ],
      answerId: "stats",
      why: "ANALYZE changes estimates. VACUUM changes row storage, and REINDEX changes index files.",
      difficulty: 1,
    },
    {
      id: "r-blocker",
      ideaId: "blockers",
      kind: "choice",
      prompt: "Which session most directly prevents vacuum from cleaning dead rows?",
      options: [
        { id: "idle", text: "One idle in transaction with an old snapshot" },
        { id: "fast", text: "A short query that finishes in milliseconds" },
        { id: "read", text: "A read-only query on another table" },
      ],
      answerId: "idle",
      why: "An old snapshot makes versions newer than it still visible, so vacuum must keep them.",
      difficulty: 2,
    },
  ],

  summary: [
    "Updates write new row versions and leave dead ones until vacuum",
    "Plain VACUUM reuses space inside the table; VACUUM FULL rewrites it under a heavy lock",
    "ANALYZE refreshes the statistics the planner uses to choose a plan",
    "Long transactions and replication slots block cleanup and cause bloat",
    "Autovacuum also freezes rows; monitor dead tuples and transaction age",
  ],

  sources: [
    { label: "PostgreSQL: Routine Vacuuming", url: "https://www.postgresql.org/docs/current/routine-vacuuming.html" },
    { label: "PostgreSQL: VACUUM", url: "https://www.postgresql.org/docs/current/sql-vacuum.html" },
    { label: "PostgreSQL: ANALYZE", url: "https://www.postgresql.org/docs/current/sql-analyze.html" },
    { label: "PostgreSQL: Monitoring Autovacuum", url: "https://www.postgresql.org/docs/current/monitoring-stats.html" },
  ],
};
