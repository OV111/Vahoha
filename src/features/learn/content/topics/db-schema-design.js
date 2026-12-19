// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. SQL can't run in the lesson console, so SQL is
// shown as plain code and the runnable examples model the same idea in JS.
export default {
  topicId: "db-schema-design",
  title: "Tables, keys and relationships",
  mystery: "A customer changed their email, but half the app still shows the old one. How can one email exist in two states?",
  minutes: 35,
  lang: "js",
  requires: [],

  shortAnswer:
    "A relational schema stores each kind of thing in its own table, gives every row a key that never changes, and links tables with foreign keys. Each fact lives in one place, so an update can't leave copies that disagree. Constraints let the database itself refuse bad data. Copy data only on purpose, for measured speed or for history that must not change.",

  ideas: [
    { id: "tables-keys", text: "A table holds one kind of thing, and every row has a primary key that never changes" },
    { id: "relationships", text: "Relationships are foreign keys: one-to-many puts the key on the many side, many-to-many needs a join table" },
    { id: "one-fact-one-place", text: "Normalization: store each fact once, so an update can't leave copies that disagree" },
    { id: "constraints", text: "Constraints (NOT NULL, UNIQUE, FOREIGN KEY, CHECK) make the database refuse bad data, whatever code writes it" },
    { id: "copy-on-purpose", text: "Copy data only on purpose: for speed you measured, or for history that must not change, like the price on an invoice" },
  ],

  misconceptions: [
    {
      id: "app-checks-enough",
      belief: "Checking in the code is enough, so constraints are extra work",
      correction: "Many things write to a database: other services, scripts, two requests at the same moment. Only the database sees all of them. A UNIQUE constraint stops two signups with one email arriving at the same time; a check in code doesn't.",
    },
    {
      id: "list-in-column",
      belief: "A list of ids in one column, like tags = '3,7,9', is fine",
      correction: "The database can't index it, join on it or check that the ids exist. A join table with one row per pair can do all three.",
    },
    {
      id: "never-copy",
      belief: "A good schema never copies any data",
      correction: "Some copies are facts of their own. The price on an invoice is the price that was paid, and it must not change when the product's price changes later.",
    },
  ],

  sections: [
    {
      id: "tables",
      title: "One table per kind of thing",
      simpler:
        "Think of a filing cabinet: one drawer for customers, one for orders. Every card has a number written on it that never changes, so other cards can say \"see customer 7\".",
      blocks: [
        {
          id: "tables-1",
          type: "text",
          body: `A relational database stores data in **tables**. Each table holds **one kind of thing**: users, orders, products. Each row is one of them, and each column is one fact about it.

Every row needs a **primary key**: a value that identifies it and **never changes**. Usually it's a number or a UUID that the database generates, not something from the real world. Emails change, names change, even "unique" product codes get reused. An id that means nothing can't go out of date.

\`\`\`sql
CREATE TABLE users (
  id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email  text NOT NULL UNIQUE,
  name   text NOT NULL
);
\`\`\`

The email is still unique, and the database enforces it. It just isn't the **identity** of the row, so a user can change it without breaking every link to them.`,
        },
        { id: "tables-pic", type: "picture", diagram: "schema-relations", alt: "users has many orders through orders.user_id. students and courses are linked through the enrollments join table." },
        {
          id: "q-key",
          type: "question",
          ideaId: "tables-keys",
          kind: "choice",
          prompt: "Which column makes the best primary key for a users table?",
          options: [
            { id: "id", text: "A generated id that means nothing outside the database" },
            { id: "email", text: "The email, since it is unique" },
            { id: "name", text: "The full name" },
          ],
          answerId: "id",
          why: "A primary key must never change, because other tables point to it. Emails change; a generated id doesn't.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "relationships",
      title: "Relationships are foreign keys",
      simpler:
        "An order card says \"customer 7\". That's the link. If a student can take many courses and a course has many students, you need a third box of cards that each say \"student 1 takes course SQL\".",
      blocks: [
        {
          id: "relationships-1",
          type: "text",
          body: `Tables link through **foreign keys**: a column that holds another table's primary key.

**One-to-many**: one user has many orders. The key goes on the **many** side: each order has a \`user_id\`. (A user can't hold a list of orders in one column; see below.)

**Many-to-many**: a student takes many courses, and a course has many students. Neither side can hold the key, so you add a **join table**, \`enrollments\`, with one row per pair: \`(student_id, course_id)\`. It can carry facts about the pair too, like the enrollment date or the grade.

**One-to-one**: rare. Often it's just more columns on the same table.

\`\`\`sql
CREATE TABLE orders (
  id       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id  bigint NOT NULL REFERENCES users(id),
  total    numeric(10, 2) NOT NULL CHECK (total >= 0)
);

CREATE TABLE enrollments (
  student_id  bigint REFERENCES students(id),
  course_id   bigint REFERENCES courses(id),
  PRIMARY KEY (student_id, course_id)
);
\`\`\``,
        },
        {
          id: "relationships-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The same links, modelled with arrays",
          source: `const users = [{ id: 1, name: "Ada" }, { id: 2, name: "Bo" }];
const orders = [
  { id: 10, userId: 1, total: 30 },
  { id: 11, userId: 1, total: 12 },
  { id: 12, userId: 2, total: 50 },
];
// many-to-many: students and courses meet in a join table
const enrollments = [
  { studentId: 1, courseId: "sql" },
  { studentId: 1, courseId: "js" },
  { studentId: 2, courseId: "sql" },
];

const ordersOf = (userId) => orders.filter((o) => o.userId === userId).map((o) => o.id);
console.log(ordersOf(1).join(", "));

const studentsIn = (courseId) => enrollments.filter((e) => e.courseId === courseId).length;
console.log(studentsIn("sql"));`,
          output: ["10, 11", "2"],
        },
        {
          id: "q-fk-side",
          type: "question",
          ideaId: "relationships",
          kind: "choice",
          prompt: "A post has many comments. Where does the foreign key go?",
          options: [
            { id: "comments", text: "A post_id column on comments" },
            { id: "posts", text: "A comment_ids column on posts", misconceptionId: "list-in-column" },
            { id: "both", text: "On both tables" },
          ],
          answerId: "comments",
          why: "In one-to-many, the key goes on the many side. Each comment knows its one post.",
          difficulty: 1,
        },
        {
          id: "q-many",
          type: "question",
          ideaId: "relationships",
          kind: "choice",
          prompt: "Products can have many tags, and a tag belongs to many products. How do you store that?",
          options: [
            { id: "join", text: "A product_tags table with one row per (product_id, tag_id) pair" },
            { id: "csv", text: "A tags column on products holding \"3,7,9\"", misconceptionId: "list-in-column" },
            { id: "copy", text: "A copy of each product for every tag" },
          ],
          answerId: "join",
          why: "Many-to-many needs a join table. The database can index it, join on it and check that both ids exist.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "normalize",
      title: "Each fact in one place",
      simpler:
        "If your address is written in ten notebooks, moving house means finding all ten. Miss one, and someone sends a letter to the old house. Write it once, and everyone looks it up.",
      blocks: [
        {
          id: "normalize-1",
          type: "text",
          body: `**Normalization** means storing every fact **once**. Instead of copying the customer's email onto every order, an order stores \`user_id\`, and the email lives only on the user.

That's the answer to the mystery. The email had been copied into several tables. The update changed one copy and missed the others, so now the app shows whichever copy each page happens to read.

The textbook normal forms (1NF, 2NF, 3NF) come down to a few habits:

- One value per cell: no lists in a column, no \`phone1\`, \`phone2\`, \`phone3\`.
- Every column describes the row's own key, not something else. The customer's email is about the customer, so it belongs on the customer.
- If you'd have to update the same fact in two places, it belongs in one table that both point to.`,
        },
        {
          id: "normalize-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Copies drift apart; a single fact can't",
          source: `// Copied: the email lives on every order
const ordersCopied = [
  { id: 1, email: "ada@old.example" },
  { id: 2, email: "ada@old.example" },
];
ordersCopied[0].email = "ada@new.example"; // the update found only one copy
console.log(new Set(ordersCopied.map((o) => o.email)).size);

// Normalized: orders point to the user, and the email lives once
const users = { 7: { email: "ada@old.example" } };
const orders = [{ id: 1, userId: 7 }, { id: 2, userId: 7 }];
users[7].email = "ada@new.example";
console.log(new Set(orders.map((o) => users[o.userId].email)).size);`,
          output: ["2", "1"],
        },
        {
          id: "q-copy",
          type: "question",
          ideaId: "one-fact-one-place",
          kind: "choice",
          prompt: "Every order row stores the customer's name and email. What goes wrong first?",
          options: [
            { id: "drift", text: "When a customer changes their email, old orders keep the old one, and pages disagree" },
            { id: "slow", text: "Reads become slower" },
            { id: "nothing", text: "Nothing: copies make reads easier" },
          ],
          answerId: "drift",
          why: "A fact stored in many places has to be updated in all of them. Sooner or later one is missed.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "constraints",
      title: "Let the database say no",
      simpler:
        "A bouncer at the door checks everyone, however they arrived. Checks in your code are like a sign that says \"please be over 18\": helpful, but not enough.",
      blocks: [
        {
          id: "constraints-1",
          type: "text",
          body: `**Constraints** are rules the database enforces on every write, from any code:

| Constraint | Refuses |
| --- | --- |
| \`NOT NULL\` | A missing value |
| \`UNIQUE\` | A second row with the same value, like two accounts with one email |
| \`FOREIGN KEY\` / \`REFERENCES\` | An order for a user that doesn't exist, or deleting a user who still has orders |
| \`CHECK\` | Values outside a rule, like a negative total |

Your code should check too, to give good error messages. But code can't see everything: two signup requests with the same email can both check "is it free?", both see yes, and both insert. Only a UNIQUE constraint stops the second one. Catch that error and answer **409 Conflict**.

Constraints also protect you from your own future scripts, admin tools and bugs.`,
        },
        {
          id: "constraints-case",
          type: "realCase",
          title: "Two accounts, one email",
          situation: "A signup route checked SELECT ... WHERE email = ? and inserted the user if nothing was found. The email column had no UNIQUE constraint.",
          problem: "Some users ended up with two accounts. Password resets went to the wrong one, and support had to merge them by hand.",
          cause: "A double click sent two signup requests at the same moment. Both checked before either inserted, so both saw \"free\".",
          fix: "A UNIQUE index on lower(email). The second insert now fails, and the route turns that error into 409 \"This email already has an account\". Existing duplicates were merged first, or the index couldn't be created.",
        },
        {
          id: "q-unique",
          type: "question",
          ideaId: "constraints",
          kind: "choice",
          prompt: "The code checks that an email is free before inserting. Why add a UNIQUE constraint too?",
          options: [
            { id: "race", text: "Two requests at the same moment can both pass the check; only the database sees both inserts" },
            { id: "speed", text: "It makes inserts faster" },
            { id: "none", text: "It isn't needed if the code checks", misconceptionId: "app-checks-enough" },
          ],
          answerId: "race",
          why: "Check-then-insert leaves a gap between the two steps. The constraint is checked as part of the insert itself.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "copies",
      title: "When a copy is the right answer",
      simpler:
        "A receipt shows what you paid that day. If the shop raises the price tomorrow, your receipt must not change. That copy is a fact of its own.",
      blocks: [
        {
          id: "copies-1",
          type: "text",
          body: `Normalization is the default, not a law. Two good reasons to copy:

**History.** An order line stores the **price paid**, not just the product id. The product's price will change; what this customer paid must not. The same goes for the shipping address on an order: it's where this order went, even if the customer moves later. These aren't duplicates. They're different facts that happen to start with the same value.

**Measured speed.** A dashboard that sums millions of rows on every view might keep a stored total, or a cached count like \`comment_count\` on posts. Do this **after** you measured a real problem, and decide how the copy stays correct: updated in the same transaction, or rebuilt on a schedule.

A copy you didn't decide on is a bug waiting to happen. A copy you did decide on gets a comment that says why.`,
        },
        {
          id: "copies-case",
          type: "realCase",
          title: "Old invoices changed their prices",
          situation: "Invoices were built on the fly by joining order lines to the products table to get each price.",
          problem: "After a price increase, customers downloaded old invoices that showed the new prices. The totals no longer matched what they had paid, and the accountant noticed at year end.",
          cause: "The price paid was never stored. The schema treated it as the same fact as the product's current price.",
          fix: "order_lines got a unit_price column, filled when the order is placed. Old orders were repaired from payment records.",
        },
        {
          id: "q-invoice",
          type: "question",
          ideaId: "copy-on-purpose",
          kind: "choice",
          prompt: "Should an order line store the product's price, when products already have a price column?",
          options: [
            { id: "yes", text: "Yes: the price paid is its own fact and must not change when the product's price does" },
            { id: "no", text: "No: that's a duplicate, so join to products instead", misconceptionId: "never-copy" },
            { id: "cache", text: "Only to make reads faster" },
          ],
          answerId: "yes",
          why: "The product's price is today's price. The order line records what was paid then. They're different facts.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "A generated primary key on every table",
      "Foreign keys for one-to-many, a join table for many-to-many",
      "NOT NULL, UNIQUE, FOREIGN KEY and CHECK for the rules that must always hold",
    ],
    avoid: [
      "Lists of ids in one column",
      "Copying facts that can change, unless you decided to and know how they stay correct",
      "Relying only on code to keep data valid",
    ],
  },

  explain: {
    prompt: "Design tables for users, orders and products where an order has many products. Explain your keys, how the tables link, and what you'd copy on purpose.",
    modelAnswer:
      "Each kind of thing gets its own table with a generated primary key that never changes: users, orders, products. An order belongs to one user, so orders has a user_id foreign key, on the many side. Orders and products are many-to-many, so a join table order_lines has order_id, product_id and the quantity. Each fact is stored once, like the user's email on users, so an update can't leave disagreeing copies. Constraints make the database refuse bad data from any code: NOT NULL, UNIQUE on email, foreign keys, and CHECK quantity > 0. One copy on purpose: order_lines stores the unit price paid, because the product's price will change but the order's history must not.",
  },

  reviewQuestions: [
    {
      id: "r-fk",
      ideaId: "constraints",
      kind: "choice",
      prompt: "What does a FOREIGN KEY on orders.user_id prevent?",
      options: [
        { id: "orphan", text: "An order pointing to a user that doesn't exist" },
        { id: "dup", text: "Two orders for one user" },
        { id: "null", text: "A negative total" },
      ],
      answerId: "orphan",
      why: "The foreign key makes the database check that the referenced user exists.",
      difficulty: 1,
    },
    {
      id: "r-join-table",
      ideaId: "relationships",
      kind: "choice",
      prompt: "Where would you store the date a student enrolled in a course?",
      options: [
        { id: "join", text: "In the enrollments join table, on the row for that pair" },
        { id: "student", text: "On the students table" },
        { id: "course", text: "On the courses table" },
      ],
      answerId: "join",
      why: "The date belongs to the pair, not to the student or the course alone.",
      difficulty: 2,
    },
    {
      id: "r-normal",
      ideaId: "one-fact-one-place",
      kind: "choice",
      prompt: "A users table has phone1, phone2 and phone3 columns. What's the normalized design?",
      options: [
        { id: "table", text: "A phones table with user_id, one row per phone number" },
        { id: "csv", text: "One phones column with the numbers separated by commas", misconceptionId: "list-in-column" },
        { id: "more", text: "Add phone4 and phone5 for safety" },
      ],
      answerId: "table",
      why: "A repeating group becomes its own table, so a user can have any number of phones and each can be searched.",
      difficulty: 2,
    },
  ],

  summary: [
    "One table per kind of thing, with a primary key that never changes",
    "One-to-many: the foreign key on the many side. Many-to-many: a join table",
    "Store each fact once, so updates can't leave disagreeing copies",
    "Constraints make the database refuse bad data from any code",
    "Copy only on purpose: history like prices paid, or speed you measured",
  ],

  sources: [
    { label: "PostgreSQL: Constraints", url: "https://www.postgresql.org/docs/current/ddl-constraints.html" },
    { label: "PostgreSQL: Creating a table", url: "https://www.postgresql.org/docs/current/tutorial-table.html" },
    { label: "Wikipedia: Database normalization", url: "https://en.wikipedia.org/wiki/Database_normalization" },
  ],
};
