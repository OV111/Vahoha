// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model the database in JS;
// SQL is shown as plain code.
export default {
  topicId: "db-transactions",
  title: "Transactions and concurrent writes",
  mystery: "Money left one account but never arrived in the other — the server crashed between two lines. What was missing?",
  minutes: 35,
  lang: "js",
  requires: ["db-schema-design"],

  shortAnswer:
    "A transaction groups writes so they all happen or none do: a crash between them can't leave half the work done. But a transaction doesn't make concurrent requests safe on its own. Two requests that read a value and then write it back can still lose an update, so the check and the change must happen in one step, under a lock, or with a version check. Keep transactions short.",

  ideas: [
    { id: "atomic", text: "A transaction groups writes so they all happen or none do" },
    { id: "acid", text: "ACID: atomic, consistent (rules hold), isolated (others don't see half-done work), durable (committed means kept)" },
    { id: "lost-update", text: "Two requests that read a value and then write it back can lose an update, even inside transactions" },
    { id: "fix-concurrency", text: "Prevent lost updates with an atomic update, a row lock (SELECT ... FOR UPDATE) or a version check" },
    { id: "short", text: "Keep transactions short, with no network calls or waiting for users inside, because they hold locks" },
  ],

  misconceptions: [
    {
      id: "tx-solves-all",
      belief: "Putting code in a transaction makes concurrent requests safe",
      correction: "In the default isolation of most databases (Read Committed in PostgreSQL), two transactions can both read the same value and both write back. The second write wins and the first is lost.",
    },
    {
      id: "fast-is-atomic",
      belief: "Two queries are safe without a transaction as long as they run quickly",
      correction: "A crash, a timeout or a deploy can happen between any two lines. Fast only makes it rare, which makes it harder to find.",
    },
    {
      id: "external-in-tx",
      belief: "A call to a payment API inside a transaction is rolled back with it",
      correction: "The database can only undo its own writes. A charge, an email or a message to another service has already happened.",
    },
  ],

  sections: [
    {
      id: "atomic",
      title: "All or nothing",
      simpler:
        "Moving a box between rooms means picking it up and putting it down. If you trip halfway, the box is in neither room. A transaction is a promise: either it ends up in the new room, or it's back where it started.",
      blocks: [
        {
          id: "atomic-1",
          type: "text",
          body: `A transfer is two writes: take 30 from Ada, give 30 to Bo. If the server crashes after the first, 30 is simply gone. That's the mystery.

A **transaction** wraps both:

\`\`\`sql
BEGIN;
UPDATE accounts SET balance = balance - 30 WHERE id = 'ada';
UPDATE accounts SET balance = balance + 30 WHERE id = 'bo';
COMMIT;
\`\`\`

Until \`COMMIT\`, nothing is final. If anything fails before it, or you call \`ROLLBACK\`, the database undoes every write of the transaction. Others never see the half-done state.

ORMs give you the same: \`prisma.$transaction(...)\`, Mongoose's \`session.withTransaction(...)\`, \`with session.begin():\` in SQLAlchemy.

In MongoDB, a write to **one document** is always atomic. You need a transaction only when several documents must change together, and that's a good reason to keep data that changes together in one document.`,
        },
        { id: "atomic-pic", type: "picture", diagram: "transaction-commit", alt: "Two writes inside BEGIN and COMMIT. A failure before COMMIT rolls both back; after COMMIT both are kept." },
        {
          id: "atomic-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A crash halfway, without and with a transaction",
          source: `const accounts = { ada: 100, bo: 0 };

function transfer(amount, crashHalfway) {
  accounts.ada -= amount;
  if (crashHalfway) throw new Error("server crashed");
  accounts.bo += amount;
}

function inTransaction(work) {
  const before = { ...accounts };
  try {
    work();
  } catch (err) {
    Object.assign(accounts, before); // ROLLBACK
    console.log("rolled back:", err.message);
  }
}

try { transfer(30, true); } catch {}
console.log("without:", accounts.ada + accounts.bo);

accounts.ada = 100;
accounts.bo = 0;
inTransaction(() => transfer(30, true));
console.log("with:", accounts.ada + accounts.bo);`,
          output: ["without: 70", "rolled back: server crashed", "with: 100"],
        },
        {
          id: "q-atomic",
          type: "question",
          ideaId: "atomic",
          kind: "choice",
          prompt: "Placing an order inserts the order and lowers the stock. Why do both belong in one transaction?",
          options: [
            { id: "both", text: "So a failure can't leave an order without the stock change, or the reverse" },
            { id: "fast", text: "Transactions make queries faster" },
            { id: "none", text: "They don't, if both queries are quick", misconceptionId: "fast-is-atomic" },
          ],
          answerId: "both",
          why: "Either both writes happen or neither does. Speed doesn't protect you from a crash between them.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "acid",
      title: "What ACID promises",
      simpler:
        "Four promises: it happens completely or not at all, the rules still hold afterwards, nobody sees it half done, and once it's done, a power cut won't undo it.",
      blocks: [
        {
          id: "acid-1",
          type: "text",
          body: `Relational databases promise four things about transactions, **ACID**:

| Letter | Promise |
| --- | --- |
| **A**tomic | All writes happen, or none |
| **C**onsistent | Constraints still hold after the transaction (no order for a missing user) |
| **I**solated | Others don't see your half-done work |
| **D**urable | Once committed, it survives a crash or a power cut |

**Isolation** is the subtle one. Full isolation would make concurrent transactions behave as if they ran one after another, but that's expensive. So databases offer **levels**. PostgreSQL's default, **Read Committed**, means you never see uncommitted data. It does **not** stop two transactions from reading the same row and both writing it back. Stricter levels (Repeatable Read, Serializable) catch more, and in return some transactions fail and must be retried.`,
        },
        {
          id: "q-acid",
          type: "question",
          ideaId: "acid",
          kind: "choice",
          prompt: "A transaction committed, and a second later the database server lost power. Which ACID promise says the data is still there?",
          options: [
            { id: "d", text: "Durable" },
            { id: "a", text: "Atomic" },
            { id: "i", text: "Isolated" },
          ],
          answerId: "d",
          why: "Durable means a committed transaction is written safely enough to survive a crash.",
          difficulty: 1,
        },
        {
          id: "q-isolation",
          type: "question",
          ideaId: "acid",
          kind: "choice",
          prompt: "What does PostgreSQL's default isolation level, Read Committed, guarantee?",
          options: [
            { id: "committed", text: "You never see another transaction's uncommitted writes" },
            { id: "serial", text: "Concurrent transactions behave as if they ran one after another", misconceptionId: "tx-solves-all" },
            { id: "locks", text: "Every row you read is locked until you commit" },
          ],
          answerId: "committed",
          why: "Read Committed hides uncommitted work. It doesn't serialize transactions or lock what you read, so lost updates are still possible.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "lost-update",
      title: "Two requests, one row",
      simpler:
        "Two cashiers see \"1 ticket left\" on their screens at the same moment. Both sell it. Each screen was right when they looked, and the result is still wrong.",
      blocks: [
        {
          id: "lost-update-1",
          type: "text",
          body: `This code looks fine, even inside a transaction:

\`\`\`js
const event = await db.events.findById(id);    // read: 1 ticket left
if (event.ticketsLeft > 0) {
  await db.events.update(id, { ticketsLeft: event.ticketsLeft - 1 }); // write: 0
  await db.tickets.create({ eventId: id, userId });
}
\`\`\`

Now two requests arrive at the same moment. Both read \`1\`. Both pass the check. Both write \`0\`. Two tickets are sold for one seat, and the stock says nothing is wrong.

This is a **lost update**, or more generally a **race condition**: the result depends on timing. It happens only under load, so it rarely shows up in testing, and it's very common in code that reads a value into the app, changes it and writes it back.`,
        },
        {
          id: "lost-update-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Read-then-write from two requests, and an atomic update",
          source: `let stock = 1;
let sold = 0;
const a = stock; // request A reads 1
const b = stock; // request B reads 1, before A writes
if (a > 0) { stock = a - 1; sold++; }
if (b > 0) { stock = b - 1; sold++; }
console.log("read then write:", stock, "left,", sold, "sold");

stock = 1;
sold = 0;
// like UPDATE events SET stock = stock - 1 WHERE stock > 0: check and change in one step
const buy = () => { if (stock > 0) { stock -= 1; sold++; } };
buy();
buy();
console.log("atomic update:", stock, "left,", sold, "sold");`,
          output: ["read then write: 0 left, 2 sold", "atomic update: 0 left, 1 sold"],
        },
        {
          id: "q-lost",
          type: "question",
          ideaId: "lost-update",
          kind: "choice",
          prompt: "The read-then-write ticket code above runs inside a transaction with PostgreSQL's default settings. Can it still oversell?",
          options: [
            { id: "yes", text: "Yes: both transactions can read 1 before either writes" },
            { id: "no", text: "No: the transaction prevents it", misconceptionId: "tx-solves-all" },
            { id: "error", text: "No: the second transaction always fails" },
          ],
          answerId: "yes",
          why: "Read Committed doesn't stop two transactions from reading the same value. The check and the change must happen together.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "fixes",
      title: "Three ways to stay safe",
      simpler:
        "Either let the database do \"take one if there is one\" in a single move, or put a hand on the ticket while you decide, or write \"I saw version 3\" and refuse if someone changed it meanwhile.",
      blocks: [
        {
          id: "fixes-1",
          type: "text",
          body: `**1. Atomic update.** Let the database check and change in **one statement**:

\`\`\`sql
UPDATE events SET tickets_left = tickets_left - 1
WHERE id = $1 AND tickets_left > 0;
-- 1 row updated: you got a ticket. 0 rows: sold out.
\`\`\`

MongoDB: \`updateOne({ _id, ticketsLeft: { $gt: 0 } }, { $inc: { ticketsLeft: -1 } })\`. The simplest fix, and the first to try.

**2. Row lock.** Lock the row while you read it, so others wait:

\`\`\`sql
BEGIN;
SELECT tickets_left FROM events WHERE id = $1 FOR UPDATE;
-- ...check in code, then UPDATE...
COMMIT;
\`\`\`

**3. Version check** (optimistic locking). Each row has a \`version\`. Update with \`WHERE id = $1 AND version = $2\`; if 0 rows change, someone else was faster: reload and try again. Good when conflicts are rare and the logic is too complex for one statement.

Also useful: a **constraint** that makes bad states impossible, like \`CHECK (tickets_left >= 0)\`.`,
        },
        {
          id: "fixes-case",
          type: "realCase",
          title: "Sold out three times over",
          situation: "A concert shop loaded the event, checked ticketsLeft > 0 in code and saved ticketsLeft - 1. It worked in every test.",
          problem: "When a popular show went on sale, 1,000 seats sold about 1,300 tickets in the first minute. The shop had to cancel and refund hundreds of orders.",
          cause: "Hundreds of requests read the same remaining count at the same moment, and each wrote back its own result.",
          fix: "A single UPDATE ... SET tickets_left = tickets_left - 1 WHERE tickets_left > 0, plus CHECK (tickets_left >= 0). A request that updates 0 rows gets \"sold out\". A load test with concurrent buyers now runs before every big sale.",
        },
        {
          id: "q-fix",
          type: "question",
          ideaId: "fix-concurrency",
          kind: "choice",
          prompt: "Which change stops two requests from both taking the last item?",
          options: [
            { id: "atomic", text: "UPDATE items SET stock = stock - 1 WHERE id = $1 AND stock > 0, and check how many rows changed" },
            { id: "check-twice", text: "Read the stock twice before writing" },
            { id: "fast", text: "Make the code faster, so the gap is smaller", misconceptionId: "fast-is-atomic" },
          ],
          answerId: "atomic",
          why: "One statement checks and changes together. Only one request can turn 1 into 0; the other updates no rows.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "short",
      title: "Keep transactions short",
      simpler:
        "Holding a door open is fine for a second. Holding it while you take a phone call blocks everyone behind you.",
      blocks: [
        {
          id: "short-1",
          type: "text",
          body: `While a transaction is open, it can **hold locks**, and other transactions that need those rows wait. It also holds a database connection from a small pool.

So:

- **No network calls** inside a transaction: no payment API, no email, no HTTP request to another service. If that call takes 30 seconds, every request that needs those rows waits 30 seconds.
- **No waiting for a user.** Never keep a transaction open across two HTTP requests.
- **Do slow work before or after.** Prepare everything first, then open the transaction, write, and commit.

External calls can't be rolled back anyway. A common pattern: commit the order with status \`pending\`, call the payment provider outside the transaction, then update the status. If you must trigger something reliably after a commit, store a row in an "outbox" table **inside** the transaction and send it from a background job.`,
        },
        {
          id: "short-compare",
          type: "compare",
          wrong: `await db.transaction(async (tx) => {
  const order = await tx.orders.create({ ... });
  await payments.charge(order.total);   // 2-30 s over the network
  await mailer.send(order.email);        // can't be undone
  await tx.stock.decrement(order.items);
});`,
          right: `const order = await db.transaction(async (tx) => {
  const order = await tx.orders.create({ ..., status: "pending" });
  await tx.stock.decrement(order.items);
  return order;
});
await payments.charge(order.total, { idempotencyKey: order.id });
await db.orders.update(order.id, { status: "paid" });`,
          why: "The transaction now only holds the database writes. The slow, irreversible calls happen outside it, and the order's status says how far it got.",
        },
        {
          id: "short-case",
          type: "realCase",
          title: "Checkout froze when the payment provider was slow",
          situation: "Checkout opened a transaction, locked the cart's product rows, called the payment provider and committed after the answer.",
          problem: "One afternoon the payment provider answered in 40 seconds instead of 1. Every checkout and every stock update for popular products hung, and the database ran out of connections.",
          cause: "Each open transaction held row locks and a pooled connection for the whole payment call. Requests queued behind them until the pool was empty.",
          fix: "The order and stock change are committed first with status \"pending\". The payment call happens outside any transaction, with an idempotency key, and a second short transaction marks the order paid.",
        },
        {
          id: "q-short",
          type: "question",
          ideaId: "short",
          kind: "choice",
          prompt: "A transaction calls an email service, which fails, and the transaction rolls back. What about the email?",
          options: [
            { id: "maybe-sent", text: "It may already have been sent; the database can't undo it" },
            { id: "undone", text: "It's cancelled by the rollback", misconceptionId: "external-in-tx" },
            { id: "queued", text: "It waits in the transaction until the next commit" },
          ],
          answerId: "maybe-sent",
          why: "Rollback only undoes the database's own writes. Anything sent over the network has left already.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "A transaction whenever several writes must happen together",
      "Atomic updates (SET x = x - 1 WHERE x > 0) for counters and stock",
      "Row locks or version checks when logic can't fit in one statement",
    ],
    avoid: [
      "Read a value, change it in code, write it back, under concurrent load",
      "Network calls or user waits inside a transaction",
      "Assuming a transaction alone prevents race conditions",
    ],
  },

  explain: {
    prompt: "Two customers bought the last ticket at the same moment, and both got it, though the code ran in a transaction. Explain transactions, why this happened, and how you'd fix it.",
    modelAnswer:
      "A transaction makes a group of writes atomic: all or nothing, so a crash between them can't leave half the work. ACID adds that constraints hold, others don't see half-done work, and committed data survives. But isolation levels like PostgreSQL's default Read Committed don't stop two transactions from both reading 'one left' and both writing back, so an update is lost. The fix is to check and change in one step: UPDATE events SET tickets_left = tickets_left - 1 WHERE id = $1 AND tickets_left > 0, then look at how many rows changed. Alternatives are a row lock with SELECT ... FOR UPDATE, or a version check that retries. I'd also keep the transaction short, with the payment call outside it, because it holds locks and an external call can't be rolled back.",
  },

  reviewQuestions: [
    {
      id: "r-rollback",
      ideaId: "atomic",
      kind: "choice",
      prompt: "A transaction inserts an order, then the stock update fails. What's in the database afterwards?",
      options: [
        { id: "nothing", text: "Neither the order nor the stock change" },
        { id: "order", text: "The order, but not the stock change" },
        { id: "both", text: "Both" },
      ],
      answerId: "nothing",
      why: "Atomic: if any part fails, the whole transaction is undone.",
      difficulty: 1,
    },
    {
      id: "r-version",
      ideaId: "fix-concurrency",
      kind: "choice",
      prompt: "An update uses WHERE id = 5 AND version = 3 and changes 0 rows. What does that mean?",
      options: [
        { id: "changed", text: "Someone else changed the row since you read it; reload and decide again" },
        { id: "missing", text: "The row was deleted, always" },
        { id: "success", text: "The update worked" },
      ],
      answerId: "changed",
      why: "The version moved on, so your read is stale. That's how optimistic locking detects a conflict.",
      difficulty: 2,
    },
    {
      id: "r-mongo",
      ideaId: "atomic",
      kind: "choice",
      prompt: "In MongoDB, when do you need a multi-document transaction?",
      options: [
        { id: "many", text: "When several documents must change together" },
        { id: "one", text: "For any update of a single document" },
        { id: "reads", text: "For every read" },
      ],
      answerId: "many",
      why: "A write to one document is already atomic. Transactions are for changes that span documents.",
      difficulty: 2,
    },
  ],

  summary: [
    "A transaction makes several writes all-or-nothing",
    "ACID: atomic, consistent, isolated, durable",
    "Read, change in code, write back loses updates under concurrency, even in a transaction",
    "Fix with an atomic update, a row lock or a version check",
    "Keep transactions short; external calls go outside and can't be rolled back",
  ],

  sources: [
    { label: "PostgreSQL: Transactions", url: "https://www.postgresql.org/docs/current/tutorial-transactions.html" },
    { label: "PostgreSQL: Transaction isolation", url: "https://www.postgresql.org/docs/current/transaction-iso.html" },
    { label: "PostgreSQL: Explicit locking", url: "https://www.postgresql.org/docs/current/explicit-locking.html" },
    { label: "MongoDB: Transactions", url: "https://www.mongodb.com/docs/manual/core/transactions/" },
  ],
};
