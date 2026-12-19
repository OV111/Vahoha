// Same shape as express-middleware.js (learn_topics). MongoDB query
// operators for the mern-6 "querying" lesson.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "mongodb-queries",
  title: "MongoDB query operators and filter documents",
  mystery: "A search box 'worked' in staging but returned zero results in production — the code passed the user's raw input straight into the filter, and a stray {$gt: ''} turned 'find everything' into 'find nothing'.",
  minutes: 30,
  lang: "js",
  requires: ["document-modeling", "db-indexes"],

  shortAnswer:
    "MongoDB filters are documents: { field: value } means equality, and operators like $eq, $ne, $in, $nin, $gt/$gte/$lt/$lte, $regex, $exists and $or/$and/$not express everything else. Operators live inside the field's value object: { age: { $gte: 18 } }. Always build filters from validated input — a client can inject operators like {$gt: ''} into a string field and change your query's meaning.",

  ideas: [
    { id: "filter-doc", text: "A filter is a document; { field: value } is shorthand for { field: { $eq: value } }" },
    { id: "comparison-ops", text: "$gt/$gte/$lt/$lte compare ordered values; $in/$nin match array membership; $ne excludes" },
    { id: "regex", text: "$regex matches strings — anchor it and escape user input or you get surprises (and ReDoS)" },
    { id: "logic-ops", text: "$or/$and/$nor combine clauses; $not negates a single operator expression" },
    { id: "operator-injection", text: "If a client can send objects, they can send operators — validate types before building filters" },
    { id: "indexes", text: "Operators decide what you can find; indexes decide how fast — covered in db-indexes" },
  ],

  misconceptions: [
    {
      id: "filter-is-sql",
      belief: "MongoDB filters work like SQL WHERE clauses with =, >, LIKE",
      correction: "Filters are nested documents evaluated per field. There is no SELECT/WHERE syntax — you pass an object to find() and operators appear as $-prefixed keys inside it.",
    },
    {
      id: "regex-safe",
      belief: "Passing user input to $regex just searches for that text",
      correction: "$regex interprets the string as a pattern: dots, brackets and quantifiers are special. Unescaped input can match more than intended or hang on catastrophic patterns.",
    },
    {
      id: "or-is-union",
      belief: "$or returns the union of separate queries you could run yourself",
      correction: "$or is a single query with multiple clauses evaluated server-side — it can use indexes per clause and returns one merged result set.",
    },
    {
      id: "neq-null",
      belief: "{ field: { $ne: null } } finds documents where the field exists",
      correction: "$ne: null actually matches documents where the field exists AND is not null — but { field: null } matches missing OR null. The two queries are not interchangeable.",
    },
  ],

  sections: [
    {
      id: "basics",
      title: "Filter documents and equality",
      simpler:
        "A filter is a lost-and-found form: you fill in which boxes must match (name = 'Ana'), and MongoDB hands back every item that fits all of them.",
      blocks: [
        text(
          "basics-1",
          `Every MongoDB read starts with a **filter document**. The simplest form is field-equals-value:

\`\`\`js
// status is exactly "open" AND priority is exactly "high"
const docs = await db.collection("tasks").find({ status: "open", priority: "high" });
\`\`\`

Multiple top-level keys are **AND**ed implicitly. \`{ status: "open", assignee: null }\` finds open tasks with no assignee — and note \`null\` matches both a missing field and an explicit null, which is usually what you want but worth knowing.

For 'not equal', use \`$ne\`:

\`\`\`js
{ status: { $ne: "archived" } }        // everything except archived
{ status: { $ne: null } }             // field exists and isn't null
\`\`\``,
        ),
        {
          id: "basics-code",
          type: "code",
          lang: "js",
          runnable: false,
          caption: "Equality shorthand vs explicit $eq",
          source: `// these two are identical
find({ status: "open" })
find({ status: { $eq: "open" } })`,
        },
        question(
          "q-and",
          "filter-doc",
          "What does find({ status: 'open', priority: 'high' }) mean?",
          {
            and: "Documents where BOTH conditions hold",
            or: "Documents matching EITHER condition",
            xor: "Documents matching exactly one",
          },
          "and",
          "Top-level fields in a filter are implicitly ANDed.",
        ),
        question(
          "q-null",
          "filter-doc",
          "{ assignee: null } matches documents where assignee is…",
          {
            missing: "Missing OR explicitly null",
            onlymissing: "Only missing, never null",
            empty: "Only empty string",
          },
          "missing",
          "In MongoDB, equality to null matches both absent fields and null values.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "operators",
      title: "Comparison, membership, and range operators",
      simpler:
        "If equality is 'exactly this', operators are the adjectives: 'at least', 'one of these', 'not in that list', 'between these dates'.",
      blocks: [
        text(
          "operators-1",
          `Operators are \`$\`-prefixed keys inside a field's value object:

| Operator | Matches |
| --- | --- |
| \`$eq\` | Equal (same as bare value) |
| \`$ne\` | Not equal |
| \`$gt\`, \`$gte\` | Greater than / greater-or-equal |
| \`$lt\`, \`$lte\` | Less than / less-or-equal |
| \`$in\` | Value is in the given array |
| \`$nin\` | Value is not in the array |
| \`$exists\` | Field is present (true) or absent (false) |

\`\`\`js
// open tasks due on or before today
{ status: "open", dueDate: { $lte: new Date() } }

// tasks in one of several states
{ status: { $in: ["open", "in-progress"] } }

// high priority OR urgent, assigned to anyone but bots
{ $or: [ { priority: "high" }, { priority: "urgent" } ], assignee: { $nin: ["bot-a", "bot-b"] } }
\`\`\``,
        ),
        question(
          "q-in",
          "comparison-ops",
          "Which filter finds tasks whose status is 'open' or 'review'?",
          {
            inop: "{ status: { $in: ['open', 'review'] } }",
            orfield: "{ $or: ['open', 'review'] }",
            regex: "{ status: { $regex: 'open|review' } }",
          },
          "inop",
          "$in takes an array of allowed values on one field. $or combines whole clauses, not bare values.",
          { difficulty: 2 },
        ),
        question(
          "q-range",
          "comparison-ops",
          "{ price: { $gte: 10, $lte: 50 } } matches…",
          {
            range: "price between 10 and 50 inclusive",
            either: "price >= 10 OR price <= 50",
            eq: "price equal to 10 and 50",
          },
          "range",
          "Multiple operators on the same field are ANDed — both bounds apply.",
        ),
      ],
    },
    {
      id: "logic",
      title: "$or, $and, $not, and $regex",
      simpler:
        "Field operators describe one box on the form; logic operators let you say 'this box OR that box' and 'NOT archived'.",
      blocks: [
        text(
          "logic-1",
          `Top-level operators combine whole clauses:

\`\`\`js
// open OR due soon
{ $or: [ { status: "open" }, { dueDate: { $lte: soon } } ] }

// in category 'bug' AND (high priority OR has repro)
{ category: "bug", $and: [ { priority: "high" }, { repro: { $exists: true } } ] }

// title contains 'login' but isn't archived
{ title: { $regex: "login", $options: "i" }, status: { $ne: "archived" } }
\`\`\`

Notes that prevent bugs:

- \`$or\` takes an **array of filter documents**, not field values.
- \`$not\` wraps a single operator expression: \`{ qty: { $not: { $gt: 5 } } }\` means qty <= 5 (and also matches missing — careful).
- \`$regex\` needs the pattern **escaped** if it comes from users, and anchored (\`^…$\`) when you mean 'exactly'. Case-insensitive via \`$options: "i"\` or the \`/pattern/i\` literal.
- Prefer text search or an indexed prefix over unanchored \`$regex\` on large collections — see db-indexes.`,
        ),
        question(
          "q-or",
          "logic-ops",
          "Which is the correct $or shape?",
          {
            docs: "{ $or: [ { status: 'open' }, { priority: 'high' } ] }",
            vals: "{ $or: ['open', 'high'] }",
            fields: "{ $or: { status: 'open', priority: 'high' } }",
          },
          "docs",
          "$or takes an array of complete filter documents — each element is its own clause.",
        ),
        question(
          "q-regex",
          "regex",
          "A user types 'C++' into a search box passed to $regex. What goes wrong?",
          {
            nothing: "Nothing — $regex treats input as literal text",
            pattern: "'+ +' becomes regex syntax (one-or-more spaces pattern), matching unintended docs",
            error: "MongoDB throws and the query fails",
          },
          "pattern",
          "$regex interprets the string as a pattern. Special chars need escaping — or better, escape/validate input before it reaches the filter.",
          { difficulty: 3 },
        ),
      ],
    },
    {
      id: "injection",
      title: "Operator injection: never trust client filters",
      simpler:
        "The filter form is filled in by whoever asks — if they can write in the 'operator' column, they can rewrite your question entirely.",
      blocks: [
        text(
          "injection-1",
          `If request body data flows into a filter unchecked, a client can send **objects where you expected strings**:

\`\`\`js
// VULNERABLE: body.status could be { $gt: '' } — matches EVERYTHING
find({ status: req.body.status })

// SAFE: coerce to a string (or validate against an allowlist)
find({ status: String(req.body.status) })
\`\`\`

MongoDB happily interprets \`{ status: { $gt: "" } }\` as 'status greater than empty string' — nearly every document. This is **operator injection**, the NoSQL cousin of SQL injection, and it leaks data or bypasss filters.

Defenses, in order of strength:

1. **Allowlist**: only accept known values (\`if (!STATUSES.includes(v)) reject\`).
2. **Type-check**: ensure each field is the primitive you expect before building the filter.
3. **Sanitize**: strip \`$\`-prefixed keys if you must accept objects.
4. **Validate at the edge**: Zod/express-validator schemas that reject non-string status fields.

The backend rule in this codebase — never pass raw request objects into a query — exists precisely for this.`,
        ),
        realCase(
          "injection-case",
          "The search that returned every user",
          "A profile-search endpoint took { email } from the request body and passed it to find(). A curious user sent { email: { $regex: '.*' } } — and got every account's email back.",
          "One crafted request dumped the user table.",
          "The filter accepted an object where the code assumed a string; $regex '.*' matched everything.",
          "Switched to validated string params, added a Zod schema rejecting objects, and audited every find() call site for the same pattern.",
        ),
        question(
          "q-inject",
          "operator-injection",
          "Why is { status: req.body.status } dangerous when status could be an object?",
          {
            ops: "The object can contain $-operators that change the query's meaning",
            crash: "MongoDB crashes on nested objects",
            slow: "It only makes the query slower",
          },
          "ops",
          "Client-supplied objects can inject operators like $gt/$regex, turning 'find status X' into 'find almost anything'.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Building filters with $eq/$ne/$gt/$gte/$lt/$lte/$in/$nin for comparisons and ranges",
      "$or/$and for multi-clause logic, $regex (escaped, anchored) for string patterns",
      "Validating/coercing every client-supplied filter value before it reaches find()",
    ],
    avoid: [
      "Passing req.body fields straight into a filter document",
      "Unescaped user input in $regex",
      "Expecting indexes to save an unindexed $regex scan on big collections",
    ],
  },

  explain: {
    prompt: "How do MongoDB query operators work, and how do you keep client input from injecting operators?",
    modelAnswer:
      "MongoDB filters are documents: { field: value } is equality shorthand for $eq, and multiple top-level fields are implicitly ANDed. Operators express everything else — $ne, $gt/$gte/$lt/$lte for comparisons, $in/$nin for membership, $exists for presence, $regex for string patterns, and $or/$and/$nor/$not for logic across whole clauses. Because operators live inside the filter document, any client that can send objects can inject them: { status: { $gt: '' } } silently changes 'find open tasks' into 'find nearly everything'. Defend by validating types at the edge (Zod/express-validator), allowlisting enum values, coercing to strings, and never passing raw request bodies into find(). For performance, remember operators choose what you can find while indexes (db-indexes) choose how fast — unanchored $regex on large collections scans everything.",
  },

  reviewQuestions: [
    reviewQuestion("r-and", "filter-doc", "Multiple top-level fields in a filter are combined with…", { and: "AND", or: "OR", xor: "XOR" }, "and", "Implicit AND across top-level keys."),
    reviewQuestion("r-in", "comparison-ops", "How do you match a field against several allowed values?", { inop: "$in with an array", orvals: "$or with bare values", regex: "$regex alternation" }, "inop", "$in takes an array of allowed values on one field."),
    reviewQuestion("r-or", "logic-ops", "What does $or take?", { vals: "An array of filter documents", vals2: "An array of strings", obj: "An object of fields" }, "vals", "Each $or element is a complete filter clause."),
    reviewQuestion("r-regex", "regex", "Why escape user input before $regex?", { literal: "$regex treats it as a pattern, not literal text", speed: "It is faster", required: "MongoDB requires it" }, "literal", "Special regex chars in input change what matches."),
    reviewQuestion("r-inject", "operator-injection", "What is operator injection?", { sql: "SQL injection via MongoDB", ops: "Client-sent objects inject $-operators into your filter", dos: "A denial-of-service via deep nesting" }, "ops", "Objects in place of expected strings can carry $gt/$regex etc."),
    reviewQuestion("r-null", "filter-doc", "{ field: null } matches…", { missing: "Missing field OR explicit null", onlynull: "Only explicit null", empty: "Only empty string" }, "missing", "Equality to null matches both absent and null."),
  ],

  summary: [
    "Filters are documents; { field: value } is $eq shorthand, top-level keys AND together",
    "$ne/$gt/$gte/$lt/$lte compare, $in/$nin match arrays, $exists checks presence",
    "$or/$and combine whole clauses; $not negates one operator expression",
    "$regex interprets input as a pattern — escape and anchor user input",
    "Never pass raw request objects into filters — operator injection",
    "Allowlist/coerce client values; operators pick what you find, indexes pick how fast",
  ],

  sources: [
    { label: "MongoDB — Query Operators", url: "https://www.mongodb.com/docs/manual/reference/operator/query/" },
    { label: "MongoDB — Query Documents", url: "https://www.mongodb.com/docs/manual/tutorial/query-documents/" },
    { label: "OWASP — NoSQL Injection", url: "https://owasp.org/www-community/attacks/NoSQL_injection" },
    { label: "MongoDB — Indexes", url: "https://www.mongodb.com/docs/manual/indexes/" },
  ],
};
