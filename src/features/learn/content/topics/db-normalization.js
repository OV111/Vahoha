// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model data anomalies in JS;
// SQL is shown as plain code.
export default {
  topicId: "db-normalization",
  title: "Normalization and ER modeling",
  mystery: "One customer moved city; the shipping report still sent half their orders to the old address. The same city was stored on every order. Why?",

  minutes: 40,
  lang: "js",
  requires: ["db-schema-design"],

  shortAnswer:
    "Normalization removes duplicated facts so one change happens in one place. 1NF keeps one value per cell and no repeating groups. 2NF removes columns that depend on only part of a composite key. 3NF removes columns that depend on another non-key column. BCNF handles the remaining case where a non-key column determines part of a key. Stop when the anomalies are gone, and denormalize only on purpose, with a way to keep the copy correct. Model entities and relationships before you draw tables.",

  ideas: [
    { id: "atomic", text: "1NF: one value per cell with no repeating groups, so a list belongs in rows, not in a comma string" },
    { id: "full-key", text: "2NF: every non-key column depends on the whole composite key, not just part of it" },
    { id: "transitive", text: "3NF: no non-key column depends on another non-key column; each fact lives once" },
    { id: "bcnf", text: "BCNF: every determinant is a candidate key; beyond that, split only when reads pay for it" },
    { id: "er", text: "Entities, relationships and cardinality come before tables; many-to-many becomes a join table" },
  ],

  misconceptions: [
    {
      id: "normalize-max",
      belief: "More normalization is always better",
      correction:
        "Every split adds a join to common reads. Normalize until the update, insert and delete anomalies are gone, then denormalize deliberately and document how the copy stays correct.",
    },
    {
      id: "json-atomic",
      belief: "A JSON or array column satisfies 1NF because its type is one value",
      correction:
        "The content is still a repeating group. You cannot join to an element or enforce its shape with a normal key, and a query per element becomes a scan inside the document.",
    },
    {
      id: "er-tables",
      belief: "An ER diagram is just the finished tables drawn as boxes",
      correction:
        "It models entities, relationships, cardinality and optionality before tables exist. That is where a many-to-many relationship becomes a join table and a nullable side becomes a LEFT JOIN.",
    },
  ],

  sections: [
    {
      id: "first",
      title: "1NF: one value per cell",
      simpler:
        "An address book with one line per phone number. A line that says '555-0100, 555-0101' looks tidy, but you cannot sort, search or delete one number without editing the text.",
      blocks: [
        {
          id: "first-1",
          type: "text",
          body: `First normal form is about **shape**. Each column holds one value, and no cell holds a list.

\`\`\`sql
-- not 1NF as a practical model: the phone column holds several values
CREATE TABLE customers (
  id bigint PRIMARY KEY,
  name text,
  phones text        -- '555-0100, 555-0101'
);
\`\`\`

The fix is a child table:

\`\`\`sql
CREATE TABLE customer_phones (
  customer_id bigint NOT NULL REFERENCES customers(id),
  phone text NOT NULL,
  PRIMARY KEY (customer_id, phone)
);
\`\`\`

Now each phone is a row. You can find a number, delete one number, and add a second without rewriting a string. The same reasoning applies to comma-separated tags and to a JSON array used as a list of values.

A JSON column is not automatically wrong. It is the right tool for a payload you read and write whole and never filter element by element. The moment a query says "find the row where one element equals x", the list wants to be rows.

1NF also rules out repeating **columns**: \`phone1\`, \`phone2\`, \`phone3\` is the same list with a fixed, wrong limit.` ,
        },
        {
          id: "first-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A comma-separated column split into rows",
          source: `const rows = [
  { id: 1, name: "Ada", phones: "555-0100, 555-0101" },
  { id: 2, name: "Bo", phones: "555-0200" },
];

const phones = rows.flatMap((row) =>
  row.phones.split(",").map((phone) => ({ id: row.id, phone: phone.trim() })),
);

console.log("customer rows:", rows.length);
console.log("phone rows:", phones.length);
console.log(phones.map((row) => row.id + ":" + row.phone).join(" "));`,
          output: [
            "customer rows: 2",
            "phone rows: 3",
            "1:555-0100 1:555-0101 2:555-0200",
          ],
        },
        {
          id: "first-case",
          type: "realCase",
          title: "The phone column nobody could search",
          situation: "A support tool stored up to three phone numbers in one text column, separated by commas, because the signup form had always done it that way.",
          problem: "Agents could not find a caller by number without a LIKE '%...%' search. Deleting one number meant editing a string, and a second form wrote them in a different order, so duplicates appeared.",
          cause: "The column mixed a list into a cell. Every operation had to parse the string, and no index could answer 'who owns this number'.",
          fix: "The numbers moved to a child table keyed by customer and phone, with an index for lookup. The form writes one row per number, and a unique constraint stops the same number twice.",
        },
        {
          id: "q-atomic",
          type: "question",
          ideaId: "atomic",
          kind: "choice",
          prompt: "Which column breaks 1NF as a practical data model?",
          options: [
            { id: "tags", text: "tags text holding 'react, sql, css'" },
            { id: "email", text: "email text holding one address" },
            { id: "created", text: "created_at timestamptz holding one instant" },
          ],
          answerId: "tags",
          why: "The tags column holds a list in one cell. The other two hold a single value of their type.",
          difficulty: 1,
        },
        {
          id: "q-json",
          type: "question",
          ideaId: "atomic",
          kind: "choice",
          prompt: "When is a JSON column a reasonable choice?",
          options: [
            { id: "whole", text: "When the payload is read and written whole and never filtered element by element" },
            { id: "always", text: "Always: JSON removes the need for normalization" },
            { id: "never", text: "Never: JSON is not allowed in PostgreSQL", misconceptionId: "json-atomic" },
          ],
          answerId: "whole",
          why: "A document is a good unit when it is a unit. If you query inside it, the elements want to be rows.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "second",
      title: "2NF: the whole key, not part of it",
      simpler:
        "A receipt line lists the order, the product and the product's name. The name describes the product, not this particular line, so writing it on every line copies the same fact.",
      blocks: [
        {
          id: "second-1",
          type: "text",
          body: `Second normal form only matters when the primary key has **more than one column**. A non-key column must depend on the whole key.

\`\`\`sql
CREATE TABLE order_items (
  order_id bigint NOT NULL,
  product_id bigint NOT NULL,
  product_name text,        -- depends on product_id alone
  quantity int NOT NULL,
  PRIMARY KEY (order_id, product_id)
);
\`\`\`

\`product_name\` depends on \`product_id\`, which is only part of the key. That is a **partial dependency**, and it causes three anomalies:

- **Update**: rename the product and you must update every order line that mentions it.
- **Insert**: you cannot store a product before someone orders it.
- **Delete**: deleting the last order line deletes the only record of the product name.

The fix is to give the product its own row:

\`\`\`sql
CREATE TABLE products (
  id bigint PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE order_items (
  order_id bigint NOT NULL,
  product_id bigint NOT NULL REFERENCES products(id),
  quantity int NOT NULL,
  PRIMARY KEY (order_id, product_id)
);
\`\`\`

The rule in plain words: every non-key column depends on the key, the whole key, and nothing but the key. 2NF is the "whole key" part.` ,
        },
        {
          id: "second-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The same product name copied onto every line",
          source: `const items = [
  { orderId: 1, productId: 10, productName: "Keyboard", quantity: 2 },
  { orderId: 1, productId: 11, productName: "Mouse", quantity: 1 },
  { orderId: 2, productId: 10, productName: "Keyboard", quantity: 1 },
];

const names = new Map();
for (const item of items) names.set(item.productId, item.productName);

console.log("line rows:", items.length);
console.log("distinct products:", names.size);
console.log("copies that must stay in sync:", items.length - names.size);`,
          output: [
            "line rows: 3",
            "distinct products: 2",
            "copies that must stay in sync: 1",
          ],
        },
        {
          id: "q-ai-2nf",
          type: "question",
          ideaId: "full-key",
          kind: "find-bug",
          prompt: "AI created this table. Which column violates 2NF?",
          code: `CREATE TABLE order_items (
  order_id bigint NOT NULL,
  product_id bigint NOT NULL,
  product_name text,
  quantity int NOT NULL,
  PRIMARY KEY (order_id, product_id)
);`,
          options: [
            { id: "name", text: "product_name depends on product_id alone, part of the key" },
            { id: "quantity", text: "quantity depends on both key columns" },
            { id: "key", text: "A table cannot have a two-column primary key" },
          ],
          answerId: "name",
          why: "A partial dependency repeats the name on every line. Move it to products, where product_id is the whole key.",
          difficulty: 2,
        },
        {
          id: "q-partial",
          type: "question",
          ideaId: "full-key",
          kind: "choice",
          prompt: "When can a table only violate 2NF?",
          options: [
            { id: "composite", text: "When its primary key has more than one column" },
            { id: "always", text: "In every table with a text column" },
            { id: "never", text: "2NF only applies to views" },
          ],
          answerId: "composite",
          why: "A partial dependency needs a key with parts. With a single-column key, no non-key column can depend on only part of it.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "third",
      title: "3NF: nothing but the key",
      simpler:
        "An order form asks for the customer's city. The city answers a question about the customer, not about the order, so it belongs on the customer's record.",
      blocks: [
        {
          id: "third-1",
          type: "text",
          body: `Third normal form removes **transitive dependencies**: a non-key column that depends on another non-key column.

\`\`\`sql
CREATE TABLE orders (
  id bigint PRIMARY KEY,
  customer_id bigint NOT NULL,
  customer_city text          -- depends on customer_id, not on id
);
\`\`\`

The city depends on the customer. Store it on the order and every order is a copy that can disagree with the others.

\`\`\`sql
CREATE TABLE customers (
  id bigint PRIMARY KEY,
  city text NOT NULL
);

CREATE TABLE orders (
  id bigint PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers(id)
);
\`\`\`

The same pattern covers \`product_price\` on an order line, \`author_name\` on a post, and \`department_name\` on an employee.

One subtlety: an order line often **should** keep the price charged at the time of sale, even though price is also a product attribute. That is not a normalization mistake; it is a different fact. "Current price" and "price paid" are two columns with two meanings. Name them so the difference is visible.

3NF's short form: every non-key column depends on the key, the whole key, and nothing but the key. 1NF and 2NF fix shape and partial keys; 3NF fixes chains.` ,
        },
        {
          id: "third-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Two copies of a city drift apart",
          source: `const orders = [
  { id: 1, customerId: 7, customerCity: "Lagos" },
  { id: 2, customerId: 7, customerCity: "Lagos" },
];

orders[0].customerCity = "Abuja";
const disagree = orders.filter((order) => order.customerCity !== orders[0].customerCity);

console.log("copies of the city:", orders.length);
console.log("copies that now disagree:", disagree.length);`,
          output: ["copies of the city: 2", "copies that now disagree: 1"],
        },
        {
          id: "third-compare",
          type: "compare",
          wrong: `CREATE TABLE orders (
  id bigint PRIMARY KEY,
  customer_id bigint REFERENCES customers(id),
  customer_city text
);`,
          right: `CREATE TABLE orders (
  id bigint PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers(id)
);
-- customer_city lives on customers, once`,
          why: "The city depends on the customer. Keeping it on every order copies the fact and creates an update anomaly when the customer moves.",
        },
        {
          id: "q-transitive",
          type: "question",
          ideaId: "transitive",
          kind: "choice",
          prompt: "Which column violates 3NF in a table keyed by `order_id`?",
          options: [
            { id: "city", text: "customer_city, which depends on customer_id" },
            { id: "total", text: "total, which is computed from the order's lines" },
            { id: "created", text: "created_at, which depends on the order" },
          ],
          answerId: "city",
          why: "The city is a fact about the customer, reached through another non-key column.",
          difficulty: 2,
        },
        {
          id: "q-paid-price",
          type: "question",
          ideaId: "transitive",
          kind: "choice",
          prompt: "An order line stores both the product's current price and the price paid. Is that a 3NF violation?",
          options: [
            { id: "no", text: "No: the price paid is a fact about that sale, not a copy of the current price" },
            { id: "yes", text: "Yes: price belongs only on products" },
            { id: "depends", text: "Only if the product is renamed" },
          ],
          answerId: "no",
          why: "Two columns with different meanings are not duplication. The current price can change; the paid price must not.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "bcnf",
      title: "BCNF and knowing when to stop",
      simpler:
        "A meeting room is booked by course and by teacher. If each teacher teaches one course, the teacher decides the course, even though the room booking is the key. One fact has two bosses.",
      blocks: [
        {
          id: "bcnf-1",
          type: "text",
          body: `Boyce-Codd normal form is the stricter version of 3NF. It says every **determinant** must be a candidate key.

The classic case needs overlapping candidate keys:

\`\`\`sql
-- one teacher teaches one subject; a student takes several subjects
CREATE TABLE enrolments (
  student text,
  subject text,
  teacher text,
  PRIMARY KEY (student, subject)
);
\`\`\`

\`subject -> teacher\` holds, but \`subject\` alone is not a candidate key (a subject has many students). So the table is in 3NF but not BCNF. The fix is to store the subject-teacher fact once:

\`\`\`sql
CREATE TABLE subjects (subject text PRIMARY KEY, teacher text NOT NULL);
CREATE TABLE enrolments (
  student text,
  subject text REFERENCES subjects(subject),
  PRIMARY KEY (student, subject)
);
\`\`\`

Most schemas reach BCNF naturally. The question worth asking is not "can I split more?" but "which anomalies remain, and does a read need this shape?".

Denormalization is a deliberate trade: copy a value to avoid a join, then accept that the copy can drift. Make the copy safe with a trigger, a materialized view, or a single write path that updates both. Write down which one you chose, or the next developer will "fix" the duplicate and change the behavior.

Normalize until the anomalies hurt less than the joins. For a read-heavy report, a materialized view is usually better than a permanently duplicated column.` ,
        },
        {
          id: "bcnf-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "One subject determines one teacher",
          source: `const enrolments = [
  { student: "Ada", subject: "Math", teacher: "Mr B" },
  { student: "Bo", subject: "Math", teacher: "Mr B" },
  { student: "Ada", subject: "Art", teacher: "Ms C" },
];

const teachers = new Map();
for (const row of enrolments) teachers.set(row.subject, row.teacher);

console.log("enrolment rows:", enrolments.length);
console.log("distinct subjects:", teachers.size);
console.log("subject -> teacher:", [...teachers].map(([subject, teacher]) => subject + "=" + teacher).join(", "));`,
          output: [
            "enrolment rows: 3",
            "distinct subjects: 2",
            "subject -> teacher: Math=Mr B, Art=Ms C",
          ],
        },
        {
          id: "q-bcnf",
          type: "question",
          ideaId: "bcnf",
          kind: "choice",
          prompt: "A table has candidate keys (student, subject) and the rule `subject -> teacher`. Which normal form does it break?",
          options: [
            { id: "bcnf", text: "BCNF, because subject determines teacher but is not a candidate key" },
            { id: "first", text: "1NF, because a row has three columns" },
            { id: "none", text: "None: a functional dependency is always allowed" },
          ],
          answerId: "bcnf",
          why: "Every determinant must be a candidate key. Here subject is a determinant that is not.",
          difficulty: 3,
        },
        {
          id: "q-stop",
          type: "question",
          ideaId: "bcnf",
          kind: "choice",
          prompt: "A read-heavy report needs a value copied to avoid a four-table join. What is the responsible move?",
          options: [
            { id: "deliberate", text: "Denormalize on purpose, with a trigger, view or single write path that keeps the copy correct" },
            { id: "never", text: "Refuse: normalization is always more important" },
            { id: "any", text: "Copy it wherever it is convenient and fix drift later" },
          ],
          answerId: "deliberate",
          why: "A copy is a trade. It is safe when one mechanism owns it and the choice is documented.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "er",
      title: "Model the relationships first",
      simpler:
        "Before you build shelves, decide what the things are and how they connect: a customer places orders, an order contains products. The shelves come after.",
      blocks: [
        {
          id: "er-1",
          type: "text",
          body: `An entity-relationship model names the **things**, the **relationships** between them, and how many of each side can take part.

- **Entity**: customer, order, product. Usually becomes a table.
- **Relationship**: places, contains, manages. Becomes a foreign key or a join table.
- **Cardinality**: one-to-many, many-to-many, one-to-one.
- **Optionality**: must a customer have an order? Can an order have no lines yet?

Two rules cover most of the translation:

1. **One-to-many** puts the foreign key on the many side. A customer has many orders, so \`orders.customer_id\` points at the customer.
2. **Many-to-many** needs a join table. An order contains many products, and a product appears in many orders, so \`order_items\` holds both keys plus the facts about that pairing, such as quantity.

Optionality is not cosmetic. A nullable foreign key says "this row may have no parent", which is a different product rule from "every order must belong to a customer". That choice shows up in the schema, in the API validation, and in every LEFT JOIN.

Draw the model before writing DDL. A many-to-many discovered after the tables exist is an expensive migration, and a missing optionality rule becomes a NULL that every query has to guess about.` ,
        },
        {
          id: "er-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Cardinality decides the shape",
          source: `const model = [
  { entity: "Customer", relation: "places", target: "Order", cardinality: "1:N" },
  { entity: "Order", relation: "contains", target: "Product", cardinality: "N:M" },
];

for (const item of model) {
  console.log(item.entity, item.relation, item.target, "(" + item.cardinality + ")");
}

console.log("join tables needed:", model.filter((item) => item.cardinality === "N:M").length);`,
          output: [
            "Customer places Order (1:N)",
            "Order contains Product (N:M)",
            "join tables needed: 1",
          ],
        },
        {
          id: "q-cardinality",
          type: "question",
          ideaId: "er",
          kind: "choice",
          prompt: "A customer has many orders, and each order belongs to one customer. Where does the foreign key go?",
          options: [
            { id: "orders", text: "On orders, pointing at the customer" },
            { id: "customers", text: "On customers, pointing at an order" },
            { id: "third", text: "In a third table, because the relationship is many-to-one" },
          ],
          answerId: "orders",
          why: "The many side holds the key. A customer with ten orders cannot store ten ids in one column.",
          difficulty: 2,
        },
        {
          id: "q-join-table",
          type: "question",
          ideaId: "er",
          kind: "choice",
          prompt: "Why does a many-to-many relationship need a join table?",
          options: [
            { id: "pair", text: "The pairing itself is a row, with its own facts such as quantity" },
            { id: "speed", text: "Join tables make queries faster than foreign keys" },
            { id: "optional", text: "It is optional; arrays can replace it", misconceptionId: "er-tables" },
          ],
          answerId: "pair",
          why: "Each pairing needs one row. That row can also carry facts that belong to the relationship rather than to either entity.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "1NF when a column holds a list or repeating columns",
      "2NF when a composite key has a non-key column that depends on only one part",
      "3NF when a non-key column describes another non-key column",
      "BCNF when a non-key column determines part of a candidate key",
      "An ER model before writing DDL for a new feature",
    ],
    avoid: [
      "Storing comma-separated ids or arrays you later need to join",
      "Normalizing past the anomalies into joins nobody needs",
      "Denormalizing without one owner for the copied value",
    ],
  },

  explain: {
    prompt: "An orders table stores the customer's city on every order. A city change breaks old reports, and a product rename means editing thousands of rows. Explain how normalization would prevent both.",
    modelAnswer:
      "Both are duplicated facts. The city depends on the customer, not on the order, which is a transitive dependency, so it violates 3NF. When it is copied onto every order, a move updates some rows and not others, and reports disagree. The fix is to store the city once on customers and keep only customer_id on orders; a join reads the current city. The repeated product name on order lines is a partial dependency when the key is (order_id, product_id): the name depends on product_id alone, which breaks 2NF. It belongs in products, with order lines storing product_id and the facts of that line. I would keep the price paid on the line, because that is a different fact from the current price, and normalize until the update, insert and delete anomalies are gone rather than splitting for its own sake.",
  },

  reviewQuestions: [
    {
      id: "r-1nf",
      ideaId: "atomic",
      kind: "choice",
      prompt: "What does 1NF require of a cell?",
      options: [
        { id: "one", text: "One value, with no repeating group inside it" },
        { id: "text", text: "A text value" },
        { id: "null", text: "No NULLs" },
      ],
      answerId: "one",
      why: "Atomicity is about shape. A list in one cell is a repeating group.",
      difficulty: 1,
    },
    {
      id: "r-2nf",
      ideaId: "full-key",
      kind: "choice",
      prompt: "Which dependency does 2NF remove?",
      options: [
        { id: "partial", text: "A non-key column that depends on only part of a composite key" },
        { id: "chain", text: "A non-key column that depends on another non-key column" },
        { id: "foreign", text: "A foreign key that points at another table" },
      ],
      answerId: "partial",
      why: "2NF is about the whole key. Chains of non-key dependencies are 3NF's job.",
      difficulty: 2,
    },
    {
      id: "r-3nf",
      ideaId: "transitive",
      kind: "choice",
      prompt: "`orders` stores `customer_city` next to `customer_id`. Which anomaly follows?",
      options: [
        { id: "drift", text: "One order can show an old city after the customer moves" },
        { id: "insert", text: "Orders can no longer be inserted" },
        { id: "none", text: "None, as long as the city is short", misconceptionId: "normalize-max" },
      ],
      answerId: "drift",
      why: "The city is a fact about the customer, copied per order. Copies drift when the source changes.",
      difficulty: 2,
    },
    {
      id: "r-er",
      ideaId: "er",
      kind: "choice",
      prompt: "What does the many side of a one-to-many relationship hold?",
      options: [
        { id: "fk", text: "The foreign key to the one side" },
        { id: "array", text: "An array of the one side's ids" },
        { id: "nothing", text: "Nothing; the relationship lives only in code" },
      ],
      answerId: "fk",
      why: "Each row on the many side points at its one parent. Arrays on the parent side break 1NF and are hard to join.",
      difficulty: 2,
    },
  ],

  summary: [
    "1NF keeps one value per cell and moves lists into rows",
    "2NF removes columns that depend on only part of a composite key",
    "3NF removes columns that depend on another non-key column",
    "BCNF requires every determinant to be a candidate key; stop when the remaining anomalies are acceptable",
    "Model entities, relationships and cardinality before writing tables",
  ],

  sources: [
    { label: "PostgreSQL: Constraints", url: "https://www.postgresql.org/docs/current/ddl-constraints.html" },
    { label: "PostgreSQL: Table Design", url: "https://www.postgresql.org/docs/current/ddl.html" },
    { label: "MySQL: Optimizing Database Structure", url: "https://dev.mysql.com/doc/refman/8.0/en/optimizing-database-structure.html" },
    { label: "Use The Index, Luke: The Join Operation", url: "https://use-the-index-luke.com/sql/join" },
  ],
};
