// Same shape as react-code-splitting.js (learn_topics). Rust can't run in the lesson
// console, so Rust is shown as plain code and the runnable examples model the idea in JS.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "sol-transactions",
  title: "Instructions, transactions and signers",
  mystery: "A swap moved the user's USDC out, then failed before sending the SOL back. Did the user lose the USDC?",
  minutes: 35,
  lang: "rust",
  requires: ["sol-accounts"],

  shortAnswer:
    "An instruction calls one program with a list of accounts and some data. A transaction bundles instructions with the signatures they need and a recent blockhash, and it is atomic: every instruction succeeds or none of them count. Because each transaction lists every account it reads or writes up front, Solana can run transactions that touch different accounts in parallel. Proof of History is a hash chain that orders events so validators agree on time without talking first.",

  ideas: [
    { id: "instruction", text: "An instruction is a program id, a list of accounts marked signer and writable, and a byte array of data" },
    { id: "atomic", text: "A transaction is atomic: if any instruction fails, none of its changes are kept" },
    { id: "signers", text: "Signatures prove that the holders of specific keys approved the transaction; the first signer pays the fee" },
    { id: "blockhash", text: "A recent blockhash makes a transaction expire after about 150 blocks and stops replays" },
    { id: "parallel", text: "Listing every account up front lets the runtime run transactions with no shared writable accounts in parallel" },
    { id: "poh", text: "Proof of History is a sequential hash chain that timestamps events; consensus is built on top of it, not replaced by it" },
  ],

  misconceptions: [
    {
      id: "partial-commit",
      belief: "If the second instruction fails, the first instruction's changes stay",
      correction: "A failed transaction keeps none of its state changes. Only the fee is charged, because validators still did the work.",
    },
    {
      id: "poh-is-consensus",
      belief: "Proof of History is Solana's consensus algorithm",
      correction: "Proof of History orders events in time. Validators still vote on blocks with proof-of-stake consensus (Tower BFT), which uses the PoH clock.",
    },
    {
      id: "accounts-discovered",
      belief: "A program can open any account it likes while it runs",
      correction: "A program can only touch accounts the transaction listed. If an account is missing from the list, the instruction fails.",
    },
  ],

  sections: [
    {
      id: "instruction",
      title: "An instruction is one call to one program",
      simpler: "An instruction is a form you hand to one office: which office, which files it may look at or change, and what you want done.",
      blocks: [
        text(
          "instruction-1",
          `An **instruction** has three parts:

- **program id**: which program to run
- **accounts**: every account the program will touch, each marked \`is_signer\` and \`is_writable\`
- **data**: a byte array; the program decides what it means, often a variant tag followed by arguments

The program cannot discover accounts on its own. If it needs to read a price feed or write a user profile, that account must be in the list. Marking an account writable takes a **write lock** on it for this transaction.`,
        ),
        {
          id: "instruction-code",
          type: "code",
          lang: "rust",
          runnable: false,
          caption: "An instruction in the Rust SDK",
          source: `pub struct Instruction {
    pub program_id: Pubkey,
    pub accounts: Vec<AccountMeta>, // pubkey, is_signer, is_writable
    pub data: Vec<u8>,
}

// Transfer 1,000 lamports with the System Program
let ix = system_instruction::transfer(&alice, &bob, 1_000);`,
        },
        question(
          "q-instruction",
          "instruction",
          "Your program needs to read a price account during a call. What must the client do?",
          {
            nothing: ["Nothing, the program can fetch it by address", "accounts-discovered"],
            include: "Include the price account in the instruction's account list",
            sign: "Sign with the price account's key",
          },
          "include",
          "Programs only see accounts that the transaction lists. Reading it does not need a signature or a write lock.",
        ),
      ],
    },
    {
      id: "transaction",
      title: "Transactions are atomic",
      simpler: "A transaction is a bundle of forms stapled together. Either the office processes all of them, or it hands the whole bundle back untouched.",
      blocks: [
        text(
          "transaction-1",
          `A **transaction** holds one or more instructions plus:

- **signatures** from every account marked as a signer
- a **recent blockhash**
- a compact list of all the accounts the instructions use

Instructions run in order, and the transaction is **atomic**. If any instruction returns an error, the runtime throws away every change the transaction made. The fee is still charged, because validators did the work. A transaction must fit in **1,232 bytes**, which limits how many accounts and instructions it can carry.`,
        ),
        {
          id: "transaction-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A model of an atomic transaction",
          source: `let balances = { alice: 100, bob: 0, shop: 0 };

function runTx(instructions) {
  const draft = { ...balances };
  for (const ix of instructions) {
    if (draft[ix.from] < ix.amount) {
      console.log("failed at " + ix.from + " -> " + ix.to + ", nothing applied");
      return;
    }
    draft[ix.from] -= ix.amount;
    draft[ix.to] += ix.amount;
  }
  balances = draft;
  console.log("committed " + JSON.stringify(balances));
}

runTx([{ from: "alice", to: "bob", amount: 30 }, { from: "bob", to: "shop", amount: 30 }]);
runTx([{ from: "alice", to: "bob", amount: 50 }, { from: "bob", to: "shop", amount: 999 }]);
console.log("after " + JSON.stringify(balances));`,
          output: [
            'committed {"alice":70,"bob":0,"shop":30}',
            "failed at bob -> shop, nothing applied",
            'after {"alice":70,"bob":0,"shop":30}',
          ],
        },
        question(
          "q-atomic",
          "atomic",
          "A swap transaction has two instructions: send USDC to the pool, then receive SOL. The second fails. What does the user end up with?",
          {
            lost: ["The USDC is gone, the SOL never came", "partial-commit"],
            same: "Their USDC back, as if nothing happened, minus the transaction fee",
            half: "Half of each",
          },
          "same",
          "A failed transaction keeps none of its changes. That is why swaps are built as one transaction.",
        ),
        realCase(
          "transaction-case",
          "The two-transaction checkout",
          "A shop sent a payment transaction first, then a second transaction that minted the receipt NFT.",
          "When the network was busy, some second transactions expired. Customers paid and got no receipt.",
          "Two separate transactions are not atomic together. The first one landed; the second one never did.",
          "Payment and mint now go in one transaction, so a customer either pays and gets the receipt, or nothing happens.",
        ),
      ],
    },
    {
      id: "signers",
      title: "Signers, fees and the recent blockhash",
      simpler: "A signature is your handwritten approval. The date stamp makes the form expire, so nobody can hand in your old approval again next week.",
      blocks: [
        text(
          "signers-1",
          `Each account marked \`is_signer\` must sign the transaction with its private key. A signature proves that key's holder approved **this exact message**. Programs check \`is_signer\` to decide who is allowed to do what.

The **first signer is the fee payer**. The base fee is 5,000 lamports per signature, plus an optional priority fee.

The **recent blockhash** is part of the signed message. A transaction is only accepted while its blockhash is among the last 150 blocks, which is about a minute. That stops replays: the same signed transaction cannot be sent again next week. It also means a wallet that waits too long before sending gets a "blockhash not found" error and must sign again.`,
        ),
        question(
          "q-signers",
          "signers",
          "Who pays the transaction fee?",
          { first: "The first signer", program: "The program being called", last: "The last account in the list" },
          "first",
          "The fee payer is always the first signer in the message.",
        ),
        question(
          "q-blockhash",
          "blockhash",
          "A user signs a transaction, leaves the tab for ten minutes, then clicks send. What happens?",
          {
            ok: "It lands normally",
            expired: "It is rejected, because its blockhash is too old",
            queued: "It waits until the next epoch",
          },
          "expired",
          "The blockhash is only valid for about 150 blocks. The wallet must fetch a new blockhash and sign again.",
        ),
      ],
    },
    {
      id: "parallel",
      title: "Why listing accounts up front makes Solana fast",
      simpler: "If every cook says which pans they will use before they start, the kitchen can let cooks with different pans work at the same time.",
      blocks: [
        text(
          "parallel-1",
          `Because every transaction lists its accounts and marks which are writable, the runtime (called **Sealevel**) knows in advance which transactions conflict. Two transactions that **write** different accounts can run on different CPU cores at the same time. Two transactions that only **read** the same account can also run together. Only transactions that write the same account must wait for each other.

This is also why a popular account, like one shared counter every user writes, becomes a bottleneck: every transaction that writes it runs one after another.`,
        ),
        {
          id: "parallel-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A simple model: group transactions that share no writable accounts",
          source: `const txs = [
  { id: "t1", writes: ["alice", "bob"] },
  { id: "t2", writes: ["carol", "dan"] },
  { id: "t3", writes: ["bob", "erin"] },
  { id: "t4", writes: ["frank"] },
];

const batches = [];
for (const tx of txs) {
  const batch = batches.find((b) => !b.locked.some((k) => tx.writes.includes(k)));
  if (batch) {
    batch.ids.push(tx.id);
    batch.locked.push(...tx.writes);
  } else {
    batches.push({ ids: [tx.id], locked: [...tx.writes] });
  }
}
batches.forEach((b, i) => console.log("batch " + (i + 1) + ": " + b.ids.join(", ")));`,
          output: ["batch 1: t1, t2, t4", "batch 2: t3"],
        },
        question(
          "q-parallel",
          "parallel",
          "Every user's action writes the same global stats account. What happens under heavy load?",
          {
            parallel: "Nothing special; they all run in parallel",
            serial: "Those transactions run one after another, because they all lock the same writable account",
            fail: "They all fail",
          },
          "serial",
          "Write locks on one hot account force those transactions into a line. Split state per user where you can.",
          { difficulty: 2 },
        ),
        realCase(
          "parallel-case",
          "The global counter that slowed the launch",
          "An NFT mint kept a single 'minted so far' counter account that every mint instruction incremented.",
          "At launch, mints landed slowly and many failed, while other apps on the network were fine.",
          "Every mint wrote the same account, so the mints could not run in parallel with each other.",
          "The team split the counter into several shard accounts chosen by the minter's address, and summed them for display.",
        ),
      ],
    },
    {
      id: "poh",
      title: "Proof of History: a clock everyone can check",
      simpler: "Imagine a stopwatch that writes down a number every tick, where each number depends on the last one. Anyone can replay it and confirm the order of events.",
      blocks: [
        text(
          "poh-1",
          `Validators need to agree on the **order** of events. Normally that takes messages back and forth. Solana's leader runs **Proof of History**: a SHA-256 hash chain where each hash takes the previous one as input. You cannot compute step 1,000 without computing steps 1 to 999, so the chain proves that time passed between entries.

When transactions are mixed into the chain, their position proves their order. Other validators can check the chain quickly in parallel.

PoH is **not** the consensus algorithm. Validators still vote on blocks with proof-of-stake consensus, called **Tower BFT**, which uses the PoH clock to time its votes. Slots are about 400 ms each.`,
        ),
        question(
          "q-poh",
          "poh",
          "What does Proof of History give the network?",
          {
            consensus: ["It decides which blocks are final", "poh-is-consensus"],
            order: "A verifiable order of events, a shared clock",
            fees: "Lower fees",
          },
          "order",
          "PoH orders events. Finality comes from validators voting with stake.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Put steps that must succeed together in one transaction",
      "List only the accounts you need, and mark writable only those you change",
      "Fetch a fresh blockhash right before asking the user to sign",
    ],
    avoid: [
      "Splitting one logical action across several transactions",
      "One shared writable account that every user touches",
      "Holding signed transactions for minutes before sending them",
    ],
  },

  explain: {
    prompt: "Explain what an instruction and a transaction are, what makes a transaction atomic and expire, and why Solana can run many transactions in parallel.",
    modelAnswer:
      "An instruction names one program, lists every account it will touch marked as signer and writable, and carries a byte array of data. A transaction bundles instructions with the signatures of every required signer and a recent blockhash; the first signer pays the fee. Instructions run in order and the transaction is atomic: if one fails, every change is discarded, though the fee is still charged. The blockhash makes the transaction expire after about 150 blocks, which stops replays. Since every account is declared up front, the runtime can run transactions that write different accounts in parallel, while transactions writing the same account wait in line. Proof of History is a hash chain that orders events as a shared clock, and proof-of-stake voting builds consensus on top of it.",
  },

  reviewQuestions: [
    reviewQuestion("r-parts", "instruction", "Which is NOT part of an instruction?", { program: "Program id", accounts: "Account list", blockhash: "Recent blockhash" }, "blockhash", "The blockhash belongs to the transaction, not to each instruction."),
    reviewQuestion("r-fee", "atomic", "A transaction fails in its last instruction. What is charged?", { nothing: "Nothing", fee: "The fee only", all: ["The fee and the first instructions' changes", "partial-commit"] }, "fee", "Changes are rolled back; the fee is still paid."),
    reviewQuestion("r-readonly", "parallel", "Two transactions only read the same account. Can they run together?", { yes: "Yes, read-only access does not conflict", no: "No, any shared account conflicts" }, "yes", "Only writable accounts take exclusive locks.", { difficulty: 2 }),
    reviewQuestion("r-poh", "poh", "Proof of History is best described as:", { clock: "A verifiable clock built from a hash chain", vote: ["The vote that finalises blocks", "poh-is-consensus"], fee: "A fee market" }, "clock", "Consensus is separate; PoH supplies ordering."),
  ],

  summary: [
    "An instruction is one program call: program id, accounts, data",
    "A transaction is atomic: all instructions succeed or no changes are kept",
    "The first signer pays; signatures prove approval of the exact message",
    "A recent blockhash expires the transaction after about 150 blocks",
    "Declared accounts let transactions with no shared writes run in parallel",
    "Proof of History orders events; proof-of-stake voting decides finality",
  ],

  sources: [
    { label: "Solana docs: Transactions and instructions", url: "https://solana.com/docs/core/transactions" },
    { label: "Solana docs: Fees", url: "https://solana.com/docs/core/fees" },
    { label: "Solana: Proof of History explained", url: "https://solana.com/news/proof-of-history" },
  ],
};
