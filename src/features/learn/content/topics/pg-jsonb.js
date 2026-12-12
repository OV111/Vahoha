// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model JSON handling in JS;
// SQL is shown as plain code.
export default {
  topicId: "pg-jsonb",
  title: "JSONB in PostgreSQL",
  mystery: "A settings column stored JSON as text. Every page parsed the whole blob, and a query for one key read every row in the table.",

  minutes: 35,
  lang: "js",
  requires: ["db-data-types"],

  shortAnswer:
    "JSONB stores parsed binary JSON, removes duplicate keys and can be indexed; json stores the original text and re-parses it on every access. Use the operators ->, ->> and #> to read keys, and @> for containment queries that a GIN index can answer. Index the expression you actually filter on: a GIN index on the jsonb column helps @>, while a filter on -> > needs a matching expression index. JSONB is for a document you read whole or query by containment, not a replacement for columns that need joins, constraints or frequent updates.",

  ideas: [
    { id: "binary", text: "jsonb stores parsed binary JSON; json stores text and re-parses it on each access" },
    { id: "operators", text: "-> keeps JSON, ->> returns text, #> walks a path, and @> tests containment" },
    { id: "index", text: "A GIN index on jsonb answers containment; a filter on an extracted value needs an expression index" },
    { id: "shape", text: "JSONB fits a document you read whole; columns you join, constrain or update belong in columns" },
    { id: "size", text: "A large jsonb value is rewritten whole on every update, so hot fields deserve their own columns" },
  ],

  misconceptions: [
    {
      id: "json-text",
      belief: "json and jsonb are the same, just a different name",
      correction:
        "json keeps the original text and preserves key order and duplicate keys. jsonb parses on write, drops duplicates, and supports indexes and containment. jsonb is the default choice.",
    },
    {
      id: "gin-all",
      belief: "A GIN index on a jsonb column speeds up every query on it",
      correction:
        "GIN supports containment, existence and path operators. `payload->>'plan' = 'pro'` extracts text and does not use that index unless you create an index on the exact expression.",
    },
    {
      id: "json-schema",
      belief: "Store everything as JSONB and add columns later if needed",
      correction:
        "Every value loses its type and constraint. Joins, aggregates and foreign keys become harder, and a typo in a key is invisible until a report is empty.",
    },
  ],

  sections: [
    {
      id: "binary",
      title: "Text or parsed",
      simpler:
        "One folder keeps every receipt exactly as printed. The other scans each receipt once, sorts the lines, and throws away duplicates. Reading a total is instant in the second folder only.",
      blocks: [
        {
          id: "binary-1",
          type: "text",
          body: `PostgreSQL has two JSON types:

| Type | Stored as | Duplicate keys | Indexable |
| --- | --- | --- | --- |
| \`json\` | Original text | Kept | No |
| \`jsonb\` | Parsed binary | Last one wins | Yes, with GIN |

For almost every table, use \`jsonb\`.

\`\`\`sql
CREATE TABLE events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
\`\`\`

PostgreSQL validates the JSON on write, so invalid text is rejected. \`jsonb\` also normalises whitespace and key order, which means two documents that differ only in formatting compare equal.

The cost is on write: a \`jsonb\` value is parsed and stored in a binary form, and updating one key rewrites the whole value. For a small settings object that is fine. For a document that grows into megabytes, it is not.

Reading uses operators:

\`\`\`sql
SELECT payload -> 'plan'      AS plan_json,   -- jsonb
       payload ->> 'plan'     AS plan_text,   -- text
       payload #> '{user,id}' AS user_id_json
FROM events;
\`\`\`

\`->\` keeps JSON; \`->>\` returns text. That difference decides which index can help.` ,
        },
        {
          id: "binary-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Parsing per read versus reading a prepared value",
          source: `const raw = '{"plan":"pro","seats":5,"features":["api","export"]}';
const reads = 3;
let parses = 0;

for (let i = 0; i < reads; i++) {
  JSON.parse(raw);
  parses++;
}
console.log("text column parses:", parses);

const stored = JSON.parse(raw);
console.log("binary column plan:", stored.plan);
console.log("key count:", Object.keys(stored).length);`,
          output: ["text column parses: 3", "binary column plan: pro", "key count: 3"],
        },
        {
          id: "q-jsonb",
          type: "question",
          ideaId: "binary",
          kind: "choice",
          prompt: "Which type should a new column use when it will be queried and indexed?",
          options: [
            { id: "jsonb", text: "jsonb" },
            { id: "json", text: "json, because it keeps the original text" },
            { id: "text", text: "text, and parse it in the app", misconceptionId: "json-text" },
          ],
          answerId: "jsonb",
          why: "Only jsonb supports GIN indexes and containment. json is for preserving exact input text.",
          difficulty: 1,
        },
        {
          id: "q-operator",
          type: "question",
          ideaId: "operators",
          kind: "choice",
          prompt: "What does `payload ->> 'plan'` return?",
          options: [
            { id: "text", text: "The value as text, or NULL if the key is missing" },
            { id: "jsonb", text: "The value as jsonb" },
            { id: "error", text: "An error if the value is a number" },
          ],
          answerId: "text",
          why: "The double arrow extracts text. A single arrow keeps the JSON type.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "query",
      title: "Containment is the indexable question",
      simpler:
        "A librarian can find a folder that contains a red form. Asking for the third word on the red form is a different question, and the index does not answer it.",
      blocks: [
        {
          id: "query-1",
          type: "text",
          body: `The containment operator \`@>\` asks whether one JSON value is contained in another:

\`\`\`sql
-- events whose payload contains plan = 'pro'
SELECT * FROM events WHERE payload @> '{"plan": "pro"}';

-- nested path
SELECT * FROM events WHERE payload @> '{"user": {"role": "admin"}}';
\`\`\`

This is the shape a GIN index on the column can answer.

Extracting a value and comparing it is a different shape:

\`\`\`sql
SELECT * FROM events WHERE payload ->> 'plan' = 'pro';
\`\`\`

The expression \`payload ->> 'plan'\` is text. A GIN index on \`payload\` does not cover it. You need an index on that exact expression:

\`\`\`sql
CREATE INDEX events_plan_idx ON events ((payload ->> 'plan'));
\`\`\`

Common operators:

| Operator | Meaning |
| --- | --- |
| \`@>\` | Contains |
| \`?\` | Key or array element exists |
| \`?&\` | Any of these keys exist |
| \`#>\` | Value at a path |

A filter on a key with no index still works; it just reads every row. On a small table that is fine. On a large one, choose the query shape and the index together.` ,
        },
        {
          id: "query-compare",
          type: "compare",
          wrong: `SELECT * FROM events
WHERE payload ->> 'plan' = 'pro';`,
          right: `SELECT * FROM events
WHERE payload @> '{"plan": "pro"}';`,
          why: "Both find pro events. The right query uses containment, which a GIN index on payload can answer; the left extracts text and needs a separate expression index.",
        },
        {
          id: "query-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Containment against an index of documents",
          source: `const docs = [
  { id: 1, payload: { plan: "pro", seats: 5 } },
  { id: 2, payload: { plan: "free", seats: 2 } },
  { id: 3, payload: { plan: "pro", seats: 1 } },
];

const wanted = { plan: "pro" };
const hits = docs.filter((row) =>
  Object.entries(wanted).every(([key, value]) => row.payload[key] === value),
);

console.log("containment hits:", hits.map((row) => row.id).join(","));
console.log("rows read:", docs.length);`,
          output: ["containment hits: 1,3", "rows read: 3"],
        },
        {
          id: "q-contain",
          type: "question",
          ideaId: "operators",
          kind: "choice",
          prompt: "Which condition can use a GIN index on `payload`?",
          options: [
            { id: "contains", text: "WHERE payload @> '{\"plan\": \"pro\"}'" },
            { id: "text", text: "WHERE payload ->> 'plan' = 'pro'" },
            { id: "cast", text: "WHERE payload::text LIKE '%pro%'" },
          ],
          answerId: "contains",
          why: "GIN supports the containment operator. The other two compute a new text value that the index does not hold.",
          difficulty: 2,
        },
        {
          id: "q-ai-gin",
          type: "question",
          ideaId: "index",
          kind: "find-bug",
          prompt: "AI created a GIN index and this query, then reported the query still scans the table. What is wrong?",
          code: `CREATE INDEX events_payload_idx ON events USING GIN (payload);

SELECT * FROM events WHERE payload ->> 'plan' = 'pro';`,
          options: [
            { id: "expression", text: "The query extracts text; add an index on ((payload ->> 'plan')) or use @>" },
            { id: "gin", text: "GIN indexes cannot be used on jsonb" },
            { id: "plan", text: "The index name is too long" },
          ],
          answerId: "expression",
          why: "The index covers the jsonb value, not the text extracted from it. Match the index to the expression in the WHERE clause.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "index",
      title: "Indexing a document",
      simpler:
        "A book index lists topics and pages. It helps when you look up a listed topic by name. It cannot help you find the third sentence of every page.",
      blocks: [
        {
          id: "index-1",
          type: "text",
          body: `Two index shapes cover most JSONB work.

**GIN on the whole column** answers containment, key existence and path queries:

\`\`\`sql
CREATE INDEX events_payload_gin ON events USING GIN (payload);
\`\`\`

**B-tree on one extracted expression** answers equality and range on that key:

\`\`\`sql
CREATE INDEX events_plan_idx ON events ((payload ->> 'plan'));
\`\`\`

A B-tree is smaller and cheaper to update. If the application asks one question repeatedly, the expression index is usually the better trade.

GIN indexes are bigger and slower to update, because one document can contribute many entries. That is the price of answering arbitrary containment. Monitor write latency after adding one to a busy table; a GIN index on a column rewritten on every update multiplies write amplification.

For numeric values stored as text, cast in the index expression so ranges work:

\`\`\`sql
CREATE INDEX events_seats_idx ON events (((payload ->> 'seats')::int));
\`\`\`

Use \`jsonb_path_ops\` instead of the default GIN operator class when you only need containment; it is smaller and faster but supports fewer operators.` ,
        },
        {
          id: "index-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The right index for the question being asked",
          source: `const docs = [
  { id: 1, payload: { plan: "pro", seats: 5 } },
  { id: 2, payload: { plan: "free", seats: 2 } },
];

const byPlan = new Map();
for (const row of docs) byPlan.set(row.payload.plan, [...(byPlan.get(row.payload.plan) ?? []), row.id]);

console.log("expression index for plan=pro:", byPlan.get("pro").join(","));
console.log("documents to check for containment:", docs.length);
console.log("documents matched directly:", byPlan.get("pro").length);`,
          output: ["expression index for plan=pro: 1", "documents to check for containment: 2", "documents matched directly: 1"],
        },
        {
          id: "index-case",
          type: "realCase",
          title: "The settings blob that became a table",
          situation: "A team stored per-account settings in one jsonb column because the fields changed every sprint. Reads fetched the whole blob and parsed it in the app.",
          problem: "A report needed 'accounts with the pro plan and more than three seats'. It scanned every account and parsed every blob. Updates to one setting rewrote megabytes for large accounts.",
          cause: "The two fields were queried and updated constantly but lived inside a document. Every query extracted text, so no index helped, and every update rewrote the whole value.",
          fix: "Plan and seats became real columns with types, defaults and a CHECK, and the remaining rare options stayed in jsonb. The report became an indexed WHERE, and the common update touched two small columns.",
        },
        {
          id: "q-json-column",
          type: "question",
          ideaId: "shape",
          kind: "choice",
          prompt: "Which field should move out of a jsonb blob into its own column?",
          options: [
            { id: "queried", text: "A plan name that every query filters and every update changes" },
            { id: "rare", text: "A rarely read theme preference" },
            { id: "payload", text: "A webhook body stored for auditing" },
          ],
          answerId: "queried",
          why: "Frequently filtered and updated fields want a type, a constraint and a small row update.",
          difficulty: 2,
        },
        {
          id: "q-jsonb-shape",
          type: "question",
          ideaId: "shape",
          kind: "choice",
          prompt: "What breaks first when JSONB replaces columns for core data?",
          options: [
            { id: "integrity", text: "Constraints, joins and type checking disappear from the core facts" },
            { id: "storage", text: "The database refuses to store JSONB" },
            { id: "speed", text: "JSONB reads are always slower than text" },
          ],
          answerId: "integrity",
          why: "The database cannot enforce a foreign key or a numeric range inside an untyped document.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "A document that is read and written whole, such as a webhook payload or a settings object",
      "Sparse, varying attributes that are rarely filtered",
      "Containment queries backed by a GIN index",
      "An expression index when one key is queried often",
    ],
    avoid: [
      "Core fields that other tables join to or filter by",
      "Values that need a foreign key, a range check or a unique constraint",
      "Storing a large document that is updated one key at a time",
    ],
  },

  explain: {
    prompt: "A table stores a large jsonb settings document. Queries for one key are slow, and updates are heavy. Explain why and what you would change.",
    modelAnswer:
      "jsonb stores a parsed binary value, and PostgreSQL rewrites the whole value when any part changes, so a large document makes small updates expensive. A query like payload ->> 'plan' = 'pro' extracts text, so a GIN index on the jsonb column cannot answer it; either the query becomes containment with @>, or I add a B-tree index on the exact expression. Fields that are filtered and updated constantly should be real columns with types and constraints, and the index decisions are simpler. I would keep jsonb for the sparse or rarely read part, add a GIN index only if containment is a real query, and check write latency because GIN entries multiply with the document.",
  },

  reviewQuestions: [
    {
      id: "r-jsonb",
      ideaId: "binary",
      kind: "choice",
      prompt: "What is the practical difference between json and jsonb?",
      options: [
        { id: "parsed", text: "jsonb is parsed and indexable; json keeps the original text" },
        { id: "none", text: "Only the name" },
        { id: "size", text: "jsonb cannot store arrays", misconceptionId: "json-text" },
      ],
      answerId: "parsed",
      why: "jsonb normalises the value on write and supports indexes. json preserves the text but cannot be indexed the same way.",
      difficulty: 1,
    },
    {
      id: "r-operators",
      ideaId: "operators",
      kind: "choice",
      prompt: "Which expression returns a text value?",
      options: [
        { id: "double", text: "payload ->> 'plan'" },
        { id: "single", text: "payload -> 'plan'" },
        { id: "path", text: "payload #> '{plan}'" },
      ],
      answerId: "double",
      why: "The double arrow extracts text; the others keep JSON.",
      difficulty: 1,
    },
    {
      id: "r-index",
      ideaId: "index",
      kind: "choice",
      prompt: "Which index helps `WHERE payload @> '{\"plan\":\"pro\"}'`?",
      options: [
        { id: "gin", text: "GIN on payload" },
        { id: "btree", text: "B-tree on payload", misconceptionId: "gin-all" },
        { id: "none", text: "No index can help containment" },
      ],
      answerId: "gin",
      why: "GIN is built for containment. A B-tree on the whole jsonb value does not answer that question.",
      difficulty: 2,
    },
    {
      id: "r-shape",
      ideaId: "shape",
      kind: "choice",
      prompt: "When is JSONB a poor fit?",
      options: [
        { id: "core", text: "Core data that is joined, constrained and filtered by several queries" },
        { id: "whole", text: "A payload always read and written whole" },
        { id: "sparse", text: "Sparse attributes that rarely appear" },
      ],
      answerId: "core",
      why: "Core facts need types and constraints. JSONB hides them from the database.",
      difficulty: 2,
    },
  ],

  summary: [
    "Use jsonb by default: it is parsed, normalised and indexable",
    "-> keeps JSON, ->> returns text, and @> tests containment",
    "GIN answers containment; an extracted expression needs its own index",
    "A large jsonb value is rewritten whole on every update",
    "Keep core, joined and constrained facts in columns, not in a document",
  ],

  sources: [
    { label: "PostgreSQL: JSON Types", url: "https://www.postgresql.org/docs/current/datatype-json.html" },
    { label: "PostgreSQL: JSON Functions", url: "https://www.postgresql.org/docs/current/functions-json.html" },
    { label: "PostgreSQL: GIN Indexes", url: "https://www.postgresql.org/docs/current/gin.html" },
    { label: "PostgreSQL: Index Types", url: "https://www.postgresql.org/docs/current/indexes-types.html" },
  ],
};
