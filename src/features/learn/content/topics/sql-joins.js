// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. SQL can't run in the lesson console, so SQL is
// shown as plain code and the runnable examples model the same idea in JS.
export default {
  topicId: "sql-joins",
  title: "JOINs",
  mystery: "The report said revenue was $90,000; the bank said $30,000. The query had one JOIN. What happened?",
  minutes: 35,
  lang: "js",
  requires: ["db-schema-design"],

  shortAnswer:
    "A JOIN pairs rows from two tables wherever a condition matches, usually a foreign key with a primary key. INNER JOIN keeps only rows with a match; LEFT JOIN keeps every row on the left and fills in NULL. Joining one-to-many repeats the \"one\" row for every match, so sums over it multiply. GROUP BY folds the rows back into one per group.",

  ideas: [
    { id: "combine", text: "A JOIN pairs rows from two tables where a condition matches, usually a foreign key with a primary key" },
    { id: "inner-left", text: "INNER JOIN keeps only rows with a match; LEFT JOIN keeps every left row and fills NULL where nothing matches" },
    { id: "multiply", text: "Joining one-to-many repeats the \"one\" row for each match, so sums over its columns multiply" },
    { id: "where-vs-on", text: "A condition on the right table in WHERE turns a LEFT JOIN into an INNER JOIN; put it in ON" },
    { id: "aggregate", text: "GROUP BY folds joined rows into one per group, and COUNT(column) counts only real matches" },
  ],

  misconceptions: [
    {
      id: "join-keeps-rows",
      belief: "A JOIN returns as many rows as the first table",
      correction: "It returns one row per matching pair. A user with three orders appears three times; a user with none disappears from an INNER JOIN.",
    },
    {
      id: "left-where",
      belief: "Filtering the right table in WHERE keeps the LEFT JOIN's unmatched rows",
      correction: "Unmatched rows have NULL in the right table's columns, and NULL fails the WHERE condition, so they are dropped. Put the condition in ON.",
    },
    {
      id: "count-star",
      belief: "COUNT(*) after a LEFT JOIN counts the matches",
      correction: "COUNT(*) counts rows, and an unmatched left row is still one row. COUNT(o.id) skips NULLs and counts real matches.",
    },
  ],

  sections: [
    {
      id: "combine",
      title: "Pairing rows",
      simpler:
        "You have a list of people and a list of parcels with names on them. A join lays each parcel next to its person. A person with three parcels shows up three times.",
      blocks: [
        {
          id: "combine-1",
          type: "text",
          body: `Data is split across tables, so you need a way to read it together. A **JOIN** goes through the rows of two tables and pairs those where the **ON** condition is true:

\`\`\`sql
SELECT u.name, o.id AS order_id
FROM users u
JOIN orders o ON o.user_id = u.id;
\`\`\`

The result has **one row per matching pair**, not one per user. Ada with two orders appears twice. Most joins match a foreign key (\`o.user_id\`) with the primary key it points to (\`u.id\`).

The database doesn't really compare every pair. It picks a strategy, such as using an index on \`orders.user_id\` to find each user's orders, or building a hash table. That's why foreign key columns that you join on usually need an index.`,
        },
        { id: "combine-pic", type: "picture", diagram: "join-rows", alt: "Ada matches two orders and appears twice; Bo matches one; Cy matches none and appears only in a LEFT JOIN, with NULL" },
        {
          id: "combine-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "INNER and LEFT JOIN, modelled with arrays",
          source: `const users = [{ id: 1, name: "Ada" }, { id: 2, name: "Bo" }, { id: 3, name: "Cy" }];
const orders = [{ id: 10, userId: 1 }, { id: 11, userId: 1 }, { id: 12, userId: 2 }];

const inner = users.flatMap((u) =>
  orders.filter((o) => o.userId === u.id).map((o) => u.name + "-" + o.id));
console.log(inner.join(" "));

const left = users.flatMap((u) => {
  const matches = orders.filter((o) => o.userId === u.id);
  return matches.length ? matches.map((o) => u.name + "-" + o.id) : [u.name + "-null"];
});
console.log(left.join(" "));`,
          output: ["Ada-10 Ada-11 Bo-12", "Ada-10 Ada-11 Bo-12 Cy-null"],
        },
        {
          id: "q-rows",
          type: "question",
          ideaId: "combine",
          kind: "predict",
          prompt: "There are 3 users. Ada has 2 orders, Bo has 1, Cy has none. How many rows does `users JOIN orders ON o.user_id = u.id` return?",
          options: [
            { id: "3", text: "3, one per user", misconceptionId: "join-keeps-rows" },
            { id: "matches", text: "3, one per matching pair: Ada twice and Bo once" },
            { id: "9", text: "9, every user with every order" },
          ],
          answerId: "matches",
          why: "A join returns one row per pair that matches. Ada's two orders give two rows, Bo gives one, and Cy has no match.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "inner-left",
      title: "INNER or LEFT",
      simpler:
        "INNER asks \"who has a parcel?\". LEFT asks \"show me everyone, and their parcel if they have one\". People without parcels only appear in the second list.",
      blocks: [
        {
          id: "inner-left-1",
          type: "text",
          body: `**INNER JOIN** (or just \`JOIN\`) keeps only pairs that match. Users without orders vanish.

**LEFT JOIN** keeps **every row of the left table**. Where nothing matches, the right table's columns are \`NULL\`.

\`\`\`sql
-- Every user, with their orders if they have any
SELECT u.name, o.id AS order_id
FROM users u
LEFT JOIN orders o ON o.user_id = u.id;
\`\`\`

Ask: "should a row with no match still show up?" A list of all customers with their last order needs LEFT. A list of orders with their customer's name needs INNER, because every order has a customer.

A classic use of LEFT JOIN: find things **without** a match. \`... LEFT JOIN orders o ON o.user_id = u.id WHERE o.id IS NULL\` lists users who never ordered.`,
        },
        {
          id: "q-left",
          type: "question",
          ideaId: "inner-left",
          kind: "choice",
          prompt: "A page lists every customer and their number of orders, including customers with zero. Which join?",
          options: [
            { id: "left", text: "users LEFT JOIN orders" },
            { id: "inner", text: "users INNER JOIN orders" },
            { id: "none", text: "No join: query each customer's orders separately" },
          ],
          answerId: "left",
          why: "Customers without orders must still appear. INNER JOIN would drop them.",
          difficulty: 1,
        },
        {
          id: "q-inner",
          type: "question",
          ideaId: "inner-left",
          kind: "predict",
          prompt: "`posts INNER JOIN users ON users.id = posts.author_id`. Some posts were written by users who have since been deleted (author_id points nowhere). What happens to those posts?",
          options: [
            { id: "gone", text: "They are missing from the result" },
            { id: "null", text: "They appear with NULL for the author" },
            { id: "error", text: "The query fails" },
          ],
          answerId: "gone",
          why: "INNER JOIN keeps only pairs that match. A LEFT JOIN from posts would keep them with NULLs, and a foreign key would have stopped the orphans in the first place.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "multiply",
      title: "Joins multiply rows",
      simpler:
        "If an order with three items is written on three lines, and you add up the order total on every line, you count it three times.",
      blocks: [
        {
          id: "multiply-1",
          type: "text",
          body: `This is the answer to the mystery. The query was:

\`\`\`sql
SELECT SUM(o.total)
FROM orders o
JOIN order_items i ON i.order_id = o.id;
\`\`\`

Each order has several items, so each order appears **once per item**, and its \`total\` is added once per item. An order with three items is counted three times.

The rule: when you join to the **many** side, columns of the **one** side repeat. Never sum them after that join.

Fixes:
- Sum the table itself: \`SELECT SUM(total) FROM orders\`.
- Sum at the right level: \`SUM(i.price * i.quantity)\` over the items.
- Aggregate the many side first in a subquery, then join one row per order.`,
        },
        {
          id: "multiply-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: `const orders = [{ id: 1, total: 100 }];
const items = [
  { orderId: 1, product: "pen" },
  { orderId: 1, product: "ink" },
  { orderId: 1, product: "pad" },
];

const joined = orders.flatMap((o) =>
  items.filter((i) => i.orderId === o.id).map((i) => ({ ...o, product: i.product })));
console.log(joined.length);
console.log(joined.reduce((sum, row) => sum + row.total, 0));
console.log(orders.reduce((sum, o) => sum + o.total, 0));`,
          output: ["3", "300", "100"],
        },
        {
          id: "multiply-case",
          type: "realCase",
          title: "Revenue tripled overnight",
          situation: "A revenue report summed orders.total. Someone added JOIN order_items to filter for orders containing a certain product category.",
          problem: "The report showed three times the real revenue. Management celebrated for a day, until the bank statement arrived.",
          cause: "Orders had about three items on average. The join repeated each order once per item, and SUM counted its total each time.",
          fix: "The filter became WHERE EXISTS (SELECT 1 FROM order_items i WHERE i.order_id = o.id AND ...), which checks for a match without repeating the order. Reports are now checked against a known total.",
        },
        {
          id: "q-sum",
          type: "question",
          ideaId: "multiply",
          kind: "find-bug",
          prompt: "Each order has 4 items on average. What's wrong with this query?",
          code: `SELECT SUM(o.total) AS revenue
FROM orders o
JOIN order_items i ON i.order_id = o.id;`,
          options: [
            { id: "x4", text: "Each order's total is counted once per item, so revenue comes out about 4 times too high" },
            { id: "missing", text: "Orders with no items are counted twice" },
            { id: "fine", text: "Nothing: SUM counts each order once", misconceptionId: "join-keeps-rows" },
          ],
          answerId: "x4",
          why: "Joining to the many side repeats the order row per item. Sum orders on their own, or sum the items.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "filters",
      title: "ON or WHERE",
      simpler:
        "\"Show everyone, and their parcels from today\" is different from \"show everyone who got a parcel today\". Where you put \"today\" decides which one you get.",
      blocks: [
        {
          id: "filters-1",
          type: "text",
          body: `With an INNER JOIN it makes no difference whether a condition is in ON or in WHERE. With a LEFT JOIN it matters a lot.

\`WHERE\` runs **after** the join. For a user without a matching order, the order columns are \`NULL\`, and \`NULL = 'paid'\` is not true, so the row is thrown away. Your LEFT JOIN quietly became an INNER JOIN.

\`ON\` decides **what counts as a match**. Users without a paid order still appear, with \`NULL\`.`,
        },
        {
          id: "filters-compare",
          type: "compare",
          wrong: `-- Meant: every user, with their paid orders.
-- Gets: only users who have a paid order.
SELECT u.name, o.id
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
WHERE o.status = 'paid';`,
          right: `-- Every user; paid orders where they exist, NULL otherwise.
SELECT u.name, o.id
FROM users u
LEFT JOIN orders o ON o.user_id = u.id AND o.status = 'paid';`,
          why: "In WHERE, the condition throws away the rows where o is NULL. In ON, it only decides which orders match.",
        },
        {
          id: "filters-case",
          type: "realCase",
          title: "New customers vanished from the follow-up list",
          situation: "Sales wanted every customer with their orders from this month, to call those who hadn't ordered yet. The query used LEFT JOIN orders and WHERE o.created_at >= '2026-12-01'.",
          problem: "The list had only customers who had ordered this month: exactly the people sales did not need to call.",
          cause: "For customers without an order this month, o.created_at was NULL, and the WHERE condition removed them. The LEFT JOIN behaved like an INNER JOIN.",
          fix: "The date condition moved into ON. Customers without an order this month now appear with NULL, and the WHERE became o.id IS NULL to list exactly them.",
        },
        {
          id: "q-where",
          type: "question",
          ideaId: "where-vs-on",
          kind: "predict",
          prompt: "Users: Ada (one paid order), Bo (one refunded order), Cy (no orders). Which names does the \"wrong\" query above return?",
          options: [
            { id: "ada", text: "Only Ada" },
            { id: "all", text: "Ada, Bo and Cy", misconceptionId: "left-where" },
            { id: "ada-cy", text: "Ada and Cy" },
          ],
          answerId: "ada",
          why: "WHERE o.status = 'paid' is false for Bo's refunded order and for Cy's NULL, so only Ada is left.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "grouping",
      title: "GROUP BY: back to one row each",
      simpler:
        "After you laid each parcel next to its person, you count the pile in front of each person. One line per person again, with a number.",
      blocks: [
        {
          id: "grouping-1",
          type: "text",
          body: `**GROUP BY** folds the joined rows into **one row per group**, and aggregate functions work per group:

\`\`\`sql
SELECT u.id, u.name, COUNT(o.id) AS orders, COALESCE(SUM(o.total), 0) AS spent
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
GROUP BY u.id, u.name;
\`\`\`

Note \`COUNT(o.id)\`, not \`COUNT(*)\`. A user without orders still has **one** row after the LEFT JOIN, so \`COUNT(*)\` says 1. \`COUNT(o.id)\` skips NULLs and correctly says 0.

To filter on an aggregate, use \`HAVING\`, which runs after grouping: \`HAVING COUNT(o.id) >= 5\` keeps customers with at least five orders.`,
        },
        {
          id: "grouping-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The rows after users LEFT JOIN orders, then counted two ways",
          source: `const rows = [
  { name: "Ada", orderId: 10 },
  { name: "Ada", orderId: 11 },
  { name: "Bo", orderId: 12 },
  { name: "Cy", orderId: null },
];
const countStar = {};
const countId = {};
for (const r of rows) {
  countStar[r.name] = (countStar[r.name] ?? 0) + 1;
  countId[r.name] = (countId[r.name] ?? 0) + (r.orderId === null ? 0 : 1);
}
console.log("COUNT(*)", countStar.Cy);
console.log("COUNT(o.id)", countId.Cy, countId.Ada);`,
          output: ["COUNT(*) 1", "COUNT(o.id) 0 2"],
        },
        {
          id: "q-count",
          type: "question",
          ideaId: "aggregate",
          kind: "choice",
          prompt: "After `users LEFT JOIN orders ... GROUP BY u.id`, a user with no orders shows 1 order. What's the fix?",
          options: [
            { id: "col", text: "Count a column of the right table: COUNT(o.id)" },
            { id: "inner", text: "Use INNER JOIN, so users without orders disappear" },
            { id: "minus", text: "Subtract 1 from every count", misconceptionId: "count-star" },
          ],
          answerId: "col",
          why: "COUNT(*) counts the one row that the LEFT JOIN keeps. COUNT(o.id) ignores NULLs, so it counts real orders.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "INNER JOIN when a row without a match shouldn't appear",
      "LEFT JOIN when every left row must appear, with conditions on the right table in ON",
      "EXISTS when you only need to know whether a match exists",
    ],
    avoid: [
      "Summing columns of the one side after joining the many side",
      "COUNT(*) to count matches after a LEFT JOIN",
      "Joining on columns that have no index, on big tables",
    ],
  },

  explain: {
    prompt: "A revenue query joins orders to order_items and sums orders.total, and the result is far too high. Explain how JOINs work and how to fix the query.",
    modelAnswer:
      "A JOIN pairs rows from both tables wherever the ON condition matches, here order_items.order_id = orders.id, and returns one row per matching pair. Because an order has many items, each order row is repeated once per item, so SUM(orders.total) counts each total several times. The fix is to sum orders on their own, sum at the item level, or use EXISTS for a filter. In general, INNER JOIN keeps only matches and LEFT JOIN keeps every left row with NULLs; a condition on the right table belongs in ON for a LEFT JOIN, or WHERE throws away the NULL rows. GROUP BY folds rows back to one per group, and COUNT(o.id) counts real matches where COUNT(*) would count the NULL row.",
  },

  reviewQuestions: [
    {
      id: "r-orphans",
      ideaId: "inner-left",
      kind: "choice",
      prompt: "How do you list users who have never ordered?",
      options: [
        { id: "left-null", text: "users LEFT JOIN orders ON ..., WHERE o.id IS NULL" },
        { id: "inner", text: "users INNER JOIN orders, WHERE o.id IS NULL" },
        { id: "count", text: "users JOIN orders, HAVING COUNT(*) = 0" },
      ],
      answerId: "left-null",
      why: "The LEFT JOIN keeps users without orders with NULLs, and the WHERE keeps exactly those.",
      difficulty: 2,
    },
    {
      id: "r-index",
      ideaId: "combine",
      kind: "choice",
      prompt: "orders has 10 million rows. Which index helps `users JOIN orders ON o.user_id = u.id` most?",
      options: [
        { id: "fk", text: "An index on orders.user_id" },
        { id: "total", text: "An index on orders.total" },
        { id: "none", text: "None: joins can't use indexes" },
      ],
      answerId: "fk",
      why: "The join looks up orders by user_id. An index on that column finds each user's orders without reading the whole table.",
      difficulty: 2,
    },
    {
      id: "r-having",
      ideaId: "aggregate",
      kind: "choice",
      prompt: "Where does \"only customers with at least 5 orders\" go?",
      options: [
        { id: "having", text: "HAVING COUNT(o.id) >= 5, after GROUP BY" },
        { id: "where", text: "WHERE COUNT(o.id) >= 5" },
        { id: "on", text: "In the ON condition" },
      ],
      answerId: "having",
      why: "WHERE runs before grouping, so counts don't exist yet. HAVING filters the groups.",
      difficulty: 2,
    },
  ],

  summary: [
    "A JOIN returns one row per matching pair, not one per left row",
    "INNER keeps matches only; LEFT keeps every left row with NULLs",
    "Joining the many side repeats the one side, so its sums multiply",
    "With LEFT JOIN, conditions on the right table go in ON",
    "GROUP BY folds rows back; COUNT(column) counts real matches",
  ],

  sources: [
    { label: "PostgreSQL: Joins between tables", url: "https://www.postgresql.org/docs/current/tutorial-join.html" },
    { label: "PostgreSQL: Table expressions (FROM, JOIN, GROUP BY)", url: "https://www.postgresql.org/docs/current/queries-table-expressions.html" },
    { label: "PostgreSQL: Aggregate functions", url: "https://www.postgresql.org/docs/current/functions-aggregate.html" },
  ],
};
