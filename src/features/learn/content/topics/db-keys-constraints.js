// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model constraints in JS; SQL
// is shown as plain code.
export default {
  topicId: "db-keys-constraints",
  title: "Keys, constraints and referential integrity",
  mystery: "A customer was deleted, and four thousand orders were still pointing at them. The application joined the two tables and returned nothing for every order.",

  minutes: 35,
  lang: "js",
  requires: ["db-normalization"],

  shortAnswer:
    "A primary key identifies a row; a natural key comes from the domain and a surrogate key is generated and stays stable. NOT NULL, UNIQUE and CHECK enforce rules on every write, including scripts. A foreign key guarantees the referenced row exists, but it does not index the referencing column for you. Cascading actions choose what happens to children when a parent is deleted or updated: CASCADE removes them, RESTRICT refuses, SET NULL keeps them without a parent. Pick the action per relationship, not by habit.",

  ideas: [
    { id: "surrogate", text: "A surrogate key has no meaning outside the database, so it can stay stable when real values change" },
    { id: "constraints", text: "NOT NULL, UNIQUE and CHECK run on every write and keep the rule in one place" },
    { id: "fk", text: "A foreign key guarantees the parent exists, but the child column is not indexed automatically" },
    { id: "cascade", text: "ON DELETE chooses what happens to children: CASCADE deletes, RESTRICT refuses, SET NULL keeps them" },
    { id: "optionality", text: "A nullable foreign key means 'may have no parent', not 'may point at a missing parent'" },
  ],

  misconceptions: [
    {
      id: "natural-better",
      belief: "Natural keys are better because they avoid a meaningless id",
      correction:
        "Natural keys change: emails, usernames and phone numbers all do. A surrogate primary key stays stable, and a UNIQUE constraint still enforces the natural value.",
    },
    {
      id: "fk-index",
      belief: "A foreign key creates an index on the child column",
      correction:
        "The foreign key is a constraint, not an index. Without an index on the referencing column, deleting a parent and joining from the child can scan the whole child table.",
    },
    {
      id: "cascade-safe",
      belief: "ON DELETE CASCADE is convenient, so it is the safe default",
      correction:
        "CASCADE silently deletes rows. On payment, audit or history tables that is data loss. Use RESTRICT where a parent delete should require a decision.",
    },
  ],

  sections: [
    {
      id: "keys",
      title: "A key that stays put",
      simpler:
        "A student's name is easy to read, but people change names. A student number is boring and never changes, which is exactly what a record needs.",
      blocks: [
        {
          id: "keys-1",
          type: "text",
          body: `A **primary key** uniquely identifies a row. There are two ways to choose one.

- **Natural key**: a value from the domain, such as \`email\`, \`isbn\` or \`country_code\`.
- **Surrogate key**: a generated value with no meaning, such as an identity column or a UUID.

A surrogate key is stable. A natural key is meaningful, and meaning changes. When \`email\` is the primary key, a customer changing email means updating the key and every child row that references it. With \`id\`, the email becomes a normal column with a UNIQUE constraint, and changing it touches one row.

Both can coexist:

\`\`\`sql
CREATE TABLE users (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name text NOT NULL
);
\`\`\`

The id is the identity used by other tables. The unique email is the real-world rule. Each does the job it is good at.

UUIDs trade size and index locality for being generatable in the client and not revealing a count. For a small or medium table, a bigint identity is simpler and smaller.` ,
         },
        {
          id: "keys-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Children point at the id, so an email change touches one row",
          source: `const users = [
  { id: 1, email: "ada@example.com" },
  { id: 2, email: "bo@example.com" },
];
const orders = [
  { id: 100, customerId: 1 },
  { id: 101, customerId: 2 },
];

users[0].email = "ada@new.example";
const emailOf = (id) => users.find((user) => user.id === id).email;

console.log("order 100 still points at:", emailOf(orders[0].customerId));
console.log("order 101 points at:", emailOf(orders[1].customerId));`,
          output: ["order 100 still points at: ada@new.example", "order 101 points at: bo@example.com"],
        },
        {
          id: "keys-compare",
          type: "compare",
          wrong: `CREATE TABLE users (
  email text PRIMARY KEY,
  name text NOT NULL
);`,
          right: `CREATE TABLE users (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name text NOT NULL
);`,
          why: "The left key changes when the email changes, so every child row must follow. The right key stays stable while UNIQUE still rejects a duplicate email.",
        },
        {
          id: "q-surrogate",
          type: "question",
          ideaId: "surrogate",
          kind: "choice",
          prompt: "Why is a generated id usually safer as a primary key than an email?",
          options: [
            { id: "stable", text: "It never changes when the real-world value changes" },
            { id: "shorter", text: "It is always shorter than text" },
            { id: "secret", text: "It hides the row from other users" },
          ],
          answerId: "stable",
          why: "A primary key is referenced by children. Keeping it stable means a change to the email touches one row.",
          difficulty: 1,
        },
        {
          id: "q-natural",
          type: "question",
          ideaId: "surrogate",
          kind: "choice",
          prompt: "A team wants to drop the id and use `username` as the primary key because it is already unique. What is the main risk?",
          options: [
            { id: "change", text: "A username change must update every child row, and maybe cannot be done at all" },
            { id: "duplicate", text: "Usernames cannot be unique" },
            { id: "size", text: "Text primary keys are not allowed", misconceptionId: "natural-better" },
          ],
          answerId: "change",
          why: "Natural keys can change. Updating a primary key across referencing tables is a migration, not a normal edit.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "rules",
      title: "The database is the last line of defence",
      simpler:
        "A club has three entrances. Checking membership at one door is not enough; the rule has to hold at every door.",
      blocks: [
        {
          id: "rules-1",
          type: "text",
          body: `Application validation checks one path. The database sees every path: the API, a migration, an admin script, a bulk import, a colleague in \`psql\`.

\`\`\`sql
CREATE TABLE accounts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE,
  balance numeric(12,2) NOT NULL DEFAULT 0 CHECK (balance >= 0),
  plan text NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro'))
);
\`\`\`

- **NOT NULL** refuses missing values.
- **UNIQUE** refuses duplicates. It allows several NULLs, because two unknowns are not known to be equal.
- **CHECK** refuses a row that breaks a rule. It cannot see other rows or other tables.
- **DEFAULT** supplies a value when the insert omits the column.

The \`CHECK\` limitation matters: "one primary address per customer" is a cross-row rule, so it needs a partial unique index (\`UNIQUE (customer_id) WHERE is_primary\`) rather than a CHECK.

Constraints are also documentation. A reader sees \`balance >= 0\` and does not have to guess whether negative balances are legal. Name them when the default generated name would be unclear in an error or a migration.` ,
        },
        {
          id: "rules-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Three rules checked on every row",
          source: `const required = (value) => value !== null && value !== undefined && value !== "";
const positive = (value) => typeof value === "number" && value > 0;

const rows = [
  { email: "ada@example.com", amount: 10 },
  { email: "ada@example.com", amount: -5 },
];
const seen = new Set();

for (const row of rows) {
  const problems = [];
  if (!required(row.email)) problems.push("email is required");
  if (seen.has(row.email)) problems.push("email already exists");
  if (!positive(row.amount)) problems.push("amount must be positive");
  if (problems.length === 0) seen.add(row.email);
  console.log(row.email, row.amount, "->", problems.join(", ") || "accepted");
}`,
          output: [
            "ada@example.com 10 -> accepted",
            "ada@example.com -5 -> email already exists, amount must be positive",
          ],
        },
        {
          id: "q-unique-null",
          type: "question",
          ideaId: "constraints",
          kind: "choice",
          prompt: "A UNIQUE index is on `phone`. Three rows have phone = NULL. What happens?",
          options: [
            { id: "allowed", text: "All three are allowed, because NULLs are not treated as equal" },
            { id: "rejected", text: "The second and third inserts are rejected" },
            { id: "error", text: "The unique index rejects NULL itself" },
          ],
          answerId: "allowed",
          why: "A unique constraint compares values; two unknown values are not known to be equal. Use NOT NULL when a value must exist.",
          difficulty: 2,
        },
        {
          id: "q-check",
          type: "question",
          ideaId: "constraints",
          kind: "choice",
          prompt: "A balance must never go negative. What is the strongest place to enforce it?",
          options: [
            { id: "check", text: "A CHECK (balance >= 0) on the column, plus validation in the app" },
            { id: "app", text: "Only in the API controller" },
            { id: "report", text: "A nightly report that looks for negative values", misconceptionId: "cascade-safe" },
          ],
          answerId: "check",
          why: "Every writer passes through the table. A report finds the damage after it happened.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "foreign",
      title: "Foreign keys and the index nobody added",
      simpler:
        "A building pass that lists a room number. The pass is only useful if the room exists; the building must refuse a pass to a room that was never built.",
      blocks: [
        {
          id: "foreign-1",
          type: "text",
          body: `A foreign key makes the child value point at a real parent row:

\`\`\`sql
CREATE TABLE orders (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
\`\`\`

Now an order cannot reference a customer that does not exist. That protects against the most common orphan bug: deleting a customer and leaving rows that join to nothing.

The part that surprises people is the index. In PostgreSQL, the foreign key does **not** create an index on \`orders.customer_id\`. These all scan the child table without one:

- deleting or updating a parent row, which must check its children;
- joining customers to orders;
- filtering orders by customer.

Add it yourself:

\`\`\`sql
CREATE INDEX orders_customer_id_idx ON orders (customer_id);
\`\`\`

MySQL usually creates an index on the referencing column when you add the foreign key, but do not rely on it across engines: state the index explicitly and check the plan.

A nullable foreign key is a valid product rule. It means "this row may have no parent"; it still refuses a parent id that does not exist.` ,
        },
        {
          id: "foreign-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Checking every child against its parent",
          source: `const customers = new Map([[1, "Ada"], [2, "Bo"]]);
const orders = [
  { id: 100, customerId: 1 },
  { id: 101, customerId: 3 },
];

const orphans = orders.filter((order) => !customers.has(order.customerId));
console.log("orders checked:", orders.length);
console.log("orphans:", orphans.map((order) => order.id).join(", ") || "none");`,
          output: ["orders checked: 2", "orphans: 101"],
        },
        {
          id: "foreign-case",
          type: "realCase",
          title: "The delete that left four thousand orphans",
          situation: "An admin script removed inactive customers with a single DELETE. The orders table had a customer_id, but no foreign key had ever been added.",
          problem: "Four thousand orders stayed behind. The customer page crashed, the revenue report silently dropped those orders, and support could not tell which orders were real.",
          cause: "Without a foreign key, the database had no reason to refuse the parent delete. The orphan rows were valid as far as the orders table was concerned.",
          fix: "The team cleaned the orphans, added the foreign key with NOT VALID, validated it once the data was clean, and put an index on orders.customer_id. The script now deletes or anonymises in one transaction.",
        },
        {
          id: "q-fk-index",
          type: "question",
          ideaId: "fk",
          kind: "choice",
          prompt: "In PostgreSQL, what does a foreign key add to the child column?",
          options: [
            { id: "constraint", text: "A constraint that the parent exists, but no index" },
            { id: "index", text: "A B-tree index", misconceptionId: "fk-index" },
            { id: "trigger", text: "A trigger that deletes children" },
          ],
          answerId: "constraint",
          why: "The constraint is checked on write. The index is a separate decision, and parent deletes plus child joins need it.",
          difficulty: 1,
        },
        {
          id: "q-nullable",
          type: "question",
          ideaId: "optionality",
          kind: "choice",
          prompt: "What does a nullable `customer_id` foreign key allow?",
          options: [
            { id: "no-parent", text: "An order with no customer, but never a customer id that does not exist" },
            { id: "orphan", text: "An order pointing at a deleted customer" },
            { id: "nothing", text: "Nothing; foreign keys cannot be nullable" },
          ],
          answerId: "no-parent",
          why: "NULL means no parent. Any non-NULL value must still match a row in the parent table.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "cascades",
      title: "Choose what a delete does to children",
      simpler:
        "Cancel a subscription: stop the deliveries, keep the receipts, or refuse until the customer has moved their data. The policy is a decision you make once, not a surprise at 2 a.m.",
      blocks: [
        {
          id: "cascades-1",
          type: "text",
          body: `A foreign key can declare what happens to children when the parent is deleted or its key is updated:

| Action | On parent delete |
| --- | --- |
| \`RESTRICT\` / \`NO ACTION\` | Refuse while children exist |
| \`CASCADE\` | Delete the children too |
| \`SET NULL\` | Keep the children, clear the reference |
| \`SET DEFAULT\` | Keep the children, set the reference to its default |

\`\`\`sql
CREATE TABLE order_items (
  order_id bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id bigint NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity int NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (order_id, product_id)
);
\`\`\`

That is a real design: deleting an order should remove its lines, so CASCADE fits. Deleting a product that appears on orders should fail, because the history must remain, so RESTRICT fits.

Rules of thumb:

- **CASCADE** for owned children that have no meaning without the parent.
- **RESTRICT** for history, money, audit and anything another team reads.
- **SET NULL** for a genuine optional link, and only if the column is nullable.

A cascade delete is fast to write and hard to undo. Before choosing it, ask who will read the child rows after the parent is gone. If the answer is "finance", it is not a cascade relationship.

Constraints can also be deferred inside a transaction: \`DEFERRABLE INITIALLY DEFERRED\` waits until COMMIT, which helps when two tables must be filled in a circular order.` ,
        },
        {
          id: "cascades-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "RESTRICT refuses, CASCADE removes",
          source: `const orders = new Map([
  [1, { id: 1, customerId: 7 }],
  [2, { id: 2, customerId: 8 }],
]);
const items = [
  { id: 10, orderId: 1 },
  { id: 11, orderId: 1 },
  { id: 12, orderId: 2 },
];

function deleteOrder(orderId, mode) {
  if (mode === "restrict" && items.some((item) => item.orderId === orderId)) return "refused";
  if (mode === "cascade") {
    for (let i = items.length - 1; i >= 0; i--) {
      if (items[i].orderId === orderId) items.splice(i, 1);
    }
  }
  orders.delete(orderId);
  return "deleted";
}

console.log("restrict:", deleteOrder(1, "restrict"), "items left:", items.length);
console.log("cascade:", deleteOrder(1, "cascade"), "items left:", items.length);`,
          output: ["restrict: refused items left: 3", "cascade: deleted items left: 1"],
        },
        {
          id: "q-ai-cascade",
          type: "question",
          ideaId: "cascade",
          kind: "find-bug",
          prompt: "AI added this foreign key. Accounting needs payment records even after an invoice is archived. What is wrong?",
          code: `CREATE TABLE payments (
  id bigint PRIMARY KEY,
  invoice_id bigint REFERENCES invoices(id) ON DELETE CASCADE,
  amount numeric(12,2) NOT NULL
);`,
          options: [
            { id: "cascade", text: "Deleting an invoice deletes its payments; this relationship should use RESTRICT" },
            { id: "amount", text: "amount should be double precision" },
            { id: "fk", text: "A payment cannot reference an invoice" },
          ],
          answerId: "cascade",
          why: "CASCADE is for children with no independent life. A payment record must outlive the invoice row.",
          difficulty: 2,
        },
        {
          id: "q-restrict",
          type: "question",
          ideaId: "cascade",
          kind: "choice",
          prompt: "Deleting a product that appears on existing orders must keep the order history. Which action?",
          options: [
            { id: "restrict", text: "ON DELETE RESTRICT, so the delete fails while order lines reference it" },
            { id: "cascade", text: "ON DELETE CASCADE, so the history disappears with the product", misconceptionId: "cascade-safe" },
            { id: "null", text: "ON DELETE SET NULL, so every order line loses its product" },
          ],
          answerId: "restrict",
          why: "The line needs its product to mean anything. Refusing the delete keeps the history intact and forces a deliberate archive path.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "A surrogate primary key plus a UNIQUE constraint on the natural value",
      "NOT NULL, CHECK and UNIQUE on every rule that must hold for all writers",
      "A foreign key on every real relationship, with an index on the child column",
      "RESTRICT on money, audit and history; CASCADE only for owned children",
    ],
    avoid: [
      "Using a changeable natural value as the primary key",
      "Assuming a foreign key indexed the child column",
      "Adding CASCADE to a table another team relies on for history",
    ],
  },

  explain: {
    prompt: "A delete removed a customer and left thousands of orders, and later a bulk delete wiped payment rows that finance needed. Explain the constraints involved and what you would change.",
    modelAnswer:
      "The orphan orders mean there was no foreign key from orders to customers, or it was missing in that environment, so the database had no reason to refuse the parent delete. I would add the foreign key, clean the existing orphans first, use NOT VALID and then VALIDATE so the table does not lock during the check, and add an index on orders.customer_id for parent deletes and joins. The payment loss is a cascade choice: ON DELETE CASCADE says the payment has no independent life, but finance needs it, so that relationship should be RESTRICT or the invoice should be archived rather than deleted. Primary keys should be stable surrogates, with UNIQUE on the real values, and NOT NULL plus CHECK should enforce rules at the table so scripts cannot bypass them.",
  },

  reviewQuestions: [
    {
      id: "r-surrogate",
      ideaId: "surrogate",
      kind: "choice",
      prompt: "Why keep a surrogate primary key when the table already has a unique email?",
      options: [
        { id: "stable", text: "The id stays stable when the email changes" },
        { id: "unique", text: "The email cannot be unique on its own" },
        { id: "size", text: "Emails cannot be indexed" },
      ],
      answerId: "stable",
      why: "Children reference the key. A stable key means a real-world change touches one row.",
      difficulty: 1,
    },
    {
      id: "r-check",
      ideaId: "constraints",
      kind: "choice",
      prompt: "Which rule can a CHECK constraint enforce?",
      options: [
        { id: "row", text: "balance >= 0 on the same row" },
        { id: "other", text: "One primary address per customer" },
        { id: "join", text: "The parent row still exists" },
      ],
      answerId: "row",
      why: "CHECK sees only the row being written. Cross-row rules need a unique index or a trigger, and parent existence is a foreign key.",
      difficulty: 2,
    },
    {
      id: "r-fk-index",
      ideaId: "fk",
      kind: "choice",
      prompt: "What must you add to make parent deletes and child joins fast?",
      options: [
        { id: "index", text: "An index on the child's foreign key column" },
        { id: "trigger", text: "A trigger on the parent table" },
        { id: "cascade", text: "ON DELETE CASCADE", misconceptionId: "fk-index" },
      ],
      answerId: "index",
      why: "The foreign key does not add one. Without it, checks and joins scan the child table.",
      difficulty: 1,
    },
    {
      id: "r-cascade",
      ideaId: "cascade",
      kind: "choice",
      prompt: "Which relationship is the best fit for ON DELETE CASCADE?",
      options: [
        { id: "owned", text: "An order and its order lines, which have no meaning without the order" },
        { id: "history", text: "A customer and their payment history" },
        { id: "optional", text: "A product and its optional category" },
      ],
      answerId: "owned",
      why: "CASCADE suits owned children. History and optional links need RESTRICT or SET NULL.",
      difficulty: 2,
    },
  ],

  summary: [
    "A surrogate key stays stable while a unique natural value still prevents duplicates",
    "NOT NULL, UNIQUE and CHECK enforce rules for every writer, including scripts",
    "A foreign key guarantees the parent exists but does not index the child column",
    "CASCADE deletes children, RESTRICT refuses, and SET NULL keeps them without a parent",
    "Choose the delete action per relationship, especially for money and history",
  ],

  sources: [
    { label: "PostgreSQL: Constraints", url: "https://www.postgresql.org/docs/current/ddl-constraints.html" },
    { label: "PostgreSQL: CREATE TABLE", url: "https://www.postgresql.org/docs/current/sql-createtable.html" },
    { label: "MySQL: FOREIGN KEY Constraints", url: "https://dev.mysql.com/doc/refman/8.0/en/create-table-foreign-keys.html" },
    { label: "Use The Index, Luke: Indexing Foreign Keys", url: "https://use-the-index-luke.com/sql/join/foreign-keys" },
  ],
};
