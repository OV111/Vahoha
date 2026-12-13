// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model engine behaviour in JS;
// SQL is shown as plain code.
export default {
  topicId: "mysql-vs-postgres",
  title: "MySQL and PostgreSQL behaviour that changes code",
  mystery:
    "A migration test passed on one engine and failed on the other. An ORDER BY returned tied rows in a different order, and a column that accepted an empty string was rejected.",

  minutes: 35,
  lang: "js",
  requires: ["db-sql-vs-nosql"],

  shortAnswer:
    "The same SQL can behave differently on MySQL and PostgreSQL. MySQL is more permissive with types and dates unless sql_mode is strict. Identifier case depends on the platform and lower_case_table_names in MySQL, while PostgreSQL folds unquoted names to lowercase. MySQL commits implicitly around DDL, so a failed multi-step migration can leave half the schema applied. Upserts use different syntax, and neither engine guarantees order without ORDER BY. Know the engine before you copy a query.",

  ideas: [
    { id: "strictness", text: "MySQL coerces or truncates bad values unless strict sql_mode is set; PostgreSQL rejects them" },
    { id: "names", text: "Identifier case and quoting rules differ, so the same DDL can create different names" },
    { id: "ddl", text: "PostgreSQL DDL is transactional; MySQL DDL causes an implicit commit, so a failed migration can be partial" },
    { id: "upsert", text: "MySQL uses ON DUPLICATE KEY UPDATE; PostgreSQL uses ON CONFLICT" },
    { id: "order", text: "Neither engine promises row order without ORDER BY, and ties need an explicit tiebreaker" },
  ],

  misconceptions: [
    {
      id: "interchangeable",
      belief: "SQL is SQL, so the same schema and queries work the same on both engines",
      correction:
        "Type coercion, DDL transactions, identifier case, date handling and upsert syntax all differ. Port with tests on the target engine, not by copying files.",
    },
    {
      id: "auto-pk",
      belief: "AUTO_INCREMENT and SERIAL are interchangeable",
      correction:
        "Both generate keys, but their syntax, sequence behaviour and interaction with transactions differ. PostgreSQL also offers identity columns, which are the modern form.",
    },
    {
      id: "empty-null",
      belief: "An empty string and NULL are effectively the same",
      correction:
        "They are distinct values. MySQL can store an empty string in a NOT NULL column, and a unique index treats empty strings as equal while allowing several NULLs in PostgreSQL.",
    },
  ],

  sections: [
    {
      id: "types",
      title: "Types, coercion and zero dates",
      simpler:
        "One form checks every box and rejects the page. The other accepts a half-filled page and writes what it can read. Both are forms; only one catches the mistake.",
      blocks: [
        {
          id: "types-1",
          type: "text",
          body: `MySQL, depending on \`sql_mode\`, is forgiving:

\`\`\`sql
-- MySQL with a permissive sql_mode
INSERT INTO events (starts_at) VALUES ('0000-00-00');
INSERT INTO counters (value) VALUES ('10abc');  -- may become 10 with a warning
\`\`\`

PostgreSQL rejects both. Its type system does not have a zero date, and it will not silently turn text into a number.

The permissive mode exists for old applications, but it hides bugs. A date that becomes \`0000-00-00\` cannot be read by many drivers; a \`'10abc'\` that becomes 10 means the validation failed somewhere earlier. Set a strict mode in MySQL:

\`\`\`sql
SET sql_mode = 'STRICT_TRANS_TABLES,ONLY_FULL_GROUP_BY,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO';
\`\`\`

Type differences that bite in a port:

| Concept | MySQL | PostgreSQL |
| --- | --- | --- |
| Boolean | \`TINYINT(1)\`, often 0/1 | \`boolean\` |
| Timestamp with zone | \`TIMESTAMP\` converts by session zone | \`timestamptz\` stores an instant |
| Auto key | \`AUTO_INCREMENT\` | \`GENERATED ... AS IDENTITY\` |
| JSON | \`JSON\` (binary storage) | \`jsonb\` |

\`TINYINT(1)\` is not a boolean type; the display width means nothing to the protocol. A driver may map it to a number, so \`WHERE active\` can behave differently from a real boolean column.

For dates, choose explicitly. \`DATETIME\` has no time zone; \`TIMESTAMP\` in MySQL is converted to the session zone. PostgreSQL's \`timestamp\` has no zone and \`timestamptz\` stores an instant. Pick one and convert at the edges.`,
        },
        {
          id: "types-case",
          type: "realCase",
          title: "The migration that stopped on a zero date",
          situation:
            "A team moved a ten-year-old application from MySQL to PostgreSQL. The schema imported cleanly and the first batch of rows loaded, then the import stopped.",
          problem:
            "Thousands of users had `0000-00-00` in a `last_login` column, written by an old signup flow. PostgreSQL rejected the value, and the application's date handling broke on the rows that had already loaded.",
          cause:
            "MySQL had accepted a zero date for years. It was not a valid date anywhere else, and no one had noticed because the old application treated it as 'never'.",
          fix:
            "The team mapped zero dates to NULL, made the column nullable, and updated the application to treat NULL as 'never logged in'. They set a strict sql_mode on the remaining MySQL system so new rows could not repeat the value.",
        },
        {
          id: "types-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Permissive coercion hides a bad value",
          source: `const input = "10abc";

const mysqlPermissive = parseInt(input, 10);
const postgresStrict = Number.isFinite(Number(input)) ? Number(input) : null;

console.log("permissive result:", mysqlPermissive);
console.log("strict result:", postgresStrict);
console.log("input was valid:", postgresStrict !== null);`,
          output: [
            "permissive result: 10",
            "strict result: null",
            "input was valid: false",
          ],
        },
        {
          id: "q-coerce",
          type: "question",
          ideaId: "strictness",
          kind: "choice",
          prompt: "Why set STRICT_TRANS_TABLES in MySQL?",
          options: [
            { id: "reject", text: "Invalid or truncated values become errors instead of warnings" },
            { id: "faster", text: "It makes inserts faster" },
            { id: "index", text: "It creates indexes automatically" },
          ],
          answerId: "reject",
          why: "Strict mode stops silent coercion, so a bad value fails at the write instead of corrupting data.",
          difficulty: 1,
        },
        {
          id: "q-zero-date",
          type: "question",
          ideaId: "strictness",
          kind: "choice",
          prompt: "A MySQL table contains `0000-00-00`. What happens when that row is ported to PostgreSQL?",
          options: [
            { id: "reject", text: "The insert fails, because PostgreSQL has no zero date" },
            { id: "convert", text: "It becomes 1970-01-01 automatically" },
            { id: "keep", text: "It is stored as a special value" },
          ],
          answerId: "reject",
          why: "Zero dates are not valid PostgreSQL dates. They must be converted or made NULL before the port.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "names",
      title: "Identifiers, case and quoting",
      simpler:
        "Two filing cabinets label the same folder differently. One is case-insensitive; the other treats every letter as significant. A label copied by hand lands in the wrong drawer.",
      blocks: [
        {
          id: "names-1",
          type: "text",
          body: `PostgreSQL folds unquoted identifiers to **lowercase**:

\`\`\`sql
CREATE TABLE Users (Id int);
-- created as users(id)
SELECT * FROM Users;   -- works, folded to users
SELECT * FROM "Users"; -- fails: quoted, exact case
\`\`\`

MySQL's table-name case sensitivity depends on the platform and \`lower_case_table_names\`:

- on Linux, names are often case-sensitive;
- on Windows and macOS, the filesystem may make them case-insensitive;
- with \`lower_case_table_names=1\`, names are stored lowercased.

The result is a schema that works on a developer's laptop and fails on the Linux server, or the reverse. Use lowercase names with underscores everywhere and quote none of them.

Reserved words are another trap. \`order\`, \`group\` and \`user\` mean something in SQL. Quoting them (\`"order"\` in PostgreSQL, backticks in MySQL) makes them legal but forces every query to quote them. Rename the column instead.

String quoting differs as well:

\`\`\`sql
-- MySQL: double quotes are strings by default
SELECT "hello";

-- PostgreSQL: double quotes are identifiers
SELECT "hello";   -- error unless a column named hello exists
\`\`\`

Use single quotes for string literals in both engines. That one habit removes a whole class of porting bugs.`,
        },
        {
          id: "names-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Case folding changes the key you look up",
          source: `const identifiers = {
  users: "created",
  Users: "quoted only",
};

const unquoted = "Users".toLowerCase();

console.log("unquoted Users resolves to:", unquoted);
console.log("lookup succeeds:", Boolean(identifiers[unquoted]));
console.log("quoted Users is a different name:", identifiers.Users !== identifiers.users);`,
          output: [
            "unquoted Users resolves to: users",
            "lookup succeeds: true",
            "quoted Users is a different name: true",
          ],
        },
        {
          id: "q-case",
          type: "question",
          ideaId: "names",
          kind: "choice",
          prompt: "How does PostgreSQL treat the unquoted identifier `Users`?",
          options: [
            { id: "lower", text: "It folds it to lowercase, users" },
            { id: "keep", text: "It keeps the capital U" },
            { id: "error", text: "It rejects mixed case" },
          ],
          answerId: "lower",
          why: "Unquoted names are folded to lowercase. Quoting preserves case and creates a different identifier.",
          difficulty: 1,
        },
        {
          id: "q-quote",
          type: "question",
          ideaId: "names",
          kind: "choice",
          prompt: "Which quote style works for a string literal on both engines?",
          options: [
            { id: "single", text: "Single quotes: 'text'" },
            { id: "double", text: "Double quotes: \"text\"" },
            { id: "backtick", text: "Backticks: `text`" },
          ],
          answerId: "single",
          why: "Single quotes are string literals in both. Double quotes are identifiers in PostgreSQL and backticks are MySQL identifiers.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "ddl",
      title: "DDL and the implicit commit",
      simpler:
        "One builder can undo the whole day's work if the client changes their mind. The other keeps every finished wall, even when the plan changes.",
      blocks: [
        {
          id: "ddl-1",
          type: "text",
          body: `PostgreSQL supports **transactional DDL**:

\`\`\`sql
BEGIN;
ALTER TABLE orders ADD COLUMN note text;
CREATE INDEX orders_note_idx ON orders (note);
ROLLBACK;  -- both changes are gone
\`\`\`

MySQL does not work the same way. Most DDL statements cause an **implicit commit** before and after they run. You cannot wrap a multi-statement migration in a transaction and roll it back:

\`\`\`sql
START TRANSACTION;
ALTER TABLE orders ADD COLUMN note text;  -- implicit commit
CREATE INDEX orders_note_idx ON orders (note);
ROLLBACK;  -- does nothing to the DDL above
\`\`\`

MySQL 8.0 made individual DDL statements atomic, so a single \`ALTER\` either completes or does not. It did not make a group of statements transactional. A migration that adds a column and then fails on the index leaves the column behind.

The practical rules:

- Keep each MySQL migration small and reversible by a separate down migration.
- Check the schema after a failed run; do not assume the database is in the previous state.
- Run migrations through a tool that records versions, so a retry knows what already applied.
- Test on the same engine and version as production. MariaDB and MySQL differ too.

PostgreSQL's transactional DDL is a real advantage for risky migrations, but it comes with locks. A transaction that alters a large table holds locks until commit, so a long migration still blocks traffic.`,
        },
        {
          id: "ddl-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A failed migration leaves different state on each engine",
          source: `const steps = ["add column", "create index"];
const failAt = 1;

const postgres = [];
const mysql = [];

for (let i = 0; i < steps.length; i++) {
  if (i === failAt) break;
  postgres.push(steps[i]);
  mysql.push(steps[i]);
}

// PostgreSQL rolls the whole transaction back; MySQL keeps the committed DDL.
const appliedAfterFailure = { postgres: [], mysql: [...mysql] };

console.log("PostgreSQL applied:", appliedAfterFailure.postgres.length);
console.log("MySQL applied:", appliedAfterFailure.mysql.length);
console.log("MySQL kept:", appliedAfterFailure.mysql.join(", "));`,
          output: [
            "PostgreSQL applied: 0",
            "MySQL applied: 1",
            "MySQL kept: add column",
          ],
        },
        {
          id: "q-ddl",
          type: "question",
          ideaId: "ddl",
          kind: "choice",
          prompt: "Why can't a MySQL migration rely on ROLLBACK after a failed ALTER?",
          options: [
            { id: "implicit", text: "DDL causes an implicit commit, so earlier statements stay applied" },
            { id: "no-rollback", text: "MySQL has no ROLLBACK statement" },
            { id: "index", text: "Indexes are never transactional" },
          ],
          answerId: "implicit",
          why: "MySQL commits around DDL. Only the current statement is atomic; the group is not.",
          difficulty: 2,
        },
        {
          id: "q-ai-migration",
          type: "question",
          ideaId: "ddl",
          kind: "find-bug",
          prompt:
            "AI wrote this MySQL migration and promised it was safe to retry after any failure. What is wrong?",
          code: `START TRANSACTION;
ALTER TABLE users ADD COLUMN last_seen datetime;
UPDATE users SET last_seen = now();
ALTER TABLE users MODIFY last_seen datetime NOT NULL;
ROLLBACK;`,
          options: [
            { id: "implicit", text: "The ALTER statements implicitly commit, so ROLLBACK cannot undo them" },
            { id: "update", text: "UPDATE cannot run inside a transaction" },
            { id: "datetime", text: "DATETIME cannot be NOT NULL" },
          ],
          answerId: "implicit",
          why: "The first ALTER commits. A later failure or the rollback leaves the column and its data behind.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "queries",
      title: "Upserts, grouping and row order",
      simpler:
        "Two shops sell the same item. One has a form for 'add or update in one step'; the other needs two separate counters. The result is similar, the steps are not.",
      blocks: [
        {
          id: "queries-1",
          type: "text",
          body: `**Upsert** syntax differs:

\`\`\`sql
-- MySQL
INSERT INTO accounts (email, plan) VALUES ('a@example.com', 'pro')
ON DUPLICATE KEY UPDATE plan = VALUES(plan);

-- PostgreSQL
INSERT INTO accounts (email, plan) VALUES ('a@example.com', 'pro')
ON CONFLICT (email) DO UPDATE SET plan = excluded.plan;
\`\`\`

MySQL's \`ON DUPLICATE KEY UPDATE\` fires on **any** unique key, so a duplicate on a different column updates the row unexpectedly. PostgreSQL's \`ON CONFLICT\` names the conflict target, which is safer. In MySQL 8.0.20 and later, use the row alias form instead of the deprecated \`VALUES()\`:

\`\`\`sql
INSERT INTO accounts (email, plan) VALUES ('a@example.com', 'pro') AS new
ON DUPLICATE KEY UPDATE plan = new.plan;
\`\`\`

**GROUP BY** is stricter in PostgreSQL. Every selected column must be grouped or aggregated. MySQL enforces this only when \`ONLY_FULL_GROUP_BY\` is in \`sql_mode\`. With it off, MySQL returns an arbitrary value from the group, which looks like a result and is usually wrong.

**Row order** is never guaranteed without \`ORDER BY\`. Two engines can return ties in different orders, and the same engine can change its plan after an index is added. Always add a tiebreaker:

\`\`\`sql
ORDER BY score DESC, id ASC
\`\`\`

**LIMIT/OFFSET** are the same words in both, but deep offsets are slow on both. Keyset pagination avoids the scan.

**String concatenation** differs: \`CONCAT(a, b)\` works on both, while \`a || b\` is PostgreSQL (and MySQL only with \`PIPES_AS_CONCAT\`).`,
        },
        {
          id: "queries-compare",
          type: "compare",
          wrong: `INSERT INTO accounts (email, plan)
VALUES ('a@example.com', 'pro')
ON DUPLICATE KEY UPDATE plan = 'pro';`,
          right: `INSERT INTO accounts (email, plan)
VALUES ('a@example.com', 'pro')
ON CONFLICT (email) DO UPDATE SET plan = excluded.plan;`,
          why: "The left is MySQL syntax that fires on any unique key. The right names the conflict target, so a duplicate email is the only thing that updates.",
        },
        {
          id: "queries-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Ties need an explicit tiebreaker",
          source: `const rows = [
  { id: 2, score: 10 },
  { id: 1, score: 10 },
  { id: 3, score: 5 },
];

const byScore = [...rows].sort((a, b) => b.score - a.score).map((row) => row.id);
const byScoreThenId = [...rows]
  .sort((a, b) => b.score - a.score || a.id - b.id)
  .map((row) => row.id);

console.log("score only:", byScore.join(","));
console.log("score then id:", byScoreThenId.join(","));
console.log("first two rows are tied:", rows[0].score === rows[1].score);`,
          output: [
            "score only: 2,1,3",
            "score then id: 1,2,3",
            "first two rows are tied: true",
          ],
        },
        {
          id: "q-order",
          type: "question",
          ideaId: "order",
          kind: "choice",
          prompt: "Two rows have the same score and the query says ORDER BY score DESC. What order is guaranteed?",
          options: [
            { id: "none", text: "None; the engine may return either row first" },
            { id: "id", text: "The lower id first" },
            { id: "insert", text: "The insertion order" },
          ],
          answerId: "none",
          why: "ORDER BY only defines order between different scores. Ties are unspecified without another column.",
          difficulty: 1,
        },
        {
          id: "q-group",
          type: "question",
          ideaId: "upsert",
          kind: "choice",
          prompt: "Why is PostgreSQL's ON CONFLICT safer than MySQL's ON DUPLICATE KEY UPDATE?",
          options: [
            { id: "target", text: "It names which unique constraint may trigger the update" },
            { id: "speed", text: "It runs without a transaction" },
            { id: "index", text: "It does not require a unique index" },
          ],
          answerId: "target",
          why: "MySQL reacts to any unique key. PostgreSQL lets you state the conflict target, so another unique column cannot silently update the row.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Strict sql_mode on MySQL so bad values fail at the write",
      "Lowercase, unquoted identifiers shared across environments",
      "Small, individually reversible migrations on MySQL",
      "An explicit ORDER BY tiebreaker and conflict target on both engines",
    ],
    avoid: [
      "Copying a schema between engines without running the queries on the target",
      "Depending on MySQL's permissive coercion or zero dates",
      "Assuming a multi-statement MySQL migration can be rolled back",
    ],
  },

  explain: {
    prompt:
      "A team ports an application from MySQL to PostgreSQL. The schema imports, but tests fail on dates, empty strings and the upsert queries. Explain what differs and how you would approach the port.",
    modelAnswer:
      "The engines are not interchangeable. MySQL may store zero dates and coerce bad values, while PostgreSQL rejects them, so those rows need conversion or NULL before import. Empty strings are real values, and unique-index behaviour around NULL differs. Identifier case also differs: PostgreSQL folds unquoted names to lowercase, while MySQL's case sensitivity depends on the platform. The upsert must be rewritten with ON CONFLICT and an explicit conflict target, and GROUP BY needs every selected column grouped or aggregated. Migration files cannot assume MySQL's implicit commit; on MySQL I would keep each step small and reversible, and on PostgreSQL I could wrap steps in a transaction. I would port in slices, run the real query suite on the target engine, and test on the same versions as production.",
  },

  reviewQuestions: [
    {
      id: "r-strict",
      ideaId: "strictness",
      kind: "choice",
      prompt: "What does MySQL do with `'10abc'` in a numeric column under a permissive sql_mode?",
      options: [
        { id: "coerce", text: "It may store 10 and record a warning" },
        { id: "reject", text: "It always rejects the row" },
        { id: "null", text: "It stores NULL without a warning" },
      ],
      answerId: "coerce",
      why: "Permissive mode truncates and warns. PostgreSQL rejects the value outright.",
      difficulty: 1,
    },
    {
      id: "r-case",
      ideaId: "names",
      kind: "choice",
      prompt: "What happens to the unquoted name `Orders` in PostgreSQL?",
      options: [
        { id: "lower", text: "It becomes orders" },
        { id: "upper", text: "It becomes ORDERS" },
        { id: "exact", text: "It stays Orders" },
      ],
      answerId: "lower",
      why: "Unquoted identifiers are folded to lowercase. Only quoted names keep their case.",
      difficulty: 1,
    },
    {
      id: "r-ddl",
      ideaId: "ddl",
      kind: "choice",
      prompt: "Which engine can roll back a completed ALTER TABLE inside a transaction?",
      options: [
        { id: "pg", text: "PostgreSQL" },
        { id: "mysql", text: "MySQL" },
        { id: "both", text: "Both" },
      ],
      answerId: "pg",
      why: "PostgreSQL DDL is transactional. MySQL commits implicitly around DDL.",
      difficulty: 1,
    },
    {
      id: "r-upsert",
      ideaId: "upsert",
      kind: "choice",
      prompt: "Which statement is PostgreSQL's upsert form?",
      options: [
        { id: "conflict", text: "INSERT ... ON CONFLICT (column) DO UPDATE" },
        { id: "duplicate", text: "INSERT ... ON DUPLICATE KEY UPDATE" },
        { id: "replace", text: "REPLACE INTO" },
      ],
      answerId: "conflict",
      why: "ON CONFLICT is PostgreSQL. ON DUPLICATE KEY and REPLACE are MySQL forms.",
      difficulty: 1,
    },
  ],

  summary: [
    "MySQL coerces and warns in permissive mode; PostgreSQL rejects bad values",
    "Identifier case and quoting follow different rules on each engine",
    "MySQL commits implicitly around DDL, so a failed migration can be partial",
    "Use ON CONFLICT in PostgreSQL and ON DUPLICATE KEY UPDATE in MySQL",
    "Neither engine guarantees row order without ORDER BY and a tiebreaker",
  ],

  sources: [
    { label: "MySQL: Server SQL Modes", url: "https://dev.mysql.com/doc/refman/8.0/en/sql-mode.html" },
    { label: "MySQL: Identifier Case Sensitivity", url: "https://dev.mysql.com/doc/refman/8.0/en/identifier-case-sensitivity.html" },
    { label: "PostgreSQL: INSERT ... ON CONFLICT", url: "https://www.postgresql.org/docs/current/sql-insert.html" },
    { label: "PostgreSQL: Lexical Structure", url: "https://www.postgresql.org/docs/current/sql-syntax-lexical.html" },
  ],
};
