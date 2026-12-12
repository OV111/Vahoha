// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model triggers in JS; SQL is
// shown as plain code.
export default {
  topicId: "pg-functions-triggers",
  title: "Functions, procedures and triggers",
  mystery:
    "A bulk update of two hundred thousand rows took forty minutes. The row trigger on the table ran two hundred thousand times, and the application never mentioned it.",

  minutes: 35,
  lang: "js",
  requires: ["db-keys-constraints"],

  shortAnswer:
    "A function returns a value and is used inside a query; a procedure is called with CALL and can manage transactions. Triggers are functions the database runs for you on INSERT, UPDATE or DELETE, either BEFORE or AFTER, once per row or once per statement. BEFORE triggers can change NEW; AFTER triggers cannot. Volatility tells the planner whether a function is safe to cache. Use triggers for cross-cutting invariants such as updated_at and audit trails, not for business logic nobody can find. Guard against recursion and remember a row trigger costs one call per row.",

  ideas: [
    { id: "function-procedure", text: "A function returns a value and runs inside a statement; a procedure uses CALL and can commit or roll back" },
    { id: "volatility", text: "IMMUTABLE, STABLE and VOLATILE tell the planner whether a function can be cached or inlined" },
    { id: "timing", text: "BEFORE triggers can change NEW, AFTER triggers see the final row, and row triggers fire once per row" },
    { id: "invisible", text: "A trigger is invisible at the call site, so its side effects surprise the next developer" },
    { id: "recursion", text: "A trigger that writes to its own table can fire itself; a guard or a separate table stops the loop" },
  ],

  misconceptions: [
    {
      id: "trigger-logic",
      belief: "Triggers are the right place for business logic",
      correction:
        "Hidden logic is hard to test and easy to forget during a migration or bulk load. Keep business rules in one visible place and reserve triggers for invariants that must hold no matter who writes.",
    },
    {
      id: "after-modify",
      belief: "An AFTER trigger can rewrite the row it fired on",
      correction:
        "AFTER runs once the row is written, so changing NEW has no effect. Use a BEFORE trigger to modify the row, or an AFTER trigger to write somewhere else.",
    },
    {
      id: "function-free",
      belief: "A function called in SQL costs nothing extra",
      correction:
        "A function called per row switches between the query engine and PL/pgSQL or another language. On a million rows that is a million calls; a set-based query is usually much faster.",
    },
  ],

  sections: [
    {
      id: "functions",
      title: "Functions and procedures",
      simpler:
        "A function is a calculator you ask for an answer. A procedure is a checklist someone follows, which may start and finish several errands along the way.",
      blocks: [
        {
          id: "functions-1",
          type: "text",
          body: `A **function** takes arguments, returns a value, and is used inside a query:

\`\`\`sql
CREATE FUNCTION order_total(order_id bigint) RETURNS numeric AS $$
  SELECT COALESCE(SUM(price * quantity), 0)
  FROM order_items
  WHERE order_items.order_id = $1;
$$ LANGUAGE sql STABLE;
\`\`\`

\`\`\`sql
SELECT id, order_total(id) FROM orders WHERE customer_id = 7;
\`\`\`

A **procedure** is called with \`CALL\` and can manage transactions:

\`\`\`sql
CREATE PROCEDURE archive_old_orders(cutoff date) AS $$
BEGIN
  INSERT INTO archived_orders SELECT * FROM orders WHERE created_at < cutoff;
  DELETE FROM orders WHERE created_at < cutoff;
  COMMIT;
END;
$$ LANGUAGE plpgsql;
\`\`\`

\`\`\`sql
CALL archive_old_orders('2025-01-01');
\`\`\`

Volatility matters for functions:

| Marker | Promise | Use |
| --- | --- | --- |
| \`IMMUTABLE\` | Same input, same output, no reads | \`lower(x)\` expressions, index expressions |
| \`STABLE\` | Same result within one statement | Reads a table or \`now()\` |
| \`VOLATILE\` | May change every call | Writes, randomness, default |

A wrong marker is a correctness bug. Marking a function \`IMMUTABLE\` when it reads a table lets the planner cache a stale answer or use it in an index it does not belong in. The default is \`VOLATILE\`, which is safe but blocks some optimisations.

\`SECURITY DEFINER\` makes a function run with the creator's rights. That is how a role with no table access can call one narrow operation, but it is also a privilege boundary: set \`search_path\` explicitly so a caller cannot redirect the function to another object.`,
        },
        {
          id: "functions-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A per-row function call versus one set-based pass",
          source: `const items = [
  { orderId: 1, total: 10 },
  { orderId: 1, total: 5 },
  { orderId: 2, total: 7 },
];

let calls = 0;
const totals = {};
for (const item of items) {
  calls++;
  const current = totals[item.orderId] ?? 0;
  totals[item.orderId] = current + item.total;
}

console.log("rows:", items.length);
console.log("function calls:", calls);
console.log("groups produced:", Object.keys(totals).length);`,
          output: ["rows: 3", "function calls: 3", "groups produced: 2"],
        },
        {
          id: "q-procedure",
          type: "question",
          ideaId: "function-procedure",
          kind: "choice",
          prompt: "How do you run a procedure in PostgreSQL?",
          options: [
            { id: "call", text: "CALL procedure_name(...)" },
            { id: "select", text: "SELECT procedure_name(...)" },
            { id: "exec", text: "EXEC procedure_name(...)" },
          ],
          answerId: "call",
          why: "Procedures are invoked with CALL. A function is used inside SELECT or another expression.",
          difficulty: 1,
        },
        {
          id: "q-volatility",
          type: "question",
          ideaId: "volatility",
          kind: "choice",
          prompt: "A function reads a table and is marked IMMUTABLE. What is the risk?",
          options: [
            { id: "stale", text: "The planner may cache or inline a result that should change" },
            { id: "slow", text: "It always runs slower than VOLATILE" },
            { id: "none", text: "No risk; IMMUTABLE is just a hint" },
          ],
          answerId: "stale",
          why: "IMMUTABLE promises the answer never changes. A table read breaks that promise and can produce stale results or bad index entries.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "triggers",
      title: "Triggers: timing and granularity",
      simpler:
        "A door sensor can beep once each time someone walks through, or once at the end of the day with a count. Same door, different questions answered.",
      blocks: [
        {
          id: "triggers-1",
          type: "text",
          body: `A trigger binds a function to a table and an event:

\`\`\`sql
CREATE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER orders_set_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
\`\`\`

Four choices define the behaviour:

- **Event**: \`INSERT\`, \`UPDATE\`, \`DELETE\`, or \`TRUNCATE\`.
- **Timing**: \`BEFORE\` runs before the row is written, \`AFTER\` runs after, and \`INSTEAD OF\` replaces the operation on a view.
- **Granularity**: \`FOR EACH ROW\` fires once per affected row, \`FOR EACH STATEMENT\` once per statement.
- **Condition**: \`WHEN (OLD.status IS DISTINCT FROM NEW.status)\` skips rows that did not change in the way you care about.

Inside a row trigger, \`OLD\` is the row before and \`NEW\` is the row after. \`BEFORE\` can assign to \`NEW\` and the change is written. \`AFTER\` sees the final row and cannot modify it, because the write already happened.

A statement trigger is cheap for a bulk operation. A row trigger is not: an \`UPDATE\` of 200,000 rows runs the function 200,000 times, each with its own context switch. If the trigger writes to another table, that is 200,000 additional writes.

\`WHEN\` is the cheapest filter. Put the condition there rather than an early \`RETURN\` inside the function, so the engine can skip the call entirely.`,
        },
        {
          id: "triggers-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "One row trigger per row, one statement trigger per statement",
          source: `const updatedRows = 100000;

let rowTriggerCalls = 0;
for (let i = 0; i < updatedRows; i++) rowTriggerCalls++;

const statementTriggerCalls = 1;

console.log("row trigger calls:", rowTriggerCalls);
console.log("statement trigger calls:", statementTriggerCalls);
console.log("ratio:", rowTriggerCalls / statementTriggerCalls);`,
          output: [
            "row trigger calls: 100000",
            "statement trigger calls: 1",
            "ratio: 100000",
          ],
        },
        {
          id: "q-timing",
          type: "question",
          ideaId: "timing",
          kind: "choice",
          prompt: "Which trigger can change the row being written?",
          options: [
            { id: "before", text: "A BEFORE trigger, by assigning to NEW" },
            { id: "after", text: "An AFTER trigger, by assigning to NEW" },
            { id: "statement", text: "A statement-level trigger" },
          ],
          answerId: "before",
          why: "BEFORE runs before the write, so its changes to NEW are what gets stored. AFTER runs too late.",
          difficulty: 1,
        },
        {
          id: "q-granularity",
          type: "question",
          ideaId: "timing",
          kind: "choice",
          prompt: "A nightly job updates 50,000 rows. A FOR EACH ROW trigger on UPDATE runs how many times?",
          options: [
            { id: "rows", text: "50,000 times" },
            { id: "once", text: "Once, because it is one statement" },
            { id: "twice", text: "Twice, before and after" },
          ],
          answerId: "rows",
          why: "FOR EACH ROW is exactly that: one call per affected row. FOR EACH STATEMENT would run once.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "traps",
      title: "The traps: recursion, bulk loads and hidden side effects",
      simpler:
        "A form that files a copy of itself into the same tray will keep filing copies until the tray is full. Someone has to say 'do not file this one'.",
      blocks: [
        {
          id: "traps-1",
          type: "text",
          body: `Three failures show up again and again.

**Recursion.** A trigger on \`orders\` that writes to \`orders\` fires again for the row it wrote. PostgreSQL allows this and the loop runs until it errors or the statement is cancelled. Write the audit row to a different table, or guard the function:

\`\`\`sql
IF pg_trigger_depth() > 1 THEN
  RETURN NEW;
END IF;
\`\`\`

**Bulk loads.** \`COPY\`, a migration, or a bulk import fires the same triggers as normal writes, one per row. A trigger that calls a function or writes an audit row turns a fast import into a long one. Decide up front whether the import should keep or disable triggers, and record that decision.

**Hidden side effects.** Application code inserts an order and thinks it wrote one table. The trigger also wrote an audit row, updated a counter and sent nothing. Six months later, a migration copies the table with triggers disabled and the counter silently stops matching. A trigger is part of the schema; the code that depends on it should say so.

Two practical rules:

- Test triggers with the same bulk path production uses, not only with single-row inserts.
- Name them so the event is obvious: \`orders_set_updated_at\`, not \`trg_1\`.

A trigger is not a replacement for a constraint. A \`UNIQUE\` index or \`CHECK\` is declarative, visible in \`\\d\` and enforced on every write. Reach for a trigger only when the rule needs another table or a side effect.`,
        },
        {
          id: "traps-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A guard stops a trigger from auditing its own audit write",
          source: `const audit = [];
let writes = 0;

function afterUpdate(orderId, depth = 0) {
  writes++;
  if (depth > 0) return;
  audit.push(orderId);
  afterUpdate(orderId, depth + 1);
}

afterUpdate(1);

console.log("writes:", writes);
console.log("audit rows:", audit.length);`,
          output: ["writes: 2", "audit rows: 1"],
        },
        {
          id: "q-ai-after",
          type: "question",
          ideaId: "timing",
          kind: "find-bug",
          prompt:
            "AI wrote this trigger to normalise emails before save, but the stored email keeps its original case. What is wrong?",
          code: `CREATE TRIGGER users_normalise_email
AFTER INSERT OR UPDATE OF email ON users
FOR EACH ROW
EXECUTE FUNCTION lower_email();
-- lower_email() assigns NEW.email := lower(NEW.email);`,
          options: [
            { id: "after", text: "An AFTER trigger cannot change the stored row; use BEFORE" },
            { id: "per-row", text: "The trigger must use FOR EACH STATEMENT" },
            { id: "function", text: "lower_email() must be IMMUTABLE" },
          ],
          answerId: "after",
          why: "The assignment to NEW runs after the row is written. A BEFORE trigger applies the change.",
          difficulty: 2,
        },
        {
          id: "q-recursion",
          type: "question",
          ideaId: "recursion",
          kind: "choice",
          prompt: "A trigger on `accounts` updates `accounts` for the same row. What happens?",
          options: [
            { id: "loop", text: "It fires again and can loop until the statement fails" },
            { id: "ignore", text: "PostgreSQL ignores a trigger's own writes" },
            { id: "once", text: "It fires exactly twice and stops" },
          ],
          answerId: "loop",
          why: "A trigger sees writes from its own execution. Without a guard or a separate table, the recursion continues.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "choose",
      title: "Choose the tool: constraint, trigger or application",
      simpler:
        "A building rule can be a fixed sign, a door that locks itself, or a note the receptionist reads. The sign is cheapest and the hardest to forget.",
      blocks: [
        {
          id: "choose-1",
          type: "text",
          body: `Order the options from most visible to least:

1. **A constraint.** \`NOT NULL\`, \`UNIQUE\`, \`CHECK\`, a foreign key. Declarative, visible in the catalog, enforced for every writer, and checked by the planner.
2. **A trigger.** For rules a constraint cannot express: writing an audit row, updating a denormalised counter, deriving a column that depends on another table.
3. **Application code.** For rules that involve the user, permissions, external calls or a decision that should produce a clear error message.

A trigger that raises an exception to reject a row is a constraint written the hard way. If the rule is "amount must be positive", use \`CHECK (amount > 0)\`. If the rule is "the customer's credit limit must cover the new order", the database would need to lock and read another table; that logic usually belongs in the application or in a function that runs inside the same transaction.

Whichever you pick, one writer should own the rule. Two triggers and an application check that all set \`updated_at\` will disagree, and nobody will know which one wins.

Performance questions to ask before adding a trigger:

- Does it run per row or per statement?
- Does it read or write another table?
- Does it run on every write, or only when a \`WHEN\` condition matches?
- Does it need to run during migrations and bulk imports?

If the answers are "per row, another table, every write, and yes", expect a visible cost.`,
        },
        {
          id: "choose-compare",
          type: "compare",
          wrong: `CREATE TRIGGER orders_check_amount
BEFORE INSERT OR UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION reject_negative_amount();
-- the function raises an exception if NEW.amount < 0`,
          right: `ALTER TABLE orders
ADD CONSTRAINT orders_amount_positive CHECK (amount >= 0);`,
          why: "The constraint says the same thing in one line, is visible in the catalog, and cannot be forgotten by a migration. Use the trigger only for rules the constraint cannot see.",
        },
        {
          id: "choose-case",
          type: "realCase",
          title: "The counter that drifted and the import that froze",
          situation:
            "A marketplace kept a `reviews_count` on each product, updated by an AFTER INSERT trigger on reviews. A data migration imported reviews with triggers disabled to speed it up.",
          problem:
            "The migration finished in minutes, but every product page showed zero reviews. The counter had not moved, and the application read only the counter.",
          cause:
            "The trigger was the only thing maintaining the value. Disabling it for the import removed the writer, and nothing recalculated the column afterwards.",
          fix:
            "The team recalculated the counter from reviews in a single UPDATE ... FROM, then made the trigger statement-level and kept a scheduled reconciliation. The import path now enables triggers or runs the reconciliation as part of the migration.",
        },
        {
          id: "q-constraint",
          type: "question",
          ideaId: "invisible",
          kind: "choice",
          prompt: "Which rule should be a CHECK constraint rather than a trigger?",
          options: [
            { id: "positive", text: "An order amount must not be negative" },
            { id: "audit", text: "Every status change must write an audit row" },
            { id: "counter", text: "A product counter must follow its review rows" },
          ],
          answerId: "positive",
          why: "A rule about the row's own columns is a constraint. Audits and counters need another table, so they need a trigger.",
          difficulty: 2,
        },
        {
          id: "q-cost",
          type: "question",
          ideaId: "invisible",
          kind: "choice",
          prompt: "What is the main reason a trigger surprises the next developer?",
          options: [
            { id: "hidden", text: "The effect is not visible at the insert or update call site" },
            { id: "slow", text: "Triggers cannot be indexed" },
            { id: "sql", text: "Triggers only work in psql" },
          ],
          answerId: "hidden",
          why: "The write looks like one table. The trigger's other writes are invisible unless someone reads the schema.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "A BEFORE trigger for updated_at or a derived column on the same row",
      "An AFTER trigger that writes an audit or history row",
      "WHEN conditions so the function runs only for relevant changes",
      "A constraint instead of a trigger whenever the rule fits on one row",
    ],
    avoid: [
      "Business logic split between the app and an undocumented trigger",
      "A row trigger on a table that receives large bulk imports",
      "A trigger that writes to its own table without a recursion guard",
    ],
  },

  explain: {
    prompt:
      "A team added a trigger to keep a product's review count. A bulk import ran with triggers disabled and every count became wrong. Explain the failure and how you would design it now.",
    modelAnswer:
      "The count was maintained only by an AFTER INSERT trigger on reviews. Disabling triggers for the import removed the only writer, so the stored count no longer matched the review rows. The trigger did not fail; the assumption that it always runs did. I would make the count derivable: either compute it from reviews at read time with an index, or keep the column but add a reconciliation UPDATE ... FROM that runs after an import, and a scheduled check that repairs drift. If the trigger stays, it should be statement-level, have a small and documented side effect, and the import path should explicitly enable it or run the reconciliation. Rules that fit one row should be constraints, and the dashboard should not read a value that only one hidden writer maintains.",
  },

  reviewQuestions: [
    {
      id: "r-function",
      ideaId: "function-procedure",
      kind: "choice",
      prompt: "What can a procedure do that a function cannot?",
      options: [
        { id: "tx", text: "Commit or roll back inside it" },
        { id: "return", text: "Return a row" },
        { id: "call", text: "Be called from SQL" },
      ],
      answerId: "tx",
      why: "Transaction control is a procedure feature. A function runs inside the caller's statement and cannot commit.",
      difficulty: 2,
    },
    {
      id: "r-volatility",
      ideaId: "volatility",
      kind: "choice",
      prompt: "Which marker lets the planner treat a function as constant for the whole statement?",
      options: [
        { id: "stable", text: "STABLE" },
        { id: "volatile", text: "VOLATILE" },
        { id: "none", text: "No marker has that effect" },
      ],
      answerId: "stable",
      why: "STABLE promises the same result within one statement, which permits caching while still allowing reads of the current data.",
      difficulty: 2,
    },
    {
      id: "r-trigger",
      ideaId: "timing",
      kind: "choice",
      prompt: "Where does an AFTER row trigger get the final row values?",
      options: [
        { id: "new", text: "From NEW" },
        { id: "old", text: "From OLD" },
        { id: "none", text: "It cannot read the row" },
      ],
      answerId: "new",
      why: "NEW holds the written row in the trigger. AFTER can read it but cannot change what was stored.",
      difficulty: 1,
    },
    {
      id: "r-recursion",
      ideaId: "recursion",
      kind: "choice",
      prompt: "Which design avoids a trigger firing on its own write?",
      options: [
        { id: "separate", text: "Write the effect to a different table, or guard on trigger depth" },
        { id: "disable", text: "Disable all triggers in production" },
        { id: "statement", text: "Use a statement trigger for the same table" },
      ],
      answerId: "separate",
      why: "A different table or a depth guard breaks the loop. Disabling triggers removes the feature.",
      difficulty: 2,
    },
  ],

  summary: [
    "Functions return values inside a statement; procedures use CALL and can manage transactions",
    "Volatility markers let the planner cache, inline or avoid calling a function",
    "BEFORE triggers can change NEW; AFTER triggers can only read it",
    "Row triggers cost one call per row, so bulk writes need extra care",
    "Keep hidden logic small: prefer constraints, and guard triggers against recursion",
  ],

  sources: [
    { label: "PostgreSQL: CREATE FUNCTION", url: "https://www.postgresql.org/docs/current/sql-createfunction.html" },
    { label: "PostgreSQL: CREATE TRIGGER", url: "https://www.postgresql.org/docs/current/sql-createtrigger.html" },
    { label: "PostgreSQL: PL/pgSQL Trigger Functions", url: "https://www.postgresql.org/docs/current/plpgsql-trigger.html" },
    { label: "PostgreSQL: Function Volatility", url: "https://www.postgresql.org/docs/current/xfunc-volatility.html" },
  ],
};
