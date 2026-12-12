// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model snapshots and locks in
// JS; SQL is shown as plain code.
export default {
  topicId: "mysql-transactions",
  title: "MySQL isolation levels and deadlocks",
  mystery:
    "A transaction counted the same rows twice and got two different numbers. It ran at READ COMMITTED, so each statement looked at a fresh snapshot.",

  minutes: 35,
  lang: "js",
  requires: ["db-transactions"],

  shortAnswer:
    "InnoDB defaults to REPEATABLE READ, where consistent reads use one snapshot for the whole transaction. READ COMMITTED takes a new snapshot per statement. Locking reads such as SELECT ... FOR UPDATE see the latest committed row and take locks. At REPEATABLE READ, InnoDB uses next-key locks, which lock gaps as well as matching rows. A deadlock is a cycle of waits; InnoDB detects it and rolls back one transaction. Retry the whole transaction, because the rollback is not limited to the failed statement.",

  ideas: [
    { id: "levels", text: "REPEATABLE READ keeps one snapshot; READ COMMITTED takes a new one per statement" },
    { id: "locking-read", text: "A plain SELECT is a consistent read; FOR UPDATE reads the latest row and locks it" },
    { id: "gap-locks", text: "Next-key locks cover gaps between index entries, which is how REPEATABLE READ blocks phantoms" },
    { id: "deadlock", text: "A deadlock is two transactions each waiting for a lock the other holds" },
    { id: "retry", text: "InnoDB rolls back one whole transaction, so the retry must start from the beginning" },
  ],

  misconceptions: [
    {
      id: "serializable-default",
      belief: "SERIALIZABLE is the safe default, so use it everywhere",
      correction:
        "It prevents more anomalies by locking more, which increases contention, deadlocks and aborts. Most applications do better with REPEATABLE READ or READ COMMITTED and explicit locking where it matters.",
    },
    {
      id: "mvcc-phantom",
      belief: "REPEATABLE READ removes phantoms entirely through snapshots",
      correction:
        "Consistent reads use a snapshot, but locking reads use next-key locks to block inserts into the range. The guarantee depends on the read type and the index.",
    },
    {
      id: "retry-statement",
      belief: "After a deadlock you only need to retry the statement that failed",
      correction:
        "InnoDB rolls back the losing transaction. Retrying one statement would run it outside the transaction's original work, so retry the entire unit of work.",
    },
  ],

  sections: [
    {
      id: "levels",
      title: "Which snapshot does a read see?",
      simpler:
        "One clerk photographs the stock list when you arrive and answers from that photo. Another walks back to the shelf for every question. Same shop, different answers during a busy day.",
      blocks: [
        {
          id: "levels-1",
          type: "text",
          body: `MySQL's default isolation level is REPEATABLE READ. Check it:

\`\`\`sql
SELECT @@transaction_isolation;
-- REPEATABLE-READ
SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED;
\`\`\`

The difference is the snapshot:

| Level | Consistent read sees |
| --- | --- |
| REPEATABLE READ | The snapshot taken at the first read |
| READ COMMITTED | A fresh snapshot at each statement |
| SERIALIZABLE | Reads behave as if transactions ran one at a time |

At REPEATABLE READ:

\`\`\`sql
BEGIN;
SELECT COUNT(*) FROM orders WHERE status = 'paid';  -- 100
-- another session inserts a paid order and commits
SELECT COUNT(*) FROM orders WHERE status = 'paid';  -- still 100
COMMIT;
\`\`\`

At READ COMMITTED the second \`SELECT\` sees the new row. That is useful for dashboards and dangerous for a report that assumes a stable count.

A plain \`SELECT\` is a **consistent read**: it reads from a snapshot and takes no row locks. That is why it does not block writers. A locking read is different:

\`\`\`sql
SELECT * FROM accounts WHERE id = 1 FOR UPDATE;
\`\`\`

\`FOR UPDATE\` reads the **latest committed** row, not the snapshot, and locks it until the transaction ends. Use it when you are about to update based on the value you read.

The trade-off: larger snapshots mean more undo kept alive. A long REPEATABLE READ transaction holds history, exactly like a long PostgreSQL transaction.`,
        },
        {
          id: "levels-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A snapshot holds; a fresh read sees the change",
          source: `const snapshotAtStart = 100;
let committedRows = 100;

const repeatableRead = () => snapshotAtStart;
const readCommitted = () => committedRows;

committedRows += 1;

console.log("repeatable read sees:", repeatableRead());
console.log("read committed sees:", readCommitted());
console.log("rows actually committed:", committedRows);`,
          output: [
            "repeatable read sees: 100",
            "read committed sees: 101",
            "rows actually committed: 101",
          ],
        },
        {
          id: "q-snapshot",
          type: "question",
          ideaId: "levels",
          kind: "choice",
          prompt: "At READ COMMITTED, when does a consistent read take its snapshot?",
          options: [
            { id: "stmt", text: "At the start of each statement" },
            { id: "tx", text: "At the start of the transaction" },
            { id: "commit", text: "At commit" },
          ],
          answerId: "stmt",
          why: "READ COMMITTED refreshes the snapshot per statement. REPEATABLE READ keeps one for the transaction.",
          difficulty: 1,
        },
        {
          id: "q-locking",
          type: "question",
          ideaId: "locking-read",
          kind: "choice",
          prompt: "What does `SELECT ... FOR UPDATE` read?",
          options: [
            { id: "latest", text: "The latest committed row, and it locks it" },
            { id: "snapshot", text: "The transaction's snapshot, without locks" },
            { id: "dirty", text: "Uncommitted rows from other sessions" },
          ],
          answerId: "latest",
          why: "A locking read bypasses the consistent snapshot and waits for conflicting locks.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "locks",
      title: "Row locks and the gaps between them",
      simpler:
        "A hotel can lock a room, or lock the whole floor corridor so nobody books a new room there. The corridor lock stops a booking that no room key would have stopped.",
      blocks: [
        {
          id: "locks-1",
          type: "text",
          body: `InnoDB locks **index records**, not abstract rows. If a query has no usable index, it can lock far more than it matches.

Two kinds of lock matter:

- **Record lock**: locks one index entry.
- **Gap lock**: locks the space between index entries.
- **Next-key lock**: a record lock plus the gap before it, which is the default at REPEATABLE READ.

That is how REPEATABLE READ blocks phantoms for locking reads:

\`\`\`sql
-- session A
BEGIN;
SELECT * FROM orders WHERE id BETWEEN 10 AND 20 FOR UPDATE;

-- session B
INSERT INTO orders (id) VALUES (15);  -- waits: the gap is locked
\`\`\`

There is no row 15 yet, but the range is locked, so the insert waits. At READ COMMITTED, gap locking is largely disabled for searches, which is one reason it allows more concurrency and more phantoms.

Practical rules:

- **Index the columns you filter and lock on.** A locking read on an unindexed column can lock every row it scans.
- **Keep transactions short.** Locks are held until commit or rollback, not until the statement ends.
- **Lock in a consistent order.** If one code path locks account A then B, and another locks B then A, a deadlock is waiting.
- **Use the weakest isolation that meets the requirement.** SERIALIZABLE adds locks and aborts.

\`SHOW ENGINE INNODB STATUS\` reports lock waits under TRANSACTIONS. In MySQL 8, \`performance_schema.data_locks\` and \`data_lock_waits\` show the same information as rows you can query.`,
        },
        {
          id: "locks-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A gap lock blocks an insert that no row lock would catch",
          source: `const lockedRange = { min: 10, max: 20 };
const insertId = 15;

const blockedByRange =
  insertId >= lockedRange.min && insertId <= lockedRange.max;

console.log("locked range:", lockedRange.min + ".." + lockedRange.max);
console.log("insert id:", insertId);
console.log("insert waits:", blockedByRange);`,
          output: [
            "locked range: 10..20",
            "insert id: 15",
            "insert waits: true",
          ],
        },
        {
          id: "q-gap",
          type: "question",
          ideaId: "gap-locks",
          kind: "choice",
          prompt: "Why does an insert into a locked range wait even when no matching row exists?",
          options: [
            { id: "gap", text: "A gap lock covers the space where the new row would go" },
            { id: "row", text: "The new row already exists in the index" },
            { id: "disk", text: "The table is read-only" },
          ],
          answerId: "gap",
          why: "Next-key locking protects ranges, not only existing records, so it can block phantoms.",
          difficulty: 2,
        },
        {
          id: "q-unindexed",
          type: "question",
          ideaId: "locking-read",
          kind: "choice",
          prompt: "A locking read filters on an unindexed column. What is the risk?",
          options: [
            { id: "many", text: "It may lock every row it scans, far more than it returns" },
            { id: "none", text: "It locks nothing because there is no index" },
            { id: "snapshot", text: "It silently becomes a consistent read" },
          ],
          answerId: "many",
          why: "InnoDB locks index records it examines. A scan examines many records and can block unrelated writes.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "deadlock",
      title: "Deadlocks: a cycle neither side can leave",
      simpler:
        "Two drivers meet on a narrow bridge, each refusing to reverse. Someone has to back up, or neither moves.",
      blocks: [
        {
          id: "deadlock-1",
          type: "text",
          body: `A deadlock needs four conditions, and a cycle of waits supplies them:

\`\`\`text
session A: BEGIN; UPDATE accounts SET balance = balance - 10 WHERE id = 1;
session B: BEGIN; UPDATE accounts SET balance = balance + 10 WHERE id = 2;
session A: UPDATE accounts SET balance = balance + 10 WHERE id = 2;  -- waits for B
session B: UPDATE accounts SET balance = balance - 10 WHERE id = 1;  -- waits for A
\`\`\`

A holds the lock on 1 and wants 2. B holds 2 and wants 1. Neither can proceed.

InnoDB runs a deadlock detector. When it finds a cycle, it rolls back the transaction with the smaller amount of work and returns:

\`\`\`text
ERROR 1213 (40001): Deadlock found when trying to get lock;
try restarting transaction
\`\`\`

The other transaction proceeds. A deadlock is not a bug in InnoDB; it is the resolution of a real conflict.

To inspect the last one:

\`\`\`sql
SHOW ENGINE INNODB STATUS;
-- LATEST DETECTED DEADLOCK
\`\`\`

The output lists both transactions, the statement each was running, and the locks held and waited for. From MySQL 8, query \`performance_schema.data_lock_waits\` for the current picture.

Ways to reduce them:

- access rows in the same order in every code path;
- keep transactions short, and do external calls after commit;
- use a narrower isolation level where it is safe;
- add the index that makes a locking read touch fewer rows;
- avoid escalating many small locks into a big range.

A deadlock is expected under concurrency. The failure is treating it as fatal and not retrying.`,
        },
        {
          id: "deadlock-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Two sessions form a lock cycle",
          source: `const holds = { account1: "A", account2: "B" };
const wants = { A: "account2", B: "account1" };

const cycle =
  holds[wants.A] === "B" && holds[wants.B] === "A";

console.log("session A holds:", holds.account1);
console.log("session B holds:", holds.account2);
console.log("deadlock cycle:", cycle);`,
          output: [
            "session A holds: A",
            "session B holds: B",
            "deadlock cycle: true",
          ],
        },
        {
          id: "deadlock-case",
          type: "realCase",
          title: "The transfer that deadlocked every lunchtime",
          situation:
            "A payments service moved money between accounts. Two requests arrived at once: one transferred from account 1 to 2, the other from 2 to 1. Both updated the source row first.",
          problem:
            "Every lunchtime, a burst of transfers produced deadlock errors. The API returned 500s, and customers saw failed payments that had actually not moved any money.",
          cause:
            "The two code paths locked rows in opposite orders. There was no retry, so a deadlock became a user-visible failure even though InnoDB had safely rolled one transaction back.",
          fix:
            "The service ordered the two account ids before locking, so both paths touched the lower id first, and it wrapped the transaction in a retry for error 1213. Deadlocks became rare, and the remaining ones were retried without the customer noticing.",
        },
        {
          id: "q-deadlock",
          type: "question",
          ideaId: "deadlock",
          kind: "choice",
          prompt: "What does InnoDB do when it detects a deadlock?",
          options: [
            { id: "rollback", text: "It rolls back one transaction so the other can proceed" },
            { id: "wait", text: "It waits until both transactions time out" },
            { id: "reboot", text: "It restarts the server" },
          ],
          answerId: "rollback",
          why: "The detector breaks the cycle by choosing a victim. The other transaction continues.",
          difficulty: 1,
        },
        {
          id: "q-lock-order",
          type: "question",
          ideaId: "deadlock",
          kind: "choice",
          prompt: "Which change most directly prevents a deadlock between two transfers?",
          options: [
            { id: "order", text: "Lock the account rows in a consistent order in both code paths" },
            { id: "serializable", text: "Switch every transaction to SERIALIZABLE" },
            { id: "timeout", text: "Shorten the lock wait timeout" },
          ],
          answerId: "order",
          why: "A consistent order removes the cycle. SERIALIZABLE adds locks; a timeout only fails sooner.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "retry",
      title: "Retry the transaction, not the statement",
      simpler:
        "A form is rejected because two people edited it at once. You do not resubmit only the last field; you reopen the form, recheck the values and submit it again.",
      blocks: [
        {
          id: "retry-1",
          type: "text",
          body: `When InnoDB rolls back a deadlock victim, everything in that transaction is gone. Retrying only the failing \`UPDATE\` runs it outside the work that was supposed to happen with it.

A correct retry:

1. catches the deadlock or lock-wait error;
2. rolls back if the driver has not already done so;
3. waits a short, randomised backoff;
4. runs the **whole unit of work** again, including reads that inform the decision.

\`\`\`text
attempt:
  BEGIN
  read the balance you need
  write the rows
  COMMIT
on deadlock (1213) or lock wait timeout (1205):
  rollback, wait, attempt again, up to a limit
\`\`\`

Notes that matter in practice:

- **Not every error is retryable.** A deadlock or lock-wait timeout is. A constraint violation is not; retrying it just fails again.
- **Randomise the backoff.** Many clients retrying in lockstep recreate the contention.
- **Cap attempts.** An unbounded retry loop hides a design problem and can pile up load.
- **Do not retry side effects.** If the transaction sent an email or charged a card before the rollback, the retry may do it twice. Move external calls outside the transaction or make them idempotent.
- **Log the attempt count.** A high rate is a signal about lock order or a hot row, not just noise.

Two related errors to distinguish:

| Code | Meaning | Action |
| --- | --- | --- |
| 1213 | Deadlock, transaction rolled back | Retry the transaction |
| 1205 | Lock wait timeout | Usually retry, but investigate the blocker |

\`innodb_lock_wait_timeout\` defaults to 50 seconds, which is too long for a request path. Lower it and retry sooner.`,
        },
        {
          id: "retry-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A bounded retry around the whole unit of work",
          source: `let attempts = 0;

function runTransaction() {
  attempts++;
  if (attempts < 3) {
    const error = new Error("Deadlock found");
    error.code = 1213;
    throw error;
  }
  return "committed";
}

let result;
for (let i = 0; i < 5; i++) {
  try {
    result = runTransaction();
    break;
  } catch (error) {
    if (error.code !== 1213) throw error;
  }
}

console.log("attempts:", attempts);
console.log("result:", result);`,
          output: ["attempts: 3", "result: committed"],
        },
        {
          id: "retry-compare",
          type: "compare",
          wrong: `try {
  await db.query("UPDATE accounts SET balance = balance - 10 WHERE id = 1");
} catch (error) {
  if (error.code === 1213) {
    await db.query("UPDATE accounts SET balance = balance - 10 WHERE id = 1");
  }
}`,
          right: `for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    await db.transaction(async (tx) => {
      const row = await tx.query("SELECT balance FROM accounts WHERE id = 1 FOR UPDATE");
      await tx.query("UPDATE accounts SET balance = balance - 10 WHERE id = 1");
      await tx.query("UPDATE accounts SET balance = balance + 10 WHERE id = 2");
    });
    break;
  } catch (error) {
    if (error.code !== 1213 || attempt === 3) throw error;
    await sleep(50 * attempt + Math.random() * 50);
  }
}`,
          why: "The left re-runs one statement after the transaction was rolled back. The right retries the whole unit, with a backoff and a limit.",
        },
        {
          id: "q-ai-retry",
          type: "question",
          ideaId: "retry",
          kind: "find-bug",
          prompt:
            "AI added this retry for a deadlock. Transactions still produce wrong balances under load. What is wrong?",
          code: `await db.query("BEGIN");
await db.query("UPDATE accounts SET balance = balance - 10 WHERE id = 1");

try {
  await db.query("UPDATE accounts SET balance = balance + 10 WHERE id = 2");
} catch (error) {
  if (error.code === 1213) {
    await db.query("UPDATE accounts SET balance = balance + 10 WHERE id = 2");
  }
}
await db.query("COMMIT");`,
          options: [
            { id: "whole", text: "The deadlock rolled back the transaction; retrying one statement loses the debit" },
            { id: "code", text: "The error code should be 1205" },
            { id: "commit", text: "COMMIT cannot follow an UPDATE" },
          ],
          answerId: "whole",
          why: "After a deadlock the whole transaction is gone. Retrying only the second update leaves an inconsistent unit of work.",
          difficulty: 2,
        },
        {
          id: "q-timeout",
          type: "question",
          ideaId: "levels",
          kind: "choice",
          prompt: "Why lower innodb_lock_wait_timeout on a request path?",
          options: [
            { id: "fail", text: "A request should fail and retry sooner than wait 50 seconds" },
            { id: "deadlock", text: "It prevents deadlocks from forming" },
            { id: "snapshot", text: "It changes the isolation level" },
          ],
          answerId: "fail",
          why: "The timeout controls how long a session waits for a lock. A long wait ties up the request and the connection.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "READ COMMITTED for dashboards that can tolerate a fresh snapshot per statement",
      "FOR UPDATE when a decision depends on a value you are about to write",
      "A consistent lock order for every code path that touches multiple rows",
      "A bounded retry with backoff for error 1213 and 1205",
    ],
    avoid: [
      "SERIALIZABLE everywhere as a shortcut for correctness",
      "Locking reads on columns with no index",
      "Retrying a single statement after a deadlock rolled back the transaction",
    ],
  },

  explain: {
    prompt:
      "A transfer service sees deadlocks under load, and one handler retries only the statement that failed. Explain what is happening and how you would fix it.",
    modelAnswer:
      "Two transactions are acquiring the account rows in opposite orders, so each holds one lock and waits for the other. InnoDB detects the cycle and rolls back one whole transaction with error 1213. Retrying only the failed statement is wrong, because the debit or the other half of the transfer has already been rolled back; the retry must run the entire unit of work. I would sort the account ids and lock them in the same order in every path, use SELECT ... FOR UPDATE on the rows the decision depends on, keep the transaction short, and move external calls after commit. Then I would wrap the transaction in a bounded retry with randomised backoff for 1213 and lock-wait timeouts, and log the rate so a hot row or a bad lock order shows up.",
  },

  reviewQuestions: [
    {
      id: "r-default",
      ideaId: "levels",
      kind: "choice",
      prompt: "What is MySQL InnoDB's default isolation level?",
      options: [
        { id: "rr", text: "REPEATABLE READ" },
        { id: "rc", text: "READ COMMITTED" },
        { id: "ser", text: "SERIALIZABLE" },
      ],
      answerId: "rr",
      why: "InnoDB defaults to REPEATABLE READ, which keeps one snapshot for consistent reads.",
      difficulty: 1,
    },
    {
      id: "r-locking",
      ideaId: "locking-read",
      kind: "choice",
      prompt: "Which read takes locks and sees the latest committed row?",
      options: [
        { id: "for-update", text: "SELECT ... FOR UPDATE" },
        { id: "plain", text: "A plain SELECT" },
        { id: "count", text: "SELECT COUNT(*)" },
      ],
      answerId: "for-update",
      why: "A locking read bypasses the snapshot and waits for conflicting locks.",
      difficulty: 1,
    },
    {
      id: "r-gap",
      ideaId: "gap-locks",
      kind: "choice",
      prompt: "What is a next-key lock?",
      options: [
        { id: "record-gap", text: "A record lock plus the gap before it" },
        { id: "table", text: "A lock on the whole table" },
        { id: "index", text: "A lock that only covers the primary key" },
      ],
      answerId: "record-gap",
      why: "Next-key locking protects both the record and the space where a new record could appear.",
      difficulty: 2,
    },
    {
      id: "r-retry",
      ideaId: "retry",
      kind: "choice",
      prompt: "After error 1213, what should you retry?",
      options: [
        { id: "whole", text: "The whole transaction, from the beginning" },
        { id: "stmt", text: "Only the statement that raised the error" },
        { id: "commit", text: "Only the COMMIT" },
      ],
      answerId: "whole",
      why: "InnoDB rolled back the transaction. The unit of work must be replayed as a unit.",
      difficulty: 1,
    },
  ],

  summary: [
    "REPEATABLE READ keeps one snapshot; READ COMMITTED takes one per statement",
    "A plain SELECT is a consistent read; FOR UPDATE reads the latest row and locks it",
    "Next-key locks cover gaps, which blocks phantom inserts in a locked range",
    "InnoDB detects deadlock cycles and rolls back one whole transaction",
    "Retry the whole unit of work with a bounded, randomised backoff",
  ],

  sources: [
    { label: "MySQL: Transaction Isolation Levels", url: "https://dev.mysql.com/doc/refman/8.0/en/innodb-transaction-isolation-levels.html" },
    { label: "MySQL: InnoDB Locking", url: "https://dev.mysql.com/doc/refman/8.0/en/innodb-locking.html" },
    { label: "MySQL: Deadlocks", url: "https://dev.mysql.com/doc/refman/8.0/en/innodb-deadlocks.html" },
    { label: "MySQL: Locking Reads", url: "https://dev.mysql.com/doc/refman/8.0/en/innodb-locking-reads.html" },
  ],
};
