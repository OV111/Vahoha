// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model configuration
// resolution in JS; SQL is shown as plain code.
export default {
  topicId: "mysql-config",
  title: "my.cnf settings that matter",
  mystery:
    "A restart wiped every tuning change. The settings had been applied with SET GLOBAL, which changes the running server and nothing on disk.",

  minutes: 35,
  lang: "js",
  requires: ["mysql-innodb"],

  shortAnswer:
    "MySQL reads options from config files and the command line, and ignores any key placed in the wrong section. innodb_buffer_pool_size is the biggest memory lever, but per-connection buffers multiply by max_connections and can exceed it during a spike. innodb_flush_log_at_trx_commit and sync_binlog decide how much committed work a crash can lose. SET GLOBAL is runtime only; SET PERSIST writes mysqld-auto.cnf, and the config file is the durable source for a fleet. Change one setting at a time and measure warm.",

  ideas: [
    { id: "precedence", text: "Options come from the command line and config files, and the last value read wins" },
    { id: "sections", text: "A key in the wrong section, such as [client] instead of [mysqld], is silently ignored" },
    { id: "memory", text: "Per-connection buffers multiply by max_connections and compete with the buffer pool" },
    { id: "durability", text: "flush_log_at_trx_commit and sync_binlog trade crash durability for write speed" },
    { id: "persist", text: "SET GLOBAL lasts until restart; SET PERSIST and the config file survive it" },
  ],

  misconceptions: [
    {
      id: "global-persists",
      belief: "SET GLOBAL changes the config file too",
      correction:
        "It changes only the running server. A restart reverts it. Use SET PERSIST or edit the file, and verify after a restart.",
    },
    {
      id: "connections-free",
      belief: "Raising max_connections only uses a few file descriptors",
      correction:
        "Each session can allocate sort, join and read buffers. During a spike, hundreds of sessions can consume more memory than the buffer pool.",
    },
    {
      id: "bigger-pool",
      belief: "A bigger buffer pool is always faster",
      correction:
        "Past the working set it adds little, and too large a pool leaves no room for connections, the OS or backups, which can cause swapping and an OOM kill.",
    },
  ],

  sections: [
    {
      id: "files",
      title: "Where the value actually comes from",
      simpler:
        "A thermostat has a schedule, a manual override and a default. The last one set wins, and a setting typed into the wrong panel does nothing.",
      blocks: [
        {
          id: "files-1",
          type: "text",
          body: `MySQL reads options from several places. On Linux the usual file is \`/etc/my.cnf\` or \`/etc/mysql/my.cnf\`, with includes for \`conf.d\` directories. The exact list:

\`\`\`bash
mysqld --verbose --help | head -40
\`\`\`

That prints the defaults and the files it reads, in order.

Within a file, options belong to a **group**:

\`\`\`ini
[mysqld]
innodb_buffer_pool_size = 48G
max_connections = 300

[client]
default-character-set = utf8mb4
\`\`\`

\`[mysqld]\` applies to the server. \`[client]\` applies to client tools. A server setting placed under \`[client]\` is silently ignored, which is the classic "I changed it and nothing happened".

Precedence is roughly:

1. command-line options;
2. later config files;
3. earlier config files;
4. compiled defaults.

Within one file, do not list the same option twice; behaviour is version-dependent and confusing.

Check what the running server actually uses:

\`\`\`sql
SHOW VARIABLES LIKE 'innodb_buffer_pool_size';
SELECT * FROM performance_schema.variables_info
WHERE VARIABLE_NAME = 'innodb_buffer_pool_size';
\`\`\`

\`variables_info\` shows where the value came from. That is faster than guessing which file won.

Keep the configuration in version control and deploy it the same way to every host. A hand-edited file on one server is an outage waiting for a failover.`,
        },
        {
          id: "files-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The later source overrides the earlier one",
          source: `const sources = [
  { file: "my.cnf", values: { max_connections: "200", buffer_pool: "8G" } },
  { file: "mysqld-auto.cnf", values: { max_connections: "500" } },
  { file: "command line", values: { buffer_pool: "24G" } },
];

const effective = {};
for (const source of sources) Object.assign(effective, source.values);

console.log("max_connections:", effective.max_connections);
console.log("buffer pool:", effective.buffer_pool);
console.log("sources read:", sources.length);`,
          output: [
            "max_connections: 500",
            "buffer pool: 24G",
            "sources read: 3",
          ],
        },
        {
          id: "q-section",
          type: "question",
          ideaId: "sections",
          kind: "choice",
          prompt: "A server setting is placed under `[client]`. What happens?",
          options: [
            { id: "ignored", text: "The server ignores it; the key is in the wrong section" },
            { id: "applied", text: "The server applies it to all clients" },
            { id: "error", text: "MySQL refuses to start" },
          ],
          answerId: "ignored",
          why: "Groups select which program reads the option. [client] is not read by mysqld.",
          difficulty: 1,
        },
        {
          id: "q-precedence",
          type: "question",
          ideaId: "precedence",
          kind: "choice",
          prompt: "Two config files set max_connections to different values. Which one usually wins?",
          options: [
            { id: "last", text: "The one read later, unless the command line overrides it" },
            { id: "first", text: "The first file read" },
            { id: "random", text: "Whichever file is larger" },
          ],
          answerId: "last",
          why: "Later sources override earlier ones. The command line has the highest priority.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "memory",
      title: "A memory budget, not one big number",
      simpler:
        "A workshop buys a large machine, then discovers every bench needs its own tools and the room no longer has space to walk.",
      blocks: [
        {
          id: "memory-1",
          type: "text",
          body: `The buffer pool is the largest consumer, but it is not the only one.

Per-session memory can be allocated per operation:

\`\`\`sql
SHOW VARIABLES LIKE 'sort_buffer_size';
SHOW VARIABLES LIKE 'join_buffer_size';
SHOW VARIABLES LIKE 'read_buffer_size';
SHOW VARIABLES LIKE 'tmp_table_size';
SHOW VARIABLES LIKE 'max_connections';
\`\`\`

A rough worst case:

\`\`\`text
buffer pool
+ max_connections * (sort + join + read + ... buffers)
+ temporary tables and other per-query memory
+ OS page cache, backups and monitoring
\`\`\`

The buffers are not all allocated at once for an idle connection, but a spike of sorting queries can allocate many of them together. Setting \`sort_buffer_size\` to 256 MB "to make sorts fast" multiplies by concurrent sessions.

Sizing guidance:

- **Dedicated database host:** buffer pool at 60 to 75 percent of RAM, then budget connections against the rest.
- **Shared host:** lower the pool and cap connections.
- **Connection pool in the application:** set \`max_connections\` a little above the pool's maximum, not at 1000 "just in case". A thousand idle-capable connections is a memory promise you may not want.
- **Per-session buffers:** raise them only for the queries that need it, using \`SET SESSION\` in that path, rather than globally.

Watch \`performance_schema\` and the OS. A server that swaps or gets OOM-killed loses more than a slow query: it drops every connection and clears the buffer pool.

On Linux, confirm the process limit too. \`max_connections\` cannot exceed the open-file limit, and the error only appears when the limit is reached.`,
        },
        {
          id: "memory-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Per-connection buffers change the budget",
          source: `const ramGb = 32;
const bufferPoolGb = 24;
const connections = 500;
const perConnectionGb = 0.006;

const connectionMemory = connections * perConnectionGb;
const headroom = ramGb - bufferPoolGb - connectionMemory;

console.log("buffer pool:", bufferPoolGb, "GB");
console.log("connection buffers:", connectionMemory.toFixed(1), "GB");
console.log("headroom:", headroom.toFixed(1), "GB");`,
          output: [
            "buffer pool: 24 GB",
            "connection buffers: 3.0 GB",
            "headroom: 5.0 GB",
          ],
        },
        {
          id: "memory-case",
          type: "realCase",
          title: "The connection spike that killed the server",
          situation:
            "An API scaled out during a sale, and each instance opened up to a hundred connections. `max_connections` had been raised from 200 to 1000 to avoid 'too many connections' errors.",
          problem:
            "Under the sale load, the database process was OOM-killed. Every connection dropped, the buffer pool was lost, and the site went down at the busiest moment.",
          cause:
            "The team raised the connection limit without changing the memory budget. Hundreds of concurrent sorting queries allocated per-session buffers on top of a buffer pool sized for a much smaller connection count.",
          fix:
            "They introduced a connection proxy with a fixed pool per instance, lowered `max_connections` to a number the host could support, and set a memory alarm. The buffer pool stayed, and the sale ran without an OOM kill.",
        },
        {
          id: "q-budget",
          type: "question",
          ideaId: "memory",
          kind: "choice",
          prompt: "Why can a high max_connections cause an OOM kill?",
          options: [
            { id: "buffers", text: "Each active session can allocate sort and join buffers" },
            { id: "disk", text: "Each connection reserves a disk file the size of RAM" },
            { id: "pool", text: "Connections shrink the buffer pool" },
          ],
          answerId: "buffers",
          why: "Per-session memory multiplies with concurrency. The buffer pool competes with it for the same RAM.",
          difficulty: 2,
        },
        {
          id: "q-sort",
          type: "question",
          ideaId: "memory",
          kind: "choice",
          prompt: "A team sets sort_buffer_size to 256 MB globally. What is the risk?",
          options: [
            { id: "multiply", text: "Concurrent sorts each allocate it, so memory use multiplies" },
            { id: "none", text: "Nothing; the buffer is shared by all sessions" },
            { id: "disk", text: "It disables the redo log" },
          ],
          answerId: "multiply",
          why: "The buffer is per operation, not global. A large global value is a memory trap under concurrency.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "durability",
      title: "The settings that decide what a crash loses",
      simpler:
        "A shop can write every sale to the ledger immediately, or keep a minute of receipts in a tray. The tray is faster and loses the last minute if the power fails.",
      blocks: [
        {
          id: "durability-1",
          type: "text",
          body: `Two settings define crash durability:

\`\`\`ini
[mysqld]
innodb_flush_log_at_trx_commit = 1
sync_binlog = 1
\`\`\`

\`innodb_flush_log_at_trx_commit\` controls the redo log:

| Value | Behaviour | Crash loss |
| --- | --- | --- |
| \`1\` | fsync at every commit | No committed transaction |
| \`2\` | write to OS cache at commit, fsync about once a second | Up to a second if the OS or host dies |
| \`0\` | write to the log buffer, flush about once a second | Up to a second even if only MySQL dies |

\`sync_binlog\` controls the binary log, which replication and point-in-time recovery depend on. \`1\` fsyncs it at every commit; \`0\` lets the OS decide. A crash with \`sync_binlog=0\` can lose binary log events that were already committed, which breaks replication and recovery.

For a payments or auth database, both should be \`1\`. The cost is a disk flush per commit; group commit batches concurrent commits, so the throughput hit is smaller than it looks.

If you relax them, document which data can be lost and keep it away from money, permissions and anything you cannot rebuild. A cache or a metrics table can tolerate \`0\` or \`2\`; an order cannot.

MySQL 8 also has \`innodb_flush_log_at_timeout\` for the once-a-second flush. It does not override the guarantee of value \`1\`.

Check the running values, not only the file:

\`\`\`sql
SHOW VARIABLES LIKE 'innodb_flush_log_at_trx_commit';
SHOW VARIABLES LIKE 'sync_binlog';
\`\`\``,
        },
        {
          id: "durability-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "What each durability setting can lose",
          source: `const modes = {
  0: "up to 1s, even if only MySQL crashes",
  1: "no committed transaction",
  2: "up to 1s if the OS or host dies",
};

for (const [mode, loss] of Object.entries(modes)) {
  console.log("flush_log_at_trx_commit=" + mode + ":", loss);
}

console.log("payments database should use:", 1);`,
          output: [
            "flush_log_at_trx_commit=0: up to 1s, even if only MySQL crashes",
            "flush_log_at_trx_commit=1: no committed transaction",
            "flush_log_at_trx_commit=2: up to 1s if the OS or host dies",
            "payments database should use: 1",
          ],
        },
        {
          id: "durability-compare",
          type: "compare",
          wrong: `[mysqld]
innodb_flush_log_at_trx_commit = 0
sync_binlog = 0`,
          right: `[mysqld]
innodb_flush_log_at_trx_commit = 1
sync_binlog = 1`,
          why: "The left may acknowledge committed transactions and binlog events that a crash loses. The right pays a flush per commit and keeps recovery consistent with what clients were told.",
        },
        {
          id: "q-ai-durability",
          type: "question",
          ideaId: "durability",
          kind: "find-bug",
          prompt:
            "AI tuned this order database for throughput and said the change was safe because the OS caches writes. What is wrong?",
          code: `[mysqld]
innodb_flush_log_at_trx_commit = 0
sync_binlog = 0`,
          options: [
            { id: "loss", text: "A crash can lose committed orders and binlog events; use 1 for both" },
            { id: "memory", text: "The options use too much RAM" },
            { id: "syntax", text: "The values must be TRUE or FALSE" },
          ],
          answerId: "loss",
          why: "The OS cache is not durable. Both settings stop forcing writes at commit, so acknowledged data can vanish.",
          difficulty: 2,
        },
        {
          id: "q-binlog",
          type: "question",
          ideaId: "durability",
          kind: "choice",
          prompt: "Why does sync_binlog matter for replication?",
          options: [
            { id: "events", text: "Replicas and point-in-time recovery replay binlog events that must survive a crash" },
            { id: "read", text: "It speeds up reads on the replica" },
            { id: "index", text: "It rebuilds indexes on restart" },
          ],
          answerId: "events",
          why: "If committed events are lost from the binary log, recovery and replicas no longer match the primary.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "persist",
      title: "Make the change survive a restart",
      simpler:
        "Writing a new price on the whiteboard is quick. If the cleaner wipes it at night, the price is gone unless someone also updates the printed list.",
      blocks: [
        {
          id: "persist-1",
          type: "text",
          body: `There are three ways to change a setting, and they differ in lifetime:

\`\`\`sql
-- runtime only, until restart
SET GLOBAL max_connections = 500;

-- runtime and written to mysqld-auto.cnf, survives restart
SET PERSIST max_connections = 500;

-- durable only if the config file also contains it
-- edit my.cnf and restart or reload
\`\`\`

\`SET PERSIST\` writes \`mysqld-auto.cnf\`, which MySQL reads after the normal config files. It is useful for a single server or a quick fix, but a fleet managed from infrastructure as code should own the config file instead. Otherwise the next deployment overwrites the file and the persisted value disagrees with it.

Remove a persisted value with:

\`\`\`sql
RESET PERSIST max_connections;
\`\`\`

Some variables are read-only at runtime and need a restart. \`innodb_buffer_pool_size\` can be resized online in modern MySQL, but many others cannot. Check before promising a zero-downtime change.

Verify the result:

\`\`\`sql
SELECT VARIABLE_NAME, VARIABLE_VALUE, VARIABLE_SOURCE
FROM performance_schema.variables_info
WHERE VARIABLE_NAME IN ('max_connections', 'innodb_buffer_pool_size');
\`\`\`

\`VARIABLE_SOURCE\` says whether the value came from the command line, a file or a persisted setting. After a restart, check again. A tuning change that is not visible in \`variables_info\` did not happen, no matter what the documentation says.

Config changes deserve the same review as code: one value per change, a measured result, and a rollback.`,
        },
        {
          id: "persist-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A runtime change disappears at restart; a persisted one does not",
          source: `let runtime = { max_connections: 200 };
const configFile = { max_connections: 200 };

runtime.max_connections = 500;
console.log("after SET GLOBAL:", runtime.max_connections);

runtime = { ...configFile };
console.log("after restart:", runtime.max_connections);

runtime.max_connections = 500;
Object.assign(configFile, { max_connections: 500 });
runtime = { ...configFile };
console.log("after SET PERSIST and restart:", runtime.max_connections);`,
          output: [
            "after SET GLOBAL: 500",
            "after restart: 200",
            "after SET PERSIST and restart: 500",
          ],
        },
        {
          id: "q-persist",
          type: "question",
          ideaId: "persist",
          kind: "choice",
          prompt: "Which command survives a server restart?",
          options: [
            { id: "persist", text: "SET PERSIST max_connections = 500" },
            { id: "global", text: "SET GLOBAL max_connections = 500" },
            { id: "session", text: "SET SESSION max_connections = 500" },
          ],
          answerId: "persist",
          why: "SET PERSIST writes mysqld-auto.cnf. SET GLOBAL only changes the running server.",
          difficulty: 1,
        },
        {
          id: "q-verify",
          type: "question",
          ideaId: "persist",
          kind: "choice",
          prompt: "How do you confirm where a running value came from?",
          options: [
            { id: "info", text: "Query performance_schema.variables_info" },
            { id: "status", text: "Run SHOW STATUS" },
            { id: "explain", text: "Run EXPLAIN on the config table" },
          ],
          answerId: "info",
          why: "variables_info reports the source: command line, config file or persisted setting.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "The config file, version-controlled, as the source for a fleet",
      "innodb_flush_log_at_trx_commit=1 and sync_binlog=1 for important data",
      "A memory budget that includes per-connection buffers",
      "variables_info to confirm the effective value and its source",
    ],
    avoid: [
      "SET GLOBAL for a change that must survive a restart",
      "Raising max_connections without checking memory and file limits",
      "Editing one host by hand and assuming failover behaves the same",
    ],
  },

  explain: {
    prompt:
      "A team tuned MySQL with SET GLOBAL and a config edit. After the next restart, half the changes were gone and the server behaved differently. Explain what happened and how you would make configuration reliable.",
    modelAnswer:
      "SET GLOBAL changes only the running server. Anything not written to a config file or mysqld-auto.cnf reverts at restart, and a key placed in the wrong section is ignored entirely. I would treat the config file as the source of truth, keep it in version control, and deploy it to every host the same way. I would confirm each value with performance_schema.variables_info, which reports the effective value and where it came from, and check again after a restart. Memory settings need a budget: the buffer pool plus per-connection buffers times max_connections plus headroom. Durability settings stay at 1 for important data, and I would change one value at a time, measure warm, and keep a rollback.",
  },

  reviewQuestions: [
    {
      id: "r-section",
      ideaId: "sections",
      kind: "choice",
      prompt: "Which group holds server settings in my.cnf?",
      options: [
        { id: "mysqld", text: "[mysqld]" },
        { id: "client", text: "[client]" },
        { id: "global", text: "[global]" },
      ],
      answerId: "mysqld",
      why: "The server reads [mysqld]. A server option under [client] is ignored.",
      difficulty: 1,
    },
    {
      id: "r-memory",
      ideaId: "memory",
      kind: "choice",
      prompt: "What multiplies with max_connections?",
      options: [
        { id: "buffers", text: "Per-session sort and join buffers" },
        { id: "redo", text: "The redo log capacity" },
        { id: "pool", text: "The buffer pool size" },
      ],
      answerId: "buffers",
      why: "Session buffers are allocated per connection and per operation, so concurrency drives memory use.",
      difficulty: 2,
    },
    {
      id: "r-durability",
      ideaId: "durability",
      kind: "choice",
      prompt: "Which pair gives the strongest commit durability?",
      options: [
        { id: "ones", text: "innodb_flush_log_at_trx_commit=1 and sync_binlog=1" },
        { id: "zeros", text: "innodb_flush_log_at_trx_commit=0 and sync_binlog=0" },
        { id: "mixed", text: "innodb_flush_log_at_trx_commit=2 and sync_binlog=0" },
      ],
      answerId: "ones",
      why: "Both force a flush at commit, so a crash cannot lose acknowledged transactions or binlog events.",
      difficulty: 1,
    },
    {
      id: "r-persist",
      ideaId: "persist",
      kind: "choice",
      prompt: "Which change is durable across restart?",
      options: [
        { id: "persist", text: "SET PERSIST, or an edit to the config file" },
        { id: "global", text: "SET GLOBAL" },
        { id: "session", text: "SET SESSION" },
      ],
      answerId: "persist",
      why: "Only persisted or file-based values are read again at startup.",
      difficulty: 1,
    },
  ],

  summary: [
    "Config files and the command line set values, and the last source wins",
    "A server option in the wrong section is silently ignored",
    "Budget the buffer pool plus per-connection buffers, not just one number",
    "Keep flush_log_at_trx_commit and sync_binlog at 1 for important data",
    "SET GLOBAL is runtime only; use SET PERSIST or the config file",
  ],

  sources: [
    { label: "MySQL: Using Option Files", url: "https://dev.mysql.com/doc/refman/8.0/en/option-files.html" },
    { label: "MySQL: Server System Variables", url: "https://dev.mysql.com/doc/refman/8.0/en/server-system-variables.html" },
    { label: "MySQL: InnoDB Parameters", url: "https://dev.mysql.com/doc/refman/8.0/en/innodb-parameters.html" },
    { label: "MySQL: SET PERSIST", url: "https://dev.mysql.com/doc/refman/8.0/en/set-variable.html" },
  ],
};
