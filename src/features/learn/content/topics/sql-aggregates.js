// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model grouping in JS;
// SQL is shown as plain code.
export default {
  topicId: "sql-aggregates",
  title: "Aggregates, GROUP BY and CASE",
  mystery: "The leaderboard left out the best customer — the unpaid-rows filter removed their sales instead. What else did that filter touch?",
  minutes: 35,
  lang: "js",
  requires: ["sql-joins"],

  shortAnswer:
    "GROUP BY collapses rows into one per group, and every selected column must be a grouping key or an aggregate. WHERE filters rows before grouping; HAVING filters groups after the aggregates run. Joining to a child table first multiplies the parent rows, so sums and counts come out too high. Aggregates skip NULL, and CASE lets you total only some rows without a second query.",

  ideas: [
    { id: "collapse", text: "GROUP BY makes one row per group; every other selected column must be an aggregate or a grouping key" },
    { id: "where-having", text: "WHERE filters rows before grouping; HAVING filters groups after the aggregates run" },
    { id: "dupes", text: "Joining before aggregating multiplies parent rows, so SUM and COUNT count duplicates" },
    { id: "nulls", text: "Aggregates ignore NULL: count(column) skips it, count(*) counts rows, sum of no rows is NULL" },
    { id: "case", text: "CASE computes a value per row and works inside aggregates for conditional totals" },
  ],

  misconceptions: [
    {
      id: "count-star",
      belief: "COUNT(column) and COUNT(*) are the same",
      correction: "COUNT(*) counts rows. COUNT(column) counts only rows where that column is not NULL, so a nullable column gives a smaller number.",
    },
    {
      id: "sum-zero",
      belief: "SUM of no rows is 0",
      correction: "SUM of an empty set is NULL. Write COALESCE(SUM(amount), 0) when the report needs a number, or the chart shows a blank.",
    },
    {
      id: "row-in-having",
      belief: "A row filter works fine in HAVING",
      correction: "HAVING runs after grouping, so it cannot see individual rows. PostgreSQL rejects a bare column there, and adding it to GROUP BY splits each group into partial ones.",
    },
  ],

  sections: [
    {
      id: "groups",
      title: "Many rows become one",
      simpler:
        "Sort a pile of receipts into envelopes by customer, then write one total on each envelope. You keep the envelopes, not the individual receipts.",
      blocks: [
        {
          id: "groups-1",
          type: "text",
          body: `\`GROUP BY customer_id\` produces **one row per customer**, no matter how many orders each one has. The aggregates then work within each group:

\`\`\`sql
SELECT customer_id,
       COUNT(*)      AS orders,
       SUM(total)    AS revenue,
       AVG(total)    AS average
FROM orders
GROUP BY customer_id;
\`\`\`

The SELECT list has a hard rule: every expression is either a **grouping column** or an **aggregate**. \`customer_id\` is grouped, so it is allowed. \`status\` is neither, so PostgreSQL rejects the query. Otherwise which order's status would the single row show?

Aggregates differ in what they count:

| Expression | Counts |
| --- | --- |
| \`COUNT(*)\` | Every row |
| \`COUNT(column)\` | Rows where the column is not NULL |
| \`COUNT(DISTINCT column)\` | Distinct non-NULL values |
| \`SUM\`, \`AVG\`, \`MIN\`, \`MAX\` | Within the group, ignoring NULL |

That last row matters: the average of 1, 2 and NULL is 1.5, not 1. \`AVG(COALESCE(score, 0))\` is a different question, and you should ask it on purpose.`,
        },
        {
          id: "groups-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Grouping orders by customer",
          source: `const orders = [
  { customer: "Ada", total: 120 },
  { customer: "Bo", total: 80 },
  { customer: "Ada", total: 30 },
  { customer: "Cy", total: 50 },
];

const groups = new Map();
for (const order of orders) {
  const group = groups.get(order.customer) ?? { orders: 0, revenue: 0 };
  group.orders++;
  group.revenue += order.total;
  groups.set(order.customer, group);
}

for (const [customer, group] of groups) {
  console.log(customer, group.orders, group.revenue);
}`,
          output: ["Ada 2 150", "Bo 1 80", "Cy 1 50"],
        },
        {
          id: "q-collapse",
          type: "question",
          ideaId: "collapse",
          kind: "choice",
          prompt: "A query groups by `customer_id` and selects `customer_id, status, SUM(total)`. Why does PostgreSQL reject it?",
          options: [
            { id: "not-grouped", text: "status is neither grouped nor aggregated, so one row per customer has no single value" },
            { id: "sum", text: "SUM cannot be used with GROUP BY" },
            { id: "order", text: "The columns must be selected in the same order as GROUP BY" },
          ],
          answerId: "not-grouped",
          why: "Each output row represents many orders. A non-grouped column would have to pick one of them arbitrarily.",
          difficulty: 2,
        },
        {
          id: "q-count",
          type: "question",
          ideaId: "nulls",
          kind: "choice",
          prompt: "A table has 10 orders, and 3 have a NULL coupon code. What does `COUNT(coupon_code)` return?",
          options: [
            { id: "seven", text: "7" },
            { id: "ten", text: "10" },
            { id: "three", text: "3" },
          ],
          answerId: "seven",
          why: "COUNT(column) counts non-NULL values. COUNT(*) is the one that returns 10.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "where-having",
      title: "Filter rows, then filter groups",
      simpler:
        "Remove spoiled fruit before you weigh each basket. Afterwards, keep only the baskets over 5 kg. The order matters.",
      blocks: [
        {
          id: "where-having-1",
          type: "text",
          body: `\`WHERE\` runs **before** grouping. It removes rows, so they never enter any group.

\`HAVING\` runs **after** grouping. It removes whole groups, and it can use aggregates.

\`\`\`sql
SELECT customer_id, SUM(total) AS revenue
FROM orders
WHERE status = 'paid'          -- rows: only paid orders
GROUP BY customer_id
HAVING SUM(total) >= 100;      -- groups: only customers over 100
\`\`\`

Putting a row condition in \`HAVING\` is a common mistake:

\`\`\`sql
HAVING status = 'paid'   -- status is not grouped: PostgreSQL rejects it
\`\`\`

Older MySQL accepted it and filtered after grouping, which also meant unpaid rows were included in the SUM before being discarded. The totals were wrong even when the query ran.

PostgreSQL also has \`FILTER\`, which is often clearer than a CASE inside an aggregate:

\`\`\`sql
SELECT customer_id,
       COUNT(*) FILTER (WHERE status = 'paid') AS paid_orders
FROM orders
GROUP BY customer_id;
\`\`\``,
        },
        {
          id: "where-having-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "WHERE removes rows; HAVING keeps or drops whole groups",
          source: `const orders = [
  { customer: "Ada", total: 120, status: "paid" },
  { customer: "Ada", total: 30, status: "refunded" },
  { customer: "Bo", total: 80, status: "paid" },
  { customer: "Cy", total: 50, status: "paid" },
];

const paid = orders.filter((order) => order.status === "paid"); // WHERE
const totals = new Map();
for (const order of paid) {
  totals.set(order.customer, (totals.get(order.customer) ?? 0) + order.total);
}
const large = [...totals].filter(([, total]) => total >= 80);    // HAVING

console.log("paid rows:", paid.length);
console.log("groups of at least 80:", large.map(([customer, total]) => customer + "=" + total).join(", "));`,
          output: ["paid rows: 3", "groups of at least 80: Ada=120, Bo=80"],
        },
        {
          id: "where-having-compare",
          type: "compare",
          wrong: `SELECT customer_id, SUM(total) AS revenue
FROM orders
GROUP BY customer_id
HAVING status = 'paid';`,
          right: `SELECT customer_id, SUM(total) AS revenue
FROM orders
WHERE status = 'paid'
GROUP BY customer_id;`,
          why: "The paid filter is about rows, so it belongs in WHERE. It removes unpaid rows before they are summed, and it does not need status to be grouped.",
        },
        {
          id: "q-having",
          type: "question",
          ideaId: "where-having",
          kind: "choice",
          prompt: "You want groups whose total revenue is over 1,000. Where does that condition go?",
          options: [
            { id: "having", text: "HAVING SUM(total) > 1000, because it depends on the aggregate" },
            { id: "where", text: "WHERE SUM(total) > 1000", misconceptionId: "row-in-having" },
            { id: "select", text: "In the SELECT list only" },
          ],
          answerId: "having",
          why: "WHERE cannot see aggregates; they do not exist yet. HAVING runs after grouping and can compare them.",
          difficulty: 1,
        },
        {
          id: "q-where",
          type: "question",
          ideaId: "where-having",
          kind: "choice",
          prompt: "A report should count only `paid` orders per customer. What is the right shape?",
          options: [
            { id: "where", text: "WHERE status = 'paid' before GROUP BY" },
            { id: "having", text: "HAVING status = 'paid' after GROUP BY" },
            { id: "none", text: "Filter the results in the app" },
          ],
          answerId: "where",
          why: "The condition is about individual rows. Filter them before they join a group, and the aggregate sees only paid rows.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "duplicates",
      title: "Joins multiply before you sum",
      simpler:
        "You count a family once, then add one line for each child. The family total is now counted three times. The join did that, not the arithmetic.",
      blocks: [
        {
          id: "duplicates-1",
          type: "text",
          body: `A join to a child table produces **one row per child**. If you then sum a column from the parent, each parent value is repeated once per child.

\`\`\`sql
-- one order with three items makes three rows
SELECT SUM(o.total)
FROM orders o
JOIN order_items i ON i.order_id = o.id;
\`\`\`

The order total is counted three times. The query looks like a normal join, and the number looks plausible.

Two safe shapes:

1. **Aggregate the child first**, then join the small result:
\`\`\`sql
SELECT SUM(i.price * i.quantity) AS item_revenue
FROM order_items i;
\`\`\`
2. **Aggregate the parent before joining**, in a subquery or CTE.

\`COUNT(DISTINCT o.id)\` fixes counts, but it does not fix a \`SUM\` of parent amounts. Fix the grain instead: decide whether the result is per order, per item or per customer, and aggregate only at that level.

MySQL and PostgreSQL behave the same here. The row multiplication is what a join is; the mistake is summing the wrong grain.`,
        },
        {
          id: "duplicates-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The same order counted once per line item",
          source: `const orders = [
  { id: 1, total: 100 },
  { id: 2, total: 50 },
];
const items = [
  { orderId: 1, quantity: 2 },
  { orderId: 1, quantity: 1 },
  { orderId: 2, quantity: 1 },
];

let afterJoin = 0;
for (const order of orders) {
  for (const item of items.filter((x) => x.orderId === order.id)) {
    afterJoin += order.total;
  }
}
const atOrderLevel = orders.reduce((sum, order) => sum + order.total, 0);

console.log("summed after the join:", afterJoin);
console.log("summed at the order level:", atOrderLevel);`,
          output: ["summed after the join: 250", "summed at the order level: 150"],
        },
        {
          id: "duplicates-case",
          type: "realCase",
          title: "The top customer who disappeared",
          situation: "A dashboard listed the top ten customers by revenue. The developer filtered with HAVING status = 'paid' to exclude refunds.",
          problem: "In production the query failed. The quick fix was to add status to GROUP BY, and the list filled with the same customers several times, each with a fraction of their revenue.",
          cause: "status was a row-level condition in HAVING. Adding it to GROUP BY split each customer into one group per status, so every total was partial.",
          fix: "The filter moved to WHERE status = 'paid', before grouping. Each customer is one group again, and the totals match the billing report.",
        },
        {
          id: "q-ai-dupe",
          type: "question",
          ideaId: "dupes",
          kind: "find-bug",
          prompt: "AI wrote this revenue report. The total is several times too high. What is wrong?",
          code: `SELECT SUM(o.total) AS revenue
FROM orders o
JOIN order_items i ON i.order_id = o.id;`,
          options: [
            { id: "grain", text: "The join repeats each order once per item, so its total is summed several times" },
            { id: "sum", text: "SUM should be COUNT for revenue" },
            { id: "alias", text: "The tables need different aliases" },
          ],
          answerId: "grain",
          why: "Sum at the order grain: aggregate order_items separately, or sum orders before joining. COUNT(DISTINCT o.id) would not fix a SUM.",
          difficulty: 3,
        },
        {
          id: "q-grain",
          type: "question",
          ideaId: "dupes",
          kind: "choice",
          prompt: "A query joins orders to items and returns 40 rows for 10 orders. What grain is the result?",
          options: [
            { id: "item", text: "One row per item; sum item prices, or dedupe orders before summing them" },
            { id: "order", text: "One row per order" },
            { id: "customer", text: "One row per customer" },
          ],
          answerId: "item",
          why: "The child table sets the grain. A parent amount is repeated in each of those rows.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "nulls-case",
      title: "NULLs and conditional totals",
      simpler:
        "A blank on a form is not a zero. Averaging the filled answers gives a different number than treating every blank as zero.",
      blocks: [
        {
          id: "nulls-case-1",
          type: "text",
          body: `Aggregates **skip NULL**:

- \`COUNT(*)\` counts rows.
- \`COUNT(column)\` counts non-NULL values.
- \`SUM\`, \`AVG\`, \`MIN\`, \`MAX\` ignore NULL.
- \`SUM\` of zero rows returns **NULL**, not 0.

That is why a monthly report with no sales shows blank instead of zero. Use \`COALESCE(SUM(total), 0)\` when the number must exist.

**CASE** computes a value per row. Inside an aggregate, it becomes a conditional total:

\`\`\`sql
SELECT
  SUM(CASE WHEN status = 'paid' THEN total ELSE 0 END) AS paid_revenue,
  SUM(CASE WHEN status = 'refunded' THEN total ELSE 0 END) AS refunded
FROM orders;
\`\`\`

\`ELSE 0\` matters: without it, non-matching rows produce NULL, and the sum still works but the intent is less clear. PostgreSQL's \`FILTER (WHERE status = 'paid')\` is shorter for one condition.`,
        },
        {
          id: "nulls-case-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "What SQL's COUNT, SUM and CASE do with NULL",
          source: `const rows = [
  { customer: "Ada", amount: 100 },
  { customer: "Bo", amount: null },
  { customer: "Cy", amount: 50 },
];

const present = rows.map((row) => row.amount).filter((amount) => amount !== null);
const sum = (values) => (values.length === 0 ? null : values.reduce((total, value) => total + value, 0));
const label = (amount) => (amount === null ? "unknown" : amount >= 100 ? "large" : "small");

console.log("count(amount):", present.length);
console.log("count(*):", rows.length);
console.log("sum:", sum(present));
console.log("sum of no rows:", sum([]));
console.log(rows.map((row) => row.customer + ": " + label(row.amount)).join(", "));`,
          output: ["count(amount): 2", "count(*): 3", "sum: 150", "sum of no rows: null", "Ada: large, Bo: unknown, Cy: small"],
        },
        {
          id: "q-sum-empty",
          type: "question",
          ideaId: "nulls",
          kind: "choice",
          prompt: "A new customer has no orders. `SELECT SUM(total) FROM orders WHERE customer_id = 7` returns what?",
          options: [
            { id: "null", text: "NULL, so wrap it in COALESCE(..., 0) if the report needs zero" },
            { id: "zero", text: "0", misconceptionId: "sum-zero" },
            { id: "error", text: "An error" },
          ],
          answerId: "null",
          why: "The sum of an empty set is NULL. A report that must show 0 has to say so.",
          difficulty: 2,
        },
        {
          id: "q-case",
          type: "question",
          ideaId: "case",
          kind: "choice",
          prompt: "You need paid revenue and refunded revenue in one row. Which approach works?",
          options: [
            { id: "case", text: "SUM(CASE WHEN status = 'paid' THEN total ELSE 0 END) and the same for refunded" },
            { id: "where", text: "Two WHERE clauses in one query" },
            { id: "group", text: "GROUP BY status and read two rows" },
          ],
          answerId: "case",
          why: "CASE turns each row into a value for one bucket, and SUM totals each bucket. One query, one row.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "GROUP BY when the result is one row per category",
      "WHERE for row conditions and HAVING for conditions on aggregates",
      "COUNT(DISTINCT ...) when a join can repeat rows",
      "COALESCE(SUM(...), 0) for reports that must show a number",
    ],
    avoid: [
      "Filtering rows in HAVING",
      "Summing parent amounts after joining a child table",
      "Selecting a column that is neither grouped nor aggregated",
    ],
  },

  explain: {
    prompt: "A revenue report is five times too high, and another report is missing its best customer. Explain how GROUP BY, joins and filters can cause both.",
    modelAnswer:
      "GROUP BY collapses rows into one per group, so every selected column must be grouped or aggregated. If I join orders to order_items and then SUM the order total, each order is repeated once per item and the total is multiplied; the fix is to aggregate at the right grain, either summing item prices or aggregating orders before the join. The missing customer is a filtering problem: a row condition like status = 'paid' belongs in WHERE, which removes rows before grouping. In HAVING it either errors or, if status is added to GROUP BY, splits each customer into partial groups. So I'd use WHERE for rows and HAVING only for conditions on aggregates, and check the grain of every join before summing.",
  },

  reviewQuestions: [
    {
      id: "r-group",
      ideaId: "collapse",
      kind: "choice",
      prompt: "Which SELECT expression is valid in a query grouped by customer_id?",
      options: [
        { id: "sum", text: "SUM(total)" },
        { id: "status", text: "status" },
        { id: "both", text: "customer_id and status without aggregates" },
      ],
      answerId: "sum",
      why: "Aggregates reduce a group to one value. A non-grouped column would need to choose one row arbitrarily.",
      difficulty: 1,
    },
    {
      id: "r-having",
      ideaId: "where-having",
      kind: "choice",
      prompt: "Which condition belongs in HAVING?",
      options: [
        { id: "total", text: "SUM(total) > 1000" },
        { id: "status", text: "status = 'paid'" },
        { id: "date", text: "created_at >= '2026-01-01'" },
      ],
      answerId: "total",
      why: "Only conditions on aggregates need to wait for grouping. The other two are row filters.",
      difficulty: 1,
    },
    {
      id: "r-grain",
      ideaId: "dupes",
      kind: "choice",
      prompt: "Joining orders to order_items makes each order appear three times. What is the safest fix for a revenue total?",
      options: [
        { id: "grain", text: "Aggregate at the order grain, or sum item prices instead of order totals" },
        { id: "distinct", text: "Wrap the total in COUNT(DISTINCT order_id)" },
        { id: "limit", text: "Add DISTINCT to the SELECT" },
      ],
      answerId: "grain",
      why: "The duplication is row multiplication. Fix the grain; DISTINCT hides some symptoms and not a SUM.",
      difficulty: 3,
    },
    {
      id: "r-null",
      ideaId: "nulls",
      kind: "choice",
      prompt: "What is AVG(score) over the values 10, 20 and NULL?",
      options: [
        { id: "fifteen", text: "15: NULL is ignored" },
        { id: "ten", text: "10: NULL counts as zero" },
        { id: "null", text: "NULL, because one value is NULL" },
      ],
      answerId: "fifteen",
      why: "AVG sums the non-NULL values and divides by the non-NULL count. Use COALESCE(score, 0) to change the question.",
      difficulty: 2,
    },
  ],

  summary: [
    "GROUP BY makes one row per group; other columns must be grouped or aggregated",
    "WHERE filters rows before grouping; HAVING filters groups after aggregates",
    "Joins to child tables multiply parent rows, so sums and counts must match the grain",
    "Aggregates skip NULL; SUM of no rows is NULL",
    "CASE and FILTER compute conditional totals in one pass",
  ],

  sources: [
    { label: "PostgreSQL: Aggregate Functions", url: "https://www.postgresql.org/docs/current/functions-aggregate.html" },
    { label: "PostgreSQL: SELECT (GROUP BY and HAVING)", url: "https://www.postgresql.org/docs/current/sql-select.html" },
    { label: "PostgreSQL: Conditional Expressions (CASE)", url: "https://www.postgresql.org/docs/current/functions-conditional.html" },
    { label: "MySQL: GROUP BY Handling", url: "https://dev.mysql.com/doc/refman/8.0/en/group-by-handling.html" },
  ],
};
