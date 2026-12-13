// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-sqlalchemy-pool",
  title: "Connection pooling: engine, pool sizing, exhaustion",
  mystery: "Traffic tripled overnight and the API didn't crash — it just got 50x slower. p95 latency went from 80ms to 4 seconds. CPU was idle, memory fine, no errors in logs. What resource ran out while everything looked healthy?",
  minutes: 30,
  lang: "python",
  requires: ["py-sqlalchemy-session", "db-connections"],

  shortAnswer:
    "The Engine owns a connection pool: pool_size idle connections kept warm, max_overflow extra burst connections, checked out per session and returned on close. When demand exceeds pool_size + max_overflow, requests QUEUE — latency explodes with zero errors. pool_pre_ping detects dead connections; size against the DB's max_connections.",

  ideas: [
    { id: "engine-pool", text: "Engine owns the pool — sessions check out connections lazily and return them on close" },
    { id: "pool-params", text: "pool_size (warm idle) + max_overflow (burst) — total max = size + overflow" },
    { id: "pool-wait", text: "Exhaustion = requests queue waiting for a connection — slow, not crashed" },
    { id: "pre-ping", text: "pool_pre_ping=True pings before checkout — detects connections killed by idle timeout/firewall" },
    { id: "pool-recycle", text: "pool_recycle recycles connections older than N seconds — avoids stale/dropped connections" },
    { id: "max-connections", text: "App pools × replicas must stay under Postgres max_connections (default 100) — or use pgbouncer" },
  ],

  misconceptions: [
    {
      id: "pool-errors",
      belief: "A full pool throws errors or crashes",
      correction: "Pool exhaustion QUEUES requests silently — pool_timeout (default 30s) eventually raises TimeoutError, but for 30s requests just hang. The symptom is latency, not errors.",
    },
    {
      id: "more-is-better",
      belief: "Set pool_size huge — connections are cheap",
      correction: "Every pooled connection is a real Postgres backend process. 10 replicas × pool_size 50 = 500 connections > max_connections 100 — Postgres refuses new ones and everything breaks.",
    },
    {
      id: "pre-ping-cost",
      belief: "pool_pre_ping doubles query cost — avoid it",
      correction: "The ping is one lightweight SELECT 1 on checkout — cheap insurance against stale connections after idle timeout or network blips. Turn it on unless profiling proves otherwise.",
    },
  ],

  sections: [
    {
      id: "engine",
      title: "Engine and pool parameters",
      simpler:
        "create_engine() builds an Engine holding a QueuePool. pool_size connections stay warm; max_overflow allows bursts beyond that. Sessions borrow connections on first query and return them on close/commit.",
      blocks: [
        {
          id: "en-1",
          type: "text",
          body: `\`\`\`python\nfrom sqlalchemy import create_engine\n\nengine = create_engine(\n    "postgresql+psycopg://user:pass@host/db",\n    pool_size=10,          # idle connections kept warm\n    max_overflow=5,        # burst allowance — total max 15\n    pool_pre_ping=True,    # SELECT 1 before checkout — kills stale conns\n    pool_recycle=3600,     # recycle connections older than 1h\n    pool_timeout=30,       # seconds to wait for a free connection\n)\n\`\`\`\n\nHow it flows:\n\n- Session created → NO connection yet (lazy)\n- First query → checks out a pooled connection\n- Session close/commit → returns it to the pool (NOT closed)\n- Pool empty + overflow used → request waits up to pool_timeout, then TimeoutError\n\nThe math that matters: ` + "`pool_size + max_overflow`" + ` per process × number of replicas ≤ Postgres ` + "`max_connections`" + ` (default 100). A 4-replica deploy with pool_size=20, overflow=10 wants 120 — over the limit.\n\nPool types:\n\n- **QueuePool** — default for psycopg/psycopg2; the standard\n- **NullPool** — no pooling, fresh connection per session: serverless, CLI scripts, tests\n- **AsyncAdaptedQueuePool** — async engines (see py-sqlalchemy-async)`,
        },
        {
          id: "en-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# production sizing example — 3 replicas, Postgres max_connections=100\n# Reserve ~20 for admin/migrations/replication → ~80 for apps\n# 3 replicas × (10 + 5) = 45 app connections — comfortable headroom\n\nengine = create_engine(\n    DATABASE_URL,\n    pool_size=10,\n    max_overflow=5,\n    pool_pre_ping=True,\n    pool_recycle=1800,      # under typical 1h idle timeout\n    pool_timeout=10,        # fail fast rather than hang 30s\n)`,
        },
        {
          id: "q-lazy",
          type: "question",
          ideaId: "engine-pool",
          kind: "choice",
          prompt: "When does a Session actually check out a pooled connection?",
          options: [
            { id: "first-query", text: "On first database use — creation is lazy" },
            { id: "create", text: "When Session(engine) is constructed" },
            { id: "commit", text: "Only at commit time" },
          ],
          answerId: "first-query",
          why: "Sessions are lazy — no connection is consumed until the first query executes.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "exhaustion",
      title: "Exhaustion symptoms and stale connections",
      simpler:
        "When the pool runs dry, requests wait — latency climbs, CPU idles, no errors until pool_timeout hits. Separately, idle connections die silently (firewall, Postgres idle timeout) — pool_pre_ping catches them at checkout.",
      blocks: [
        {
          id: "ex-1",
          type: "text",
          body: `Exhaustion looks like this:\n\n- p95 latency jumps 10-50x, p99 worse\n- CPU/memory normal — the app is WAITING, not computing\n- ` + "`QueuePool limit ... connection timed out`" + ` after pool_timeout seconds\n- No DB errors — Postgres is fine, it's just not being asked\n\nWhy it happens:\n\n- Traffic spike exceeds pool_size + max_overflow\n- Slow queries hold connections longer → effective concurrency drops\n- A leaked session (never closed) permanently removes a connection — check ` + "`session.close()`" + ` in finally/dependencies\n\nStale connections — the other pool killer:\n\n- Postgres ` + "`idle_session_timeout`" + `, firewall idle drops, NAT timeouts kill idle pooled connections\n- Next checkout gets a dead socket → ` + "`OperationalError`" + ` mid-query\n- ` + "`pool_pre_ping=True`" + ` sends ` + "`SELECT 1`" + ` on checkout — dead conn is discarded and replaced transparently\n- ` + "`pool_recycle=N`" + ` proactively recycles connections older than N seconds regardless\n\nSizing rule of thumb: pool_size ≈ (avg concurrent queries + headroom), not 'as big as possible'. Most apps do fine with 5-20 per process.`,
        },
        {
          id: "ex-case",
          type: "realCase",
          title: "The 'slow database' that wasn't the database",
          situation: "An API's p95 went from 80ms to 4s after a traffic spike. The DB team found nothing — Postgres was healthy, queries fast.",
          problem: "Latency explosion with zero errors and idle CPU — classic pool starvation.",
          cause: "pool_size=5, max_overflow=0 with 8 replicas = 40 connections, but a slow reporting endpoint held connections for seconds. Under burst, all 40 were checked out; requests queued 30s each.",
          fix: "Raised overflow to 10, added pool_pre_ping (stale conns from idle timeout were also killing requests), set pool_timeout=10 to fail fast, and put the slow report on a separate engine/pool. p95 back to ~120ms.",
        },
        {
          id: "q-stale",
          type: "question",
          ideaId: "pre-ping",
          kind: "choice",
          prompt: "Requests randomly fail with OperationalError after the app sits idle overnight. Most likely cause?",
          options: [
            { id: "stale", text: "Pooled connections died during idle (firewall/timeout) — need pool_pre_ping or pool_recycle" },
            { id: "db-down", text: "Postgres crashed" },
            { id: "leak", text: "Memory leak in app code" },
          ],
          answerId: "stale",
          why: "Idle pooled connections get killed by timeouts; pre_ping validates on checkout and recycles transparently.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "pgbouncer",
      title: "pgbouncer and max_connections math",
      simpler:
        "When many app servers would exceed Postgres max_connections, pgbouncer sits in front as a transaction-mode pooler — Postgres sees far fewer connections. Apps connect to pgbouncer, which multiplexes.",
      blocks: [
        {
          id: "pg-1",
          type: "text",
          body: `The math:\n\n- Postgres ` + "`max_connections`" + ` default: 100\n- Each backend = one OS process (~5-10MB RAM)\n- 10 app replicas × (pool_size 20 + overflow 10) = 300 — IMPOSSIBLE\n\nTwo fixes:\n\n1. **Shrink pools** — pool_size 5, overflow 2 per replica = 70 total. Works until you scale replicas.\n2. **pgbouncer** — a lightweight pooler between apps and Postgres:\n\n\`\`\`\napps → pgbouncer (transaction pooling) → Postgres\n\`\`\`\n\n- Apps each keep their pool, but pgbouncer multiplexes them onto FEWER real Postgres connections\n- **Transaction mode**: connection is checked out per TRANSACTION, not per session — thousands of app connections share ~20 real ones\n- Caveat: session-level features break — ` + "`SET`" + `, temp tables, ` + "`LISTEN/NOTIFY`" + `, prepared statements need care\n- SQLAlchemy connects the same way — just point the URL at pgbouncer's port\n\nWhen to bother: >~50 app replicas, serverless with connection-per-invocation, or when Postgres connection count is the bottleneck. For most deployments, right-sized pools suffice.`,
        },
        {
          id: "pg-terminal",
          type: "terminal",
          title: "Check your Postgres connection budget",
          steps: [
            "# in psql — how many connections are configured/used",
            "SHOW max_connections;",
            "SELECT count(*) FROM pg_stat_activity;",
            "# in app — pool config",
            "# pool_size + max_overflow × replicas must be < max_connections - reserved",
          ],
          expect: "max_connections shows the server limit (default 100). pg_stat_activity count shows current backends. Compare app pool math against it.",
        },
        {
          id: "q-pgbouncer",
          type: "question",
          ideaId: "max-connections",
          kind: "choice",
          prompt: "pgbouncer in transaction mode multiplexes connections by:",
          options: [
            { id: "per-txn", text: "Checking out a real Postgres connection per transaction, not per session" },
            { id: "cache", text: "Caching query results" },
            { id: "replicate", text: "Replicating to read replicas" },
          ],
          answerId: "per-txn",
          why: "Transaction pooling assigns a backend only during a transaction — many app connections share few real ones. Session features break.",
          difficulty: 3,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "pool_size + max_overflow sized so replicas × total < max_connections",
      "pool_pre_ping=True in production — stale connections are inevitable",
      "pool_recycle under the DB/infra idle timeout",
      "pool_timeout low (5-10s) so exhaustion fails fast, not hangs",
      "NullPool for serverless/CLI/tests; pgbouncer when replicas × pools exceed max_connections",
    ],
    avoid: [
      "pool_size 'as big as possible' — every connection is a Postgres process",
      "Assuming pool exhaustion errors immediately — it queues for pool_timeout first",
      "Long-lived sessions holding connections across slow work",
    ],
  },

  explain: {
    prompt: "Explain SQLAlchemy connection pooling: pool_size/max_overflow, exhaustion symptoms, pool_pre_ping, and sizing against Postgres max_connections.",
    modelAnswer:
      "The Engine owns a QueuePool: pool_size idle connections stay warm and max_overflow allows bursts, for a per-process max of size + overflow. Sessions check out a connection lazily on first query and return it on close — the pool is the only thing standing between app concurrency and Postgres max_connections. Exhaustion doesn't error immediately: requests queue silently until pool_timeout, producing the classic 'slow but healthy' latency spike with idle CPU. pool_pre_ping validates connections on checkout (SELECT 1) to discard ones killed by idle timeouts; pool_recycle proactively recycles by age. Sizing rule: replicas × (pool_size + max_overflow) must stay under Postgres max_connections minus reserved connections — otherwise shrink pools or put pgbouncer in front, which multiplexes many app connections onto few real Postgres backends in transaction mode.",
  },

  reviewQuestions: [
    {
      id: "r-exhaustion",
      ideaId: "pool-wait",
      kind: "choice",
      prompt: "Pool exhaustion typically presents as:",
      options: [
        { id: "queue", text: "Requests queuing — latency spike with no errors until pool_timeout" },
        { id: "crash", text: "Immediate crash" },
        { id: "errors", text: "Instant database errors" },
      ],
      answerId: "queue",
      why: "Pool checkout blocks up to pool_timeout — the symptom is latency, not errors.",
      difficulty: 2,
    },
    {
      id: "r-preping",
      ideaId: "pre-ping",
      kind: "choice",
      prompt: "pool_pre_ping=True protects against:",
      options: [
        { id: "stale", text: "Checking out connections killed during idle by timeouts/firewalls" },
        { id: "slow", text: "Slow queries" },
        { id: "leaks", text: "Connection leaks" },
      ],
      answerId: "stale",
      why: "Pre-ping pings on checkout and transparently replaces dead connections.",
      difficulty: 2,
    },
    {
      id: "r-math",
      ideaId: "max-connections",
      kind: "choice",
      prompt: "4 replicas with pool_size=15, max_overflow=5 against Postgres max_connections=100:",
      options: [
        { id: "over", text: "Over budget — 80 app connections plus reserved leaves no headroom" },
        { id: "fine", text: "Fine — 20 per replica is small" },
        { id: "half", text: "Exactly half — perfect" },
      ],
      answerId: "over",
      why: "4 × 20 = 80, leaving only 20 for admin/migrations/replication on a 100-connection server — too tight.",
      difficulty: 3,
    },
    {
      id: "r-params",
      ideaId: "pool-params",
      kind: "choice",
      prompt: "max_overflow controls:",
      options: [
        { id: "burst", text: "Extra connections beyond pool_size allowed during bursts" },
        { id: "idle", text: "How many idle connections are kept" },
        { id: "timeout", text: "How long to wait for a connection" },
      ],
      answerId: "burst",
      why: "Total max = pool_size + max_overflow; overflow is the burst allowance.",
      difficulty: 1,
    },
  ],

  summary: [
    "Engine owns the pool — sessions borrow connections lazily, return on close",
    "Max connections per process = pool_size + max_overflow",
    "Exhaustion = silent queuing until pool_timeout — latency, not errors",
    "pool_pre_ping kills stale connections; pool_recycle recycles by age",
    "Replicas × pool total must be < Postgres max_connections — else pgbouncer",
  ],

  sources: [
    { label: "SQLAlchemy docs: Engine Configuration / Pooling", url: "https://docs.sqlalchemy.org/en/20/core/pooling.html" },
    { label: "SQLAlchemy docs: create_engine API", url: "https://docs.sqlalchemy.org/en/20/core/engines.html" },
    { label: "pgbouncer documentation", url: "https://www.pgbouncer.org/" },
  ],
};
