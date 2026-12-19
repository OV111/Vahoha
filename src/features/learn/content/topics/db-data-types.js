// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model typed columns in JS;
// SQL is shown as plain code.
export default {
  topicId: "db-data-types",
  title: "Data types and schema contracts",
  mystery: "Dates stored as text sorted fine all January — then February's rows came back in the wrong order. The column had accepted every value. Why?",
  minutes: 30,
  lang: "js",
  requires: ["db-schema-design"],

  shortAnswer:
    "A column's type is a contract: the database checks every value on write, and operators, indexes and clients can trust the shape. Store dates as date or timestamptz, money as numeric with a fixed scale, and ids as the type you compare them with. A text column accepts anything, so it hides bad data, and casting the column inside a WHERE clause stops its index from being used.",

  ideas: [
    { id: "contract", text: "A column's type is a contract: the database checks every value on write, for every writer, not just your app" },
    { id: "casts", text: "Casting the column in a WHERE clause converts every row, so the index on that column is skipped" },
    { id: "money", text: "Money needs exact decimals: floating point cannot represent every cent" },
    { id: "time", text: "timestamptz records an instant; timestamp records a wall-clock reading with no zone attached" },
    { id: "limits", text: "Length, precision and number width are part of the contract; choose them from the data, not by habit" },
  ],

  misconceptions: [
    {
      id: "text-flexible",
      belief: "A text column is more flexible, so it is the safe choice",
      correction: "Text accepts 'next tuesday' and '2026-02-30' with no complaint. The error moves from write time to report time, where it is harder to find.",
    },
    {
      id: "double-money",
      belief: "Double precision is fine for money because it is a numeric type",
      correction: "Binary floating point cannot store 0.10 exactly. Add enough values and the total drifts by cents, which is a real difference when you pay it out.",
    },
    {
      id: "same-timestamp",
      belief: "timestamp and timestamptz are the same thing with a different label",
      correction: "timestamptz stores an instant and converts it for each session's zone. timestamp stores the numbers on the clock, so two equal strings can mean different moments.",
    },
  ],

  sections: [
    {
      id: "contract",
      title: "The type is a promise",
      simpler:
        "A form with a date field only accepts a date. A blank piece of paper accepts a phone number, a drawing or a mistake. Both store something; only one lets you sort by it later.",
      blocks: [
        {
          id: "contract-1",
          type: "text",
          body: `When you declare \`price numeric(12,2) NOT NULL\`, the database promises three things: the value is a number, it has at most two decimals, and it always exists. Every writer is checked: your API, an admin script, a bulk import, a colleague with \`psql\`.

A \`text\` column promises only that it holds characters. \`'2026-02-30'\` is accepted. So is \`'$19.99'\` and \`''\`. Your app may validate, but every other path around the app does not.

PostgreSQL is strict about length: \`varchar(20)\` raises an error for the 21st character. MySQL in strict mode (the default since 5.7) also errors, while older or non-strict servers truncate with a warning. \`char(n)\` pads with spaces, which surprises comparisons.

The same rule works for ids. If a column is \`uuid\` or \`bigint\`, a bad id fails at the boundary. If it is \`text\`, a typo travels all the way to an empty result.`,
        },
        {
          id: "contract-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A typed column rejects bad values on write; text accepts them",
          source: `const priceColumn = {
  type: "numeric(12,2)",
  accepts: (value) => typeof value === "number" && Number.isFinite(value) && (String(value).split(".")[1] ?? "").length <= 2,
};

for (const value of [19.99, 19.999, "19.99", -5]) {
  console.log(value, priceColumn.accepts(value) ? "stored" : "rejected");
}`,
          output: ["19.99 stored", "19.999 rejected", "19.99 rejected", "-5 stored"],
        },
        {
          id: "contract-case",
          type: "realCase",
          title: "The cheapest products were the expensive ones",
          situation: "A shop stored prices in a varchar column because the API sent them as strings. The product page sorted by price and showed a range slider.",
          problem: "The \"cheapest first\" list started with $129 items. The slider filtered out everything below $30, and one product with \"19,00\" instead of \"19.00\" made the page return 500.",
          cause: "Text sorts character by character, so \"129.00\" comes before \"19.00\". Comparing the column to a number also forced a cast on every row, so the price index was never used.",
          fix: "The column became numeric(12,2), prices are parsed once when the request is validated, and a CHECK keeps them non-negative. Sorting and range filters now use the index.",
        },
        {
          id: "q-contract",
          type: "question",
          ideaId: "contract",
          kind: "choice",
          prompt: "The API sends `price` as a string. Where should it become a number?",
          options: [
            { id: "edge", text: "Once, when the request is validated, and store it in a numeric column" },
            { id: "text", text: "Keep it as text and cast it in every query", misconceptionId: "text-flexible" },
            { id: "both", text: "Store a text and a number column, and keep them in sync" },
          ],
          answerId: "edge",
          why: "Convert at the boundary, then let the column guarantee the shape. Casting in queries repeats the work and skips the index.",
          difficulty: 2,
        },
        {
          id: "q-reject",
          type: "question",
          ideaId: "contract",
          kind: "choice",
          prompt: "Which bad value can the database itself reject, with no help from the app?",
          options: [
            { id: "numeric", text: "'free' written to a numeric(12,2) column" },
            { id: "missing", text: "A missing email in a nullable text column" },
            { id: "long", text: "A 4,000-character note in a text column" },
          ],
          answerId: "numeric",
          why: "The type check happens in the database. A nullable column allows null, and text has no useful upper limit.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "casts",
      title: "Casts quietly remove the index",
      simpler:
        "A librarian can find a book by its exact title. Ask for \"the book whose title starts with the third word of this sentence\" and they must read every spine first.",
      blocks: [
        {
          id: "casts-1",
          type: "text",
          body: `An index is built on the column's **stored values**. If your query changes the value before comparing, the index no longer matches.

These look reasonable and all force work per row:

\`\`\`sql
WHERE created_at::date = '2026-03-01'
WHERE to_char(created_at, 'YYYY-MM-DD') = '2026-03-01'
WHERE lower(email) = 'ada@example.com'
WHERE price::text LIKE '19%'
\`\`\`

PostgreSQL keeps a separate index for an expression only if you create one: \`CREATE INDEX ON orders ((created_at::date))\`. Otherwise the plan is a sequential scan.

The same trap appears when text meets a number. \`WHERE order_id = 1041\` is fine if \`order_id\` is numeric, because the literal becomes a number. If \`order_id\` is text, the column is converted instead, and the index is skipped.

For dates, prefer a half-open range that keeps the column bare:

\`\`\`sql
WHERE created_at >= '2026-03-01' AND created_at < '2026-03-02'
\`\`\`

This uses the index and is correct across time zones.`,
        },
        {
          id: "casts-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A cast parses every row; a bare comparison can stop early",
          source: `const rows = [
  { id: 1, price: "99.00" },
  { id: 2, price: "250.00" },
  { id: 3, price: "12.50" },
  { id: 4, price: "300.00" },
];

let parsed = 0;
const expensive = rows.filter((row) => {
  parsed++;
  return Number(row.price) > 100;
});
console.log("rows parsed:", parsed);
console.log("found:", expensive.map((row) => row.id).join(", "));
console.log("text sort:", rows.map((row) => row.price).sort().join(" "));`,
          output: ["rows parsed: 4", "found: 2, 4", "text sort: 12.50 250.00 300.00 99.00"],
        },
        {
          id: "casts-compare",
          type: "compare",
          wrong: `-- the function runs for every row, so the index on created_at is unused
SELECT *
FROM orders
WHERE to_char(created_at, 'YYYY-MM') = '2026-03';`,
          right: `-- the column stays bare, so the index can seek to the start of March
SELECT *
FROM orders
WHERE created_at >= '2026-03-01'
  AND created_at < '2026-04-01';`,
          why: "Both return the same rows. The second lets the database jump to the first matching entry and stop at the end of the range.",
        },
        {
          id: "q-cast",
          type: "question",
          ideaId: "casts",
          kind: "choice",
          prompt: "There is a B-tree index on `orders.created_at timestamptz`. Which WHERE can use it?",
          options: [
            { id: "range", text: "WHERE created_at >= '2026-03-01' AND created_at < '2026-03-02'" },
            { id: "cast", text: "WHERE created_at::date = '2026-03-01'" },
            { id: "format", text: "WHERE to_char(created_at, 'YYYY-MM-DD') = '2026-03-01'" },
          ],
          answerId: "range",
          why: "The index holds the original timestamp values. Only the bare range compares those values directly.",
          difficulty: 2,
        },
        {
          id: "q-ai-cast",
          type: "question",
          ideaId: "casts",
          kind: "find-bug",
          prompt: "AI wrote this query to find one day's orders. It returns the right rows, but takes 4 seconds on 5 million rows. What is wrong?",
          code: `SELECT *
FROM orders
WHERE CAST(created_at AS date) = '2026-03-01';`,
          options: [
            { id: "cast", text: "The cast runs for every row, so the index on created_at cannot be used" },
            { id: "many", text: "It matches too many rows" },
            { id: "lock", text: "It locks the orders table while it scans" },
          ],
          answerId: "cast",
          why: "Rewrite it as created_at >= '2026-03-01' AND created_at < '2026-03-02'. Same rows, and the index works.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "money",
      title: "Money is not a float",
      simpler:
        "Cutting a cake into thirds gives 0.333... of a cake. Add them back and you are missing a crumb. Cents work the same way in binary.",
      blocks: [
        {
          id: "money-1",
          type: "text",
          body: `Binary floating point stores values as fractions of powers of two. \`0.1\` has no exact binary form, so it is stored as the nearest value. Each operation can drift by a tiny amount.

For a measurement, that is fine. For money, it is not: 200,000 line items each off by a fraction of a cent becomes dollars, and an amount that should equal another fails \`=\`.

Use an **exact** type:

- PostgreSQL: \`numeric(12,2)\` for currency amounts. \`numeric\` without a scale is slower and allows more decimals than you want.
- MySQL: \`DECIMAL(12,2)\`.
- Or store integer **cents** in a \`bigint\` and format at the edge, which also avoids decimal rounding in the app.

Reserve \`double precision\` for measurements like latitude or elapsed time, where approximate is acceptable.

One more trap: \`numeric\` comparisons are exact, but the client must not convert to a JavaScript number on the way out. Send the string, or parse it with a decimal library.`,
        },
        {
          id: "money-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Ten dimes as floats, and the same ten dimes as cents",
          source: `let total = 0;
for (let i = 0; i < 10; i++) total += 0.1;
console.log("floats:", total);
console.log("exact?", total === 1);

let cents = 0;
for (let i = 0; i < 10; i++) cents += 10;
console.log("cents:", cents, "=", (cents / 100).toFixed(2));`,
          output: ["floats: 0.9999999999999999", "exact? false", "cents: 100 = 1.00"],
        },
        {
          id: "q-float",
          type: "question",
          ideaId: "money",
          kind: "choice",
          prompt: "Why can `0.1 + 0.2 !== 0.3` cost a customer a cent?",
          options: [
            { id: "binary", text: "Floats store binary fractions, so decimal cents are approximated" },
            { id: "js", text: "It is a JavaScript bug; the database is exact", misconceptionId: "double-money" },
            { id: "tiny", text: "The difference is too small to matter in a total" },
          ],
          answerId: "binary",
          why: "The error is tiny per value and grows with the number of operations. Exact decimal or integer types avoid it entirely.",
          difficulty: 2,
        },
        {
          id: "q-money-type",
          type: "question",
          ideaId: "money",
          kind: "choice",
          prompt: "A shop stores prices as `double precision` and rounds after every read. What should it use instead?",
          options: [
            { id: "numeric", text: "numeric(12,2) in PostgreSQL, or integer cents" },
            { id: "float8", text: "float8, which stores more digits" },
            { id: "text", text: "A text column, so the exact digits are kept" },
          ],
          answerId: "numeric",
          why: "More binary digits still cannot represent every decimal exactly. Exact types can.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "time",
      title: "Two clocks, one column",
      simpler:
        "\"Meet at 9\" means nothing without a city. A timestamp without a zone is that sentence; a timestamp with a zone names the city too.",
      blocks: [
        {
          id: "time-1",
          type: "text",
          body: `PostgreSQL has two timestamp types, and the names are easy to read backwards.

- \`timestamp with time zone\` (short name \`timestamptz\`) stores an **instant**. It is kept in UTC and shown in the session's time zone. \`now()\` returns this.
- \`timestamp without time zone\` (\`timestamp\`) stores the numbers **on the clock** and nothing else. It does not know whether 9:00 is in Tokyo or London.

For anything that happened, or will happen, use \`timestamptz\`. For a recurring local time, like a shop that opens at 09:00 in its own city, a plain time plus a zone name is the honest model.

MySQL's names are also easy to mix up: \`TIMESTAMP\` converts to UTC, while \`DATETIME\` does not. MongoDB stores dates as UTC milliseconds, so the conversion happens in the driver or the app.

Changing the server or session time zone does not rewrite stored \`timestamptz\` values; it changes how they are displayed. A \`timestamp\` value is taken literally, so the same row can map to a different instant after a session change.`,
        },
        {
          id: "time-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "One instant, shown in two cities",
          source: `const instant = Date.parse("2026-03-29T02:30:00Z");
const offsets = { "New York": -4, Tokyo: 9 };

for (const [city, hours] of Object.entries(offsets)) {
  const local = new Date(instant + hours * 3600_000);
  console.log(city, local.toISOString().slice(11, 16));
}
console.log("stored instant:", new Date(instant).toISOString());`,
          output: ["New York 22:30", "Tokyo 11:30", "stored instant: 2026-03-29T02:30:00.000Z"],
        },
        {
          id: "q-tz",
          type: "question",
          ideaId: "time",
          kind: "choice",
          prompt: "A booking time is stored in a `timestamp` column. The server's time zone later changes. What happens to the existing rows?",
          options: [
            { id: "ambiguous", text: "They still read the same clock numbers, but those numbers now mean a different instant" },
            { id: "utc", text: "Nothing: timestamp is always stored in UTC", misconceptionId: "same-timestamp" },
            { id: "shift-both", text: "They shift by the same offset, so reminders stay correct" },
          ],
          answerId: "ambiguous",
          why: "Without a zone, the value is just a reading. The instant it maps to depends on the zone used to interpret it.",
          difficulty: 3,
        },
        {
          id: "q-tz-type",
          type: "question",
          ideaId: "time",
          kind: "choice",
          prompt: "Which column records the moment a payment happened?",
          options: [
            { id: "timestamptz", text: "timestamptz, which stores the instant" },
            { id: "timestamp", text: "timestamp, because it saves space" },
            { id: "date", text: "date, which is enough for a report" },
          ],
          answerId: "timestamptz",
          why: "A payment is an instant. A date loses the time; a plain timestamp loses which time zone the reading belongs to.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Date and time columns for values you compare, sort or filter by",
      "numeric(12,2) or integer cents for money, never double precision",
      "timestamptz for events, and a separate local time plus zone for schedules",
      "varchar only when a real maximum length is part of the rule",
    ],
    avoid: [
      "Storing dates, numbers or booleans as text",
      "Casting or wrapping an indexed column in a WHERE clause",
      "Choosing types by habit instead of by the values the column holds",
    ],
  },

  explain: {
    prompt: "A report returns rows in the wrong order and a price total is off by two cents. Both columns are text or float. Explain what the types did, and what you would change.",
    modelAnswer:
      "A column's type is a contract the database enforces on every write. If a date is stored as text, it sorts character by character, so '2026-10-01' can come before '2026-02-01', and a cast in WHERE runs per row so the index is unused. I would store it as date or timestamptz and query with a half-open range on the bare column. Money in double precision drifts because binary floats cannot represent every decimal exactly; each operation adds a tiny error. I would use numeric(12,2) in PostgreSQL, DECIMAL in MySQL, or integer cents, and parse once at the edge. Then the database can check the shape, the indexes can be used, and the totals are exact.",
  },

  reviewQuestions: [
    {
      id: "r-knows",
      ideaId: "contract",
      kind: "choice",
      prompt: "What does a column type guarantee that app validation alone does not?",
      options: [
        { id: "every-writer", text: "Every writer is checked, including scripts and admin tools" },
        { id: "faster", text: "Queries become faster automatically" },
        { id: "nothing", text: "Nothing, if the app validates every request" },
      ],
      answerId: "every-writer",
      why: "The app is one path to the data. The database sees all of them.",
      difficulty: 2,
    },
    {
      id: "r-index",
      ideaId: "casts",
      kind: "choice",
      prompt: "Why can't `WHERE lower(email) = 'ada@example.com'` use a plain index on email?",
      options: [
        { id: "expr", text: "The index holds email values, not their lowercase versions" },
        { id: "lower", text: "lower() is not allowed in PostgreSQL" },
        { id: "null", text: "Email contains nulls" },
      ],
      answerId: "expr",
      why: "The comparison is on a computed value. An index on lower(email), or a case-insensitive type, would match it.",
      difficulty: 2,
    },
    {
      id: "r-money",
      ideaId: "money",
      kind: "choice",
      prompt: "Which column type is right for an account balance?",
      options: [
        { id: "numeric", text: "numeric(12,2) or bigint cents" },
        { id: "double", text: "double precision", misconceptionId: "double-money" },
        { id: "real", text: "real, which uses less space" },
      ],
      answerId: "numeric",
      why: "A balance is exact money. Binary floating point cannot represent every cent.",
      difficulty: 1,
    },
    {
      id: "r-tz",
      ideaId: "time",
      kind: "choice",
      prompt: "What is the difference between `timestamptz` and `timestamp`?",
      options: [
        { id: "instant", text: "timestamptz stores an instant; timestamp stores a clock reading with no zone" },
        { id: "format", text: "Only the display format" },
        { id: "precision", text: "timestamp is more precise", misconceptionId: "same-timestamp" },
      ],
      answerId: "instant",
      why: "An instant is unambiguous. A clock reading needs a zone before it means a moment.",
      difficulty: 2,
    },
  ],

  summary: [
    "A column type is a contract checked on every write, not just by your app",
    "Text accepts anything; dates, numbers and ids should use their real types",
    "Casting or wrapping an indexed column in WHERE makes the index unusable",
    "Money uses numeric or integer cents, never binary floating point",
    "timestamptz stores an instant; timestamp stores a clock reading with no zone",
  ],

  sources: [
    { label: "PostgreSQL: Data Types", url: "https://www.postgresql.org/docs/current/datatype.html" },
    { label: "PostgreSQL: Date/Time Types", url: "https://www.postgresql.org/docs/current/datatype-datetime.html" },
    { label: "MySQL: Data Types", url: "https://dev.mysql.com/doc/refman/8.0/en/data-types.html" },
    { label: "MongoDB: BSON Types", url: "https://www.mongodb.com/docs/manual/reference/bson-types/" },
  ],
};
