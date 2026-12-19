// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model NULL logic in JS;
// SQL is shown as plain code.
export default {
  topicId: "sql-nulls",
  title: "NULL and three-valued logic",
  mystery: "An open-tickets report said zero — the filter was status <> 'closed', and half the tickets had NULL status. The rows weren't closed; they were invisible. Why?",

  minutes: 30,
  lang: "js",
  requires: ["sql-joins"],

  shortAnswer:
    "NULL means unknown, not empty and not zero. Any comparison with NULL returns UNKNOWN, and WHERE keeps only rows where the condition is TRUE, so NULL rows disappear from =, <>, IN and NOT IN. Use IS NULL instead of = NULL, and IS DISTINCT FROM when a comparison must include NULL. COALESCE supplies a default in the result, and NULLIF turns a specific value into NULL. Neither changes what is stored.",

  ideas: [
    { id: "unknown", text: "NULL means unknown; comparisons with it return UNKNOWN, and WHERE keeps only TRUE" },
    { id: "negation", text: "Negated conditions over nullable columns drop rows, and NOT IN with a NULL in the list returns nothing" },
    { id: "coalesce", text: "COALESCE returns the first non-NULL value for the result, not for the stored row" },
    { id: "nullif", text: "NULLIF turns a chosen value into NULL, which guards division and blank strings" },
    { id: "grouping", text: "GROUP BY and DISTINCT treat NULLs as one group, and a unique index allows several NULLs" },
  ],

  misconceptions: [
    {
      id: "null-equals-null",
      belief: "NULL = NULL is true",
      correction:
        "Two unknown values are not known to be equal, so the comparison returns UNKNOWN, not TRUE. Use IS NULL, or IS NOT DISTINCT FROM when you mean 'both unknown'.",
    },
    {
      id: "not-in-safe",
      belief: "NOT IN works like a normal list of exclusions",
      correction:
        "If the list contains a NULL, every comparison is either FALSE or UNKNOWN, so NOT IN returns no rows at all. NOT EXISTS does not have this trap.",
    },
    {
      id: "coalesce-writes",
      belief: "COALESCE replaces the stored NULL with a value",
      correction:
        "COALESCE only changes the value in the result. The table still stores NULL; a later read without COALESCE sees NULL again.",
    },
  ],

  sections: [
    {
      id: "unknown",
      title: "Three answers, not two",
      simpler:
        "Is the stranger taller than you? You do not know. 'No' would be a lie, so the honest answer is 'I cannot tell'. SQL calls that unknown.",
      blocks: [
        {
          id: "unknown-1",
          type: "text",
          body: `SQL has three logic values: TRUE, FALSE and **UNKNOWN**. NULL is how a missing value is stored, and any comparison with it produces UNKNOWN.

\`\`\`sql
SELECT NULL = NULL;        -- NULL (unknown)
SELECT NULL <> 5;          -- NULL
SELECT 5 IN (1, NULL);     -- NULL
SELECT NULL IS NULL;       -- TRUE
\`\`\`

\`WHERE\` keeps a row only when the condition is **TRUE**. UNKNOWN is treated like FALSE for filtering, but it is not FALSE. That distinction shows up when you negate:

- \`NOT TRUE\` is FALSE.
- \`NOT FALSE\` is TRUE.
- \`NOT UNKNOWN\` is still UNKNOWN.

So \`WHERE status <> 'closed'\` drops a row whose status is NULL twice over: the comparison is UNKNOWN, and the WHERE keeps only TRUE.

This is also why \`COUNT(column)\` skips NULLs and \`COUNT(*)\` does not. The aggregate is not being inconsistent; it is following the same rule.` ,
        },
        {
          id: "unknown-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "AND and OR with an unknown value",
          source: `const values = [true, false, null];
const label = (value) => (value === null ? "unknown" : String(value));
const and = (a, b) => (a === false || b === false ? false : a === null || b === null ? null : true);
const or = (a, b) => (a === true || b === true ? true : a === null || b === null ? null : false);

for (const a of values) {
  console.log("AND " + label(a) + ": " + values.map((b) => label(and(a, b))).join(" "));
}
for (const a of values) {
  console.log("OR  " + label(a) + ": " + values.map((b) => label(or(a, b))).join(" "));
}`,
          output: [
            "AND true: true false unknown",
            "AND false: false false false",
            "AND unknown: unknown false unknown",
            "OR  true: true true true",
            "OR  false: true false unknown",
            "OR  unknown: true unknown unknown",
          ],
        },
        {
          id: "q-eq-null",
          type: "question",
          ideaId: "unknown",
          kind: "choice",
          prompt: "A row has `email = NULL`. What does `WHERE email = 'ada@example.com'` do with it?",
          options: [
            { id: "drops", text: "Drops it: the comparison is UNKNOWN, and WHERE keeps only TRUE" },
            { id: "keeps", text: "Keeps it, because the email is not the other value" },
            { id: "error", text: "Raises an error" },
          ],
          answerId: "drops",
          why: "UNKNOWN is not TRUE, so the row is filtered out. This is correct SQL, not a missing feature.",
          difficulty: 1,
        },
        {
          id: "q-null-eq",
          type: "question",
          ideaId: "unknown",
          kind: "choice",
          prompt: "How do you find rows where `deleted_at` has never been set?",
          options: [
            { id: "is-null", text: "WHERE deleted_at IS NULL" },
            { id: "eq-null", text: "WHERE deleted_at = NULL", misconceptionId: "null-equals-null" },
            { id: "not", text: "WHERE NOT deleted_at" },
          ],
          answerId: "is-null",
          why: "= NULL is UNKNOWN for every row. IS NULL is the only comparison that tests for a missing value.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "negation",
      title: "Negation is where rows vanish",
      simpler:
        "You ask the clerk for everything except the red ones. The clerk asks each item 'is it red?'. For the item with no colour label, the answer is 'I cannot tell', so it never makes it into the bag.",
      blocks: [
        {
          id: "negation-1",
          type: "text",
          body: `The most expensive NULL bug is a negated filter on a nullable column.

\`\`\`sql
-- a third of these rows have status IS NULL, and never appear
SELECT id FROM tickets WHERE status <> 'closed';
\`\`\`

The safe patterns:

\`\`\`sql
-- include NULL as a value distinct from 'closed'
SELECT id FROM tickets WHERE status IS DISTINCT FROM 'closed';

-- or make the column required and give old rows a default
ALTER TABLE tickets ALTER COLUMN status SET NOT NULL;
\`\`\`

\`NOT IN\` is worse. If the list or subquery returns even one NULL, \`x NOT IN (1, NULL)\` is UNKNOWN for every x that is not 1, so the query returns no rows.

\`\`\`sql
-- returns nothing if any o.status is NULL
SELECT * FROM users
WHERE id NOT IN (SELECT user_id FROM orders WHERE status = 'paid');
\`\`\`

\`NOT EXISTS\` is a boolean test per row and does not compare with NULL:

\`\`\`sql
SELECT * FROM users u
WHERE NOT EXISTS (
  SELECT 1 FROM orders o WHERE o.user_id = u.id AND o.status = 'paid'
);
\`\`\`

The fix in a report is not \`COALESCE(status, '')\` and a magic string. Choose explicitly: is a missing status "open", "unknown", or invalid data to clean up?` ,
        },
        {
          id: "negation-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "NOT IN with a NULL in the list",
          source: `const excluded = ["closed", null];
const tickets = ["closed", "open", null];

const sqlNotIn = (value) => {
  const results = excluded.map((item) => (value === null || item === null ? null : value !== item));
  if (results.includes(false)) return false;
  if (results.includes(null)) return null;
  return true;
};

for (const status of tickets) {
  const result = sqlNotIn(status);
  console.log(status, "->", result === null ? "unknown, row dropped" : result);
}`,
          output: [
            "closed -> false",
            "open -> unknown, row dropped",
            "null -> unknown, row dropped",
          ],
        },
        {
          id: "negation-compare",
          type: "compare",
          wrong: `SELECT id, status
FROM tickets
WHERE status <> 'closed';`,
          right: `SELECT id, status
FROM tickets
WHERE status IS DISTINCT FROM 'closed';`,
          why: "Both exclude closed tickets. The right query also returns tickets whose status is NULL, because IS DISTINCT FROM treats NULL as a value to compare instead of an unknown.",
        },
        {
          id: "negation-case",
          type: "realCase",
          title: "The support queue that showed zero",
          situation: "A new dashboard counted open tickets with `WHERE status <> 'closed'`. A nightly import created tickets before a status was assigned, so those rows had NULL.",
          problem: "The dashboard showed 0 open tickets at 9 a.m. while the support tool showed 300. Two teams spent a morning arguing about which number was real.",
          cause: "The import wrote NULL status, and `NULL <> 'closed'` is UNKNOWN. Every imported ticket was filtered out, so the count only included rows that had a status.",
          fix: "The team gave status a NOT NULL default of 'open' and backfilled the imported rows. The report now uses the same condition as the support tool, and a test checks that a ticket with no status is either rejected or counted.",
        },
        {
          id: "q-ai-notin",
          type: "question",
          ideaId: "negation",
          kind: "find-bug",
          prompt: "AI wrote this to find users with no paid orders. It returns zero rows even though such users exist. What is wrong?",
          code: `SELECT *
FROM users
WHERE id NOT IN (
  SELECT user_id FROM orders WHERE status = 'paid'
);`,
          options: [
            { id: "null-list", text: "If any user_id in the subquery is NULL, NOT IN becomes UNKNOWN for every user" },
            { id: "alias", text: "The subquery needs an alias" },
            { id: "paid", text: "The string 'paid' must be in double quotes" },
          ],
          answerId: "null-list",
          why: "Use NOT EXISTS, or add AND user_id IS NOT NULL to the subquery. A single NULL in the list empties the result.",
          difficulty: 3,
        },
        {
          id: "q-safe-negate",
          type: "question",
          ideaId: "negation",
          kind: "choice",
          prompt: "You need every ticket that is not closed, including tickets with no status. Which condition is safe?",
          options: [
            { id: "distinct", text: "status IS DISTINCT FROM 'closed'" },
            { id: "ne", text: "status <> 'closed'" },
            { id: "coalesce", text: "COALESCE(status, 'closed') <> 'closed'" },
          ],
          answerId: "distinct",
          why: "IS DISTINCT FROM is true for a NULL status. The second drops it, and the third turns missing data into closed.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "coalesce",
      title: "COALESCE supplies a value, not a row",
      simpler:
        "A form asks for a nickname, with a fallback to your first name. The blank isn't erased; the desk just writes the fallback on the badge.",
      blocks: [
        {
          id: "coalesce-1",
          type: "text",
          body: `\`COALESCE(a, b, c)\` returns the first argument that is not NULL. It is a read-time default, not a write.

\`\`\`sql
SELECT name, COALESCE(nickname, name) AS display_name
FROM users;
\`\`\`

The table still stores NULL in \`nickname\`. A different query, or a later migration, sees the NULL again. If the value should always exist, add a default and NOT NULL at write time instead of hiding the gap in every read.

COALESCE also fits reports that must show a number:

\`\`\`sql
SELECT COALESCE(SUM(total), 0) AS revenue
FROM orders
WHERE created_at >= '2026-03-01';
\`\`\`

The sum of no rows is NULL, and \`COALESCE(..., 0)\` turns that into a zero the chart can draw.

Be careful with averages. \`AVG(COALESCE(score, 0))\` treats a missing answer as a zero, which lowers the average. If missing means "not asked", the honest expression is \`AVG(score)\`, which skips those rows. Decide which question you are answering.` ,
        },
        {
          id: "coalesce-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A display default that leaves the stored value alone",
          source: `const users = [
  { name: "Ada", nickname: null },
  { name: "Bo", nickname: "B" },
];

for (const user of users) {
  console.log(user.name, "->", user.nickname ?? user.name);
}

console.log("stored nickname still:", users[0].nickname);
const total = [null, 20].reduce((sum, value) => sum + (value ?? 0), 0);
console.log("report total:", total);`,
          output: [
            "Ada -> Ada",
            "Bo -> B",
            "stored nickname still: null",
            "report total: 20",
          ],
        },
        {
          id: "q-coalesce-store",
          type: "question",
          ideaId: "coalesce",
          kind: "choice",
          prompt: "`COALESCE(nickname, name)` returns the name for a user with no nickname. What is stored in `nickname` afterwards?",
          options: [
            { id: "still-null", text: "Still NULL; COALESCE only changes the result" },
            { id: "updated", text: "The name, because COALESCE wrote it back", misconceptionId: "coalesce-writes" },
            { id: "empty", text: "An empty string" },
          ],
          answerId: "still-null",
          why: "A SELECT cannot change the table. Use an UPDATE or a default if the value should exist in storage.",
          difficulty: 1,
        },
        {
          id: "q-avg-coalesce",
          type: "question",
          ideaId: "coalesce",
          kind: "choice",
          prompt: "Half the class did not submit a score. Which average answers 'how did the people who submitted do'?",
          options: [
            { id: "plain", text: "AVG(score), which skips the missing rows" },
            { id: "zero", text: "AVG(COALESCE(score, 0))", misconceptionId: "coalesce-writes" },
            { id: "count", text: "SUM(score) / COUNT(*)" },
          ],
          answerId: "plain",
          why: "COALESCE(score, 0) turns 'no answer' into a failing mark. AVG(score) uses the people who answered.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "nullif",
      title: "NULLIF makes a value disappear on purpose",
      simpler:
        "A form says 'write none if you have no middle name'. The clerk crosses it out so the record shows nothing, not the word 'none'.",
      blocks: [
        {
          id: "nullif-1",
          type: "text",
          body: `\`NULLIF(value, target)\` returns NULL when the two are equal, and the value otherwise. Its main job is to guard an operation that cannot take a value.

**Division by zero:**

\`\`\`sql
SELECT total / NULLIF(count, 0) AS average
FROM stats;
\`\`\`

\`NULLIF(count, 0)\` becomes NULL when count is 0, and anything divided by NULL is NULL instead of an error.

**Blank strings that should be missing:**

\`\`\`sql
UPDATE users SET phone = NULLIF(TRIM(phone), '');
\`\`\`

Now \`''\` becomes NULL. That matters because \`'' = ''\` is TRUE while \`NULL = NULL\` is UNKNOWN: a blank string is a value, and empty values sneak past \`IS NULL\` checks.

**Using NULL as a value in a comparison:**

\`\`\`sql
SELECT * FROM events
WHERE NULLIF(payload ->> 'type', 'unknown') IS NOT NULL;
\`\`\`

The reverse of COALESCE:

| Function | Direction |
| --- | --- |
| \`COALESCE(x, fallback)\` | NULL becomes a value |
| \`NULLIF(x, target)\` | a value becomes NULL |

A unique index allows many NULLs but only one \`''\`. Normalising blanks to NULL is how you let several users have "no phone" while still forbidding duplicates among real numbers.` ,
        },
        {
          id: "nullif-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Guarding a division, and turning a blank into NULL",
          source: `const divide = (total, count) => {
  const divisor = count === 0 ? null : count;
  return divisor === null ? null : total / divisor;
};

console.log("10 / 2 =", divide(10, 2));
console.log("10 / 0 =", divide(10, 0));

const toNull = (value) => (value === "" ? null : value);
const values = ["", "ada"];
console.log(values.map((value) => (toNull(value) === null ? "null" : toNull(value))).join(" "));`,
          output: ["10 / 2 = 5", "10 / 0 = null", "null ada"],
        },
        {
          id: "q-nullif",
          type: "question",
          ideaId: "nullif",
          kind: "choice",
          prompt: "What does `NULLIF(count, 0)` protect against?",
          options: [
            { id: "zero-divide", text: "Division by zero, by turning a zero divisor into NULL" },
            { id: "null-sum", text: "A NULL total" },
            { id: "dupes", text: "Duplicate rows" },
          ],
          answerId: "zero-divide",
          why: "x / NULL is NULL, so the row returns NULL instead of raising a division error.",
          difficulty: 2,
        },
        {
          id: "q-unique-null",
          type: "question",
          ideaId: "grouping",
          kind: "choice",
          prompt: "A unique index is on `phone`. Several users have phone = NULL. What happens?",
          options: [
            { id: "allowed", text: "All of them are allowed; a unique index does not treat NULLs as equal" },
            { id: "conflict", text: "The second insert fails with a duplicate error" },
            { id: "error", text: "NULL is rejected by the unique index" },
          ],
          answerId: "allowed",
          why: "NULL is unknown, so two NULLs are not known to be equal. PostgreSQL and MySQL both allow several NULLs in a unique column.",
          difficulty: 3,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "IS NULL and IS DISTINCT FROM when a column can be missing",
      "NOT EXISTS instead of NOT IN when the inner query can return NULL",
      "COALESCE for a display default or to turn an empty sum into zero",
      "NULLIF to guard division and to normalise blank strings to NULL",
    ],
    avoid: [
      "Comparing a nullable column with = or <> and expecting missing rows",
      "Hiding a missing value with COALESCE instead of deciding what it means",
      "Using NOT IN over a subquery that may return NULL",
    ],
  },

  explain: {
    prompt: "A report returns 0 rows and then, after a change, too many rows. The filters involve nullable columns. Explain how NULL and three-valued logic cause this and how you would fix it.",
    modelAnswer:
      "NULL means unknown, so a comparison with it returns UNKNOWN. WHERE keeps only TRUE, which is why `status <> 'closed'` drops rows whose status is NULL: the comparison is UNKNOWN, not FALSE. Negation makes it worse because NOT UNKNOWN is still UNKNOWN. NOT IN over a list or subquery with a NULL returns no rows at all, since every comparison is either FALSE or UNKNOWN. The fix depends on what the value means: use IS NULL, IS DISTINCT FROM, or NOT EXISTS for the filter, and make the column NOT NULL with a default if the value must always exist. For a report that must show a number, COALESCE(SUM(...), 0) is fine, but I would not COALESCE a missing status into a fake value just to make the filter work; I would decide what 'missing' means and enforce it.",
  },

  reviewQuestions: [
    {
      id: "r-unknown",
      ideaId: "unknown",
      kind: "choice",
      prompt: "What does `WHERE points > 10` do with a row whose points is NULL?",
      options: [
        { id: "drops", text: "Drops it, because the comparison is UNKNOWN" },
        { id: "keeps", text: "Keeps it, because NULL is not greater than 10" },
        { id: "error", text: "Raises an error" },
      ],
      answerId: "drops",
      why: "Only TRUE passes WHERE. UNKNOWN is not TRUE.",
      difficulty: 1,
    },
    {
      id: "r-not-in",
      ideaId: "negation",
      kind: "choice",
      prompt: "Why can `NOT IN (1, NULL)` return no rows?",
      options: [
        { id: "unknown", text: "Each comparison with NULL is UNKNOWN, so no row is TRUE" },
        { id: "syntax", text: "NOT IN does not accept NULL" },
        { id: "empty", text: "The list is treated as empty", misconceptionId: "not-in-safe" },
      ],
      answerId: "unknown",
      why: "The NOT of UNKNOWN is UNKNOWN. A row that should pass is never TRUE.",
      difficulty: 2,
    },
    {
      id: "r-coalesce",
      ideaId: "coalesce",
      kind: "choice",
      prompt: "What does `COALESCE(SUM(total), 0)` change?",
      options: [
        { id: "result", text: "The result: an empty sum becomes 0, and stored values are untouched" },
        { id: "stored", text: "The table: NULL totals are replaced by 0", misconceptionId: "coalesce-writes" },
        { id: "rows", text: "The rows: empty groups are removed" },
      ],
      answerId: "result",
      why: "COALESCE is evaluated when the query runs. It has no effect on storage.",
      difficulty: 1,
    },
    {
      id: "r-nullif",
      ideaId: "nullif",
      kind: "choice",
      prompt: "Which expression avoids a division-by-zero error when count may be 0?",
      options: [
        { id: "nullif", text: "total / NULLIF(count, 0)" },
        { id: "coalesce", text: "COALESCE(total / count, 0)" },
        { id: "case", text: "total / count + 0" },
      ],
      answerId: "nullif",
      why: "The division still runs in the other two and raises the error before any fallback can apply.",
      difficulty: 2,
    },
  ],

  summary: [
    "NULL means unknown; comparisons with it return UNKNOWN, and WHERE keeps only TRUE",
    "Negated filters on nullable columns drop rows; NOT IN with a NULL returns nothing",
    "Use IS NULL, IS DISTINCT FROM and NOT EXISTS to handle missing values explicitly",
    "COALESCE gives a read-time default without changing what is stored",
    "NULLIF turns a chosen value into NULL, guarding division and blank strings",
  ],

  sources: [
    { label: "PostgreSQL: Comparison Functions", url: "https://www.postgresql.org/docs/current/functions-comparison.html" },
    { label: "PostgreSQL: Conditional Expressions", url: "https://www.postgresql.org/docs/current/functions-conditional.html" },
    { label: "PostgreSQL: Logical Operators", url: "https://www.postgresql.org/docs/current/functions-logical.html" },
    { label: "MySQL: Working with NULL", url: "https://dev.mysql.com/doc/refman/8.0/en/problems-with-null.html" },
  ],
};
