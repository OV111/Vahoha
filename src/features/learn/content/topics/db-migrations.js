// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track, whatever the migration tool. Runnable examples
// model a migration runner and a deploy in JS.
export default {
  topicId: "db-migrations",
  title: "Schema migrations",
  mystery: "A deploy renamed one column. For four minutes every request failed — though the migration itself took one second. Why?",
  minutes: 30,
  lang: "js",
  requires: ["db-schema-design"],

  shortAnswer:
    "Schema changes are migration files in git, applied in order by a tool that records which ones ran, the same way in every environment. During a deploy, old and new code run at the same time, so every schema change must work for both. Breaking changes like a rename go in steps: add the new, write both, move the reads, then remove the old. And some changes lock big tables, so check what a migration does before it meets production data.",

  ideas: [
    { id: "versioned", text: "Schema changes are versioned migration files in git, applied in order by a tool, never by hand" },
    { id: "recorded", text: "The tool records which migrations ran, so the same ones run once in every environment" },
    { id: "overlap", text: "During a deploy, old and new code run at the same time, so the schema must work for both" },
    { id: "expand-contract", text: "Breaking changes go in steps: add the new, write both, move reads, then remove the old" },
    { id: "locks", text: "Some changes lock or rewrite big tables; check what a migration does on a table with millions of rows" },
  ],

  misconceptions: [
    {
      id: "edit-old-migration",
      belief: "You can fix a migration that already ran by editing its file",
      correction: "Databases that already ran it won't run it again, so environments drift apart. Add a new migration that makes the fix.",
    },
    {
      id: "rename-safe",
      belief: "Renaming a column is a quick, safe change",
      correction: "The rename itself is fast, but code that still uses the old name breaks the moment it runs, and during a deploy that code is still running.",
    },
    {
      id: "deploy-instant",
      belief: "The schema and the code switch over at the same moment",
      correction: "Migrations run before or after the new code starts, and old servers keep serving until they're replaced. There's always a window where both versions meet one schema.",
    },
  ],

  sections: [
    {
      id: "versioned",
      title: "Migrations are code",
      simpler:
        "A recipe book where each page is one change to the kitchen, numbered in order. Every kitchen follows the same pages, and ticks off the ones it has done.",
      blocks: [
        {
          id: "versioned-1",
          type: "text",
          body: `Changing a schema by hand in a database console works once, on one database, and nobody else knows. Instead, every change is a **migration**: a small file in git, with a number or timestamp in its name, that says how to change the schema.

A migration tool (Prisma Migrate, Knex, Alembic, Flyway, Rails, Django, \`migrate-mongo\`) does three things:

1. Keeps a table in the database that lists the migrations that already ran.
2. Runs the ones that haven't, **in order**.
3. Never runs one twice.

So every environment (your laptop, CI, staging, production) gets the same changes in the same order, and the git history shows when and why the schema changed.

Once a migration ran anywhere that matters, **never edit it**. Write a new one. MongoDB has no fixed schema, but data migrations (backfilling a field, reshaping documents, creating indexes) follow the same rules.`,
        },
        {
          id: "versioned-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A tiny migration runner",
          source: `const migrations = [
  { id: "001_create_users", up: (db) => { db.tables.users = []; } },
  { id: "002_create_orders", up: (db) => { db.tables.orders = []; } },
  { id: "003_index_users_email", up: (db) => { db.indexes.push("users.email"); } },
];

function migrate(db) {
  for (const m of migrations) {
    if (db.applied.includes(m.id)) continue;
    m.up(db);
    db.applied.push(m.id);
    console.log("applied", m.id);
  }
}

const prod = { tables: { users: [] }, indexes: [], applied: ["001_create_users"] };
migrate(prod);
migrate(prod); // running again changes nothing
console.log(prod.applied.length, "applied");`,
          output: ["applied 002_create_orders", "applied 003_index_users_email", "3 applied"],
        },
        {
          id: "q-version",
          type: "question",
          ideaId: "versioned",
          kind: "choice",
          prompt: "A migration that already ran in production has a typo in a default value. How do you fix it?",
          options: [
            { id: "new", text: "Write a new migration that changes the default" },
            { id: "edit", text: "Edit the old migration file and deploy", misconceptionId: "edit-old-migration" },
            { id: "console", text: "Fix it by hand in the production console" },
          ],
          answerId: "new",
          why: "Production won't run the old migration again, so an edit never reaches it. A new migration runs everywhere, in order.",
          difficulty: 1,
        },
        {
          id: "q-record",
          type: "question",
          ideaId: "recorded",
          kind: "choice",
          prompt: "How does a migration tool know which migrations to run on staging?",
          options: [
            { id: "table", text: "It reads a table in that database listing the migrations already applied" },
            { id: "git", text: "It runs every migration changed in the last commit" },
            { id: "all", text: "It runs all migrations every time" },
          ],
          answerId: "table",
          why: "Each database remembers its own history, so each environment gets exactly what it's missing.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "overlap",
      title: "Old and new code at the same time",
      simpler:
        "When a shop changes its door, customers are still coming in. If you brick up the old door before the new one is open, everyone outside is stuck.",
      blocks: [
        {
          id: "overlap-1",
          type: "text",
          body: `A deploy isn't instant. Usually:

1. The migration runs.
2. New servers start with the new code.
3. Old servers keep serving until they're replaced, often for minutes.

So for a while, **old code and new code run against the same schema**. If the migration removed or renamed something the old code uses, the old code fails. That's the mystery: the rename took a second, but the old servers kept running, and every request they handled failed until they were gone.

The rule: **every migration must work with the code that's already running**, not just the code you're about to deploy. Adding things (a new table, a nullable column, an index) is usually safe. Removing or renaming is not, in one step.`,
        },
        { id: "overlap-pic", type: "picture", diagram: "expand-contract", alt: "Expand: add the new column. Write both. Move reads to the new column. Contract: remove the old column. Old and new code work at every step." },
        {
          id: "overlap-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Old code reads name, new code reads full_name; both run during the deploy",
          source: `const oldCode = (row) => row.name ?? "ERROR: no name";
const newCode = (row) => row.full_name ?? "ERROR: no full_name";

const renamed = { full_name: "Ada Lovelace" }; // renamed in one step
console.log(oldCode(renamed), "|", newCode(renamed));

const expanded = { name: "Ada Lovelace", full_name: "Ada Lovelace" }; // both, while code moves
console.log(oldCode(expanded), "|", newCode(expanded));`,
          output: ["ERROR: no name | Ada Lovelace", "Ada Lovelace | Ada Lovelace"],
        },
        {
          id: "q-overlap",
          type: "question",
          ideaId: "overlap",
          kind: "choice",
          prompt: "Why can a migration that drops a column break production, even if the new code no longer uses it?",
          options: [
            { id: "old", text: "Old code that still uses the column keeps running until every old server is replaced" },
            { id: "slow", text: "Dropping columns is slow" },
            { id: "never", text: "It can't, if the new code doesn't use it", misconceptionId: "deploy-instant" },
          ],
          answerId: "old",
          why: "There's always a window where old code meets the new schema. Drop a column only after no running code uses it.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "expand",
      title: "Expand, then contract",
      simpler:
        "Open the new door first. Put up signs. Wait until nobody uses the old door. Only then brick it up.",
      blocks: [
        {
          id: "expand-1",
          type: "text",
          body: `A breaking change becomes several safe ones. Renaming \`name\` to \`full_name\`:

| Deploy | Schema | Code |
| --- | --- | --- |
| 1. **Expand** | Add \`full_name\`, nullable | Writes both columns, reads \`name\` |
| 2. **Backfill** | Copy \`name\` into \`full_name\` for old rows, in batches | Same |
| 3. **Switch reads** | Same | Reads \`full_name\`, still writes both |
| 4. **Contract** | Drop \`name\` | Uses only \`full_name\` |

At every step, the running code and the next code both work. It's more deploys, but no step can break the site, and each one can be rolled back.

The same pattern works for changing a column's type, splitting a table, making a column NOT NULL (add it nullable, backfill, then add the constraint), and for API fields.`,
        },
        {
          id: "expand-case",
          type: "realCase",
          title: "Four minutes of errors for a rename",
          situation: "A team renamed users.name to users.full_name in one migration, deployed together with the code that used the new name. The migration ran first.",
          problem: "For four minutes, until all old servers were replaced, about half of all requests failed with \"column name does not exist\".",
          cause: "The old code was still running against the new schema. The deploy assumed the switch was instant.",
          fix: "Schema changes now go through expand and contract: add the new column, write both, backfill, switch reads, and drop the old column in a later deploy. A review checklist asks \"does the running code still work after this migration?\"",
        },
        {
          id: "q-steps",
          type: "question",
          ideaId: "expand-contract",
          kind: "choice",
          prompt: "What's the safe order to rename a column without downtime?",
          options: [
            { id: "expand", text: "Add the new column, write both, backfill, switch reads, then drop the old column" },
            { id: "rename", text: "Rename the column and deploy the new code in the same release", misconceptionId: "rename-safe" },
            { id: "drop-first", text: "Drop the old column first, then add the new one" },
          ],
          answerId: "expand",
          why: "Each step keeps both the running and the next version working. The old column goes only when nothing uses it.",
          difficulty: 2,
        },
        {
          id: "q-rename",
          type: "question",
          ideaId: "expand-contract",
          kind: "choice",
          prompt: "You need a new required column, country, on a users table that already has data. What's the safe first migration?",
          options: [
            { id: "nullable", text: "Add country as nullable, backfill it, and add NOT NULL in a later migration" },
            { id: "required", text: "Add country NOT NULL right away" },
            { id: "skip", text: "Skip the database and validate it in code only" },
          ],
          answerId: "nullable",
          why: "Existing rows have no value, and running code doesn't send one yet. Expand first, then tighten once every row and every writer has it.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "locks",
      title: "Big tables need care",
      simpler:
        "Repainting an empty room takes an hour. Repainting a busy train station means closing it, unless you do it one section at a time.",
      blocks: [
        {
          id: "locks-1",
          type: "text",
          body: `A migration that's instant on your 500-row laptop table can **lock** a 50-million-row production table for minutes, and every query that needs it waits.

Things to watch, in PostgreSQL:

- \`CREATE INDEX\` blocks writes to the table while it builds. Use \`CREATE INDEX CONCURRENTLY\` (slower, but writes continue).
- Changing a column's **type** can rewrite the whole table.
- Adding a \`NOT NULL\` constraint or a foreign key checks every row; there are ways to add them as \`NOT VALID\` first and validate separately.
- Large \`UPDATE\`s (backfills) should run in **batches** of a few thousand rows, not one statement.

Set a \`lock_timeout\` for migrations, so a migration that can't get its lock fails fast instead of queueing every other query behind it. And try risky migrations on a copy of production-sized data first.`,
        },
        {
          id: "locks-case",
          type: "realCase",
          title: "The index that stopped checkout",
          situation: "A migration added CREATE INDEX ON orders (customer_id) to speed up a report. In staging, with 10,000 orders, it took a second.",
          problem: "In production, with 40 million orders, it took 7 minutes. During that time no order could be written, and checkout failed for everyone.",
          cause: "A normal CREATE INDEX blocks writes to the table until the index is built.",
          fix: "Indexes on big tables are created with CREATE INDEX CONCURRENTLY, in a migration that runs outside a transaction. Migrations now set lock_timeout, and the team tests them on a production-sized copy.",
        },
        {
          id: "q-lock",
          type: "question",
          ideaId: "locks",
          kind: "choice",
          prompt: "You need an index on a busy PostgreSQL table with 30 million rows. What's the safer way?",
          options: [
            { id: "concurrently", text: "CREATE INDEX CONCURRENTLY, so writes continue while it builds" },
            { id: "plain", text: "A plain CREATE INDEX at peak time, since indexes are quick" },
            { id: "none", text: "Don't add it: indexes can't be added to existing tables" },
          ],
          answerId: "concurrently",
          why: "A plain CREATE INDEX blocks writes until it's done, which can take minutes on a big table.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "A migration file in git for every schema or data change",
      "Expand and contract for renames, type changes and new required columns",
      "CREATE INDEX CONCURRENTLY, batched backfills and a lock_timeout on big tables",
    ],
    avoid: [
      "Editing migrations that already ran",
      "Changing production schemas by hand",
      "Removing or renaming in the same deploy as the code change",
    ],
  },

  explain: {
    prompt: "A deploy renamed a column and caused minutes of errors. Explain how migrations should work and how you'd do the rename safely.",
    modelAnswer:
      "Schema changes are versioned migration files in git, run in order by a tool that records which ran in each database, so every environment gets the same changes once; a migration that already ran is never edited, you add a new one. During a deploy, old and new code run against the same schema for a while, so the rename broke the old servers until they were replaced. Safely, it's expand and contract: add the new column, write both, backfill in batches, switch reads, and drop the old column in a later deploy. I'd also check what each migration does on big tables, like using CREATE INDEX CONCURRENTLY and a lock_timeout, because some changes lock tables for minutes.",
  },

  reviewQuestions: [
    {
      id: "r-safe-add",
      ideaId: "overlap",
      kind: "choice",
      prompt: "Which change is safe to deploy in one step while old code is running?",
      options: [
        { id: "add", text: "Adding a new nullable column that old code ignores" },
        { id: "drop", text: "Dropping a column old code reads" },
        { id: "rename", text: "Renaming a table", misconceptionId: "rename-safe" },
      ],
      answerId: "add",
      why: "Old code doesn't know the new column, so it keeps working. Removing or renaming breaks it.",
      difficulty: 1,
    },
    {
      id: "r-backfill",
      ideaId: "locks",
      kind: "choice",
      prompt: "How should you fill a new column for 20 million existing rows?",
      options: [
        { id: "batches", text: "In batches of a few thousand rows" },
        { id: "one", text: "One UPDATE for all rows" },
        { id: "hand", text: "By hand, in a console" },
      ],
      answerId: "batches",
      why: "One huge UPDATE holds locks and creates load for a long time. Batches keep each step short.",
      difficulty: 2,
    },
    {
      id: "r-mongo",
      ideaId: "versioned",
      kind: "choice",
      prompt: "MongoDB has no fixed schema. Does a MongoDB app need migrations?",
      options: [
        { id: "yes", text: "Yes, for indexes, backfills and reshaping documents" },
        { id: "no", text: "No, never" },
        { id: "only-sql", text: "Only if it also uses SQL" },
      ],
      answerId: "yes",
      why: "The data still changes shape, and indexes still need creating. Versioned scripts keep every environment the same.",
      difficulty: 1,
    },
  ],

  summary: [
    "Every schema change is a migration file in git, run by a tool",
    "The tool records what ran, so each environment gets each change once",
    "Never edit a migration that ran; add a new one",
    "Old and new code meet one schema during a deploy",
    "Expand, then contract; and watch locks on big tables",
  ],

  sources: [
    { label: "Prisma: Migrate", url: "https://www.prisma.io/docs/orm/prisma-migrate" },
    { label: "PostgreSQL: CREATE INDEX (CONCURRENTLY)", url: "https://www.postgresql.org/docs/current/sql-createindex.html" },
    { label: "PostgreSQL: ALTER TABLE", url: "https://www.postgresql.org/docs/current/sql-altertable.html" },
    { label: "Martin Fowler: Parallel Change (expand and contract)", url: "https://martinfowler.com/bliki/ParallelChange.html" },
  ],
};
