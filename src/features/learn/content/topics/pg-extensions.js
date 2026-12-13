// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model index behaviour in JS;
// SQL is shown as plain code.
export default {
  topicId: "pg-extensions",
  title: "PostgreSQL extensions",
  mystery:
    "A product search used LIKE '%term%' and took three seconds. The team added an index and nothing changed, because the index was not the kind that answers a leading wildcard.",

  minutes: 35,
  lang: "js",
  requires: ["pg-jsonb"],

  shortAnswer:
    "An extension adds types, functions and index methods to a database. CREATE EXTENSION installs it into a schema and records a version; ALTER EXTENSION ... UPDATE moves it forward. pg_trgm makes substring and fuzzy text search indexable with a GIN or GiST trigram index. PostGIS adds geometry types and spatial operators backed by GiST indexes. Some extensions need shared_preload_libraries and a restart. Install only extensions you trust, on a version you can upgrade.",

  ideas: [
    { id: "install", text: "CREATE EXTENSION installs objects into a schema; the version is recorded and upgraded explicitly" },
    { id: "trigram", text: "pg_trgm indexes three-character sequences, which makes substring and similarity search indexable" },
    { id: "spatial", text: "PostGIS adds geometry types and distance operators that a GiST index can answer" },
    { id: "preload", text: "An extension that needs shared_preload_libraries requires a restart, which a managed host may schedule for you" },
    { id: "trust", text: "An extension is code with database privileges; install trusted ones and control the schema and version" },
  ],

  misconceptions: [
    {
      id: "btree-like",
      belief: "A normal B-tree index speeds up LIKE '%term%'",
      correction:
        "A leading wildcard has no prefix to seek, so a B-tree cannot narrow the scan. A trigram index from pg_trgm can, because it indexes the pieces inside the string.",
    },
    {
      id: "extension-free",
      belief: "An extension is just a few functions, so it is free to add",
      correction:
        "Extensions add index methods, memory and upgrade paths. A trigram index is large and slows writes, and every extension is another component to patch.",
    },
    {
      id: "instant-install",
      belief: "CREATE EXTENSION always takes effect immediately",
      correction:
        "Most do, but some require shared_preload_libraries in postgresql.conf and a restart. On a managed service you may need to request a config change.",
    },
  ],

  sections: [
    {
      id: "install",
      title: "Installing and tracking an extension",
      simpler:
        "A phone can install an app that adds a camera mode. The app has a version, it needs permission, and some modes only appear after a restart.",
      blocks: [
        {
          id: "install-1",
          type: "text",
          body: `An extension is a package of database objects. Install it once per database:

\`\`\`sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS postgis;
\`\`\`

PostgreSQL records the extension and its version:

\`\`\`sql
SELECT extname, extversion, extnamespace::regnamespace
FROM pg_extension;
\`\`\`

The schema matters. \`CREATE EXTENSION ... SCHEMA extensions\` keeps its objects out of \`public\`, which makes grants and \`search_path\` easier to reason about. If the extension is installed in \`public\` and you drop \`public\` from \`search_path\`, its functions and operators become harder to reach.

Upgrades are explicit:

\`\`\`sql
ALTER EXTENSION pg_trgm UPDATE;
\`\`\`

Nothing upgrades itself with a PostgreSQL minor or major release. After a major-version upgrade, check \`pg_available_extensions\` and run the update where the installed version lags.

Three rules for production:

- **Pin the version** in your migration or infrastructure setup so every environment matches.
- **Check availability first**: \`SELECT * FROM pg_available_extensions WHERE name = 'postgis';\` tells you whether the server package is installed.
- **Record the dependency** next to the schema. A restore on a server without the extension fails at the first query that uses it.`,
        },
        {
          id: "install-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "An extension has a version and an upgrade path",
          source: `const installed = { pg_trgm: "1.6", postgis: "3.4.2" };
const available = { pg_trgm: "1.6", postgis: "3.5.0" };

for (const name of Object.keys(installed)) {
  const upgrade = available[name] !== installed[name];
  console.log(name, "installed:", installed[name], "upgrade available:", upgrade);
}

console.log("extensions tracked:", Object.keys(installed).length);`,
          output: [
            "pg_trgm installed: 1.6 upgrade available: false",
            "postgis installed: 3.4.2 upgrade available: true",
            "extensions tracked: 2",
          ],
        },
        {
          id: "q-install",
          type: "question",
          ideaId: "install",
          kind: "choice",
          prompt: "What does `CREATE EXTENSION pg_trgm` do?",
          options: [
            { id: "objects", text: "Adds its functions and operators to the current database" },
            { id: "download", text: "Downloads the package from the internet" },
            { id: "server", text: "Restarts the server automatically" },
          ],
          answerId: "objects",
          why: "The server package must already be installed. CREATE EXTENSION registers its objects in a database.",
          difficulty: 1,
        },
        {
          id: "q-version",
          type: "question",
          ideaId: "install",
          kind: "choice",
          prompt: "How does an extension move to a newer version?",
          options: [
            { id: "alter", text: "ALTER EXTENSION name UPDATE" },
            { id: "auto", text: "It updates on the next query" },
            { id: "reinstall", text: "DROP DATABASE and restore" },
          ],
          answerId: "alter",
          why: "Upgrades are explicit. A PostgreSQL upgrade does not update extension objects for you.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "trigram",
      title: "Substring search and pg_trgm",
      simpler:
        "A phone book sorted by full name can find every Smith quickly. It cannot find every name containing 'mit'. A separate list of three-letter pieces can.",
      blocks: [
        {
          id: "trigram-1",
          type: "text",
          body: `A **trigram** is three consecutive characters. \`postgres\` produces \`pos\`, \`ost\`, \`stg\`, \`tgr\`, \`gre\`, \`res\`.

\`pg_trgm\` stores those pieces in a specialised index, so a query can find candidate rows without scanning the table:

\`\`\`sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX products_name_trgm_idx
ON products USING GIN (name gin_trgm_ops);
\`\`\`

Now these can use the index:

\`\`\`sql
SELECT * FROM products WHERE name ILIKE '%keyboard%';
SELECT * FROM products WHERE similarity(name, 'keybord') > 0.4;
\`\`\`

The operator class \`gin_trgm_ops\` is required. Without it, a GIN index on a text column has no trigram behaviour, and the query still scans.

Trade-offs:

- The index is **larger** than a B-tree, sometimes several times the column size.
- Every write updates many trigram entries, so write-heavy tables pay more.
- Short search terms are less selective: a two-character term has no trigram of its own, and very common trigrams match many rows.
- \`similarity()\` needs a threshold you tune on real data. Start around 0.3 to 0.4 for typo tolerance and check the results.

Use a trigram index for user-facing search over a moderate column. For real full-text ranking, use \`tsvector\` and \`tsquery\`, which understand words and stemming rather than character pieces.`,
        },
        {
          id: "trigram-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Trigrams and a similarity score",
          source: `const trigrams = (text) => {
  const parts = [];
  for (let i = 0; i <= text.length - 3; i++) parts.push(text.slice(i, i + 3));
  return new Set(parts);
};

const query = trigrams("postgre");
const target = trigrams("postgres");
const shared = [...query].filter((part) => target.has(part));
const union = new Set([...query, ...target]);

console.log("query trigrams:", [...query].join(","));
console.log("shared trigrams:", shared.length);
console.log("similarity:", (shared.length / union.size).toFixed(2));`,
          output: [
            "query trigrams: pos,ost,stg,tgr,gre",
            "shared trigrams: 5",
            "similarity: 0.83",
          ],
        },
        {
          id: "trigram-compare",
          type: "compare",
          wrong: `CREATE INDEX products_name_idx ON products (name);

SELECT * FROM products WHERE name ILIKE '%board%';`,
          right: `CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX products_name_trgm_idx
ON products USING GIN (name gin_trgm_ops);

SELECT * FROM products WHERE name ILIKE '%board%';`,
          why: "The B-tree has no prefix to seek with a leading wildcard. The trigram index can match the pieces inside the string.",
        },
        {
          id: "q-ai-trgm",
          type: "question",
          ideaId: "trigram",
          kind: "find-bug",
          prompt:
            "AI created this index for a substring search, but EXPLAIN still shows a sequential scan. What is missing?",
          code: `CREATE EXTENSION pg_trgm;
CREATE INDEX products_name_idx ON products USING GIN (name);

SELECT * FROM products WHERE name ILIKE '%board%';`,
          options: [
            { id: "opclass", text: "The index needs the gin_trgm_ops operator class" },
            { id: "btree", text: "GIN should be replaced with BRIN" },
            { id: "analyze", text: "The table needs VACUUM FULL" },
          ],
          answerId: "opclass",
          why: "A GIN index on text without gin_trgm_ops does not store trigrams, so it cannot answer the ILIKE pattern.",
          difficulty: 2,
        },
        {
          id: "q-trgm-cost",
          type: "question",
          ideaId: "trigram",
          kind: "choice",
          prompt: "What is the main cost of a trigram index?",
          options: [
            { id: "size", text: "It is large and adds work to every write" },
            { id: "read", text: "It makes reads slower than a scan in every case" },
            { id: "null", text: "It cannot index NULL values" },
          ],
          answerId: "size",
          why: "Many trigrams per row means a bigger index and more entries to update. Reads are faster when the pattern is selective.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "postgis",
      title: "Spatial data with PostGIS",
      simpler:
        "A map can check whether a shop is inside a delivery zone by measuring every shop, or by first asking which shops are even near the zone. The second is much less work.",
      blocks: [
        {
          id: "postgis-1",
          type: "text",
          body: `PostGIS adds a \`geometry\` type, spatial functions and a GiST index.

\`\`\`sql
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE places (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  location geography(Point, 4326) NOT NULL
);

CREATE INDEX places_location_gist ON places USING GIST (location);
\`\`\`

Queries ask spatial questions:

\`\`\`sql
-- places within 500 metres of a point
SELECT name
FROM places
WHERE ST_DWithin(
  location,
  ST_MakePoint(-0.1276, 51.5072)::geography,
  500
);
\`\`\`

\`ST_DWithin\` is the index-friendly form of a radius search. A function that first computes the distance for every row, such as \`ST_Distance(...) < 500\`, usually prevents the index from limiting the rows, because the condition is applied after the distance is calculated.

\`geography\` measures on the Earth's surface in metres; \`geometry\` works on a flat plane in the units of its coordinate system. Choose \`geography\` for distances people understand, \`geometry\` for projected maps and operations that need planar maths.

GiST indexes are approximate: they narrow the candidates to shapes that might match, then PostGIS checks exactly. That is why the index makes the query fast without changing the answer.

PostGIS is a large dependency. Use it when location is a first-class part of the product, not to store a latitude and longitude you only display.`,
        },
        {
          id: "postgis-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A bounding box narrows candidates before the exact distance check",
          source: `const places = [
  { name: "cafe", x: 1, y: 1 },
  { name: "park", x: 5, y: 5 },
  { name: "shop", x: 2, y: 1 },
];

const center = { x: 1, y: 1 };
const radius = 1.5;
const nearBox = (place) => Math.abs(place.x - center.x) <= radius && Math.abs(place.y - center.y) <= radius;

let checked = 0;
let candidates = 0;
for (const place of places) {
  if (!nearBox(place)) continue;
  candidates++;
  checked++;
}

console.log("candidates from the box:", candidates);
console.log("exact checks after the box:", checked);
console.log("rows without a spatial index:", places.length);`,
          output: [
            "candidates from the box: 2",
            "exact checks after the box: 2",
            "rows without a spatial index: 3",
          ],
        },
        {
          id: "q-postgis",
          type: "question",
          ideaId: "spatial",
          kind: "choice",
          prompt: "Which index type answers a PostGIS distance query efficiently?",
          options: [
            { id: "gist", text: "GiST on the geometry or geography column" },
            { id: "btree", text: "B-tree on the coordinates stored as text" },
            { id: "hash", text: "Hash on the place name" },
          ],
          answerId: "gist",
          why: "GiST indexes the spatial shape and returns candidate rows, which PostGIS then checks exactly.",
          difficulty: 1,
        },
        {
          id: "q-dwithin",
          type: "question",
          ideaId: "spatial",
          kind: "choice",
          prompt: "Why is `ST_DWithin(location, point, 500)` usually faster than `ST_Distance(location, point) < 500`?",
          options: [
            { id: "candidates", text: "It lets the GiST index narrow candidates instead of computing a distance per row" },
            { id: "units", text: "It returns metres while ST_Distance returns degrees" },
            { id: "none", text: "They are identical in every case" },
          ],
          answerId: "candidates",
          why: "A distance expression is evaluated for every row. ST_DWithin can use the index to skip rows that cannot be within the radius.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "operations",
      title: "Running extensions in production",
      simpler:
        "Adding a new appliance to a shop is not just buying it: someone checks the wiring, the warranty and who repairs it when it breaks.",
      blocks: [
        {
          id: "operations-1",
          type: "text",
          body: `Extensions change the server, so treat them as infrastructure.

**Preloading.** Some extensions only work when listed in \`shared_preload_libraries\`:

\`\`\`ini
shared_preload_libraries = 'pg_stat_statements'
\`\`\`

That needs a restart. On managed services, you change a parameter and the provider restarts during a maintenance window. Plan it, and do not add a preload dependency in the middle of a release.

**Permissions.** Since PostgreSQL 13, only **trusted** extensions can be installed by a non-superuser with \`CREATE\` on the database. Others need a superuser. Keep \`CREATE EXTENSION\` in a migration owned by an admin role, not in a request handler.

**Security.** An extension's code runs with database privileges. Install from packages you trust, review what a third-party extension adds, and keep it on a supported version. A \`SECURITY DEFINER\` function from an extension can expose more than you expect if its \`search_path\` is not fixed.

**Backups and restores.** A logical dump includes \`CREATE EXTENSION\` and its version. The target server must have the same package available. Test a restore on a machine that mirrors production, or the restore succeeds and then the first spatial query fails.

**Bloat and writes.** A large GIN or GiST index changes what \`VACUUM\` and updates cost. After adding one, watch disk usage, write latency and autovacuum on that table.`,
        },
        {
          id: "operations-case",
          type: "realCase",
          title: "The search that ignored its index",
          situation:
            "A catalogue of two million products had a search box using ILIKE '%term%'. The team added a B-tree index on the name column and expected the queries to get faster.",
          problem:
            "Search still took seconds. EXPLAIN showed a sequential scan, and the index was never used.",
          cause:
            "A leading wildcard gives a B-tree no prefix to seek. The index could sort names, but it could not answer 'contains this text'.",
          fix:
            "The team installed pg_trgm, created a GIN index with gin_trgm_ops, and kept the same ILIKE queries. The plan switched to a bitmap index scan, searches dropped to milliseconds, and the team accepted the larger index and slower writes.",
        },
        {
          id: "q-ai-preload",
          type: "question",
          ideaId: "preload",
          kind: "find-bug",
          prompt:
            "AI enabled this extension with CREATE EXTENSION, but the feature it depends on still reports as unavailable. What is missing?",
          code: `CREATE EXTENSION pg_stat_statements;`,
          options: [
            { id: "preload", text: "It must be added to shared_preload_libraries and the server restarted" },
            { id: "schema", text: "It must be created in the public schema" },
            { id: "grant", text: "It needs a GRANT on the table" },
          ],
          answerId: "preload",
          why: "Some extensions need to load library code at server start. CREATE EXTENSION alone is not enough until the preload setting is applied.",
          difficulty: 2,
        },
        {
          id: "q-trusted",
          type: "question",
          ideaId: "trust",
          kind: "choice",
          prompt: "Why should CREATE EXTENSION live in an admin-owned migration?",
          options: [
            { id: "privilege", text: "It installs code and objects with database privileges, and many extensions require a superuser" },
            { id: "speed", text: "It is faster when run by an admin" },
            { id: "lock", text: "Only admins can run DDL inside a transaction" },
          ],
          answerId: "privilege",
          why: "Installing an extension changes the server's capabilities. It is an administrative action, not a normal request-path write.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "pg_trgm for user-facing substring or typo-tolerant search",
      "PostGIS when distance, containment or shapes are part of the product",
      "An extension pinned in migrations and checked after a major upgrade",
      "A GiST or GIN index chosen to match the query, not just the column",
    ],
    avoid: [
      "Expecting a B-tree to answer a leading-wildcard LIKE",
      "Adding a large index without measuring write cost and disk",
      "Installing an untrusted extension or letting application code run CREATE EXTENSION",
    ],
  },

  explain: {
    prompt:
      "A team added a B-tree index for `name ILIKE '%term%'` and search stayed slow. Explain why, and what you would change and measure.",
    modelAnswer:
      "A B-tree is ordered by the whole value, so it can find values that start with a prefix but cannot narrow rows when the pattern starts with a wildcard. The planner has no useful boundary, so it scans. pg_trgm indexes three-character pieces and supports gin_trgm_ops, which lets a GIN index produce candidates for an ILIKE pattern or a similarity threshold. I would install pg_trgm, create the GIN index with that operator class, and compare plans and timings on production-sized data. I would also measure the index size and write latency, because a trigram index is large and every write touches many entries. If the product needs ranking by relevance rather than substring matching, I would use tsvector and tsquery instead.",
  },

  reviewQuestions: [
    {
      id: "r-install",
      ideaId: "install",
      kind: "choice",
      prompt: "Where does CREATE EXTENSION put its objects by default?",
      options: [
        { id: "schema", text: "In the schema named by SCHEMA, or the current schema" },
        { id: "disk", text: "In a separate database" },
        { id: "none", text: "Nowhere until the next restart" },
      ],
      answerId: "schema",
      why: "Objects belong to a schema. Choosing one explicitly keeps grants and search_path predictable.",
      difficulty: 1,
    },
    {
      id: "r-trgm",
      ideaId: "trigram",
      kind: "choice",
      prompt: "Which query shape can a trigram index help?",
      options: [
        { id: "like", text: "name ILIKE '%board%'" },
        { id: "eq", text: "id = 42" },
        { id: "range", text: "created_at >= now() - interval '1 day'" },
      ],
      answerId: "like",
      why: "Trigrams describe pieces of text, so they help substring and similarity search. Equality and ranges are B-tree work.",
      difficulty: 2,
    },
    {
      id: "r-postgis",
      ideaId: "spatial",
      kind: "choice",
      prompt: "What does a GiST index return for a spatial query?",
      options: [
        { id: "candidates", text: "Candidate rows that PostGIS then checks exactly" },
        { id: "answer", text: "The final answer with no further check" },
        { id: "points", text: "Only the coordinates, not the rows" },
      ],
      answerId: "candidates",
      why: "GiST is approximate by design. The exact predicate confirms the candidates.",
      difficulty: 2,
    },
    {
      id: "r-preload",
      ideaId: "preload",
      kind: "choice",
      prompt: "Which change needs a server restart?",
      options: [
        { id: "preload", text: "Adding an extension to shared_preload_libraries" },
        { id: "create", text: "Running CREATE EXTENSION pg_trgm" },
        { id: "index", text: "Creating a GIN index" },
      ],
      answerId: "preload",
      why: "A preload library is read at server start. CREATE EXTENSION only registers objects.",
      difficulty: 2,
    },
  ],

  summary: [
    "Extensions add types, functions and index methods, installed per database and versioned explicitly",
    "pg_trgm makes substring and fuzzy text search indexable with gin_trgm_ops",
    "PostGIS adds spatial types and GiST indexes; ST_DWithin is the index-friendly radius check",
    "Some extensions need shared_preload_libraries and a restart",
    "Treat extensions as infrastructure: trusted source, pinned version, tested restore",
  ],

  sources: [
    { label: "PostgreSQL: CREATE EXTENSION", url: "https://www.postgresql.org/docs/current/sql-createextension.html" },
    { label: "PostgreSQL: pg_trgm", url: "https://www.postgresql.org/docs/current/pgtrgm.html" },
    { label: "PostGIS: Spatial Indexing", url: "https://postgis.net/workshops/postgis-intro/indexing.html" },
    { label: "PostgreSQL: GiST Indexes", url: "https://www.postgresql.org/docs/current/gist.html" },
  ],
};
