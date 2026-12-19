// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model a pool in JS; SQL is
// shown as plain code.
export default {
  topicId: "db-connections",
  title: "Connection management",
  mystery: "Every request waited 30 seconds and failed during a traffic spike — while the database sat healthy and idle. What ran out?",
  minutes: 30,
  lang: "js",
  requires: ["db-schema-design", "db-transactions"],

  shortAnswer:
    "A database connection is expensive to open, so applications reuse a fixed number through a pool. Requests queue when every connection is busy, which means one slow query can block everyone. A connection that is never released shrinks the pool until nothing is left. Hold a connection only for its queries, never across an external call, and put a timeout on the wait.",

  ideas: [
    { id: "expensive", text: "Opening a connection costs a handshake, authentication and a server process, so reuse it" },
    { id: "pool", text: "A pool has a fixed size; requests queue when all connections are busy" },
    { id: "leaks", text: "A connection that is never released stays checked out, so the pool shrinks until requests fail" },
    { id: "outside", text: "Do network calls and slow work outside a checked-out connection" },
    { id: "pooler", text: "A pooler such as PgBouncer lets many app connections share a few database connections" },
  ],

  misconceptions: [
    {
      id: "more-connections",
      belief: "More connections let the database handle more load",
      correction: "Every PostgreSQL connection is a process with its own memory. Past a point, the server spends more time switching between them than running queries.",
    },
    {
      id: "pool-equals-limit",
      belief: "Each app instance should use the database's whole max_connections",
      correction: "The limit is shared. Ten instances with a pool of 20 ask for 200 connections; ten instances with a pool of 90 ask for 900 and hit the wall together.",
    },
    {
      id: "wait-forever",
      belief: "If a connection is busy, the request will just wait a bit longer",
      correction: "Waits add up. A pool with no acquisition timeout turns a slow query into a pile of requests that hold memory and then fail at the client's own timeout.",
    },
  ],

  sections: [
    {
      id: "cost",
      title: "Connections are not free",
      simpler:
        "Calling a shop opens a line, says hello, proves who you are, then asks your question. A pool is keeping the line open and asking many questions on it.",
      blocks: [
        {
          id: "cost-1",
          type: "text",
          body: `Opening a PostgreSQL connection is a small conversation: TCP handshake, TLS, authentication, and the server starting a **backend process** with its own memory. That cost is fine once; per request it dominates a 2 ms query.

A **pool** opens a few connections at startup and lends them to requests. The request gets a connection, runs its queries, and returns it.

Each engine has its own shape:

- **PostgreSQL**: one process per connection. \`max_connections\` is a hard cap, and each slot uses memory.
- **MySQL**: one thread per connection; cheaper than a process, still limited and stateful.
- **MongoDB**: the driver keeps a pool per server and reuses it.

The pool size is a budget, not a performance dial. Too small and requests wait; too large and the database spends its time on context switches and memory. Start small, measure the queue, then adjust.`,
        },
        {
          id: "cost-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The same queries, with and without reuse",
          source: `const requests = 200;
const connectMs = 25;
const queryMs = 2;

console.log("a new connection per request:", requests * (connectMs + queryMs), "ms");
console.log("opening cost alone:", requests * connectMs, "ms");
console.log("a pool opens once:", 20 * connectMs, "ms");`,
          output: ["a new connection per request: 5400 ms", "opening cost alone: 5000 ms", "a pool opens once: 500 ms"],
        },
        {
          id: "cost-compare",
          type: "compare",
          wrong: `// a new connection for every request
const client = new Client(connectionString);
await client.connect();
const { rows } = await client.query("SELECT * FROM orders WHERE user_id = $1", [userId]);
await client.end();`,
          right: `// the pool was created once, at startup
const { rows } = await pool.query("SELECT * FROM orders WHERE user_id = $1", [userId]);`,
          why: "Both run one query. The left one pays the handshake and backend startup every time, and it cannot be reused by another request.",
        },
        {
          id: "q-cost",
          type: "question",
          ideaId: "expensive",
          kind: "choice",
          prompt: "Why is opening a new database connection per request expensive?",
          options: [
            { id: "handshake", text: "Each one repeats a handshake, authentication and a server process or thread" },
            { id: "query", text: "It makes every query slower on the server" },
            { id: "disk", text: "It writes the query to disk" },
          ],
          answerId: "handshake",
          why: "The setup is the cost. The query itself is short, which is why reuse wins.",
          difficulty: 1,
        },
        {
          id: "q-shared-limit",
          type: "question",
          ideaId: "pool",
          kind: "choice",
          prompt: "There are 10 app instances, each with a pool of 20. PostgreSQL allows 100 connections. What happens?",
          options: [
            { id: "wall", text: "They ask for up to 200 connections and some instances fail to connect" },
            { id: "auto", text: "PostgreSQL expands its limit automatically" },
            { id: "fine", text: "Nothing: each pool is separate", misconceptionId: "pool-equals-limit" },
          ],
          answerId: "wall",
          why: "The limit is shared by every client. Pools must add up to less than it, or a pooler must sit in front.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "pool",
      title: "When the pool is full",
      simpler:
        "A car park with ten spaces does not make ten more spaces because more cars arrive. The eleventh car waits at the gate.",
      blocks: [
        {
          id: "pool-1",
          type: "text",
          body: `A pool has a fixed number of **connections**, not requests. Each request checks one out, uses it, and checks it back in. If all of them are out, the next request **waits**.

That waiting is normal and healthy for short queries. It becomes a problem when the average time a connection is held grows: one slow report, a lock wait, or a network call inside the request turns the pool into a queue.

The queue also hides the real cost. Requests are still arriving, so memory grows, latency climbs, and when the wait exceeds the request timeout everything fails at once.

What to watch:

- **Pool saturation**: checked-out connections divided by pool size.
- **Wait time** for a free connection, not just query time.
- **Average hold time** per request.

A pool of 20 with 5,000 queries a second is fine if each holds a connection for 2 ms. The same pool with one query that holds it for 10 seconds is a different system.`,
        },
        {
          id: "pool-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Requests versus slots",
          source: `const requests = 40;

for (const size of [5, 20, 50]) {
  const running = Math.min(requests, size);
  const waiting = Math.max(0, requests - size);
  console.log("pool " + size + ": " + running + " running, " + waiting + " waiting");
}`,
          output: ["pool 5: 5 running, 35 waiting", "pool 20: 20 running, 20 waiting", "pool 50: 40 running, 0 waiting"],
        },
        {
          id: "pool-case",
          type: "realCase",
          title: "The dashboard that emptied the pool",
          situation: "A new dashboard endpoint checked out a connection, queried three tables, then called a partner API to enrich the result before sending the response.",
          problem: "One afternoon the partner API slowed to 12 seconds. The dashboard took the site down: every request timed out, though the database CPU stayed under 10%.",
          cause: "Each dashboard request held a pooled connection for the whole partner call. Twenty dashboard requests used all twenty connections, and every other route queued behind them.",
          fix: "The partner call moved before the checkout, with a short timeout. Queries now take a connection for a few milliseconds. The pool exposes saturation and wait time, and an alert fires before requests start failing.",
        },
        {
          id: "q-full",
          type: "question",
          ideaId: "pool",
          kind: "choice",
          prompt: "All connections in the pool are checked out. What happens to the next query?",
          options: [
            { id: "queue", text: "It waits for one to be returned, or fails if the wait times out" },
            { id: "new", text: "The pool opens an extra connection" },
            { id: "db", text: "The database opens a connection for it", misconceptionId: "more-connections" },
          ],
          answerId: "queue",
          why: "The pool's size is the limit. Growth beyond it means more waiting or a timeout, not more capacity.",
          difficulty: 1,
        },
        {
          id: "q-pooler",
          type: "question",
          ideaId: "pooler",
          kind: "choice",
          prompt: "What does PgBouncer in transaction mode do?",
          options: [
            { id: "share", text: "Lends a few server connections to many app clients, one transaction at a time" },
            { id: "cache", text: "Caches query results in memory" },
            { id: "replica", text: "Turns writes into reads on a replica" },
          ],
          answerId: "share",
          why: "It multiplexes many client connections onto fewer PostgreSQL connections, because a session is idle most of the time.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "leaks",
      title: "Release, or lose the pool",
      simpler:
        "A hotel key that is never returned is a room nobody else can use. Enough missing keys and the hotel is full with empty rooms.",
      blocks: [
        {
          id: "leaks-1",
          type: "text",
          body: `In a pooled client, you **check out** a connection and must **release** it. Every path out of the function must release it, including the error paths.

\`\`\`js
const client = await pool.connect();
try {
  const { rows } = await client.query("SELECT ...");
  if (!rows.length) throw new NotFoundError("not_found");
  return rows[0];
} finally {
  client.release();        // runs on success, throw and timeout
}
\`\`\`

Without the \`finally\`, a \`throw\` skips the release. One leaked connection per failing request is enough to empty the pool during an incident, and the symptom is that healthy routes start timing out too.

A leak does not look like a database problem. The database has free capacity; the app just cannot reach it. Log pool state and wait time, or the first sign will be a restart that "fixes" it for an hour.`,
        },
        {
          id: "leaks-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Four requests that never release",
          source: `const pool = { size: 3, free: 3 };

function handle(release) {
  if (pool.free === 0) return "503: no connection available";
  pool.free--;
  if (release) pool.free++;
  return "200: ok";
}

for (let i = 1; i <= 4; i++) console.log(i, handle(false));
console.log("free after 4 requests:", pool.free);`,
          output: ["1 200: ok", "2 200: ok", "3 200: ok", "4 503: no connection available", "free after 4 requests: 0"],
        },
        {
          id: "q-ai-leak",
          type: "question",
          ideaId: "leaks",
          kind: "find-bug",
          prompt: "AI wrote this route. Under load the pool empties and every route starts timing out. What is wrong?",
          code: `const client = await pool.connect();
const { rows } = await client.query("SELECT * FROM users WHERE id = $1", [id]);
if (!rows.length) throw new NotFoundError("user_not_found");
await client.release();`,
          options: [
            { id: "finally", text: "The throw skips release; the release belongs in a finally block" },
            { id: "query", text: "The query needs a transaction" },
            { id: "await", text: "connect should not be awaited" },
          ],
          answerId: "finally",
          why: "Every exit path must release. try/finally makes that true even when a later line throws.",
          difficulty: 2,
        },
        {
          id: "q-leak",
          type: "question",
          ideaId: "leaks",
          kind: "choice",
          prompt: "A route leaks one connection on every 500 error. What do you see after a busy hour?",
          options: [
            { id: "shrink", text: "The pool shrinks until healthy routes also wait and fail" },
            { id: "db", text: "The database reports a syntax error" },
            { id: "slow", text: "Only the failing route gets slower" },
          ],
          answerId: "shrink",
          why: "A leaked connection stays checked out. The pool is shared, so the damage spreads to every route.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "timeouts",
      title: "Bound the wait and the hold",
      simpler:
        "A queue with no closing time grows all day. Set a limit: if you cannot be served in a minute, leave and try again.",
      blocks: [
        {
          id: "timeouts-1",
          type: "text",
          body: `Two timers matter, and they are different:

- **Acquisition timeout**: how long a request waits for a free connection. If it expires, answer quickly instead of holding a request open forever.
- **Statement or query timeout**: how long one query may run. A query that should take 50 ms but runs for 10 minutes will hold a connection for 10 minutes.

Also set the transaction idle timeout, so a forgotten open transaction cannot sit on a connection and a lock all night.

Finally, do slow work **outside** the checkout. If you must call another service, call it first, then take the connection. If the call depends on a query, take the connection, read, release, call the service, then take it again if needed.

PostgreSQL's per-role and per-database settings can enforce the server side too:

\`\`\`sql
ALTER ROLE app SET statement_timeout = '5s';
ALTER ROLE app SET idle_in_transaction_session_timeout = '30s';
\`\`\`

A pooler is the other lever. PgBouncer in transaction mode keeps a small set of real connections and lends them per transaction, so thousands of mostly idle app connections do not become thousands of server processes.`,
        },
        {
          id: "timeouts-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "How many connections the traffic needs, and what a smaller pool costs",
          source: `const perSecond = 200;
const queryMs = 100;
const needed = Math.ceil((perSecond * queryMs) / 1000);

for (const pool of [10, 20, 40]) {
  const waitMs = Math.max(0, Math.ceil((needed / pool - 1) * queryMs));
  console.log("pool " + pool + ": about " + waitMs + " ms waiting");
}`,
          output: ["pool 10: about 100 ms waiting", "pool 20: about 0 ms waiting", "pool 40: about 0 ms waiting"],
        },
        {
          id: "q-hold",
          type: "question",
          ideaId: "outside",
          kind: "choice",
          prompt: "Which work should never happen while a database connection is checked out?",
          options: [
            { id: "api", text: "A 5-second call to another service" },
            { id: "query", text: "A query on the connection" },
            { id: "commit", text: "Committing the transaction" },
          ],
          answerId: "api",
          why: "The connection is held for the whole call. Do the external call before the checkout or after the release.",
          difficulty: 1,
        },
        {
          id: "q-timeout",
          type: "question",
          ideaId: "pool",
          kind: "choice",
          prompt: "Requests wait 30 seconds for a connection and then fail. What should change?",
          options: [
            { id: "bound", text: "A shorter acquisition timeout, plus a look at what holds connections too long" },
            { id: "bigger", text: "Raise the pool to 500 and keep the wait", misconceptionId: "more-connections" },
            { id: "none", text: "Nothing: waiting is normal", misconceptionId: "wait-forever" },
          ],
          answerId: "bound",
          why: "A shorter timeout fails fast, but the fix is finding the slow holder. A bigger pool just spreads the same bottleneck.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "One shared pool per app process, created at startup",
      "try/finally around every checked-out connection",
      "Acquisition, statement and idle-in-transaction timeouts",
      "PgBouncer or a managed pooler when many instances share one database",
    ],
    avoid: [
      "A new connection per request",
      "Holding a connection across an external HTTP call or a user wait",
      "Setting every pool to the database's full connection limit",
    ],
  },

  explain: {
    prompt: "The database is idle, but under load every request times out waiting for a connection. Explain what is happening and how you would fix it.",
    modelAnswer:
      "The app uses a pool, and a pool has a fixed number of connections. If requests hold those connections longer than usual, the next requests queue, and a slow query or an external call inside the request stretches the hold time. A leak makes it worse: a path that throws before release keeps a connection forever, so the pool shrinks until healthy routes fail too. I would look at pool saturation, wait time and average hold time, find what holds connections, and move external calls outside the checkout. Every checkout gets try/finally, and I'd set acquisition, statement and idle-in-transaction timeouts so a stuck request fails fast. If many app instances share one database, a pooler in transaction mode keeps the server connection count small.",
  },

  reviewQuestions: [
    {
      id: "r-reuse",
      ideaId: "expensive",
      kind: "choice",
      prompt: "Why does an application reuse connections instead of opening one per request?",
      options: [
        { id: "setup", text: "Opening one repeats a handshake and server setup that dwarfs a short query" },
        { id: "cache", text: "A reused connection caches query results" },
        { id: "security", text: "New connections cannot authenticate" },
      ],
      answerId: "setup",
      why: "The query is cheap; the connection setup is not. Reuse pays the setup once.",
      difficulty: 1,
    },
    {
      id: "r-release",
      ideaId: "leaks",
      kind: "choice",
      prompt: "Where does a checked-out connection belong?",
      options: [
        { id: "finally", text: "In a finally block, so every exit path releases it" },
        { id: "end", text: "At the end of the happy path" },
        { id: "gc", text: "The garbage collector returns it", misconceptionId: "wait-forever" },
      ],
      answerId: "finally",
      why: "A throw skips the rest of the function. finally runs either way.",
      difficulty: 1,
    },
    {
      id: "r-hold",
      ideaId: "outside",
      kind: "choice",
      prompt: "A request needs data from a slow partner API and from the database. What order keeps the pool healthy?",
      options: [
        { id: "outside", text: "Call the partner first, then check out a connection only for the queries" },
        { id: "inside", text: "Check out a connection, call the partner, then query" },
        { id: "same", text: "The order makes no difference" },
      ],
      answerId: "outside",
      why: "The connection is a scarce shared resource. Keep the slow, non-database work out of the time it is held.",
      difficulty: 2,
    },
    {
      id: "r-limit",
      ideaId: "pool",
      kind: "choice",
      prompt: "Ten app instances each open a pool of 50 against PostgreSQL. What is the risk?",
      options: [
        { id: "exhaust", text: "Together they can exceed max_connections, so some fail to connect" },
        { id: "faster", text: "The database gets 500 times more CPU" },
        { id: "none", text: "None, because pools are per instance", misconceptionId: "pool-equals-limit" },
      ],
      answerId: "exhaust",
      why: "max_connections is shared. Pool sizes must be chosen with the total number of instances in mind.",
      difficulty: 2,
    },
  ],

  summary: [
    "A connection costs a handshake and a server process, so it is opened once and reused",
    "A pool has a fixed size; requests queue when all connections are busy",
    "A connection that is not released shrinks the pool until healthy routes fail",
    "Never hold a connection across an external call or a user wait",
    "Set acquisition, statement and idle timeouts, and use a pooler when instances multiply",
  ],

  sources: [
    { label: "PostgreSQL: Connection Settings", url: "https://www.postgresql.org/docs/current/runtime-config-connection.html" },
    { label: "PostgreSQL: Client Connection Defaults", url: "https://www.postgresql.org/docs/current/runtime-config-client.html" },
    { label: "PostgreSQL: Monitoring Stats", url: "https://www.postgresql.org/docs/current/monitoring-stats.html" },
    { label: "MongoDB: Connection Pooling", url: "https://www.mongodb.com/docs/manual/administration/connection-pool-overview/" },
  ],
};
