// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model window calculations in
// JS; SQL is shown as plain code.
export default {
  topicId: "sql-window-functions",
  title: "Window functions",
  mystery: "Every row of the running total showed the month's full total. The window was missing its ORDER BY, so each row saw the whole partition instead of the rows before it.",

  minutes: 35,
  lang: "js",
  requires: ["sql-aggregates"],

  shortAnswer:
    "A window function computes across related rows without collapsing them, so the result keeps one row per input row. PARTITION BY restarts the calculation per group, and ORDER BY inside OVER decides the order the window sees. Without ORDER BY the default frame is the whole partition; with it, the default frame runs from the start to the current row. Use row_number, rank and dense_rank for positions, lag and lead for neighbors, and an explicit ROWS BETWEEN frame for running totals.",

  ideas: [
    { id: "over", text: "OVER defines the rows a function sees, and the result keeps every original row" },
    { id: "partition", text: "PARTITION BY restarts the calculation for each group; without it the whole result is one window" },
    { id: "ranking", text: "row_number is unique, rank skips after ties, and dense_rank does not skip" },
    { id: "offset", text: "lag and lead read a previous or later row, which is how you compare a value with its neighbour" },
    { id: "frame", text: "ORDER BY changes the default frame to start-through-current, and ROWS BETWEEN states it explicitly" },
  ],

  misconceptions: [
    {
      id: "window-groups",
      belief: "A window function groups rows the way GROUP BY does",
      correction:
        "GROUP BY returns one row per group. A window function adds a column to every row and leaves the row count alone. That is the whole point.",
    },
    {
      id: "ranks-same",
      belief: "row_number, rank and dense_rank give the same numbers",
      correction:
        "row_number always counts 1, 2, 3. rank gives ties the same number and then skips (1, 1, 3). dense_rank gives ties the same number without skipping (1, 1, 2).",
    },
    {
      id: "order-sorts",
      belief: "ORDER BY inside OVER only sorts the output",
      correction:
        "It also sets the default frame. With ORDER BY, aggregates see rows from the start of the partition through the current row, which is what makes a running total run.",
    },
  ],

  sections: [
    {
      id: "over",
      title: "Every row, plus a calculation",
      simpler:
        "A class photo with each student's height written underneath. Nobody is removed from the photo; everyone gets an extra label.",
      blocks: [
        {
          id: "over-1",
          type: "text",
          body: `\`GROUP BY\` collapses rows. A window function does not:

\`\`\`sql
SELECT region, amount,
       SUM(amount) OVER (PARTITION BY region) AS region_total
FROM sales;
\`\`\`

Each sale keeps its own row and also shows the total for its region. \`OVER (...)\` is the window, the set of rows the function is allowed to read.

The parts:

- **PARTITION BY** splits the rows into independent windows. Without it, the whole result is one window.
- **ORDER BY** orders rows inside each window.
- **The frame** is the slice of the window the function sees: the whole partition by default, or a range when ORDER BY is present.

Think of it as a report column that happens to know about its neighbours. The row count never changes, which is why a window function can show both the detail and the total in one row. ` ,
        },
        {
          id: "over-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A region total added to every sale row",
          source: `const sales = [
  { region: "north", amount: 100 },
  { region: "south", amount: 40 },
  { region: "north", amount: 60 },
];

const totals = new Map();
for (const row of sales) totals.set(row.region, (totals.get(row.region) ?? 0) + row.amount);

for (const row of sales) {
  console.log(row.region, row.amount, "region total:", totals.get(row.region));
}`,
          output: [
            "north 100 region total: 160",
            "south 40 region total: 40",
            "north 60 region total: 160",
          ],
        },
        {
          id: "q-window-group",
          type: "question",
          ideaId: "over",
          kind: "choice",
          prompt: "A table has 10 orders. How many rows does `SELECT id, SUM(total) OVER () FROM orders` return?",
          options: [
            { id: "ten", text: "10: the window adds a column and keeps every row" },
            { id: "one", text: "1: SUM collapses the rows" },
            { id: "two", text: "2: one for the id and one for the sum" },
          ],
          answerId: "ten",
          why: "The OVER clause makes it a window aggregate. Only GROUP BY collapses rows.",
          difficulty: 1,
        },
        {
          id: "q-partition",
          type: "question",
          ideaId: "partition",
          kind: "choice",
          prompt: "`SUM(amount) OVER ()` with no PARTITION BY treats the rows as what?",
          options: [
            { id: "one", text: "One window containing every row in the result" },
            { id: "each", text: "One window per row" },
            { id: "error", text: "An error: PARTITION BY is required" },
          ],
          answerId: "one",
          why: "PARTITION BY only splits the window. Without it, all rows belong to the same window.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "ranking",
      title: "Three ways to count a position",
      simpler:
        "A race with a tie for first place. row_number gives the runners 1 and 2 by photo finish. rank gives both 1, then the next runner 3. dense_rank gives both 1, then the next runner 2.",
      blocks: [
        {
          id: "ranking-1",
          type: "text",
          body: `The ranking functions look similar and answer different questions:

| Function | Ties | Sequence for 90, 90, 80 |
| --- | --- | --- |
| \`ROW_NUMBER()\` | Arbitrary order | 1, 2, 3 |
| \`RANK()\` | Same rank, then a gap | 1, 1, 3 |
| \`DENSE_RANK()\` | Same rank, no gap | 1, 1, 2 |

\`\`\`sql
SELECT name, score,
       RANK() OVER (ORDER BY score DESC) AS rank
FROM results;
\`\`\`

Use \`ROW_NUMBER\` when you need exactly one row per group, for example the latest order per customer:

\`\`\`sql
SELECT * FROM (
  SELECT o.*, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at DESC) AS rn
  FROM orders o
) ranked
WHERE rn = 1;
\`\`\`

Use \`RANK\` for a leaderboard where a tie should share a place. Use \`DENSE_RANK\` when you want "top three distinct scores" rather than "top three rows".

A window function cannot be used in the same query's WHERE clause; it is computed after WHERE. Wrap it in a CTE or a derived table and filter outside. ` ,
        },
        {
          id: "ranking-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The same scores ranked three ways",
          source: `const scores = [90, 90, 80, 70];
const sorted = [...scores].sort((a, b) => b - a);

let rank = 0;
let dense = 0;
let last = null;
for (const [index, score] of sorted.entries()) {
  if (score !== last) {
    rank = index + 1;
    dense++;
  }
  last = score;
  console.log(score, "row_number:", index + 1, "rank:", rank, "dense:", dense);
}`,
          output: [
            "90 row_number: 1 rank: 1 dense: 1",
            "90 row_number: 2 rank: 1 dense: 1",
            "80 row_number: 3 rank: 3 dense: 2",
            "70 row_number: 4 rank: 4 dense: 3",
          ],
        },
        {
          id: "ranking-compare",
          type: "compare",
          wrong: `-- rank gives both 90s position 1, so this can return two rows
SELECT name, score
FROM (SELECT name, score, RANK() OVER (ORDER BY score DESC) AS r FROM results) ranked
WHERE r = 1;`,
          right: `-- row_number gives exactly one row, even with a tie
SELECT name, score
FROM (SELECT name, score, ROW_NUMBER() OVER (ORDER BY score DESC) AS r FROM results) ranked
WHERE r = 1;`,
          why: "If the requirement is one winner, ties must be broken deliberately. RANK keeps both tied rows, and an application expecting one row now gets two.",
        },
        {
          id: "q-row-number",
          type: "question",
          ideaId: "ranking",
          kind: "choice",
          prompt: "You need exactly one latest order per customer, even if two share a timestamp. Which function?",
          options: [
            { id: "row-number", text: "ROW_NUMBER(), with a tiebreaker in ORDER BY" },
            { id: "rank", text: "RANK(), so tied orders share the place" },
            { id: "dense", text: "DENSE_RANK()" },
          ],
          answerId: "row-number",
          why: "ROW_NUMBER gives unique positions. Add a second ORDER BY column to make the tiebreak deterministic.",
          difficulty: 2,
        },
        {
          id: "q-rank",
          type: "question",
          ideaId: "ranking",
          kind: "choice",
          prompt: "Scores are 90, 90, 80. What does RANK give the 80?",
          options: [
            { id: "three", text: "3: the tie uses two positions, so there is a gap" },
            { id: "two", text: "2: ties do not count twice" },
            { id: "one", text: "1: everyone below a tie shares the rank" },
          ],
          answerId: "three",
          why: "RANK skips the places used by the tie. DENSE_RANK is the one that gives 2.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "offset",
      title: "Reading the neighbour row",
      simpler:
        "A row of people each holding a card. You can look at the card of the person on your left with one hand, without moving anyone.",
      blocks: [
        {
          id: "offset-1",
          type: "text",
          body: `\`LAG\` reads a previous row and \`LEAD\` reads a later one, inside the window's order:

\`\`\`sql
SELECT month, revenue,
       revenue - LAG(revenue) OVER (ORDER BY month) AS change
FROM monthly_revenue;
\`\`\`

The first row has no previous row, so \`LAG\` returns NULL. That is why a change column often starts blank rather than at zero.

Both accept an offset and a default:

\`\`\`sql
LAG(revenue, 1, 0) OVER (ORDER BY month)
\`\`\`

The third argument replaces the NULL for the first row. Use it when zero is the honest starting point; leave it out when "no previous month" is the honest answer.

The first and last values of a partition are also available:

\`\`\`sql
FIRST_VALUE(price) OVER (PARTITION BY product_id ORDER BY changed_at)
\`\`\`

Offset functions are how you turn a table of snapshots into a table of changes, without a self join to the previous row. ` ,
        },
        {
          id: "offset-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Month-over-month change with no self join",
          source: `const revenue = [100, 120, 90, 150];
let previous = null;

for (const [index, value] of revenue.entries()) {
  const change = previous === null ? "n/a" : value - previous;
  console.log("month " + (index + 1) + ":", value, "change:", change);
  previous = value;
}`,
          output: [
            "month 1: 100 change: n/a",
            "month 2: 120 change: 20",
            "month 3: 90 change: -30",
            "month 4: 150 change: 60",
          ],
        },
        {
          id: "offset-case",
          type: "realCase",
          title: "The latest order that appeared twice",
          situation: "A customer page showed the latest order per customer using a join to the maximum created_at. Two orders placed in the same second produced two rows.",
          problem: "Some customers saw two 'latest' orders, and the page's single-order panel showed the second one depending on row order.",
          cause: "MAX(created_at) identifies a timestamp, not a row. When two orders shared it, the join matched both and neither was chosen.",
          fix: "The query used ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at DESC, id DESC) and kept row 1. The id tiebreaker makes the choice deterministic.",
        },
        {
          id: "q-lag",
          type: "question",
          ideaId: "offset",
          kind: "choice",
          prompt: "What does `LAG(revenue) OVER (ORDER BY month)` return for the first month?",
          options: [
            { id: "null", text: "NULL, because there is no previous row" },
            { id: "zero", text: "0" },
            { id: "same", text: "The first month's own revenue" },
          ],
          answerId: "null",
          why: "There is nothing before the first row. Pass a default as the third argument if 0 is what you want.",
          difficulty: 2,
        },
        {
          id: "q-offset-use",
          type: "question",
          ideaId: "offset",
          kind: "choice",
          prompt: "Which task is a natural fit for LAG?",
          options: [
            { id: "change", text: "The difference between this month's revenue and last month's" },
            { id: "total", text: "The total revenue for the year" },
            { id: "count", text: "The number of orders per customer" },
          ],
          answerId: "change",
          why: "LAG gives the previous row's value in the same window. A total is a SUM, and a count is COUNT.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "frames",
      title: "The frame is the part you can see",
      simpler:
        "On a train, 'everything so far' means the stations behind you. Without a direction, it means the whole line. The frame says which stations are in view.",
      blocks: [
        {
          id: "frames-1",
          type: "text",
          body: `A window function does not automatically see the whole partition. The **frame** decides, and ORDER BY changes the default:

- **No ORDER BY**: the frame is the whole partition. \`SUM(amount) OVER (PARTITION BY region)\` repeats the region total on every row.
- **ORDER BY**: the default frame is \`RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW\`, so the aggregate grows as the order advances.

That is why a running total needs ORDER BY:

\`\`\`sql
SELECT day, amount,
       SUM(amount) OVER (ORDER BY day
                         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running
FROM daily_sales;
\`\`\`

Stating the frame explicitly is safer than relying on the default, because RANGE and ROWS differ when there are ties. ROWS counts physical rows; RANGE counts value boundaries.

A moving average uses a bounded frame:

\`\`\`sql
AVG(amount) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)
\`\`\`

With a \`LIMIT\` on the outer query, the window still needs the whole partition to compute, so it does not save the work the way an index-ordered LIMIT can.` ,
        },
        {
          id: "frames-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A running total and the whole partition",
          source: `const amounts = [100, 50, 25];
let running = 0;

for (const [index, amount] of amounts.entries()) {
  running += amount;
  console.log(index + 1, amount, "running:", running);
}

console.log("whole partition:", amounts.reduce((total, amount) => total + amount, 0));`,
          output: [
            "1 100 running: 100",
            "2 50 running: 150",
            "3 25 running: 175",
            "whole partition: 175",
          ],
        },
        {
          id: "q-ai-frame",
          type: "question",
          ideaId: "frame",
          kind: "find-bug",
          prompt: "AI wrote this running total. Every row shows the same month total instead of a running value. Why?",
          code: `SELECT day, amount,
       SUM(amount) OVER (PARTITION BY month) AS running
FROM daily_sales;`,
          options: [
            { id: "order", text: "There is no ORDER BY inside OVER, so each row sees the whole partition" },
            { id: "partition", text: "PARTITION BY month is not allowed with SUM" },
            { id: "alias", text: "The alias running must match the column name" },
          ],
          answerId: "order",
          why: "Add ORDER BY day to the OVER clause, and state ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW if ties matter.",
          difficulty: 3,
        },
        {
          id: "q-frame",
          type: "question",
          ideaId: "frame",
          kind: "choice",
          prompt: "What does `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` produce?",
          options: [
            { id: "seven", text: "A moving window of the current row and the six before it" },
            { id: "six", text: "Exactly six rows, excluding the current one" },
            { id: "all", text: "The whole partition, like any window" },
          ],
          answerId: "seven",
          why: "Both ends are included, so six preceding plus the current row make seven.",
          difficulty: 2,
        },
        {
          id: "q-window-where",
          type: "question",
          ideaId: "frame",
          kind: "choice",
          prompt: "Why does `WHERE rn = 1` fail when `rn` is a window alias in the same SELECT?",
          options: [
            { id: "order", text: "WHERE runs before windows are computed; wrap the query and filter outside" },
            { id: "alias", text: "Aliases can never be used in WHERE" },
            { id: "type", text: "ROW_NUMBER returns text" },
          ],
          answerId: "order",
          why: "Window functions are evaluated after WHERE. A CTE or subquery gives the computed column a name WHERE can see.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "A window function when you need both row detail and a group total",
      "ROW_NUMBER with a tiebreaker to pick one row per group",
      "LAG and LEAD for changes between neighbouring rows",
      "An explicit ROWS frame for running totals and moving averages",
    ],
    avoid: [
      "Expecting a window function to reduce the row count",
      "Filtering on a window result in the same query's WHERE clause",
      "Using RANK when the caller expects exactly one row",
    ],
  },

  explain: {
    prompt: "A running-total report shows the same number on every row. Later, a top-one-per-group query returns duplicates. Explain how window functions and frames cause both and how you would fix them.",
    modelAnswer:
      "A window function computes across related rows but keeps every row. The frame decides which rows it sees: without ORDER BY the frame is the whole partition, so SUM repeats the partition total; with ORDER BY the default frame grows from the start of the partition to the current row, which produces a running total. I would add ORDER BY inside OVER and state ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW explicitly. The duplicate top-one is a ranking issue: RANK gives tied rows the same number, so filtering rank = 1 returns both. If the caller needs exactly one row, use ROW_NUMBER with a deterministic tiebreaker such as created_at and id. In both cases the window is computed after WHERE, so I would wrap it in a CTE and filter the alias outside.",
  },

  reviewQuestions: [
    {
      id: "r-rows",
      ideaId: "over",
      kind: "choice",
      prompt: "How many rows does a window function return for a 10-row input?",
      options: [
        { id: "ten", text: "10: one result row per input row" },
        { id: "one", text: "1 per partition" },
        { id: "varies", text: "It depends on the aggregate" },
      ],
      answerId: "ten",
      why: "The window adds a computed column. Collapsing is GROUP BY's job.",
      difficulty: 1,
    },
    {
      id: "r-dense",
      ideaId: "ranking",
      kind: "choice",
      prompt: "Scores 90, 80, 80, 70. What does DENSE_RANK give the 70?",
      options: [
        { id: "three", text: "3" },
        { id: "four", text: "4", misconceptionId: "ranks-same" },
        { id: "one", text: "1" },
      ],
      answerId: "three",
      why: "DENSE_RANK does not skip after a tie: 1, 2, 2, 3.",
      difficulty: 2,
    },
    {
      id: "r-lag",
      ideaId: "offset",
      kind: "choice",
      prompt: "Which function compares a row with the one before it?",
      options: [
        { id: "lag", text: "LAG" },
        { id: "sum", text: "SUM with OVER ()" },
        { id: "row", text: "ROW_NUMBER" },
      ],
      answerId: "lag",
      why: "LAG reads the previous row in the window's order.",
      difficulty: 1,
    },
    {
      id: "r-frame",
      ideaId: "frame",
      kind: "choice",
      prompt: "What makes `SUM(amount) OVER (ORDER BY day)` a running total?",
      options: [
        { id: "frame", text: "ORDER BY sets the default frame to start-through-current" },
        { id: "sum", text: "SUM always accumulates", misconceptionId: "order-sorts" },
        { id: "partition", text: "It needs PARTITION BY day" },
      ],
      answerId: "frame",
      why: "Without ORDER BY the frame is the whole partition and every row shows the same total.",
      difficulty: 2,
    },
  ],

  summary: [
    "A window function keeps every row and adds a calculation across related rows",
    "PARTITION BY restarts the window per group; without it the whole result is one window",
    "ROW_NUMBER is unique, RANK skips after ties, and DENSE_RANK does not",
    "LAG and LEAD read neighbouring rows without a self join",
    "ORDER BY changes the default frame, and an explicit ROWS BETWEEN makes a running total",
  ],

  sources: [
    { label: "PostgreSQL: Window Functions", url: "https://www.postgresql.org/docs/current/functions-window.html" },
    { label: "PostgreSQL: Window Function Calls", url: "https://www.postgresql.org/docs/current/sql-expressions.html#SYNTAX-WINDOW-FUNCTIONS" },
    { label: "PostgreSQL: Tutorial on Window Functions", url: "https://www.postgresql.org/docs/current/tutorial-window.html" },
    { label: "MySQL: Window Functions", url: "https://dev.mysql.com/doc/refman/8.0/en/window-functions.html" },
  ],
};
