// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-alembic",
  title: "Alembic: versioned schema migrations",
  mystery: "A deploy ran fine for six months. Then someone 'fixed' a missing index by editing the model and calling Base.metadata.create_all() — which did nothing, because the table already existed. The index never got created, and the slow query stayed slow for another month. What step was skipped?",
  minutes: 30,
  lang: "python",
  requires: ["py-sqlalchemy-models", "db-migrations"],

  shortAnswer:
    "Alembic tracks schema changes as versioned Python scripts: alembic init scaffolds, alembic revision --autogenerate diffs models vs DB into upgrade()/downgrade(), alembic upgrade head applies them. Autogenerate is a draft — always review it. Every schema change goes through a revision; create_all() is for empty dev databases only.",

  ideas: [
    { id: "revision-autogen", text: "alembic revision --autogenerate -m 'msg' diffs metadata vs DB into upgrade/downgrade stubs" },
    { id: "review-autogen", text: "Autogenerate misses data migrations, some constraints, and can produce wrong drops — ALWAYS review" },
    { id: "upgrade-downgrade", text: "upgrade() applies, downgrade() reverses — every revision needs both for safe rollbacks" },
    { id: "heads-branches", text: "Multiple heads happen with parallel branches — alembic merge heads or rebase revisions" },
    { id: "data-migrations", text: "Data changes (backfills) go in migrations too — autogenerate won't write them" },
    { id: "ci-migrations", text: "Run migrations in deploy/CI, not app startup — alembic upgrade head before the new code serves" },
  ],

  misconceptions: [
    {
      id: "create-all-prod",
      belief: "Base.metadata.create_all() in production keeps the schema in sync",
      correction: "create_all() only creates MISSING tables — it never alters existing ones. Every change to an existing table needs an Alembic revision.",
    },
    {
      id: "autogen-perfect",
      belief: "--autogenerate produces correct migrations every time",
      correction: "Autogenerate diffs table structure only — it misses data backfills, some constraint changes, enum renames, and can emit destructive drops. Review every generated revision before committing.",
    },
    {
      id: "downgrade-optional",
      belief: "downgrade() is optional — most teams skip it",
      correction: "Without downgrade you can't roll back a bad deploy's schema change. Write both directions; test downgrade on staging.",
    },
  ],

  sections: [
    {
      id: "setup-workflow",
      title: "Init, autogenerate, upgrade: the loop",
      simpler:
        "Alembic keeps a versions/ folder of revision scripts plus an alembic_version table in your DB tracking which is applied. The loop: change your model → autogenerate a revision → review → upgrade.",
      blocks: [
        {
          id: "aw-1",
          type: "text",
          body: `Setup once:\n\n\`\`\`bash\nuv add alembic\nalembic init alembic\n\`\`\`\n\nThis creates ` + "`alembic/`" + ` with ` + "`env.py`" + ` (reads your ` + "`Base.metadata`" + ` + DB URL) and ` + "`versions/`" + ` (empty). Point env.py at your models and database URL.\n\nThe change loop:\n\n1. Edit your model — add a column, change a type\n2. ` + "`alembic revision --autogenerate -m 'add user avatar'`" + ` — diffs metadata vs DB, writes ` + "`versions/xxxx_add_user_avatar.py`" + ` with ` + "`upgrade()`" + ` and ` + "`downgrade()`" + ` stubs\n3. **READ THE GENERATED CODE** — autogenerate produces a DRAFT\n4. ` + "`alembic upgrade head`" + ` — apply to dev DB\n5. Commit model + migration together\n\nThe DB tracks state in ` + "`alembic_version`" + ` — one row, the current revision id. ` + "`alembic current`" + ` shows where you are; ` + "`alembic history`" + ` lists revisions; ` + "`alembic upgrade +1`" + ` / ` + "`downgrade -1`" + ` step through.\n\nWhat autogenerate catches: new/dropped tables, added/dropped columns, type changes, index/unique changes. What it misses or botches: data backfills, some constraint changes, server defaults, enum value changes, and it may emit ` + "`op.drop_table`" + ` for tables it can't see.`,
        },
        {
          id: "aw-terminal",
          type: "terminal",
          title: "The migration loop",
          steps: [
            "uv add alembic sqlalchemy psycopg",
            "alembic init alembic",
            "alembic revision --autogenerate -m 'add avatar_url to users'",
            "# REVIEW versions/xxxx_add_avatar_url_to_users.py",
            "alembic upgrade head",
            "alembic current",
          ],
          expect: "init creates alembic/env.py + versions/. The revision command writes a new file under versions/ with upgrade()/downgrade() containing op.add_column etc. upgrade head applies it; alembic current prints the new revision id.",
        },
        {
          id: "q-autogen",
          type: "question",
          ideaId: "review-autogen",
          kind: "choice",
          prompt: "You added a NOT NULL column with no default to a populated table. Autogenerate produces op.add_column with nullable=False. What happens on upgrade?",
          options: [
            { id: "fails", text: "It fails on existing rows — every row needs a value; you must add a default or backfill first" },
            { id: "works", text: "It works — Alembic fills NULLs" },
            { id: "skips", text: "It silently skips existing rows" },
          ],
          answerId: "fails",
          why: "NOT NULL without default on populated table = constraint violation. Review catches this before deploy.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "upgrade-downgrade",
      title: "upgrade, downgrade, and heads",
      simpler:
        "Every revision is a pair: upgrade() moves forward, downgrade() moves back. Migrations form a chain — heads are the branch tips; multiple heads need merging or rebasing.",
      blocks: [
        {
          id: "ud-1",
          type: "text",
          body: `A revision file:\n\n\`\`\`python\nrevision = "a1b2c3d4e5f6"\ndown_revision = "f6e5d4c3b2a1"   # the previous revision — forms the chain\n\ndef upgrade() -> None:\n    op.add_column("users", sa.Column("avatar_url", sa.String(500), nullable=True))\n    op.create_index("ix_users_email", "users", ["email"])\n\ndef downgrade() -> None:\n    op.drop_index("ix_users_email", table_name="users")\n    op.drop_column("users", "avatar_url")\n\`\`\`\n\nCommands:\n\n- ` + "`alembic upgrade head`" + ` — apply ALL pending to latest\n- ` + "`alembic upgrade +2`" + ` — apply next 2\n- ` + "`alembic downgrade -1`" + ` — undo last one\n- ` + "`alembic downgrade base`" + ` — back to empty\n- ` + "`alembic stamp head`" + ` — mark as current WITHOUT running (for DBs that already match)\n\nMultiple heads: if two developers create revisions off the same parent, you get branches. ` + "`alembic heads`" + ` shows them. Fix with ` + "`alembic merge heads -m 'merge'`" + ` (creates a merge revision) or rebase one onto the other by editing ` + "`down_revision`" + `.\n\nBranching for real: ` + "`alembic branches`" + ` + named branches (` + "`alembic upgrade heads`" + `) support parallel migration streams — rare, but exists for multi-tenant or staged rollouts.`,
        },
        {
          id: "ud-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# a data migration — backfill in the SAME revision as schema change\nfrom alembic import op\nimport sqlalchemy as sa\n\ndef upgrade() -> None:\n    op.add_column("users", sa.Column("display_name", sa.String(200), nullable=True))\n    # backfill BEFORE adding NOT NULL\n    op.execute("UPDATE users SET display_name = name WHERE display_name IS NULL")\n    op.alter_column("users", "display_name", nullable=False)\n\ndef downgrade() -> None:\n    op.drop_column("users", "display_name")`,
        },
        {
          id: "q-heads",
          type: "question",
          ideaId: "heads-branches",
          kind: "choice",
          prompt: "Two developers each created a migration off the same parent. alembic upgrade head now reports:",
          options: [
            { id: "multiple", text: "Multiple heads — you must merge or rebase the branches" },
            { id: "auto", text: "It auto-merges them" },
            { id: "error", text: "A database error" },
          ],
          answerId: "multiple",
          why: "Parallel revisions create branches — alembic heads shows both tips; merge with alembic merge heads or rebase down_revision.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "data-ci",
      title: "Data migrations and running in CI/deploy",
      simpler:
        "Schema changes and data changes are different problems — autogenerate handles structure; you write data backfills by hand. In production, migrations run as a deploy step, not inside app startup.",
      blocks: [
        {
          id: "dc-1",
          type: "text",
          body: `Data migrations — the part autogenerate can't write:\n\n- **Backfill**: new column needs values for existing rows — ` + "`op.execute(\"UPDATE ...\")`" + ` before adding NOT NULL\n- **Transform**: split a ` + "`name`" + ` column into ` + "`first_name`/`last_name`" + ` — UPDATE per row or batched\n- **Cleanup**: delete orphaned rows, dedupe — careful, irreversible\n\nPattern: schema + data in ONE revision when they belong together — the migration is atomic-ish per step and downgrade can reverse both.\n\nRunning migrations in production:\n\n- **Deploy step, not app startup** — ` + "`alembic upgrade head`" + ` runs in CI/CD BEFORE new code rolls out\n- **Backward-compatible migrations** — old code must keep working while migration runs (see db-migrations for expand/contract)\n- **Never downgrade in prod casually** — downgrades are for dev/testing; prod fixes go forward\n- **Locking**: ` + "`op.execute(\"SET lock_timeout = '5s'\")`" + ` or Alembic's ` + "`transaction_per_migration`" + ` — long migrations hold locks\n\nCI integration:\n\n\`\`\`yaml\n# GitHub Actions deploy job\n- run: alembic upgrade head   # migrate FIRST\n- run: deploy new version     # then roll out code\n\`\`\`\n\nOr app-level: FastAPI lifespan calls ` + "`alembic upgrade head`" + ` on boot — simpler but couples deploy to startup time and can fail the whole rollout if migration is slow.`,
        },
        {
          id: "dc-case",
          type: "realCase",
          title: "The migration that locked the table for 20 minutes",
          situation: "A migration added an index to a 50M-row orders table. The deploy ran `alembic upgrade head` at boot — every pod started, ran the migration concurrently, and the table locked.",
          problem: "20 minutes of timeouts while 8 pods each tried to create the same index.",
          cause: "Migration ran inside app startup on EVERY replica — no coordination, and CREATE INDEX (non-concurrent) takes an exclusive lock.",
          fix: "Moved migration to a single deploy step before rollout. Used postgresql_concurrently=True for the index (can't run in transaction — Alembic handles with op.get_context().autocommit_block()). One migration, one run, no app boot coupling.",
        },
        {
          id: "q-ci",
          type: "question",
          ideaId: "ci-migrations",
          kind: "choice",
          prompt: "Why run alembic upgrade head as a deploy step rather than inside each app instance's startup?",
          options: [
            { id: "once", text: "It runs ONCE before rollout — no concurrent migration attempts from N replicas" },
            { id: "faster", text: "It's faster per instance" },
            { id: "required", text: "Alembic requires it" },
          ],
          answerId: "once",
          why: "App-startup migrations race across replicas; a deploy step runs once, before new code serves.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "alembic revision --autogenerate for schema diffs — then REVIEW every line",
      "Hand-written op.execute() for data backfills in the same revision",
      "alembic upgrade head as a deploy step before code rollout",
      "downgrade() written and tested for every revision",
      "alembic merge heads when parallel branches occur",
    ],
    avoid: [
      "Base.metadata.create_all() in production — never alters existing tables",
      "Trusting autogenerate blindly — it misses data migrations and can emit wrong drops",
      "Skipping downgrade() — you lose rollback ability",
      "Running migrations inside every app instance's startup — races across replicas",
    ],
  },

  explain: {
    prompt: "Explain the Alembic workflow: init, autogenerate, review, upgrade/downgrade, and why migrations belong in deploy rather than app startup.",
    modelAnswer:
      "Alembic versions schema changes as Python scripts in versions/ tracked by an alembic_version table. The loop: edit the model, run alembic revision --autogenerate -m 'msg' to diff metadata against the DB into upgrade()/downgrade() stubs, review the generated code carefully (autogenerate misses data backfills, some constraints, and can emit destructive drops), then alembic upgrade head to apply. Every revision needs both directions for rollback; multiple heads from parallel work need alembic merge heads or rebasing. Data migrations — backfills, transforms — are hand-written op.execute() calls in the same revision as their schema change. In production, run migrations as a single deploy step before rolling out new code, not inside each app instance's startup — otherwise N replicas race the same migration. Backward-compatible (expand/contract) migrations keep old code working during the transition.",
  },

  reviewQuestions: [
    {
      id: "r-autogen",
      ideaId: "revision-autogen",
      kind: "choice",
      prompt: "alembic revision --autogenerate produces:",
      options: [
        { id: "draft", text: "A draft revision diffing models vs DB — must be reviewed before use" },
        { id: "final", text: "A finished, always-correct migration" },
        { id: "sql", text: "Raw SQL only" },
      ],
      answerId: "draft",
      why: "Autogenerate diffs structure only — data migrations and edge cases need manual review.",
      difficulty: 1,
    },
    {
      id: "r-create-all",
      ideaId: "revision-autogen",
      kind: "choice",
      prompt: "Base.metadata.create_all() in production:",
      options: [
        { id: "missing-only", text: "Only creates missing tables — never alters existing ones" },
        { id: "syncs", text: "Syncs the full schema" },
        { id: "migrates", text: "Runs migrations" },
      ],
      answerId: "missing-only",
      why: "create_all is CREATE TABLE IF NOT EXISTS — useless for schema evolution.",
      difficulty: 1,
    },
    {
      id: "r-downgrade",
      ideaId: "upgrade-downgrade",
      kind: "choice",
      prompt: "Every Alembic revision should include downgrade() because:",
      options: [
        { id: "rollback", text: "It's the only way to reverse a bad schema change" },
        { id: "required", text: "Alembic requires it syntactically" },
        { id: "speed", text: "It speeds up upgrades" },
      ],
      answerId: "rollback",
      why: "downgrade() enables rollback — without it a bad migration has no reverse path.",
      difficulty: 2,
    },
    {
      id: "r-heads",
      ideaId: "heads-branches",
      kind: "choice",
      prompt: "Multiple alembic heads means:",
      options: [
        { id: "branches", text: "Parallel revision branches — merge or rebase needed" },
        { id: "latest", text: "You're on the newest" },
        { id: "error", text: "The DB is corrupted" },
      ],
      answerId: "branches",
      why: "Heads = branch tips; parallel work creates multiple — alembic merge heads fixes.",
      difficulty: 3,
    },
  ],

  summary: [
    "Alembic = versioned migration scripts; alembic_version table tracks state",
    "revision --autogenerate drafts the diff — ALWAYS review before committing",
    "upgrade()/downgrade() pair required — rollback needs both",
    "Data backfills are hand-written op.execute() in the same revision",
    "Run migrations once in deploy, before code rollout — not per-instance",
  ],

  sources: [
    { label: "Alembic documentation", url: "https://alembic.sqlalchemy.org/en/latest/" },
    { label: "Alembic: Auto-generating Migrations", url: "https://alembic.sqlalchemy.org/en/latest/autogenerate.html" },
    { label: "Alembic: Branching and Merging", url: "https://alembic.sqlalchemy.org/en/latest/branches.html" },
  ],
};
