// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model caching and logging in
// JS; SQL is shown as plain code.
export default {
  topicId: "mysql-innodb",
  title: "InnoDB: buffer pool and redo log",
  mystery:
    "Sixty-four GB of RAM, yet every read came from disk — the buffer pool was still at its default size and nobody changed it. Why does that matter?",

  minutes: 35,
  lang: "js",
  requires: ["db-query-execution"],

  shortAnswer:
    "InnoDB keeps data and index pages in the buffer pool, so a cached read never touches disk. A write changes the page in memory and appends to the redo log; the commit is durable once the redo record is flushed, even though the data page is written later. Undo records hold the previous versions needed for rollback and consistent reads. The buffer pool size is the biggest memory lever, and innodb_flush_log_at_trx_commit decides how much committed work a crash can lose.",

  ideas: [
    { id: "buffer-pool", text: "The buffer pool caches pages in memory; a hit avoids disk, a miss reads the page in" },
    { id: "redo", text: "Changes are appended to the redo log first, so commit does not wait for the data page" },
    { id: "undo", text: "Undo records hold old row versions for rollback and consistent reads" },
    { id: "flush", text: "Dirty pages are flushed in the background; the redo log bounds how much recovery can replay" },
    { id: "durability", text: "innodb_flush_log_at_trx_commit=1 fsyncs every commit; lower values trade committed data for speed" },
  ],

  misconceptions: [
    {
      id: "os-cache",
      belief: "The operating system page cache makes the buffer pool size irrelevant",
      correction:
        "InnoDB looks up pages in its own buffer pool and manages dirty pages and eviction itself. A small pool means repeated disk reads even when the OS has free memory.",
    },
    {
      id: "flush-free",
      belief: "Setting innodb_flush_log_at_trx_commit=0 is a free speedup",
      correction:
        "It stops flushing the redo log at commit. A crash can lose the last second of committed transactions, which is data loss, not just slower recovery.",
    },
    {
      id: "all-ram",
      belief: "The buffer pool should take all available RAM",
      correction:
        "Connections, per-session buffers, the OS and backups also need memory. Leave headroom, especially on a host that runs other processes.",
    },
  ],

  sections: [
    {
      id: "buffer-pool",
      title: "The buffer pool is where reads happen",
      simpler:
        "A librarian keeps the most-used books on a desk within reach. Fetching from the shelves takes minutes; picking a book off the desk takes seconds.",
      blocks: [
        {
          id: "buffer-pool-1",
          type: "text",
          body: `InnoDB stores data in **pages**, usually 16 KB. The buffer pool is a cache of those pages in memory.

\`\`\`sql
SHOW VARIABLES LIKE 'innodb_buffer_pool_size';
SHOW STATUS LIKE 'Innodb_buffer_pool_read_requests';
SHOW STATUS LIKE 'Innodb_buffer_pool_reads';
\`\`\`

- \`read_requests\` counts logical page reads.
- \`reads\` counts logical reads that had to go to disk.

The ratio tells you whether the working set fits:

\`\`\`text
hit ratio = 1 - reads / read_requests
\`\`\`

A query that finds its pages in the pool touches memory. A query that misses reads from disk, which is thousands of times slower. The first query after a restart is always a miss; that is why a warm server feels different from a cold one.

The pool is also where writes happen. An \`UPDATE\` changes the page in memory and marks it **dirty**. The page is flushed later. That is why a write can commit before the data file on disk contains the new row: the redo log makes the commit durable.

Eviction uses a variation of LRU. Full table scans can push useful pages out, which is one reason a large report can slow unrelated queries. MySQL 8 tracks this with the young and old sublists so a scan does not evict the whole hot set.

Sizing: start at 60 to 75 percent of RAM on a dedicated database host. Watch the hit ratio and disk reads, not just the percentage.`,
        },
        {
          id: "buffer-pool-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A cache hit ratio from logical reads",
          source: `const readRequests = 1000000;
const diskReads = 15000;

const hitRatio = (1 - diskReads / readRequests) * 100;

console.log("logical reads:", readRequests);
console.log("reads from disk:", diskReads);
console.log("hit ratio:", hitRatio.toFixed(1) + "%");`,
          output: [
            "logical reads: 1000000",
            "reads from disk: 15000",
            "hit ratio: 98.5%",
          ],
        },
        {
          id: "buffer-pool-case",
          type: "realCase",
          title: "64 GB of RAM and a 128 MB cache",
          situation:
            "A database host was upgraded to 64 GB of RAM. The team expected queries to speed up, but read latency barely moved and disk reads stayed high.",
          problem:
            "The buffer pool was still 128 MB, the default from the initial install. Almost every page load went to disk, while most of the new RAM sat unused by the database.",
          cause:
            "Nothing scales automatically with the host. The pool size is a configuration value, and it had never been raised, so the working set never fit.",
          fix:
            "The team raised innodb_buffer_pool_size to 44 GB, left headroom for connections and the OS, and restarted during a window. Disk reads fell sharply, read latency dropped, and the hit ratio became a monitored signal.",
        },
        {
          id: "q-pool",
          type: "question",
          ideaId: "buffer-pool",
          kind: "choice",
          prompt: "A read finds its page in the buffer pool. What happens?",
          options: [
            { id: "memory", text: "It is served from memory without a disk read" },
            { id: "redo", text: "It waits for the redo log to flush" },
            { id: "undo", text: "It reads the undo log instead" },
          ],
          answerId: "memory",
          why: "The buffer pool is the page cache. A hit avoids the data file entirely.",
          difficulty: 1,
        },
        {
          id: "q-pool-size",
          type: "question",
          ideaId: "buffer-pool",
          kind: "choice",
          prompt: "Why not set innodb_buffer_pool_size to 100 percent of RAM?",
          options: [
            { id: "headroom", text: "Connections, the OS and backups need memory too" },
            { id: "limit", text: "The variable cannot exceed 1 GB" },
            { id: "durability", text: "A larger pool weakens crash safety" },
          ],
          answerId: "headroom",
          why: "The host needs memory outside InnoDB. Leaving headroom avoids swapping and out-of-memory kills.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "redo",
      title: "Commit writes the log, not the page",
      simpler:
        "A shop writes each sale in a receipt book before restocking the shelf. The receipt book is enough to prove the sale even if the shelf is updated later.",
      blocks: [
        {
          id: "redo-1",
          type: "text",
          body: `A committed transaction must survive a crash. InnoDB does not write every changed page at commit; it writes a **redo log record** describing the change.

\`\`\`text
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;   -- redo flushed, data pages may still be dirty
\`\`\`

The sequence is:

1. Change the pages in the buffer pool.
2. Append redo records for the changes.
3. Flush the redo log according to \`innodb_flush_log_at_trx_commit\`.
4. Return success to the client.
5. Flush dirty pages later, in the background.

If the server crashes after step 4, recovery reads the redo log and replays the change. The data file was behind, but the log was ahead.

The setting controls the guarantee:

| Value | On commit | Crash can lose |
| --- | --- | --- |
| \`1\` | fsync the log | Nothing committed |
| \`0\` | Write to log buffer, flush about once a second | Up to a second of commits |
| \`2\` | Write to the OS, fsync about once a second | Up to a second if the OS also crashes |

\`1\` is the safe default. \`2\` is a common compromise: it survives a MySQL crash but not a power loss. \`0\` is for data you can rebuild.

The redo log is a ring of files. Its size (\`innodb_redo_log_capacity\` in MySQL 8.0.30 and later) bounds how far dirty pages can fall behind and how long recovery can take. Too small a log forces frequent checkpoints and limits write throughput. Too large a log makes crash recovery slow.`,
        },
        {
          id: "redo-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Group commit turns many fsyncs into fewer",
          source: `const commits = 1000;
const groupSize = 100;

const fsyncsWithoutGrouping = commits;
const fsyncsWithGrouping = Math.ceil(commits / groupSize);

console.log("commits:", commits);
console.log("fsyncs without group commit:", fsyncsWithoutGrouping);
console.log("fsyncs with group commit:", fsyncsWithGrouping);`,
          output: [
            "commits: 1000",
            "fsyncs without group commit: 1000",
            "fsyncs with group commit: 10",
          ],
        },
        {
          id: "q-commit",
          type: "question",
          ideaId: "redo",
          kind: "choice",
          prompt: "What makes a committed transaction durable before its data page is written?",
          options: [
            { id: "redo", text: "The redo log record is flushed to disk" },
            { id: "undo", text: "The undo log is deleted" },
            { id: "buffer", text: "The page stays in the buffer pool" },
          ],
          answerId: "redo",
          why: "Recovery replays the redo log. The data page can lag behind the commit.",
          difficulty: 1,
        },
        {
          id: "q-flush",
          type: "question",
          ideaId: "durability",
          kind: "choice",
          prompt: "A team sets innodb_flush_log_at_trx_commit=0 for speed. What is the trade?",
          options: [
            { id: "loss", text: "A crash can lose up to about a second of committed transactions" },
            { id: "corrupt", text: "The redo log becomes unreadable" },
            { id: "none", text: "No trade; the setting only affects reads" },
          ],
          answerId: "loss",
          why: "Commit no longer fsyncs the log. The server acknowledges work it may not have persisted.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "undo",
      title: "Undo records and consistent reads",
      simpler:
        "A document keeps each revision. You can roll back to an earlier draft, and a reader who opened the file earlier keeps seeing the version they opened.",
      blocks: [
        {
          id: "undo-1",
          type: "text",
          body: `Every change also writes an **undo record** with the previous value. Undo serves two jobs.

**Rollback.** \`ROLLBACK\` reverses the transaction using the undo records. Nothing in the data file needs to be restored from a backup.

**Consistent reads.** InnoDB uses undo to reconstruct an older version of a row for a transaction whose snapshot started before the change.

\`\`\`text
transaction A: BEGIN; SELECT balance FROM accounts WHERE id = 1;  -- 100
transaction B: UPDATE accounts SET balance = 50 WHERE id = 1; COMMIT;
transaction A: SELECT balance FROM accounts WHERE id = 1;  -- still 100
\`\`\`

At \`REPEATABLE READ\`, transaction A keeps seeing its snapshot. The current row says 50; undo holds the version that says 100, and A is shown that.

Undo lives in the undo tablespaces and grows with long-running transactions. A transaction that stays open for hours prevents purge from removing old undo, and the tablespace grows on disk. That is one reason an idle-in-transaction session is expensive.

Purge is the background thread that removes undo once no snapshot needs it. If purge falls behind, history list length rises:

\`\`\`sql
SHOW ENGINE INNODB STATUS;
-- look for History list length under TRANSACTIONS
\`\`\`

A rising history list is a sign of long transactions or a purge bottleneck. It is the InnoDB cousin of PostgreSQL's dead tuples: old versions waiting to be cleaned.`,
        },
        {
          id: "undo-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "An older snapshot still sees the old value",
          source: `const versions = [
  { version: 1, balance: 100 },
  { version: 2, balance: 50 },
];

const snapshotVersion = 1;
const visible = versions
  .filter((row) => row.version <= snapshotVersion)
  .at(-1);

console.log("current balance:", versions.at(-1).balance);
console.log("snapshot sees:", visible.balance);
console.log("versions retained:", versions.length);`,
          output: [
            "current balance: 50",
            "snapshot sees: 100",
            "versions retained: 2",
          ],
        },
        {
          id: "q-undo",
          type: "question",
          ideaId: "undo",
          kind: "choice",
          prompt: "What does an undo record hold?",
          options: [
            { id: "previous", text: "The previous value needed for rollback or an older snapshot" },
            { id: "next", text: "The next value the row will have" },
            { id: "index", text: "A copy of the index page" },
          ],
          answerId: "previous",
          why: "Undo reverses a change and rebuilds the version a snapshot should see.",
          difficulty: 1,
        },
        {
          id: "q-history",
          type: "question",
          ideaId: "undo",
          kind: "choice",
          prompt: "What does a rising InnoDB history list length usually indicate?",
          options: [
            { id: "long", text: "Old versions are waiting because a transaction or purge is behind" },
            { id: "disk", text: "The disk is full" },
            { id: "index", text: "An index is missing" },
          ],
          answerId: "long",
          why: "The history list counts undo not yet purged. Long transactions keep old versions alive.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "tuning",
      title: "Sizing the pool and reading the signals",
      simpler:
        "A kitchen has one fridge. Filling it with everything leaves no room to move, and buying a second one does not help if the door stays open.",
      blocks: [
        {
          id: "tuning-1",
          type: "text",
          body: `Sizing is a budget, not a single number.

**Buffer pool.** 60 to 75 percent of RAM on a dedicated host. Increase while disk reads fall; stop when the hit ratio plateaus.

**Per-connection memory.** Each connection can allocate sort, join and read buffers. \`max_connections\` times those buffers is a worst case:

\`\`\`sql
SHOW VARIABLES LIKE 'max_connections';
SHOW VARIABLES LIKE 'sort_buffer_size';
SHOW VARIABLES LIKE 'join_buffer_size';
\`\`\`

Two hundred connections with large per-session buffers can exceed the buffer pool itself, especially during a spike.

**Redo log.** \`innodb_redo_log_capacity\` controls the ring. A small log causes checkpoints too often; a very large one lengthens recovery. Watch \`Innodb_os_log_written\` and checkpoint age rather than guessing.

**Dirty page flushing.** \`innodb_io_capacity\` tells InnoDB how much I/O the device can handle. Leaving it at the default on fast NVMe storage underuses the disk; setting it too high saturates it.

**Doublewrite.** InnoDB writes pages to a doublewrite buffer before their final location, so a torn 16 KB page can be recovered. It costs write bandwidth. \`innodb_doublewrite=OFF\` is only reasonable when the storage guarantees atomic writes and you accept the risk.

Signals to watch:

- \`Innodb_buffer_pool_reads\` growing relative to requests;
- checkpoint age near the redo capacity;
- history list length;
- log waits and fsync stalls in \`SHOW ENGINE INNODB STATUS\`.

Tune one variable at a time and measure. A change that improves one workload can hurt another, and a restart clears the cache, so compare warm results.`,
        },
        {
          id: "tuning-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A memory budget with headroom",
          source: `const ramGb = 16;
const bufferPoolGb = 12;
const connections = 200;
const perConnectionGb = 0.004;

const connectionMemory = connections * perConnectionGb;
const headroom = ramGb - bufferPoolGb - connectionMemory;

console.log("buffer pool:", bufferPoolGb, "GB");
console.log("connections:", connectionMemory.toFixed(1), "GB");
console.log("headroom:", headroom.toFixed(1), "GB");`,
          output: [
            "buffer pool: 12 GB",
            "connections: 0.8 GB",
            "headroom: 3.2 GB",
          ],
        },
        {
          id: "tuning-compare",
          type: "compare",
          wrong: `innodb_flush_log_at_trx_commit = 0
innodb_buffer_pool_size = 128M`,
          right: `innodb_flush_log_at_trx_commit = 1
innodb_buffer_pool_size = 48G   # on a 64 GB dedicated host`,
          why: "The left is fast and unsafe: commits are not flushed and the cache is tiny. The right keeps durability and gives the working set room, while leaving headroom for the OS and connections.",
        },
        {
          id: "q-ai-flush",
          type: "question",
          ideaId: "durability",
          kind: "find-bug",
          prompt:
            "AI tuned this server for a payments database and reported a large write speedup. What is the problem?",
          code: `[mysqld]
innodb_flush_log_at_trx_commit = 0
sync_binlog = 0`,
          options: [
            { id: "loss", text: "A crash can lose committed payments; use 1 for the log and binlog" },
            { id: "memory", text: "The settings use too much memory" },
            { id: "syntax", text: "The values must be quoted" },
          ],
          answerId: "loss",
          why: "Both settings stop forcing durable writes at commit. On payment data that is unacceptable data loss.",
          difficulty: 2,
        },
        {
          id: "q-signal",
          type: "question",
          ideaId: "flush",
          kind: "choice",
          prompt: "Checkpoint age is approaching the redo log capacity. What does that mean?",
          options: [
            { id: "flush", text: "Dirty pages must be flushed sooner, or writes will stall" },
            { id: "read", text: "Reads are being served from disk" },
            { id: "undo", text: "Undo records are being deleted too fast" },
          ],
          answerId: "flush",
          why: "The redo ring can only advance after pages are flushed. A full ring forces a checkpoint and limits write throughput.",
          difficulty: 3,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Sizing the buffer pool from measured disk reads and working set",
      "innodb_flush_log_at_trx_commit=1 for money, auth and anything you cannot replay",
      "Watching redo capacity and checkpoint age on write-heavy servers",
      "Keeping transactions short so undo and purge keep up",
    ],
    avoid: [
      "Leaving the buffer pool at its small default on a dedicated host",
      "Turning off redo fsync on data you cannot afford to lose",
      "Running long reporting transactions that hold undo for hours",
    ],
  },

  explain: {
    prompt:
      "A 64 GB server has a 128 MB buffer pool, heavy disk reads and occasional write stalls. Explain what is happening in InnoDB and what you would change.",
    modelAnswer:
      "Reads miss the buffer pool and go to disk, so the working set does not fit in 128 MB. I would raise innodb_buffer_pool_size toward 60 to 75 percent of RAM, leaving headroom for connections and the OS, and watch Innodb_buffer_pool_reads fall. Write stalls suggest checkpoints: dirty pages are not being flushed fast enough, or the redo log is too small, so the ring fills and writes wait. I would check checkpoint age and innodb_redo_log_capacity, then adjust flushing capacity for the device. I would keep innodb_flush_log_at_trx_commit=1 unless the data is disposable, and I would look for long transactions holding undo, because they also keep old versions and slow purge.",
  },

  reviewQuestions: [
    {
      id: "r-pool",
      ideaId: "buffer-pool",
      kind: "choice",
      prompt: "Where does InnoDB look first for a data page?",
      options: [
        { id: "pool", text: "The buffer pool" },
        { id: "redo", text: "The redo log" },
        { id: "undo", text: "The undo tablespace" },
      ],
      answerId: "pool",
      why: "The buffer pool is the page cache. Only a miss goes to the data file.",
      difficulty: 1,
    },
    {
      id: "r-redo",
      ideaId: "redo",
      kind: "choice",
      prompt: "What does crash recovery replay?",
      options: [
        { id: "redo", text: "The redo log" },
        { id: "undo", text: "The undo log" },
        { id: "binlog", text: "The binary log only" },
      ],
      answerId: "redo",
      why: "Redo describes changes that may not have reached the data pages. Undo reverses uncommitted work.",
      difficulty: 1,
    },
    {
      id: "r-undo",
      ideaId: "undo",
      kind: "choice",
      prompt: "Which two jobs do undo records serve?",
      options: [
        { id: "both", text: "Rollback and consistent reads for older snapshots" },
        { id: "index", text: "Index maintenance and sorting" },
        { id: "backup", text: "Backups and replication" },
      ],
      answerId: "both",
      why: "Undo restores previous values for rollback and reconstructs versions a snapshot should see.",
      difficulty: 2,
    },
    {
      id: "r-durability",
      ideaId: "durability",
      kind: "choice",
      prompt: "Which setting gives the strongest commit durability?",
      options: [
        { id: "one", text: "innodb_flush_log_at_trx_commit=1" },
        { id: "zero", text: "innodb_flush_log_at_trx_commit=0" },
        { id: "off", text: "Disabling the redo log" },
      ],
      answerId: "one",
      why: "It fsyncs the redo log at every commit. Lower values acknowledge work that a crash can lose.",
      difficulty: 1,
    },
  ],

  summary: [
    "The buffer pool caches pages, so a hit never reads the data file",
    "Commit flushes the redo log; dirty pages are written later",
    "Undo powers rollback and consistent reads, and long transactions delay purge",
    "innodb_flush_log_at_trx_commit=1 is the durable default for important data",
    "Size the pool from disk reads and leave memory headroom for connections",
  ],

  sources: [
    { label: "MySQL: InnoDB Buffer Pool", url: "https://dev.mysql.com/doc/refman/8.0/en/innodb-buffer-pool.html" },
    { label: "MySQL: Redo Log", url: "https://dev.mysql.com/doc/refman/8.0/en/innodb-redo-log.html" },
    { label: "MySQL: Undo Logs", url: "https://dev.mysql.com/doc/refman/8.0/en/innodb-undo-logs.html" },
    { label: "MySQL: InnoDB Startup Options", url: "https://dev.mysql.com/doc/refman/8.0/en/innodb-parameters.html" },
  ],
};
