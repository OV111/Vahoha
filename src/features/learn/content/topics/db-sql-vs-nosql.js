// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model two data models in JS;
// SQL and MongoDB queries are shown as plain code.
export default {
  topicId: "db-sql-vs-nosql",
  title: "SQL vs NoSQL: when each fits",
  mystery: "The team moved to a document database for flexibility. Six months later every important page needed joins the database wasn't built for. What went wrong?",
  minutes: 35,
  lang: "js",
  requires: ["db-schema-design"],

  shortAnswer:
    "Pick a database by the reads and writes you actually run, not by the label. Relational databases enforce relationships and handle joins, aggregates and multi-row transactions well. Document stores keep related data together in one document and flex their shape, at the cost of doing that work in the app. Most products use both: a relational core plus a specialized store for the parts that fit it.",

  ideas: [
    { id: "access", text: "Choose by access pattern: what a read needs in one go, and what changes together" },
    { id: "relations", text: "Relational databases enforce relationships and join at query time; documents embed related data and avoid the join" },
    { id: "schema", text: "A schema checks data at write time; a flexible store moves that checking into the app, where it is skipped" },
    { id: "consistency", text: "Multi-row transactions and constraints are strongest in a relational database; document stores offer them per document or per transaction" },
    { id: "both", text: "Most systems use both: PostgreSQL for the core, and MongoDB, Redis or a search index where they fit" },
  ],

  misconceptions: [
    {
      id: "nosql-scales",
      belief: "NoSQL scales automatically and SQL does not",
      correction: "Both scale with replicas and sharding. A relational table can be partitioned and read from replicas. The question is whether your access pattern needs that, and what you give up.",
    },
    {
      id: "schemaless",
      belief: "Schemaless means there is no schema",
      correction: "The schema still exists; it lives in the application code and the reader's assumptions. The database just does not enforce it, so a missing field reaches production.",
    },
    {
      id: "mongo-no-joins",
      belief: "MongoDB cannot do joins, so it can replace any relational design",
      correction: "$lookup exists, but it runs per input document and is not the design center. If most of your reads need joins, the document model is fighting you.",
    },
  ],

  sections: [
    {
      id: "access",
      title: "Start from the reads",
      simpler:
        "Choose a vehicle by the roads you drive, not by the brochure. A delivery van is wrong for a mountain trail and perfect for a warehouse run.",
      blocks: [
        {
          id: "access-1",
          type: "text",
          body: `A database choice starts with three questions:

1. **What does one read need?** If a page needs a post, its comments and its author, can one query return it?
2. **What changes together?** An order and its lines should probably live and change together.
3. **What questions will you ask later?** Totals by month, users by plan, items by tag. Those are the queries that decide the model.

A blog fits documents well: a post with its comments is read and written as one thing. A billing system fits relations well: invoices, lines, payments and credits, with totals and constraints across all of them.

The mistake is choosing for a property you do not need ("flexible", "web scale") and paying for it in the queries you run every day.`,
        },
        {
          id: "access-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Which reads fit one document, and which need a lookup",
          source: `const documents = {
  orders: ["order", "items", "total"],
  posts: ["post", "comments"],
};

const queries = [
  { name: "order with items", needs: ["order", "items"] },
  { name: "monthly revenue", needs: ["order", "total"] },
  { name: "post with comments and author", needs: ["post", "comments", "author"] },
];

for (const query of queries) {
  const missing = query.needs.filter((field) => !documents.orders.includes(field) && !documents.posts.includes(field));
  console.log(query.name, missing.length ? "needs a lookup: " + missing.join(", ") : "one read");
}`,
          output: ["order with items one read", "monthly revenue one read", "post with comments and author needs a lookup: author"],
        },
        {
          id: "access-case",
          type: "realCase",
          title: "The shop that moved orders into documents",
          situation: "A shop moved orders and order lines into MongoDB, one document per line, because the catalog team wanted a flexible shape.",
          problem: "The invoice page needed the order total and the customer. It loaded every line document and then every customer in the app. Six months later the finance report could not run without a $lookup over millions of documents.",
          cause: "The read pattern was relational: one invoice, its lines, its customer, with a total across lines. Splitting the lines into separate documents made every read reassemble the order in code.",
          fix: "Orders went back to PostgreSQL, where the lines, totals and constraints live together. The catalog stayed in MongoDB, because its shape really does vary and it is read one product at a time.",
        },
        {
          id: "q-access",
          type: "question",
          ideaId: "access",
          kind: "choice",
          prompt: "What should decide between a relational and a document model?",
          options: [
            { id: "patterns", text: "The reads and writes you run, and whether related data changes together" },
            { id: "hype", text: "Which one is newer" },
            { id: "size", text: "Which one stores more data" },
          ],
          answerId: "patterns",
          why: "Both store a lot of data. The model has to match how you fetch and change it.",
          difficulty: 1,
        },
        {
          id: "q-scale",
          type: "question",
          ideaId: "access",
          kind: "choice",
          prompt: "A team picks document storage because \"SQL does not scale\". What is wrong with that reasoning?",
          options: [
            { id: "both-scale", text: "Relational databases also scale with replicas and partitioning; the access pattern matters more" },
            { id: "no-scale", text: "Document stores do not scale either" },
            { id: "only", text: "Only one database can run on more than one server", misconceptionId: "nosql-scales" },
          ],
          answerId: "both-scale",
          why: "Scaling is an operational choice, not a property of the query language. Pick the model that fits the reads.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "relations",
      title: "Joins, embedded or avoided",
      simpler:
        "A join looks things up when you ask. Embedding copies the answer into the page. Copying is fast to read and wrong the moment the original changes.",
      blocks: [
        {
          id: "relations-1",
          type: "text",
          body: `A relational database stores related rows once, then **joins** them at query time. The user's name lives in \`users\`; every post points to it by id. Rename the user once and every post shows the new name.

A document store **embeds** related data when reads need it together:

\`\`\`js
{
  _id: "post_10",
  title: "Indexes",
  author: { id: 1, name: "Ada" },
  comments: [{ id: 1, text: "Useful" }]
}
\`\`\`

One read returns the whole page, and updating the post is atomic. The price appears when something changes:

- The author renames themselves. Every post with an embedded copy is now stale.
- A popular post collects 100,000 comments and approaches MongoDB's 16 MB document limit, so writes start failing and every read loads the whole thread.
- A query needs "all comments by this user", which is now a scan into nested arrays.

Embed what is read together and **bounded**. Reference what grows, changes independently or is queried on its own. MongoDB's \`$lookup\` can join, but it runs per input document, so a design that needs it everywhere is a relational design in the wrong store.`,
        },
        {
          id: "relations-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A join reads the author once per post; embedding copies the value",
          source: `const users = new Map([[1, "Ada"], [2, "Bo"]]);
const posts = [
  { id: 10, authorId: 1, title: "Indexes" },
  { id: 11, authorId: 2, title: "Pools" },
];

let lookups = 0;
const withAuthor = posts.map((post) => {
  lookups++;
  return { ...post, author: users.get(post.authorId) };
});
console.log(withAuthor.map((post) => post.author + ": " + post.title).join(" | "));
console.log("lookups:", lookups);`,
          output: ["Ada: Indexes | Bo: Pools", "lookups: 2"],
        },
        {
          id: "relations-compare",
          type: "compare",
          wrong: `// every comment pushed into the post document
await posts.updateOne({ _id: postId }, { $push: { comments: comment } });`,
          right: `// comments grow on their own and are read a page at a time
await comments.insertOne({ postId, userId, text, createdAt });
// index: { postId: 1, createdAt: -1 }`,
          why: "A thread has no natural limit. A separate collection keeps each document small and lets you read the newest page without loading every comment.",
        },
        {
          id: "q-join",
          type: "question",
          ideaId: "relations",
          kind: "choice",
          prompt: "A page shows 50 posts and each post's author name. Why can this be cheap in SQL and expensive in a document store?",
          options: [
            { id: "one-query", text: "SQL joins the authors in one query; a document store may need a lookup per post" },
            { id: "memory", text: "Documents cannot store names" },
            { id: "index", text: "MongoDB has no indexes" },
          ],
          answerId: "one-query",
          why: "The relational engine combines the sets once. A per-document lookup multiplies work with the number of posts unless the user data is embedded.",
          difficulty: 2,
        },
        {
          id: "q-ai-comments",
          type: "question",
          ideaId: "relations",
          kind: "find-bug",
          prompt: "AI wrote this to add a comment to a post. What breaks as a post gets popular?",
          code: `await db.collection("posts").updateOne(
  { _id: postId },
  { $push: { comments: comment } },
);`,
          options: [
            { id: "grow", text: "The comments array grows without limit, so the document nears 16 MB and every read loads the whole thread" },
            { id: "overwrite", text: "It replaces the post with the comment" },
            { id: "index", text: "It cannot use an index on _id" },
          ],
          answerId: "grow",
          why: "Embed what is bounded. A comment thread is not, so it belongs in its own collection with an index on postId.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "schema",
      title: "The schema has to live somewhere",
      simpler:
        "A form with required fields catches a missing address. A blank page accepts a letter with no stamp, and nobody notices until it is returned.",
      blocks: [
        {
          id: "schema-1",
          type: "text",
          body: `In PostgreSQL, the column type and \`NOT NULL\` run on every write, from every client. A document store accepts whatever document you send unless you add **schema validation**:

\`\`\`js
db.createCollection("users", {
  validator: {
    $jsonSchema: {
      required: ["email", "plan"],
      properties: { email: { bsonType: "string" }, plan: { enum: ["free", "pro"] } },
    },
  },
});
\`\`\`

That works, and it is worth doing. Without it, the contract lives only in the code that happens to write users. A migration script, an admin tool or a new service can insert a user with no email, and the failure appears later in a report.

Flexible shape is a real feature: adding a field for one customer does not need a migration. The cost is that the reader cannot assume anything about older documents. Version the shape (\`schemaVersion\`), and validate on write, so "flexible" does not become "unknown".`,
        },
        {
          id: "schema-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Without a validator, anything gets stored",
          source: `const rows = [];
const insert = (row) => rows.push(row); // no schema, no checks

insert({ id: 1, email: "ada@example.com", plan: "pro" });
insert({ id: 2, plan: "free" });
insert({ id: 3, email: "bo@example.com", plan: "free", role: "admin" });

console.log("rows:", rows.length);
console.log("without email:", rows.filter((row) => !row.email).length);
console.log("with role:", rows.filter((row) => row.role).length);`,
          output: ["rows: 3", "without email: 1", "with role: 1"],
        },
        {
          id: "q-schema",
          type: "question",
          ideaId: "schema",
          kind: "choice",
          prompt: "What does \"schemaless\" actually mean?",
          options: [
            { id: "elsewhere", text: "The schema lives in application code and reader assumptions, but the database does not enforce it" },
            { id: "none", text: "There is no schema at all", misconceptionId: "schemaless" },
            { id: "json", text: "Every value is a string" },
          ],
          answerId: "elsewhere",
          why: "The data still has a shape. Without validation, every writer is trusted to follow it.",
          difficulty: 1,
        },
        {
          id: "q-validate",
          type: "question",
          ideaId: "schema",
          kind: "choice",
          prompt: "How can a MongoDB collection reject a user with no email?",
          options: [
            { id: "validator", text: "Add $jsonSchema validation with email in required" },
            { id: "none", text: "It cannot; documents are always flexible" },
            { id: "index", text: "Create an index on email", misconceptionId: "schemaless" },
          ],
          answerId: "validator",
          why: "A unique index still allows one document with no email. Schema validation checks required fields and types on write.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "fit",
      title: "What each one is good at",
      simpler:
        "A toolbox has a hammer and a screwdriver. Arguing that one is better misses the point: you use the one that fits the job, sometimes both.",
      blocks: [
        {
          id: "fit-1",
          type: "text",
          body: `**Relational databases fit:**

- Data with many relationships and constraints: billing, inventory, permissions.
- Reports and aggregates across sets: totals, counts, joins by month.
- Multi-row transactions: debit one account, credit another.
- A shape that is mostly known and enforced.

**Document stores fit:**

- Data read and written as one document: a profile, a CMS page, a product with variants.
- A shape that genuinely varies, or changes per customer.
- Very high write volume with a simple key-based read.
- Horizontal partitioning from the start, when you really need it.

**Other tools fit a specific job:** Redis for caches, sessions and queues; a search index for text ranking; a time-series store for metrics.

The healthy default for most products is PostgreSQL for the core, plus a specialized store where it earns its place. Using two databases has a real cost: two backups, two sets of credentials, and data that can disagree. Add the second one for a measured need, not for the architecture diagram.`,
        },
        {
          id: "q-transaction",
          type: "question",
          ideaId: "consistency",
          kind: "choice",
          prompt: "A payment and an inventory decrement must both happen. Which store makes this simplest?",
          options: [
            { id: "relational", text: "A relational database with a multi-row transaction" },
            { id: "document", text: "A document store, because duplicates are fine" },
            { id: "cache", text: "A cache, because it is faster" },
          ],
          answerId: "relational",
          why: "The two rows must change together. That is the case relational transactions were built for.",
          difficulty: 2,
        },
        {
          id: "q-default",
          type: "question",
          ideaId: "both",
          kind: "choice",
          prompt: "A new product has users, orders, payments and a product catalog. What is a sensible default?",
          options: [
            { id: "pg", text: "PostgreSQL for the core, adding a specialized store only for a measured need" },
            { id: "mongo", text: "MongoDB for everything, because it is more flexible" },
            { id: "three", text: "Three databases from day one, one per feature" },
          ],
          answerId: "pg",
          why: "The core is relational and transactional. A second store adds real operational cost, so add it when it solves a measured problem.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Relational storage for relationships, constraints, reports and multi-row transactions",
      "Document storage for a bounded, read-together shape that varies",
      "$jsonSchema or app-level validation when a document store must reject bad shapes",
      "A second store only for a measured need, not by default",
    ],
    avoid: [
      "Choosing a database for a property you do not use, like \"web scale\"",
      "Embedding an unbounded array such as a comment thread",
      "Running joins across separate collections on every page and calling it a document model",
    ],
  },

  explain: {
    prompt: "A team wants to move a billing system from PostgreSQL to MongoDB for flexibility. Explain what you would check and what you would recommend.",
    modelAnswer:
      "I'd start from the access patterns, not the label. Billing has invoices, lines, payments and credits, with totals across sets and constraints that must hold. Those reads and writes are relational, and the updates span rows, so a multi-row transaction and foreign keys do a lot of work for free. MongoDB could store it, but every report becomes a $lookup or app-side assembly, and constraints move into code. I'd ask which part actually needs a flexible shape; often the catalog or event payloads do, while the ledger does not. My recommendation would be PostgreSQL for the ledger and a document store only for the part with a real, bounded variation. If they still want documents, I'd require schema validation, a version field, and a plan for joins and transactions before migrating.",
  },

  reviewQuestions: [
    {
      id: "r-decide",
      ideaId: "access",
      kind: "choice",
      prompt: "What is the best first question when choosing a database?",
      options: [
        { id: "reads", text: "What does each read need, and what changes together?" },
        { id: "popular", text: "Which one is most popular this year?" },
        { id: "size", text: "Which one has the biggest maximum size?" },
      ],
      answerId: "reads",
      why: "The model has to serve the queries and writes the product actually makes.",
      difficulty: 1,
    },
    {
      id: "r-embed",
      ideaId: "relations",
      kind: "choice",
      prompt: "When is embedding related data in a document a good choice?",
      options: [
        { id: "bounded", text: "When it is read together, bounded in size and rarely changes alone" },
        { id: "always", text: "Always: it avoids all joins" },
        { id: "grow", text: "When the array can grow without a limit" },
      ],
      answerId: "bounded",
      why: "Embedding is a copy. It works when the copy is small, read together and not likely to go stale.",
      difficulty: 2,
    },
    {
      id: "r-schema",
      ideaId: "schema",
      kind: "choice",
      prompt: "A document store has no validator. What is the consequence?",
      options: [
        { id: "trust", text: "Every writer is trusted; a missing required field can reach production" },
        { id: "slow", text: "All queries become slower" },
        { id: "error", text: "The database refuses all writes", misconceptionId: "schemaless" },
      ],
      answerId: "trust",
      why: "Without validation the shape is a convention. Scripts and new services do not always follow conventions.",
      difficulty: 2,
    },
    {
      id: "r-transactions",
      ideaId: "consistency",
      kind: "choice",
      prompt: "Which requirement points most strongly at a relational database?",
      options: [
        { id: "multi", text: "Several rows must change together or not at all, with constraints" },
        { id: "json", text: "A document whose fields vary per customer" },
        { id: "cache", text: "A short-lived cache" },
      ],
      answerId: "multi",
      why: "Multi-row atomicity and enforced constraints are the relational core. A document store can do transactions, but it is not the design center.",
      difficulty: 2,
    },
  ],

  summary: [
    "Choose a database from the reads and writes, not from the label",
    "Relational databases join and enforce relationships and multi-row transactions",
    "Document stores embed bounded, read-together data and flex the shape",
    "A flexible store still needs validation, or the schema lives unenforced in code",
    "Most products do best with a relational core and a second store only for a measured need",
  ],

  sources: [
    { label: "PostgreSQL: The SQL Language", url: "https://www.postgresql.org/docs/current/tutorial-sql.html" },
    { label: "MongoDB: SQL to MongoDB Mapping", url: "https://www.mongodb.com/docs/manual/reference/sql-comparison/" },
    { label: "MongoDB: Data Modeling Introduction", url: "https://www.mongodb.com/docs/manual/core/data-modeling-introduction/" },
    { label: "MongoDB: Schema Validation", url: "https://www.mongodb.com/docs/manual/core/schema-validation/" },
  ],
};
