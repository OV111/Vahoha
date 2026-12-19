// Same shape as express-middleware.js (learn_topics). Mongoose's API surface;
// the connection-pool ideas live in db-connections.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "mongoose-setup",
  title: "Connecting and querying with Mongoose",
  mystery: "The app booted fine, answered health checks, and then every request hung for 30 seconds. The database URL had a typo — and nothing checked it at startup.",
  minutes: 35,
  lang: "js",
  requires: ["db-connections", "js-promises"],

  shortAnswer:
    "mongoose.connect(uri) opens a connection pool to MongoDB and returns a promise; listen for 'connected' and 'error' events and fail fast if it never connects. A Model maps a collection: Model.create, find, findById, findByIdAndUpdate and deleteOne are the core queries. Every call returns a promise (or takes a callback), so always await it, and treat a null result from a find-by-id as 'not found', not an error.",

  ideas: [
    { id: "connect-pool", text: "mongoose.connect opens a pool and returns a promise; the connection events tell you when it is really ready" },
    { id: "fail-fast", text: "Check the connection at startup and crash loudly on failure — don't let a bad URL hide until the first request" },
    { id: "model-map", text: "A Model is a collection plus its schema: new Model(doc).save() inserts, statics like find query it" },
    { id: "await-all", text: "Every Mongoose call is async — await it or pass a callback; a missing await returns a Query, not data" },
    { id: "null-not-found", text: "findById returns null when nothing matches; null is 'not found', not an exception" },
  ],

  misconceptions: [
    {
      id: "connect-sync",
      belief: "mongoose.connect returns when the database is ready",
      correction: "It returns a promise for the initial connection, but the pool keeps working in the background. Listen for 'connected'/'error' events and await the promise before serving traffic.",
    },
    {
      id: "forgot-await",
      belief: "Calling Model.find() gives you the documents",
      correction: "It gives you a Query — a thenable that only runs the database call when awaited (or .exec()'d). Forgetting await sends the query object to res.json.",
    },
    {
      id: "null-is-error",
      belief: "findById throwing or returning null means the query failed",
      correction: "null means 'no document matched' — the normal not-found case. Errors reject the promise instead. Handle both differently.",
    },
    {
      id: "one-connection",
      belief: "You should open a new mongoose.connect for every request",
      correction: "connect creates a pool once per process. Calling it per request leaks pools and exhausts connections.",
    },
  ],

  sections: [
    {
      id: "connect",
      title: "mongoose.connect and connection events",
      simpler:
        "Connecting is like opening a shop's supply account: you get a line of credit (the pool), and you confirm it works before opening the doors.",
      blocks: [
        text(
          "connect-1",
          `\`mongoose.connect(uri)\` is called **once at startup**. It returns a promise, and under the hood it opens a **connection pool** — Mongoose reuses connections instead of opening one per query (the pool idea lives in the db-connections topic).

\`\`\`js
import mongoose from "mongoose";

try {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("MongoDB connected");
} catch (err) {
  console.error("MongoDB connection failed:", err.message);
  process.exit(1); // fail fast — don't serve traffic on a broken DB
}
\`\`\`

Mongoose also emits lifecycle events you can log or react to:

\`\`\`js
mongoose.connection.on("connected", () => console.log("db up"));
mongoose.connection.on("disconnected", () => console.log("db down"));
mongoose.connection.on("error", (err) => console.error("db error", err));
\`\`\`

In production, Atlas connection strings need \`retryWrites=true\` and often \`w=majority\`; Mongoose buffers commands while disconnected by default, which is why a silently dropped connection looks like hanging requests rather than errors.`,
        ),
        {
          id: "connect-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A connect that fails should stop the boot, not the first request",
          source: `async function boot(connect, listen) {
  try {
    await connect("mongodb://bad-host/app");
  } catch {
    console.log("boot aborted: no database");
    return;
  }
  listen();
}

boot(
  () => Promise.reject(new Error("getaddrinfo ENOTFOUND")),
  () => console.log("server listening"),
);`,
          output: ["boot aborted: no database"],
        },
        question(
          "q-connect",
          "connect-pool",
          "What does mongoose.connect actually create?",
          {
            pool: "A connection pool that is reused across queries",
            one: "One connection used by every query at once",
            perreq: "A fresh connection for every request",
          },
          "pool",
          "connect sets up pooling once per process. Queries check out connections as needed.",
        ),
        question(
          "q-events",
          "connect-pool",
          "The database drops at 3am and comes back at 3:05. Which event tells you it is gone?",
          {
            error: "'error' or 'disconnected' on mongoose.connection",
            connect: "'connected' fires again",
            none: "Nothing — Mongoose hides it",
          },
          "error",
          "The connection emits 'disconnected' and 'error' events; 'connected' only fires on (re)connect.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "models",
      title: "Models are collections plus behavior",
      simpler:
        "A model is the filing cabinet's label plus its rules: it knows the drawer (collection), the form (schema) and the standard ways to file and retrieve.",
      blocks: [
        text(
          "models-1",
          `A **Model** binds a schema to a collection. \`mongoose.model("Order", orderSchema)\` gives you a constructor for documents and static methods for queries:

\`\`\`js
const order = await Order.create({ user: userId, total: 42 }); // insert
const all = await Order.find({ status: "paid" }).sort("-createdAt");
const one = await Order.findById(id);            // null if missing
const updated = await Order.findByIdAndUpdate(id, { status: "shipped" }, { new: true });
await Order.deleteOne({ _id: id });
\`\`\`

Every one of these returns a **promise** — or takes a callback as the last argument. Await them. Two details matter:

- \`findById\` / \`findOne\` return **null** when nothing matches — handle it as 404, not a crash.
- \`findByIdAndUpdate\` returns the **old** document by default; pass \`{ new: true }\` to get the updated one.`,
        ),
        {
          id: "models-code",
          type: "code",
          lang: "js",
          runnable: false,
          caption: "The CRUD surface, all awaited",
          source: `const created = await Order.create({ total: 10 });
const found = await Order.findById(created._id);
if (!found) throw new HttpError(404, "order_not_found", "No such order.");

const renamed = await Order.findByIdAndUpdate(
  created._id,
  { status: "paid" },
  { new: true }, // return the updated doc, not the old one
);

await Order.deleteOne({ _id: created._id });`,
        },
        realCase(
          "models-case",
          "The API that returned query objects",
          "A developer wrote res.json(await Order.find()) in one route but res.json(Order.find()) in another — forgetting the await on the second.",
          "The second endpoint returned a huge JSON blob describing Mongoose internals instead of orders.",
          "Model.find() without await returns a Query (a thenable), not documents. JSON.stringify serialized the query object itself.",
          "Both routes await now, and a lint rule plus a smoke test assert every list endpoint returns an array.",
        ),
        question(
          "q-await",
          "await-all",
          "What does Order.find() return before you await it?",
          {
            docs: "The documents, immediately",
            query: "A Query object that runs the database call when awaited",
            cursor: "A cursor you must always close manually",
          },
          "query",
          "Mongoose queries are thenables: the work starts on await/.exec()/callback, not on the call.",
          { difficulty: 2 },
        ),
        question(
          "q-null",
          "null-not-found",
          "findById returns null for a missing id. What should the route do?",
          {
            crash: "Throw a 500 — the query failed",
            notfound: "Answer 404 — the query worked, there is just no document",
            empty: "Answer 200 with an empty object",
          },
          "notfound",
          "null is the normal 'no match' result. Errors reject the promise instead.",
        ),
      ],
    },
    {
      id: "ops",
      title: "The operations you'll use daily",
      simpler:
        "A small set of verbs covers almost everything: create, find, update, delete — plus count and exists for the questions around them.",
      blocks: [
        text(
          "ops-1",
          `The core Mongoose query methods map to CRUD:

| Operation | Methods |
| --- | --- |
| Create | \`Model.create(doc)\`, \`new Model(doc).save()\` |
| Read | \`find(filter)\`, \`findById(id)\`, \`findOne(filter)\` |
| Update | \`findByIdAndUpdate(id, update, opts)\`, \`updateOne(filter, update)\` |
| Delete | \`deleteOne(filter)\`, \`findByIdAndDelete(id)\` |
| Meta | \`countDocuments(filter)\`, \`exists(filter)\` |

Three habits prevent most bugs:

1. **Chain carefully**: \`.sort()\`, \`.limit()\`, \`.select()\`, \`.populate()\` all return the Query — order matters and the chain ends in await.
2. **Updates replace, not merge by default**: \`{ $set: {...} }\` semantics differ between \`updateOne\` (Mongo operators) and \`findByIdAndUpdate\` (Mongoose wraps them). Check which you're holding.
3. **Bulk where it counts**: \`insertMany\`, \`bulkWrite\` for batches — one round trip beats a thousand \`create\` calls.`,
        ),
        question(
          "q-update",
          "await-all",
          "You call Order.updateOne(filter, update). What does the update argument contain?",
          {
            set: "A plain object that replaces the whole document",
            operators: "Mongo update operators like $set and $inc — not a plain replacement",
            patch: "A shallow merge that keeps other fields automatically",
          },
          "operators",
          "updateOne takes Mongo update operators. A plain object without $set does not mean 'replace these fields' the way you might expect — check the exact semantics.",
          { difficulty: 3 },
        ),
        question(
          "q-bulk",
          "await-all",
          "You need to insert 5,000 seed documents. What is the efficient call?",
          {
            loop: "A for loop of 5,000 await Model.create() calls",
            many: "Model.insertMany(docs) — one batch operation",
            save: "new Model(docs).save()",
          },
          "many",
          "insertMany sends the batch in one operation. A create loop pays a round trip per document.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Awaiting mongoose.connect once at startup and listening for connection events",
      "Failing fast when the initial connection fails",
      "Using Model statics (create, find, findByIdAndUpdate, deleteOne) with await",
      "Treating null from findById as a normal 404",
    ],
    avoid: [
      "Calling mongoose.connect per request",
      "Forgetting await — a Query is not data",
      "Assuming findByIdAndUpdate returns the new document without { new: true }",
    ],
  },

  explain: {
    prompt: "How do you connect an Express app to MongoDB with Mongoose and run basic CRUD?",
    modelAnswer:
      "mongoose.connect(uri) runs once at startup and returns a promise; it opens a connection pool reused by all queries. Await it before serving traffic, and on failure log the error and exit — a bad connection string should fail the deploy, not the first request. The connection also emits 'connected', 'disconnected' and 'error' events worth logging. A Model binds a schema to a collection: Model.create inserts, find/findById/findOne read, findByIdAndUpdate and updateOne write, deleteOne/deleteMany remove, and countDocuments/exists answer meta questions. Every call returns a promise or Query — always await it, because without await you hold a thenable, not documents. findById returns null for a missing document, which is a normal 404, while real failures reject the promise. findByIdAndUpdate returns the old document unless you pass { new: true }.",
  },

  reviewQuestions: [
    reviewQuestion("r-connect", "connect-pool", "When should mongoose.connect be called?", { boot: "Once at startup, awaited before serving traffic", perreq: "Per request", lazy: "On the first query only" }, "boot", "It creates the pool; calling it per request leaks pools."),
    reviewQuestion("r-await", "await-all", "What does Order.find() return without await?", { docs: "The documents", query: "A Query/thenable that runs on await", array: "An empty array" }, "query", "The database call starts when the query is awaited or exec'd."),
    reviewQuestion("r-null", "null-not-found", "findById returns null. What does that mean?", { error: "The query failed", missing: "No document matched — handle as 404", empty: "The collection is empty" }, "missing", "null is the normal not-found result; errors reject instead."),
    reviewQuestion("r-new", "await-all", "How do you make findByIdAndUpdate return the updated document?", { always: "It always returns the new one", opt: "Pass { new: true } as an option", lean: "Use .lean()" }, "opt", "By default Mongoose returns the pre-update document."),
    reviewQuestion("r-events", "connect-pool", "Which mongoose.connection event signals the DB dropped?", { connected: "'connected'", error: "'error' or 'disconnected'", save: "'save'" }, "error", "Listen for error/disconnected to detect a lost connection."),
  ],

  summary: [
    "mongoose.connect(uri) once at startup; await it and fail fast on error",
    "It opens a pool reused by all queries; listen for connected/error events",
    "A Model = schema + collection: create, find, findById, findByIdAndUpdate, deleteOne",
    "Always await Mongoose calls — an unawaited call is a Query, not data",
    "findById null means 404; errors reject the promise",
    "findByIdAndUpdate needs { new: true } to return the updated doc",
  ],

  sources: [
    { label: "Mongoose — Connections", url: "https://mongoosejs.com/docs/connections.html" },
    { label: "Mongoose — Models", url: "https://mongoosejs.com/docs/models.html" },
    { label: "Mongoose — Queries", url: "https://mongoosejs.com/docs/queries.html" },
    { label: "MongoDB — Connection options", url: "https://www.mongodb.com/docs/manual/reference/connection-string/" },
  ],
};
