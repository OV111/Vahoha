// Same shape as react-code-splitting.js (learn_topics). Rust can't run in the lesson
// console, so Rust is shown as plain code and the runnable examples model the idea in JS.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "sol-accounts",
  title: "Accounts: where everything on Solana lives",
  mystery: "Your program has no variables that survive a call, yet a counter on Solana keeps its value for years. Where is it stored, and who is allowed to change it?",
  minutes: 35,
  lang: "rust",
  requires: [],

  shortAnswer:
    "On Solana everything is an account: wallets, programs and app data. Each account has a balance in lamports, a byte array of data, an owner program and an executable flag. Only the owner program may change the data or take lamports out. Programs hold no state; they read and write other accounts passed in. Every account must hold enough lamports to be rent-exempt for its size.",

  ideas: [
    { id: "everything-account", text: "Wallets, programs and app data are all accounts in one big key-value store, keyed by a 32-byte address" },
    { id: "fields", text: "Every account has lamports, data, an owner program and an executable flag" },
    { id: "owner-writes", text: "Only the owner program can change an account's data or debit its lamports; anyone can credit lamports" },
    { id: "stateless", text: "Programs are stateless: their code sits in executable accounts and their state sits in separate data accounts" },
    { id: "rent", text: "An account must hold a rent-exempt minimum of lamports that grows with its data size" },
    { id: "authority", text: "The owner field names a program; a 'user authority' is a key stored inside the data, which is a different thing" },
  ],

  misconceptions: [
    {
      id: "program-stores-state",
      belief: "A Solana program keeps its state inside the program, like fields in a smart contract",
      correction: "Program accounts hold only code. State lives in separate accounts that the program owns, and every call must pass those accounts in.",
    },
    {
      id: "owner-is-user",
      belief: "The owner of an account is the wallet that created it",
      correction: "The owner field is always a program id. A wallet account is owned by the System Program. Which user 'controls' an account is decided by logic in the owner program, usually a key stored in the data.",
    },
    {
      id: "rent-is-fee",
      belief: "Rent is a fee that slowly drains the account every epoch",
      correction: "New accounts must be rent-exempt: they hold a deposit sized to their data. Nothing is drained, and closing the account returns the whole deposit.",
    },
    {
      id: "anyone-can-write",
      belief: "If my transaction marks an account as writable, my program can change its data",
      correction: "Writable only means the transaction may change it. The runtime still rejects any data change made by a program that is not the account's owner.",
    },
  ],

  sections: [
    {
      id: "store",
      title: "One store of accounts",
      simpler:
        "Think of a giant wall of lockers. Every locker has a number, some coins inside, a note, and a label saying which company may open it. Wallets, apps and app data are all just lockers.",
      blocks: [
        text(
          "store-1",
          `Solana's state is one huge **key-value store**. The key is a 32-byte **address** (a public key, shown in base58, like \`9xQe...\`). The value is an **account**.

Everything is an account:

- your **wallet** is an account that holds SOL
- a **program** (Solana's word for a smart contract) is an account whose data is code
- a program's **state**, like a counter or a user profile, is an account too

Every account has the same few fields:

| Field | What it holds |
|---|---|
| \`lamports\` | the balance; 1 SOL = 1,000,000,000 lamports |
| \`data\` | a byte array, up to 10 MiB |
| \`owner\` | the program id allowed to change it |
| \`executable\` | true if the account is a program |

The runtime does not know what the bytes in \`data\` mean. The owner program decides the layout, usually with a serialization format like Borsh.`,
        ),
        {
          id: "store-code",
          type: "code",
          lang: "rust",
          runnable: false,
          caption: "The fields every account has, as the Rust SDK shows them",
          source: `pub struct Account {
    pub lamports: u64,     // balance
    pub data: Vec<u8>,     // raw bytes, layout chosen by the owner program
    pub owner: Pubkey,     // the program allowed to modify it
    pub executable: bool,  // true for program accounts
    pub rent_epoch: u64,   // legacy field
}`,
        },
        question(
          "q-everything",
          "everything-account",
          "Which of these is stored as an account on Solana?",
          {
            wallet: "Only wallets",
            programs: "Only programs and wallets",
            all: "Wallets, programs and program data, all of them",
          },
          "all",
          "There is one kind of storage. A wallet, a program and a counter are all accounts with the same fields.",
        ),
        question(
          "q-fields",
          "fields",
          "Which field tells the runtime which program may change an account's data?",
          { lamports: "lamports", owner: "owner", executable: "executable", data: "data" },
          "owner",
          "The owner field holds a program id. Only that program may modify the data or debit lamports.",
        ),
      ],
    },
    {
      id: "owner",
      title: "The owner rule",
      simpler:
        "Anyone can drop coins into a locker, but only the company named on the label may rearrange what is inside or take coins out.",
      blocks: [
        text(
          "owner-1",
          `The runtime enforces one simple rule after every instruction:

- only the **owner program** may change an account's \`data\`
- only the owner program may **debit** lamports; anyone may **credit** them
- only the owner may assign a new owner, and only while the data is zeroed

New wallets are owned by the **System Program** (\`11111111111111111111111111111111\`). When you send SOL, the System Program debits your account, and that is allowed because the transaction carries your signature.

This rule is why state is safe even though every program can *read* every account. Reading is free and public. Writing is guarded by ownership.`,
        ),
        {
          id: "owner-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A model of the runtime's owner check",
          source: `const accounts = {
  alice: { owner: "System", data: "" },
  counter: { owner: "CounterProgram", data: "count=0" },
};

function write(program, key, data) {
  const acc = accounts[key];
  if (acc.owner !== program) {
    return console.log(program + " cannot write " + key + ": owner is " + acc.owner);
  }
  acc.data = data;
  console.log(program + " wrote " + key + " -> " + data);
}

write("CounterProgram", "counter", "count=1");
write("EvilProgram", "counter", "count=999");
write("CounterProgram", "alice", "hacked");`,
          output: [
            "CounterProgram wrote counter -> count=1",
            "EvilProgram cannot write counter: owner is CounterProgram",
            "CounterProgram cannot write alice: owner is System",
          ],
        },
        question(
          "q-owner",
          "owner-writes",
          "Your transaction marks someone else's counter account as writable and calls your own program, which tries to change its data. What happens?",
          {
            works: ["It works, because the account was marked writable", "anyone-can-write"],
            fails: "The runtime rejects the change, because your program is not the account's owner",
            copies: "The runtime makes a copy of the account for your program",
          },
          "fails",
          "Writable is permission from the transaction; ownership is permission from the runtime. Both are needed.",
          { difficulty: 2 },
        ),
        realCase(
          "owner-case",
          "The airdrop that could not be undone",
          "A team sent lamports to a program's data account by mistake during a migration.",
          "They tried to write a script that moved the lamports back with a System Program transfer, and it failed every time.",
          "The data account was owned by their program, not by the System Program. The System Program can only debit accounts it owns.",
          "They added an admin-only instruction to their program that moves excess lamports out of its own accounts, checked by the stored admin key, and used it once.",
        ),
      ],
    },
    {
      id: "programs",
      title: "Programs hold code, not state",
      simpler:
        "A calculator does not remember your numbers. You hand it a sheet of paper, it writes the answer on the sheet, and you keep the sheet.",
      blocks: [
        text(
          "programs-1",
          `A program is an account with \`executable = true\`. With the upgradeable loader, the program account itself only points to a second account, the **ProgramData** account, which holds the compiled bytecode and the upgrade authority.

Programs are **stateless**. There are no global variables that survive between calls. Any state the program needs, it reads from accounts the transaction passes in, and any state it keeps, it writes back to accounts it owns.

That design is what lets Solana run transactions in parallel: each transaction lists every account it will read or write up front, so the runtime can run transactions that touch different accounts at the same time.`,
        ),
        compare(
          "programs-compare",
          `// Thinking in a contract-with-storage style
contract Counter {
    count: u64      // lives "inside" the program
}`,
          `// Solana: the program owns a separate account
// Program account (executable)  -> code only
// Counter account (owner = program id)
//   data: [count: u64]`,
          "The counter is its own account, owned by the program. Many counters can exist, one per user, all handled by the same code.",
        ),
        question(
          "q-stateless",
          "stateless",
          "A program needs a user's score in its next call. Where does it get it?",
          {
            memory: ["From a variable the program kept since the last call", "program-stores-state"],
            account: "From a data account the transaction passes in",
            logs: "From the program's logs",
          },
          "account",
          "Programs keep nothing between calls. The score lives in an account, and the transaction must include that account.",
        ),
      ],
    },
    {
      id: "rent",
      title: "Rent: a deposit for the bytes you use",
      simpler:
        "A locker needs a refundable deposit, and bigger lockers need bigger deposits. Give the locker back and you get the deposit back.",
      blocks: [
        text(
          "rent-1",
          `Validators store every account in memory and on disk, so storage has a price. Solana charges it as a **deposit**, not a running fee.

A new account must hold at least the **rent-exempt minimum** for its size. The minimum is the cost of two years of rent: each account pays for its data plus 128 bytes of overhead.

\`\`\`
minimum = (128 + data_len) * lamports_per_byte_year * 2
\`\`\`

The current rate is 3,480 lamports per byte-year, but always read it from the cluster with \`solana rent <bytes>\` or \`getMinimumBalanceForRentExemption\`, because it can change.

When you **close** an account, its program moves every lamport out (often back to the user) and the account disappears. The deposit comes back in full.`,
        ),
        {
          id: "rent-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Rent-exempt minimum at the current rate",
          source: `const LAMPORTS_PER_SOL = 1000000000;
const rentExempt = (dataLen) => (128 + dataLen) * 3480 * 2;

for (const [name, size] of [["wallet", 0], ["token account", 165], ["1 KB profile", 1024]]) {
  const lamports = rentExempt(size);
  console.log(name + ": " + lamports + " lamports = " + (lamports / LAMPORTS_PER_SOL).toFixed(9) + " SOL");
}`,
          output: [
            "wallet: 890880 lamports = 0.000890880 SOL",
            "token account: 2039280 lamports = 0.002039280 SOL",
            "1 KB profile: 8017920 lamports = 0.008017920 SOL",
          ],
        },
        question(
          "q-rent",
          "rent",
          "A user closes a 1 KB profile account that held its rent-exempt minimum. What happens to those lamports?",
          {
            burned: ["They were already used up as rent", "rent-is-fee"],
            returned: "They are moved out by the owner program, usually back to the user",
            validators: "They go to the validators",
          },
          "returned",
          "Rent-exempt lamports are a deposit. Closing the account moves them out in full.",
        ),
        realCase(
          "rent-case",
          "Accounts that could not be created",
          "A game created one small account per player move, paying the rent from a shared fee wallet.",
          "During a busy weekend, account creation started failing with 'insufficient funds for rent', and the fee wallet was nearly empty.",
          "Each move account cost about 0.001 SOL in deposit and was never closed, so thousands of deposits sat locked in old move accounts.",
          "Moves are now stored in one account per player, resized as needed, and finished games close their accounts and return the deposit to the fee wallet.",
        ),
      ],
    },
    {
      id: "authority",
      title: "Owner versus authority",
      simpler:
        "The bank owns the safe-deposit box system. Your key is written in the bank's ledger. The bank's rules, not the box, decide that your key opens your box.",
      blocks: [
        text(
          "authority-1",
          `"Owner" means two different things on Solana, and mixing them up causes real bugs.

- The account's **owner field** is a **program**. It is enforced by the runtime.
- An **authority** is a **key stored inside the data**, such as \`admin\` or the wallet field of a token account. It is enforced by the owner program's own code.

A token account is the classic example. Its owner field is the **Token Program**. Inside its data there is another field, also called \`owner\`, that holds the wallet allowed to move the tokens. The runtime only checks the first one. The Token Program checks the second one, by requiring that wallet's signature.

When you write a program, you must check authorities yourself. The runtime will not do it for you.`,
        ),
        question(
          "q-authority",
          "authority",
          "A token account's owner field is the Token Program. Who decides that only Alice can move its tokens?",
          {
            runtime: ["The runtime, because Alice is the owner", "owner-is-user"],
            program: "The Token Program, by checking Alice's signature against the wallet stored in the data",
            system: "The System Program",
          },
          "program",
          "The runtime only enforces the owner program. User-level control is the owner program's logic.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Designing where your program's state lives: one account per user, per item or per config",
      "Estimating the SOL a user needs before creating accounts",
      "Reasoning about who can change what before you write any checks",
    ],
    avoid: [
      "Storing large files on-chain; keep a hash or a link in the account instead",
      "Creating an account per small event when one resizable account would do",
      "Assuming the runtime checks user authorities for you",
    ],
  },

  explain: {
    prompt: "Explain what an account is on Solana, who may change it, and why programs are called stateless.",
    modelAnswer:
      "Solana's state is a key-value store where every entry is an account: wallets, programs and app data alike. Each account has lamports, a data byte array, an owner program and an executable flag. The runtime lets only the owner program change the data or debit lamports, though anyone may credit lamports. Programs are accounts holding code and keep no state between calls; their state lives in separate accounts they own, which every transaction must pass in. Each account holds a rent-exempt deposit sized to its data, returned when the account is closed. The owner field always names a program; a user-level authority is a key stored in the data and checked by the program's own code.",
  },

  reviewQuestions: [
    reviewQuestion("r-fields", "fields", "Which field marks an account as a program?", { exec: "executable", owner: "owner", data: "data" }, "exec", "Program accounts have executable set to true."),
    reviewQuestion("r-credit", "owner-writes", "Who may add lamports to an account?", { owner: "Only the owner program", anyone: "Anyone", nobody: "Nobody after creation" }, "anyone", "Crediting is open to all; debiting needs the owner program."),
    reviewQuestion("r-rent", "rent", "What does a bigger data size change?", { fee: "The transaction fee", deposit: "The rent-exempt deposit", owner: "The owner program" }, "deposit", "The minimum balance grows with data size plus 128 bytes."),
    reviewQuestion("r-wallet-owner", "authority", "Who is the owner of a normal wallet account?", { user: ["The user", "owner-is-user"], system: "The System Program", token: "The Token Program" }, "system", "Wallets are System Program accounts; the user controls them by signing.", { difficulty: 2 }),
  ],

  summary: [
    "Everything on Solana is an account: lamports, data, owner, executable",
    "Only the owner program may change data or debit lamports",
    "Programs are stateless; state lives in accounts they own",
    "Every account holds a rent-exempt deposit that comes back on close",
    "Owner is a program; a user authority is a key in the data that your code must check",
  ],

  sources: [
    { label: "Solana docs: Accounts", url: "https://solana.com/docs/core/accounts" },
    { label: "Solana docs: Programs", url: "https://solana.com/docs/core/programs" },
    { label: "Solana docs: Fees and rent", url: "https://solana.com/docs/core/fees" },
  ],
};
