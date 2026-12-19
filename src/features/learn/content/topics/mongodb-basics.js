// Same shape as document-modeling.js (learn_topics). BSON and ObjectId are
// MongoDB-specific; the modeling ideas live in document-modeling.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "mongodb-basics",
  title: "BSON and ObjectId",
  mystery: "Two documents were inserted in the same second on two servers, and their _id values still came out different and sortable. How?",
  minutes: 30,
  lang: "js",
  requires: ["document-modeling", "db-sql-vs-nosql"],

  shortAnswer:
    "MongoDB stores documents as BSON, a binary JSON that adds real types JSON lacks: Date, ObjectId, Int32 and Long, Decimal128, BinData. The default _id is an ObjectId: 12 bytes holding a 4-byte timestamp, 5 random bytes and a 3-byte counter, so ids are generated without coordination and roughly sort by creation time. Choose the BSON type deliberately — it decides how values sort, compare and index.",

  ideas: [
    { id: "bson-types", text: "BSON stores typed values JSON can't: Date, ObjectId, Int32/Long, Decimal128, BinData" },
    { id: "objectid-shape", text: "An ObjectId packs a timestamp, random bytes and a counter into 12 bytes" },
    { id: "sortable", text: "ObjectIds roughly sort by creation time, like auto-increment, without coordination" },
    { id: "natural-vs-surrogate", text: "Use a natural key when one exists; an ObjectId when nothing natural does" },
    { id: "type-choice", text: "The BSON type you choose affects sorting, range queries and indexes" },
  ],

  misconceptions: [
    {
      id: "objectid-random",
      belief: "ObjectIds are random, so they can't be sorted by creation time",
      correction: "The first 4 bytes are a Unix timestamp in seconds. Ids sort by creation time to the second, which is why they're used as _id by default.",
    },
    {
      id: "bson-is-json",
      belief: "BSON is just JSON stored in a different format",
      correction: "BSON is binary and typed. A date is a real Date, a long is a real 64-bit int, and an ObjectId is an ObjectId — JSON has none of those types.",
    },
    {
      id: "string-date",
      belief: "Storing dates as ISO strings is equivalent to storing BSON Dates",
      correction: "ISO strings sort correctly, but they are text: date operators, range semantics and consistency depend on every writer formatting them identically. The BSON Date type makes 'a date' one thing.",
    },
    {
      id: "id-global",
      belief: "An ObjectId is unique across the whole database",
      correction: "Uniqueness is enforced per collection by the _id index. In practice collisions are essentially impossible, but the guarantee is per collection.",
    },
  ],

  sections: [
    {
      id: "beyond-json",
      title: "BSON: JSON with real types",
      simpler:
        "JSON is the universal label format — everything is text, a number or true/false. BSON is the warehouse's actual storage: it has typed bins for dates, ids and big numbers.",
      blocks: [
        text(
          "beyond-1",
          `MongoDB documents look like JSON, but they are stored as **BSON** — Binary JSON. The wire format keeps JSON's shape (documents, arrays, strings) and adds types JSON doesn't have:

| BSON type | Example | Why it matters |
| --- | --- | --- |
| Date | \`new Date()\` | Real timestamps with range queries, not text |
| ObjectId | \`_id\` | 12-byte unique id, sortable by creation |
| Int32 / Long | \`42\`, \`NumberLong("9007199254740993")\` | 64-bit ints beyond JS's safe range |
| Decimal128 | money, measurements | Exact decimals, no float error |
| BinData | files, hashes | Raw bytes |
| Regex | \`/foo/i\` | Stored patterns |

The type you pick is part of the contract: it decides how values sort, compare and which indexes apply. \`"2024-01-01"\` the string and \`new Date("2024-01-01")\` the date sort differently and never equal each other.`,
        ),
        question(
          "q-bson",
          "bson-types",
          "Which of these can BSON store that plain JSON cannot?",
          {
            date: "A real Date value and 64-bit integers",
            string: "Longer strings",
            nested: "Deeper nesting",
          },
          "date",
          "JSON has only string/number/boolean/null/array/object. BSON adds Date, ObjectId, Int32/Long, Decimal128 and BinData.",
        ),
        question(
          "q-mix",
          "type-choice",
          "One writer stores createdAt as a BSON Date, another as the string \"2024-01-01\". What happens to a range query for January?",
          {
            both: "Both documents match",
            none: "Neither matches reliably — the types differ, so the query sees two different kinds of values",
            sort: "They sort together but compare equal",
          },
          "none",
          "BSON types are distinct. A date and a string never compare equal, so mixed types break queries and indexes.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "objectid",
      title: "Inside an ObjectId",
      simpler:
        "A ticket number that contains the time you queued, a random serial, and a counter — unique without anyone coordinating.",
      blocks: [
        text(
          "objectid-1",
          `The default \`_id\` is an **ObjectId**: 12 bytes with a deliberate layout.

\`\`\`
| 4 bytes        | 5 bytes   | 3 bytes    |
| timestamp (s)  | random    | counter    |
\`\`\`

- **Timestamp** — seconds since the Unix epoch, big-endian. This is why ObjectIds sort roughly by creation time.
- **Random** — 5 bytes from the process, making collisions across machines essentially impossible without coordination.
- **Counter** — 3 bytes that increment per id in the same second, so two ids from one process never repeat.

That is how two servers can mint ids in the same second and still get unique, ordered values — no central sequence like SQL's auto-increment. \`ObjectId.getTimestamp()\` even reads the creation time back out.`,
        ),
        {
          id: "objectid-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The timestamp prefix is what makes ObjectIds sortable",
          source: `// The first 4 bytes of an ObjectId are a Unix timestamp in seconds
const objectIdPrefix = (date) =>
  Math.floor(date.getTime() / 1000).toString(16).padStart(8, "0");

const a = objectIdPrefix(new Date("2024-01-01T00:00:00Z"));
const b = objectIdPrefix(new Date("2024-06-01T00:00:00Z"));

console.log("jan id starts:", a);
console.log("jun id starts:", b);
console.log("jan sorts first:", a < b);`,
          output: ["jan id starts: 659a7e80", "jun id starts: 66606900", "jan sorts first: true"],
        },
        {
          id: "string-date-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Strings sort as text; Dates sort as time",
          source: `const mixed = ["2024-12-01", "2024-2-3", "2024-11-30"];

console.log("as strings:", mixed.slice().sort());
console.log(
  "as dates:  ",
  mixed.map((s) => new Date(s)).sort((x, y) => x - y).map((d) => d.toISOString().slice(0, 10)),
);`,
          output: ['as strings: ["2024-11-30","2024-12-01","2024-2-3"]', 'as dates:   ["2024-02-03","2024-11-30","2024-12-01"]'],
        },
        question(
          "q-sortable",
          "sortable",
          "Why do ObjectIds sort roughly by creation time?",
          {
            random: "They don't — the order is random",
            prefix: "The first 4 bytes are a timestamp in seconds",
            counter: "The last 3 bytes are a global counter",
          },
          "prefix",
          "The timestamp leads the bytes, so lexicographic order matches time order to the second.",
        ),
        question(
          "q-natural",
          "natural-vs-surrogate",
          "A collection stores user profiles keyed by email, which is unique. Should _id be the email or an ObjectId?",
          {
            email: "Either works, but the email as _id avoids a second unique index and joins are simpler",
            objectid: "Always an ObjectId — natural keys are an anti-pattern",
            both: "Use both: _id ObjectId plus a non-unique email field",
          },
          "email",
          "A natural unique key can be the _id. ObjectId is the default for when no natural key exists.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "practice",
      title: "Choosing ids and types in practice",
      simpler:
        "The label on the box decides how it stacks on the shelf. Pick the box that matches what the thing really is.",
      blocks: [
        text(
          "practice-1",
          `Practical rules for MongoDB schemas:

- **_id**: ObjectId by default. Use a natural key (email, SKU, UUID) only when it is truly unique and stable — changing a natural key means rewriting every reference to it.
- **Dates**: BSON Date, never strings. Range queries, TTL indexes and aggregation date operators all expect the real type.
- **Money and measurements**: Decimal128 or integer cents — never float. \`0.1 + 0.2 !== 0.3\` applies here too.
- **Big integers**: Int32 or Long. JavaScript numbers are safe only to 2^53; beyond that use \`NumberLong\` or Decimal128.
- **Ids you generate**: UUIDs are fine as strings or BinData; they trade sortability for global uniqueness without coordination.

The driver maps JS values to BSON types for you — \`new Date()\`, \`NumberLong()\`, \`Decimal128\` — but it cannot guess intent. A numeric string stays a string.`,
        ),
        realCase(
          "practice-case",
          "The report that sorted wrong",
          "A team stored createdAt as display strings like \"Dec 3, 2024\" because it 'looked nicer' in the database viewer.",
          "The 'recent orders' report returned December before February. Sorting worked in the UI only because the frontend re-parsed the strings.",
          "Strings sort as text: \"Dec\" comes before \"Feb\" alphabetically. Mixed formats made it worse — some rows had \"2024-12-03\", others \"Dec 3\".",
          "createdAt moved to a BSON Date. The report sorted correctly, range queries like 'last 7 days' became trivial, and a TTL index on sessions became possible.",
        ),
        realCase(
          "practice-case-2",
          "The timestamp that lied",
          "A service used ObjectId.getTimestamp() as the record's createdAt, across three app servers with clocks a few seconds apart.",
          "Records created 'at the same time' showed creation times minutes apart in the audit log, and ordering by createdAt disagreed with insertion order.",
          "The ObjectId timestamp comes from each server's local clock, and clock skew between machines is normal. It is an id-generation detail, not a trusted clock.",
          "createdAt became an explicit BSON Date set by the database server ($currentDate) or a single time source. ObjectIds went back to being just ids.",
        ),
        question(
          "q-money",
          "type-choice",
          "Prices must be exact to the cent. Which BSON type should amount use?",
          {
            double: "A regular number — JS handles decimals fine",
            decimal: "Decimal128 (or integer cents)",
            string: "A string, to avoid any math",
          },
          "decimal",
          "Binary floating point cannot represent every decimal exactly. Decimal128 or integer cents keep money exact.",
          { difficulty: 2 },
        ),
        question(
          "q-gettimestamp",
          "objectid-shape",
          "Is ObjectId.getTimestamp() a reliable createdAt for business logic?",
          {
            yes: "Yes, it is the moment the document was created",
            no: "No — it is the id generator's local clock, which can be skewed; set an explicit Date field instead",
            never: "It always throws",
          },
          "no",
          "The timestamp reflects when the ObjectId was minted on that machine, not a trusted server time.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Choosing _id strategy: ObjectId by default, natural keys when truly unique",
      "Picking BSON types for dates, money, big integers and binary data",
      "Reading ObjectId timestamps for rough creation ordering",
    ],
    avoid: [
      "Storing dates, money or big ints as strings or floats",
      "Treating ObjectId.getTimestamp() as an authoritative createdAt",
      "Assuming JSON semantics — BSON is typed and binary",
    ],
  },

  explain: {
    prompt: "Explain what BSON is, how an ObjectId is structured, and why the types you choose matter in MongoDB.",
    modelAnswer:
      "MongoDB stores documents as BSON, a binary JSON that adds real types JSON lacks: Date, ObjectId, Int32 and Long for 64-bit ints, Decimal128 for exact decimals, and BinData. The default _id is an ObjectId: 12 bytes holding a 4-byte Unix timestamp, 5 random bytes and a 3-byte counter. That layout lets any process generate unique ids without coordination, and the leading timestamp makes ids sort roughly by creation time. The BSON type is part of the data contract: a date and a string never compare equal, so storing dates as ISO strings breaks range queries and consistency, and floats can't hold exact money — use Decimal128 or integer cents. Natural keys can serve as _id when they are truly unique and stable; otherwise ObjectId is the default. And ObjectId.getTimestamp() reflects the id generator's local clock, so it is not a trusted createdAt — set an explicit Date field for that.",
  },

  reviewQuestions: [
    reviewQuestion("r-bson", "bson-types", "What does BSON add over JSON?", { types: "Real types like Date, ObjectId, Int64 and Decimal128", size: "Only a smaller file size", nothing: "Nothing, it is the same data" }, "types", "BSON is binary and typed; JSON has only strings, numbers, booleans, null, arrays and objects."),
    reviewQuestion("r-layout", "objectid-shape", "What are the three parts of an ObjectId?", { rand: "All random bytes", ts: "A 4-byte timestamp, 5 random bytes and a 3-byte counter", guid: "A UUID plus a checksum" }, "ts", "The timestamp prefix is what makes ids sortable by creation time."),
    reviewQuestion("r-natural", "natural-vs-surrogate", "When is a natural key a good _id?", { never: "Never — always use ObjectId", unique: "When it is truly unique and stable, like an email or SKU", always: "Always prefer it over ObjectId" }, "unique", "Natural keys avoid a second unique index, but changing them rewrites every reference."),
    reviewQuestion("r-money", "type-choice", "How should money be stored in MongoDB?", { float: "As a regular floating-point number", decimal: "As Decimal128 or integer cents", string: "As a formatted string" }, "decimal", "Floats can't represent every cent exactly; Decimal128 or cents keep it exact."),
    reviewQuestion("r-ts", "objectid-shape", "Can ObjectId.getTimestamp() be trusted as createdAt?", { yes: "Yes, it is server time", no: "No — it is the generator's local clock; use an explicit Date field" }, "no", "Clock skew between machines makes it unreliable for business ordering."),
  ],

  summary: [
    "BSON is typed binary JSON: Date, ObjectId, Int64, Decimal128, BinData",
    "ObjectId = 4-byte timestamp + 5 random bytes + 3-byte counter",
    "ObjectIds sort roughly by creation time without coordination",
    "Use natural keys as _id only when truly unique and stable",
    "BSON types decide sorting, range queries and indexes — dates and money are not strings or floats",
    "ObjectId.getTimestamp() is the generator's clock, not a trusted createdAt",
  ],

  sources: [
    { label: "MongoDB — BSON types", url: "https://www.mongodb.com/docs/manual/reference/bson-types/" },
    { label: "MongoDB — ObjectId", url: "https://www.mongodb.com/docs/manual/reference/bson-types/#objectid" },
    { label: "MongoDB — Documents and _id", url: "https://www.mongodb.com/docs/manual/core/document/" },
  ],
};
