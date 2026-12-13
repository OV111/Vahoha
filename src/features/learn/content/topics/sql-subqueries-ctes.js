// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model query shapes in JS;
// SQL is shown as plain code.
export default {
  topicId: "sql-subqueries-ctes",
  title: "Subqueries and CTEs",
  mystery: "A report joined the same subquery three times. Each copy read the table again, and one page took a minute instead of a second. The SQL looked like it defined the subquery once.",

  minutes: 35,
  lang: "js",
  requires: ["sql-joins"],

  shortAnswer:
    "A subquery is a query used inside another query; its shape decides where it can appear. A scalar subquery returns one value, a table subquery returns rows, and a correlated subquery runs once per outer row. WITH names a result so later steps and the reader can follow it, but a CTE is not automatically cached: PostgreSQL may inline it. EXISTS is the right tool when you only need to know whether a row exists, because it stops at the first match.",

  ideas: [
    { id: "shape", text: "A subquery's shape decides its job: one value, a row, a row set, or a test per outer row" },
    { id: "cte", text: "WITH names a result once so later steps read a readable query, not one nested inside another" },
    { id: "correlated", text: "A correlated subquery references the outer row, so it runs once per outer row" },
    { id: "exists", text: "EXISTS stops at the first match and asks a boolean, not a count" },
    { id: "planner", text: "A CTE is not a guaranteed cache; check the plan before assuming the work happens once" },
  ],

  misconceptions: [
    {
      id: "cte-cache",
      belief: "A CTE always runs once and is reused by every reference",
      correction:
        "PostgreSQL 12 and later can inline a CTE into the outer query, so two references can mean two runs. Use MATERIALIZED when a single run is the point, and compare plans.",
    },
    {
      id: "subquery-slow",
      belief: "Subqueries are always slower than joins",
      correction:
        "The planner can flatten many subqueries into joins. The plan and the indexes decide the cost, not whether the syntax says FROM or SELECT.",
    },
    {
      id: "in-exists-same",
      belief: "IN and EXISTS always return the same rows",
      correction:
        "They differ around NULL. IN compares values and can turn UNKNOWN into no rows; EXISTS is a per-row boolean and does not compare with the list.",
    },
  ],

  sections: [
    {
      id: "shapes",
      title: "Four shapes, four jobs",
      simpler:
        "A number on a form, a whole row to copy, a list to check against, and a question asked once per applicant. Same building, four different uses.",
      blocks: [
        {
          id: "shapes-1",
          type: "text",
          body: `Subqueries come in shapes, and the shape limits where you can put them.

| Shape | Returns | Typical place |
| --- | --- | --- |
| Scalar | One row, one column | SELECT list, WHERE against a single value |
| Row | One row, several columns | \`(a, b) = (SELECT ...)\` |
| Table | Many rows and columns | FROM, IN, EXISTS |
| Correlated | Depends on the outer row | WHERE, SELECT, EXISTS |

A **scalar** subquery used where a number is expected must return exactly one row. If it can return more, it is a runtime error:

\`\`\`sql
SELECT name, (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS orders
FROM users u;
\`\`\`

A **table** subquery is a derived table and needs an alias:

\`\`\`sql
SELECT * FROM (SELECT user_id, COUNT(*) AS n FROM orders GROUP BY user_id) AS counts;
\`\`\`

A **correlated** subquery is the one that changes cost. It mentions \`u.id\`, so the database evaluates it for each user. That is fine for 50 users and not fine for 500,000.` ,
        },
        {
          id: "shapes-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A scalar lookup versus a table result",
          source: `const orders = [
  { id: 1, customerId: 10, total: 100 },
  { id: 2, customerId: 10, total: 50 },
  { id: 3, customerId: 11, total: 70 },
];
const customers = new Map([[10, "Ada"], [11, "Bo"]]);

const nameById = (id) => customers.get(id);
const totals = new Map();
for (const order of orders) totals.set(order.customerId, (totals.get(order.customerId) ?? 0) + order.total);

console.log("scalar subquery:", nameById(orders[0].customerId));
console.log("table subquery:", [...totals].map(([id, total]) => id + "=" + total).join(" "));`,
          output: ["scalar subquery: Ada", "table subquery: 10=150 11=70"],
        },
        {
          id: "q-shape",
          type: "question",
          ideaId: "shape",
          kind: "choice",
          prompt: "A subquery in the SELECT list returns three rows. What happens?",
          options: [
            { id: "error", text: "It is an error: a scalar subquery must return at most one row" },
            { id: "first", text: "It silently uses the first row" },
            { id: "array", text: "It returns an array of the three values" },
          ],
          answerId: "error",
          why: "One output row cannot hold three values. Use an aggregate, a join, or a table subquery in FROM.",
          difficulty: 2,
        },
        {
          id: "q-derived",
          type: "question",
          ideaId: "shape",
          kind: "choice",
          prompt: "What does a table subquery in `FROM` need that a table does not?",
          options: [
            { id: "alias", text: "An alias, so the outer query can name its columns" },
            { id: "index", text: "An index on every selected column" },
            { id: "order", text: "An ORDER BY clause" },
          ],
          answerId: "alias",
          why: "The derived table is a value in the FROM list, and SQL requires a name for it.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "ctes",
      title: "WITH for a query you can reread",
      simpler:
        "Instead of writing the same calculation inside three other calculations, write it once at the top and give it a name. Readers and the database both see the same thing.",
      blocks: [
        {
          id: "ctes-1",
          type: "text",
          body: `A common table expression is a \`WITH\` clause. It names a result so the main query can read it, and it can be chained:

\`\`\`sql
WITH paid AS (
  SELECT user_id, SUM(total) AS revenue
  FROM orders
  WHERE status = 'paid'
  GROUP BY user_id
),
ranked AS (
  SELECT user_id, revenue, ROW_NUMBER() OVER (ORDER BY revenue DESC) AS position
  FROM paid
)
SELECT * FROM ranked WHERE position <= 10;
\`\`\`

That is the same logic as nested subqueries, written in the order you read it. The main reasons to use one are readability and reuse within one statement.

The main trap is assuming it is a cache. Before PostgreSQL 12, every CTE was materialized (computed once, stored in a temp result). Since 12, a CTE referenced once is usually **inlined**, and a CTE referenced twice may still be inlined. If the point is to compute an expensive thing once, say so:

\`\`\`sql
WITH expensive AS MATERIALIZED (
  SELECT ... FROM huge_table WHERE ...
)
SELECT * FROM expensive a JOIN expensive b ON ...;
\`\`\`

Read \`EXPLAIN\` to see whether the CTE became a separate node or disappeared into the outer plan. ` ,
        },
        {
          id: "ctes-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Repeating a definition versus naming it once",
          source: `const rows = 1_000_000;

const repeated = 3 * rows;
const namedOnce = rows;

console.log("three copies of the definition read:", repeated, "rows");
console.log("one materialised result read:", namedOnce, "rows");
console.log("saved:", repeated - namedOnce, "rows");`,
          output: [
            "three copies of the definition read: 3000000 rows",
            "one materialised result read: 1000000 rows",
            "saved: 2000000 rows",
          ],
        },
        {
          id: "ctes-compare",
          type: "compare",
          wrong: `SELECT * FROM users
WHERE id IN (SELECT user_id FROM orders WHERE status = 'paid')
  AND id IN (SELECT user_id FROM orders WHERE status = 'paid');`,
          right: `WITH paid AS (
  SELECT DISTINCT user_id FROM orders WHERE status = 'paid'
)
SELECT * FROM users WHERE id IN (SELECT user_id FROM paid);`,
          why: "The left query repeats the same subquery twice, and the planner may run it twice. The right one defines the set once and reads it in one place.",
        },
        {
          id: "q-cte",
          type: "question",
          ideaId: "cte",
          kind: "choice",
          prompt: "What is the main benefit of a CTE over a deeply nested subquery?",
          options: [
            { id: "read", text: "The query can be read in order, and a step can be referenced by name" },
            { id: "speed", text: "It always runs faster" },
            { id: "index", text: "It creates an index automatically" },
          ],
          answerId: "read",
          why: "A CTE is a naming tool. Performance depends on the plan, not on the WITH keyword.",
          difficulty: 1,
        },
        {
          id: "q-materialized",
          type: "question",
          ideaId: "planner",
          kind: "choice",
          prompt: "A CTE is referenced twice and its input is expensive. What should you check first?",
          options: [
            { id: "plan", text: "The plan: if the CTE is inlined, consider MATERIALIZED" },
            { id: "index", text: "Whether the CTE has a primary key" },
            { id: "order", text: "Whether the CTE has ORDER BY" },
          ],
          answerId: "plan",
          why: "Inlining is the default in modern PostgreSQL. MATERIALIZED forces one computation when that is what you need.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "correlated",
      title: "Correlated means once per outer row",
      simpler:
        "A teacher asks every student, one at a time, 'how many siblings do you have?'. That is a correlated question: it repeats for each student. A single class survey is asked once.",
      blocks: [
        {
          id: "correlated-1",
          type: "text",
          body: `A correlated subquery mentions a column from the outer query. It cannot be answered once; it must be evaluated for each row the outer query keeps.

\`\`\`sql
SELECT c.name,
       (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS orders
FROM customers c;
\`\`\`

This is correct and can be slow. For each customer, the database runs the inner query. With an index on \`orders.customer_id\` that is a quick lookup. Without one, it is a full scan of orders per customer: the work grows with customers times orders.

When you only need existence, \`EXISTS\` lets the database stop at the first match:

\`\`\`sql
SELECT c.name
FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);
\`\`\`

When you need the count or sum for every customer, a join with \`GROUP BY\` usually reads each table once. The rule is not "never correlate"; it is "know how many times the inner query runs".` ,
        },
        {
          id: "correlated-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A correlated lookup for three customers",
          source: `const customers = ["Ada", "Bo", "Cy"];
const orders = [
  { customer: "Ada", total: 100 },
  { customer: "Bo", total: 40 },
  { customer: "Ada", total: 20 },
];

let scanned = 0;
const lastOrder = customers.map((customer) => {
  let best = null;
  for (const order of orders) {
    scanned++;
    if (order.customer === customer) best = order.total;
  }
  return customer + "=" + best;
});

console.log(lastOrder.join(" "));
console.log("rows scanned:", scanned);`,
          output: ["Ada=20 Bo=40 Cy=null", "rows scanned: 9"],
        },
        {
          id: "correlated-case",
          type: "realCase",
          title: "The report that read orders once per customer",
          situation: "A weekly revenue email listed every customer and used a correlated subquery to sum that customer's orders. It was fast with 400 test customers.",
          problem: "In production with 60,000 customers it took 90 seconds and pinned one database CPU. The SQL had not changed since the test.",
          cause: "The inner query ran 60,000 times. Each run scanned orders because the join column had no index, so the work was 60,000 full passes.",
          fix: "The report became one query with a join and GROUP BY, reading each table once. An index on orders.customer_id also made the remaining customer lookup cheap.",
        },
        {
          id: "q-ai-correlated",
          type: "question",
          ideaId: "correlated",
          kind: "find-bug",
          prompt: "AI wrote this report. It is fine on a small test database and very slow in production. What is the problem?",
          code: `SELECT c.name,
       (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS orders
FROM customers c;`,
          options: [
            { id: "per-row", text: "The subquery runs once per customer; a join with GROUP BY reads orders once" },
            { id: "count", text: "COUNT(*) cannot be used inside a subquery" },
            { id: "alias", text: "The subquery needs the AS keyword" },
          ],
          answerId: "per-row",
          why: "The subquery depends on c.id, so it cannot be computed once. The cost scales with customers, not with the size of the result.",
          difficulty: 3,
        },
        {
          id: "q-exists",
          type: "question",
          ideaId: "exists",
          kind: "choice",
          prompt: "You only need to know whether a customer has any orders. Which is best?",
          options: [
            { id: "exists", text: "WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)" },
            { id: "count", text: "WHERE (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) > 0" },
            { id: "join", text: "Join orders and use DISTINCT" },
          ],
          answerId: "exists",
          why: "EXISTS stops at the first matching order. The count subquery keeps counting rows nobody reads.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "A scalar subquery when a single value from another table is enough",
      "WITH when a long query has steps worth naming",
      "EXISTS to test whether a matching row exists",
      "MATERIALIZED when a CTE referenced twice must be computed once",
    ],
    avoid: [
      "A correlated subquery in a report over many outer rows without checking the plan",
      "Assuming WITH caches the result",
      "Using IN over a subquery that can return NULL when a boolean test is what you mean",
    ],
  },

  explain: {
    prompt: "A query uses a CTE and a correlated subquery. It is readable in development and slow in production. Explain what each construct does and how you would find the cost.",
    modelAnswer:
      "A CTE is named with WITH so later steps can read it, but it is not automatically a cache. In modern PostgreSQL it is often inlined, and even MATERIALIZED only helps when the result is actually reused. A correlated subquery references the outer row, so it runs once per outer row; with an index on the join column that is a quick lookup, without one it is a repeated full scan. I would run EXPLAIN ANALYZE and look at the node with the highest actual time and the gap between estimated and actual rows. Then I would rewrite the correlated part as a join with GROUP BY, or as EXISTS if only existence matters, and compare the plan. I would keep the CTE for readability unless the plan shows it running more than once.",
  },

  reviewQuestions: [
    {
      id: "r-shape",
      ideaId: "shape",
      kind: "choice",
      prompt: "Which subquery shape must return at most one row and one column?",
      options: [
        { id: "scalar", text: "A scalar subquery in the SELECT list" },
        { id: "table", text: "A table subquery in FROM" },
        { id: "exists", text: "The subquery inside EXISTS" },
      ],
      answerId: "scalar",
      why: "It stands in for a single value. More than one row has nowhere to go.",
      difficulty: 1,
    },
    {
      id: "r-cte",
      ideaId: "cte",
      kind: "choice",
      prompt: "What does `WITH ... MATERIALIZED` guarantee?",
      options: [
        { id: "once", text: "The CTE is computed once instead of being inlined" },
        { id: "index", text: "The CTE gets an index" },
        { id: "fast", text: "The query is faster in every case", misconceptionId: "cte-cache" },
      ],
      answerId: "once",
      why: "It forces a materialization step. That helps when the result is reused, and costs when it was cheap to inline.",
      difficulty: 3,
    },
    {
      id: "r-correlated",
      ideaId: "correlated",
      kind: "choice",
      prompt: "What makes a subquery correlated?",
      options: [
        { id: "outer", text: "It references a column from the outer query" },
        { id: "join", text: "It contains a JOIN" },
        { id: "group", text: "It contains GROUP BY", misconceptionId: "subquery-slow" },
      ],
      answerId: "outer",
      why: "The dependency on the outer row is what forces it to run per row.",
      difficulty: 1,
    },
    {
      id: "r-exists",
      ideaId: "exists",
      kind: "choice",
      prompt: "Why can EXISTS be cheaper than COUNT(*) for an existence check?",
      options: [
        { id: "stop", text: "It stops at the first matching row" },
        { id: "cache", text: "It caches the count" },
        { id: "index", text: "It creates its own index", misconceptionId: "in-exists-same" },
      ],
      answerId: "stop",
      why: "One match answers the question. Counting keeps reading rows the caller never uses.",
      difficulty: 2,
    },
  ],

  summary: [
    "Subquery shape decides where it can appear and what it must return",
    "WITH names steps for readability, not for automatic caching",
    "A correlated subquery runs once per outer row, so its cost scales with that row count",
    "EXISTS stops at the first match and avoids NULL comparison traps",
    "Read EXPLAIN to see whether a CTE was inlined or materialized",
  ],

  sources: [
    { label: "PostgreSQL: WITH Queries", url: "https://www.postgresql.org/docs/current/queries-with.html" },
    { label: "PostgreSQL: Subquery Expressions", url: "https://www.postgresql.org/docs/current/functions-subquery.html" },
    { label: "PostgreSQL: SELECT", url: "https://www.postgresql.org/docs/current/sql-select.html" },
    { label: "MySQL: Subqueries", url: "https://dev.mysql.com/doc/refman/8.0/en/subqueries.html" },
  ],
};
