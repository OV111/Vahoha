// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model set logic in JS; SQL is
// shown as plain code.
export default {
  topicId: "sql-set-operations",
  title: "Set operations, self joins and functions",
  mystery: "Two queries returned the same order, and the combined report showed it twice. Both queries were right. UNION ALL kept both copies.",

  minutes: 35,
  lang: "js",
  requires: ["sql-joins"],

  shortAnswer:
    "UNION combines rows and removes duplicates; UNION ALL keeps every row and is cheaper, so use it when duplicates are meaningful or already excluded. INTERSECT and EXCEPT compare whole rows and also remove duplicates. A self join reads one table twice under two aliases, which is how you compare rows in the same table. A cross join pairs every row with every row, useful for date grids and dangerous by accident. String and date functions change values, so wrapping an indexed column in one has the same cost as a cast.",

  ideas: [
    { id: "union", text: "UNION removes duplicate rows and sorts; UNION ALL keeps every row and does less work" },
    { id: "compare-sets", text: "INTERSECT returns rows in both inputs, EXCEPT rows in the first only, both on whole rows" },
    { id: "self", text: "A self join reads one table twice with two aliases to compare or pair rows in it" },
    { id: "cross", text: "A cross join pairs every row with every row; use it for grids, not as a fallback join" },
    { id: "funcs", text: "String and date functions compute a new value, so a filter on one cannot use a plain index" },
  ],

  misconceptions: [
    {
      id: "union-same",
      belief: "UNION and UNION ALL return the same rows",
      correction:
        "UNION removes duplicate rows, which costs a sort or hash. UNION ALL keeps them. If the two inputs can overlap, only UNION dedupes.",
    },
    {
      id: "self-copy",
      belief: "A self join needs a second copy of the table",
      correction:
        "It is one table read twice under two aliases. The database treats the two references as separate inputs, and each alias has its own name for the columns.",
    },
    {
      id: "text-date",
      belief: "A date stored as text still compares and groups normally",
      correction:
        "Text compares character by character, so '2026-10-01' can sort before '2026-02-01', and functions used on the column stop an index from being used.",
    },
  ],

  sections: [
    {
      id: "sets",
      title: "Stacking results vertically",
      simpler:
        "Two guest lists for the same party. Tape them together and you may have the same name twice. Read both, write each name once: that is UNION. Keep both: that is UNION ALL.",
      blocks: [
        {
          id: "sets-1",
          type: "text",
          body: `A join adds columns. A set operation stacks rows on top of each other, so both inputs must have the same number of columns with compatible types.

\`\`\`sql
SELECT email FROM customers
UNION
SELECT email FROM leads;
\`\`\`

| Operation | Keeps | Duplicates |
| --- | --- | --- |
| \`UNION\` | Rows from both inputs | Removed |
| \`UNION ALL\` | Rows from both inputs | Kept |
| \`INTERSECT\` | Rows present in both | Removed |
| \`EXCEPT\` | Rows in the first, not the second | Removed |

\`UNION\` has to find duplicates, so it sorts or hashes the combined result. \`UNION ALL\` just appends. When the inputs are known to be disjoint, or duplicates are part of the answer, \`UNION ALL\` is the honest and cheaper choice.

The order of the inputs does not matter for UNION and INTERSECT. It matters for EXCEPT: it is not symmetric.

\`\`\`sql
SELECT id FROM yesterday EXCEPT SELECT id FROM today;  -- what disappeared
SELECT id FROM today EXCEPT SELECT id FROM yesterday;  -- what is new
\`\`\`

Both compare whole rows, not just the first column. ` ,
        },
        {
          id: "sets-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The same two lists, combined four ways",
          source: `const today = [1, 2, 3, 4];
const yesterday = [3, 4, 5];

const unionAll = [...today, ...yesterday];
const union = [...new Set(unionAll)];
const intersect = today.filter((id) => yesterday.includes(id));
const except = today.filter((id) => !yesterday.includes(id));

console.log("UNION ALL:", unionAll.join(","));
console.log("UNION:", union.join(","));
console.log("INTERSECT:", intersect.join(","));
console.log("EXCEPT:", except.join(","));`,
          output: [
            "UNION ALL: 1,2,3,4,3,4,5",
            "UNION: 1,2,3,4,5",
            "INTERSECT: 3,4",
            "EXCEPT: 1,2",
          ],
        },
        {
          id: "sets-compare",
          type: "compare",
          wrong: `SELECT id, 'order' AS source FROM orders
UNION ALL
SELECT id, 'refund' AS source FROM refunds;`,
          right: `SELECT id, 'order' AS source FROM orders
UNION ALL
SELECT id, 'refund' AS source FROM refunds
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.id = refunds.id);`,
          why: "When the second input can repeat an id from the first, UNION ALL shows it twice. Either dedupe on purpose or use UNION, but decide which answer you want.",
        },
        {
          id: "q-union",
          type: "question",
          ideaId: "union",
          kind: "choice",
          prompt: "Both tables contain `ada@example.com`. What does `UNION` return for that email?",
          options: [
            { id: "once", text: "One row, because UNION removes duplicates" },
            { id: "twice", text: "Two rows, one from each table" },
            { id: "error", text: "An error: duplicate rows are rejected" },
          ],
          answerId: "once",
          why: "UNION dedupes the combined result. UNION ALL is the one that keeps both copies.",
          difficulty: 1,
        },
        {
          id: "q-except",
          type: "question",
          ideaId: "compare-sets",
          kind: "choice",
          prompt: "Which expression returns the orders that existed yesterday but not today?",
          options: [
            { id: "yesterday", text: "SELECT id FROM yesterday EXCEPT SELECT id FROM today" },
            { id: "today", text: "SELECT id FROM today EXCEPT SELECT id FROM yesterday" },
            { id: "intersect", text: "SELECT id FROM today INTERSECT SELECT id FROM yesterday" },
          ],
          answerId: "yesterday",
          why: "EXCEPT keeps rows from the first input that are missing from the second. The order is the meaning.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "self",
      title: "One table, two aliases",
      simpler:
        "Two people reading the same phone book but looking at different pages. It is one book, read twice, and each reader has a name.",
      blocks: [
        {
          id: "self-1",
          type: "text",
          body: `A self join is an ordinary join where both inputs are the same table. The aliases are not decoration; they are how SQL tells the two readings apart.

\`\`\`sql
SELECT employee.name AS employee, manager.name AS manager
FROM employees employee
JOIN employees manager ON manager.id = employee.manager_id;
\`\`\`

Each row is compared with another row in the same table. \`JOIN\` (inner) drops employees with no manager; \`LEFT JOIN\` keeps them with a NULL manager.

Self joins are the right tool for:

- **Hierarchies**: employee to manager, category to parent category.
- **Sequences**: a row and the row just before it, when LAG is unavailable.
- **Pairs**: finding rows that share a value, such as duplicate emails by id.

The direction of the join matters. \`ON manager.id = employee.manager_id\` walks up the tree; the reverse walks down. And a self join does not avoid the row multiplication of any other join: an employee with three managed employees appears once in the employee position and three times as a manager, if you join both ways at once.` ,
        },
        {
          id: "self-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "An employee and their manager from the same table",
          source: `const employees = [
  { id: 1, name: "Ada", managerId: null },
  { id: 2, name: "Bo", managerId: 1 },
  { id: 3, name: "Cy", managerId: 1 },
  { id: 4, name: "Di", managerId: 2 },
];
const byId = new Map(employees.map((employee) => [employee.id, employee]));

for (const employee of employees) {
  const manager = employee.managerId === null ? "none" : byId.get(employee.managerId).name;
  console.log(employee.name, "->", manager);
}`,
          output: ["Ada -> none", "Bo -> Ada", "Cy -> Ada", "Di -> Bo"],
        },
        {
          id: "self-case",
          type: "realCase",
          title: "The org chart where everyone managed themselves",
          situation: "A directory page joined employees to managers to show each person's manager. The join condition compared the wrong columns, so every employee matched their own row.",
          problem: "Every person showed themselves as their manager. The page looked populated, and the HR team did not notice until an export listed the same name twice per line.",
          cause: "The query joined on `employees.id = employees.manager_id` without the two aliases, so the comparison was between a row and itself instead of between the employee's manager id and the manager's id.",
          fix: "The join became `manager.id = employee.manager_id`, with two aliases. A LEFT JOIN kept the top of the tree, and a test asserted that the CEO has no manager.",
        },
        {
          id: "q-self",
          type: "question",
          ideaId: "self",
          kind: "choice",
          prompt: "Why does a self join need two aliases?",
          options: [
            { id: "distinguish", text: "To name the two readings of the table and compare their columns" },
            { id: "copy", text: "Because SQL copies the table to disk" },
            { id: "index", text: "To create a second index" },
          ],
          answerId: "distinguish",
          why: "Without aliases, a column name would be ambiguous and the two sides would be the same reference.",
          difficulty: 1,
        },
        {
          id: "q-self-direction",
          type: "question",
          ideaId: "self",
          kind: "choice",
          prompt: "You need every employee, including the CEO who has no manager. Which join keeps the CEO?",
          options: [
            { id: "left", text: "LEFT JOIN from employees to managers" },
            { id: "inner", text: "INNER JOIN from employees to managers" },
            { id: "cross", text: "CROSS JOIN between them" },
          ],
          answerId: "left",
          why: "An inner join drops rows with no match. A LEFT JOIN keeps them with NULL manager columns.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "cross",
      title: "Every row with every row",
      simpler:
        "Every shirt with every pair of trousers gives a full outfit chart. That is a cross join: useful when you want all combinations, expensive when you did not ask for them.",
      blocks: [
        {
          id: "cross-1",
          type: "text",
          body: `A cross join has no \`ON\` condition. It returns the Cartesian product: every row on the left paired with every row on the right.

\`\`\`sql
SELECT store, day
FROM stores
CROSS JOIN days;
\`\`\`

With 50 stores and 365 days that is 18,250 rows, which is exactly what you want for a report grid with a row for every store and day, including the days with no sales.

The danger is a forgotten join condition. An accidental cross join between two large tables produces a result that grows with the product of their sizes, and it can exhaust memory or disk before anyone sees a number.

The usual shape is to generate the full grid and then \`LEFT JOIN\` the facts:

\`\`\`sql
SELECT s.store, d.day, COALESCE(SUM(sales.amount), 0) AS total
FROM stores s
CROSS JOIN days d
LEFT JOIN sales ON sales.store = s.store AND sales.day = d.day
GROUP BY s.store, d.day;
\`\`\`

That is how a chart shows a zero instead of a missing day.` ,
        },
        {
          id: "cross-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Building a complete store-by-day grid",
          source: `const stores = ["north", "south"];
const days = ["mon", "tue"];
const sales = [
  { store: "north", day: "mon" },
  { store: "north", day: "tue" },
  { store: "south", day: "mon" },
];

const grid = stores.flatMap((store) => days.map((day) => store + "/" + day));
const missing = grid.filter((key) => !sales.some((row) => row.store + "/" + row.day === key));

console.log("pairs:", grid.join(" "));
console.log("missing:", missing.join(" "));`,
          output: [
            "pairs: north/mon north/tue south/mon south/tue",
            "missing: south/tue",
          ],
        },
        {
          id: "q-cross",
          type: "question",
          ideaId: "cross",
          kind: "choice",
          prompt: "A query joins 10,000 customers to 5,000 products with no ON condition. How many rows?",
          options: [
            { id: "fifty-million", text: "50,000,000, the product of the two counts" },
            { id: "fifteen", text: "15,000, the sum of the two counts" },
            { id: "ten", text: "10,000, because customers is the left side" },
          ],
          answerId: "fifty-million",
          why: "A cross join pairs every row with every row. The row count multiplies.",
          difficulty: 2,
        },
        {
          id: "q-cross-grid",
          type: "question",
          ideaId: "cross",
          kind: "choice",
          prompt: "Why is a cross join the right start for a report that must show zero-sales days?",
          options: [
            { id: "grid", text: "It creates a row for every store and day, which can then be LEFT JOINed to sales" },
            { id: "speed", text: "It is the fastest join" },
            { id: "dedupe", text: "It removes duplicate days" },
          ],
          answerId: "grid",
          why: "The grid supplies the rows that have no fact row. Facts alone cannot produce a zero for a day with nothing.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "functions",
      title: "Functions change the value",
      simpler:
        "Writing a name in capitals on a label does not change the name in the file. A function gives you a new value, and the index still knows the old one.",
      blocks: [
        {
          id: "functions-1",
          type: "text",
          body: `SQL has functions for text and time, and they are useful. The trap is where you use them.

\`\`\`sql
SELECT lower(email) FROM users;               -- a new value
WHERE lower(email) = 'ada@example.com';       -- computes for every row
WHERE created_at::date = '2026-03-01';        -- same problem
\`\`\`

The second and third cannot use a plain index on \`email\` or \`created_at\`, because the index stores the original values.

Handy functions that do not surprise the planner when applied to the output:

| Kind | Examples |
| --- | --- |
| String | \`lower\`, \`upper\`, \`trim\`, \`left\`, \`replace\`, \`concat\` |
| Date | \`date_trunc\`, \`extract\`, \`age\`, \`to_char\` |
| Null | \`COALESCE\`, \`NULLIF\` |

To filter on a computed value cheaply, create an index for that exact expression (\`CREATE INDEX ON users (lower(email))\`), store a normalised column, or keep the column bare in the comparison:

\`\`\`sql
WHERE email = lower('Ada@Example.com')
WHERE created_at >= '2026-03-01' AND created_at < '2026-03-02'
\`\`\`

Dates stored as text make this worse: text comparison is character by character, and \`'2026-10-01'\` sorts before \`'2026-02-01'\`. Store dates as dates.` ,
        },
        {
          id: "functions-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Normalising a value versus keeping the index usable",
          source: `const rows = [
  { email: "Ada@Example.com", createdAt: "2026-03-01T10:00:00Z" },
  { email: "bo@example.com", createdAt: "2026-03-02T23:30:00Z" },
];

console.log(rows.map((row) => row.email.toLowerCase()).join(" "));
console.log(rows.map((row) => row.createdAt.slice(0, 10)).join(" "));
console.log("text sort:", ["2026-10-01", "2026-02-01"].sort().join(" "));`,
          output: [
            "ada@example.com bo@example.com",
            "2026-03-01 2026-03-02",
            "text sort: 2026-02-01 2026-10-01",
          ],
        },
        {
          id: "q-ai-lower",
          type: "question",
          ideaId: "funcs",
          kind: "find-bug",
          prompt: "AI wrote this login lookup. It is correct but scans the whole users table on every login. What should change?",
          code: `SELECT id, password_hash
FROM users
WHERE lower(email) = lower($1);`,
          options: [
            { id: "index", text: "Add an index on lower(email), or store a normalised email and compare that" },
            { id: "trim", text: "Use trim(email) instead of lower" },
            { id: "limit", text: "Add LIMIT 1" },
          ],
          answerId: "index",
          why: "The function on the column prevents a plain email index from being used. An expression index or a normalised column fixes it.",
          difficulty: 2,
        },
        {
          id: "q-text-date",
          type: "question",
          ideaId: "funcs",
          kind: "choice",
          prompt: "Why does a date stored as text sort February after October?",
          options: [
            { id: "chars", text: "Text compares character by character, and '1' sorts before '0' after the year and dash" },
            { id: "locale", text: "Because February has fewer days" },
            { id: "timezone", text: "Because text dates are stored in UTC" },
          ],
          answerId: "chars",
          why: "'2026-1...' comes before '2026-0...' only if the characters say so; '1' is greater than '0', so October sorts first.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "UNION ALL when the inputs are disjoint or duplicates are meaningful",
      "UNION, INTERSECT and EXCEPT when whole-row set comparison is the question",
      "A self join for hierarchies and same-table comparisons",
      "A cross join to build a complete grid before LEFT JOINing facts",
      "An expression index or a normalised column when filtering on lower() or a date part",
    ],
    avoid: [
      "A cross join by forgetting the ON condition",
      "Wrapping an indexed column in a function inside WHERE",
      "Using UNION when UNION ALL is enough, and paying for the dedupe",
    ],
  },

  explain: {
    prompt: "A combined report shows duplicate rows, an org chart is wrong, and a login page is slow. The queries use UNION, a self join and lower(). Explain each problem and the fix.",
    modelAnswer:
      "UNION ALL keeps every row, so if both inputs contain the same id the report shows it twice; if duplicate removal is what I want, I use UNION, and if the inputs should be disjoint I add a filter or fix the source. A self join must use two aliases and compare the right columns, for example manager.id = employee.manager_id; comparing the table with itself on the wrong column makes every row match itself. The login page is slow because lower(email) on the column prevents a plain email index from being used; I would add an index on lower(email), or store a normalised email and compare that. In each case the fix is to decide what the query means first, then let an index or a join shape match that meaning.",
  },

  reviewQuestions: [
    {
      id: "r-union",
      ideaId: "union",
      kind: "choice",
      prompt: "Which set operation removes duplicate rows?",
      options: [
        { id: "union", text: "UNION" },
        { id: "all", text: "UNION ALL" },
        { id: "cross", text: "CROSS JOIN" },
      ],
      answerId: "union",
      why: "UNION dedupes the combined result. UNION ALL appends without checking.",
      difficulty: 1,
    },
    {
      id: "r-except",
      ideaId: "compare-sets",
      kind: "choice",
      prompt: "What does `A EXCEPT B` return?",
      options: [
        { id: "only-a", text: "Rows in A that are not in B, without duplicates" },
        { id: "both", text: "Rows in either A or B" },
        { id: "common", text: "Rows in both A and B" },
      ],
      answerId: "only-a",
      why: "EXCEPT is directional: it subtracts the second set from the first.",
      difficulty: 1,
    },
    {
      id: "r-self",
      ideaId: "self",
      kind: "choice",
      prompt: "What does a self join read?",
      options: [
        { id: "twice", text: "One table twice, under two aliases" },
        { id: "two", text: "Two physical copies of the table", misconceptionId: "self-copy" },
        { id: "index", text: "Only the table's index" },
      ],
      answerId: "twice",
      why: "The aliases name the two roles, but the storage is one table.",
      difficulty: 1,
    },
    {
      id: "r-index",
      ideaId: "funcs",
      kind: "choice",
      prompt: "Why can `WHERE lower(email) = 'ada@example.com'` miss a plain index on email?",
      options: [
        { id: "computed", text: "The index holds email values, not their lowercase versions" },
        { id: "case", text: "PostgreSQL does not support lower()" },
        { id: "null", text: "Email contains NULLs", misconceptionId: "text-date" },
      ],
      answerId: "computed",
      why: "The comparison is on a computed value. An expression index on lower(email) matches it.",
      difficulty: 2,
    },
  ],

  summary: [
    "UNION dedupes, UNION ALL appends, and INTERSECT or EXCEPT compare whole rows",
    "EXCEPT is directional; the order of the inputs is the meaning",
    "A self join reads one table twice with aliases to compare rows in it",
    "A cross join pairs every row with every row, useful for grids and dangerous by accident",
    "Functions on an indexed column prevent index use; filter on the bare column or index the expression",
  ],

  sources: [
    { label: "PostgreSQL: Combining Queries", url: "https://www.postgresql.org/docs/current/queries-union.html" },
    { label: "PostgreSQL: Table Expressions", url: "https://www.postgresql.org/docs/current/queries-table-expressions.html" },
    { label: "PostgreSQL: String Functions", url: "https://www.postgresql.org/docs/current/functions-string.html" },
    { label: "MySQL: UNION", url: "https://dev.mysql.com/doc/refman/8.0/en/union.html" },
  ],
};
