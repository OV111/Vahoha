// Same shape as react-code-splitting.js (learn_topics). Rust can't run in the lesson
// console, so Rust is shown as plain code and the runnable examples model the idea in JS.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "sol-rust-ownership",
  title: "Rust ownership, borrowing and errors for Solana",
  mystery: "The program compiled, passed every test, then failed on devnet with 'AccountBorrowFailed'. No code ran twice. What was borrowed?",
  minutes: 40,
  lang: "rust",
  requires: [],

  shortAnswer:
    "Every Rust value has one owner, and it is dropped when the owner goes out of scope. You can lend it out as many shared borrows (&T) or exactly one mutable borrow (&mut T), never both at once, and the compiler checks this. Lifetimes like 'a tell the compiler how long borrowed data lives. Solana account data uses RefCell, so the same rule is checked at runtime too. Errors are values: functions return Result, and ? passes an error up instead of crashing.",

  ideas: [
    { id: "ownership", text: "Each value has one owner; assigning or passing it moves ownership, and the old name can no longer be used" },
    { id: "borrowing", text: "You may have many shared borrows or one mutable borrow at a time, never both" },
    { id: "lifetimes", text: "A lifetime like 'a names how long a borrow is valid, so references never outlive their data" },
    { id: "refcell", text: "Account data sits in a RefCell, so the borrow rule is also checked at runtime and breaking it is an error" },
    { id: "result", text: "Functions return Result<T, E>, and ? returns the error to the caller instead of panicking" },
  ],

  misconceptions: [
    {
      id: "copy-on-assign",
      belief: "let b = a; makes a copy, so both a and b can be used",
      correction: "For types like String or Vec, assignment moves ownership. a can no longer be used. Only small Copy types like u64 are copied.",
    },
    {
      id: "unwrap-fine",
      belief: "unwrap() is fine on-chain, the transaction just fails anyway",
      correction: "A panic aborts with a generic error and no useful code. Returning a specific error with ? tells clients and tests exactly what went wrong.",
    },
    {
      id: "lifetimes-extend",
      belief: "Adding a lifetime annotation makes data live longer",
      correction: "Lifetimes only describe how long data already lives so the compiler can check borrows. They never extend anything.",
    },
  ],

  sections: [
    {
      id: "ownership",
      title: "One owner per value",
      simpler: "A value is like a house key that only one person can hold. If you hand it over, you no longer have it.",
      blocks: [
        text(
          "ownership-1",
          `Rust has no garbage collector. It frees memory by following one rule: **every value has exactly one owner**, and the value is dropped when its owner goes out of scope.

Assigning a heap value or passing it to a function **moves** ownership. The old variable becomes unusable, and the compiler stops you from touching it. Small fixed-size types such as \`u64\`, \`bool\` and \`Pubkey\` implement \`Copy\`, so they are copied instead.`,
        ),
        compare(
          "ownership-compare",
          `let name = String::from("vault");
let owner = name;          // ownership moves
msg!("{}", name);          // error: borrow of moved value`,
          `let name = String::from("vault");
let owner = name.clone();  // explicit copy
msg!("{} {}", name, owner);`,
          "A move leaves the old name empty. clone() makes a real copy, which costs compute on-chain, so only clone when you need two owners.",
        ),
        {
          id: "ownership-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A model of a move: the old name stops working",
          source: `class Owned {
  constructor(value) { this.value = value; this.moved = false; }
  move() {
    if (this.moved) throw new Error("use of moved value");
    this.moved = true;
    return new Owned(this.value);
  }
  read() {
    if (this.moved) throw new Error("use of moved value");
    return this.value;
  }
}

const a = new Owned("vault data");
const b = a.move();
console.log(b.read());
try { a.read(); } catch (e) { console.log("compile error in Rust: " + e.message); }`,
          output: ["vault data", "compile error in Rust: use of moved value"],
        },
        question(
          "q-ownership",
          "ownership",
          "After let b = a; where a is a String, what happens if you use a?",
          {
            works: ["It works, both hold a copy", "copy-on-assign"],
            error: "The compiler rejects it, because ownership moved to b",
            empty: "It compiles and a is an empty string",
          },
          "error",
          "Strings are moved, not copied. Use a reference or clone() if you need both.",
        ),
      ],
    },
    {
      id: "borrowing",
      title: "Borrowing and lifetimes",
      simpler: "You can lend a book to many readers at once, or to one person who will write in it, but not both at the same time.",
      blocks: [
        text(
          "borrowing-1",
          `Instead of moving a value, you can **borrow** it:

- \`&T\`, a **shared** borrow: read only, and you can have many at once
- \`&mut T\`, a **mutable** borrow: read and write, and it must be the only borrow

This rule makes data races impossible: nobody can read a value while someone else is changing it.

A **lifetime** names how long a borrow is valid. You will see one in every Solana program: \`AccountInfo<'a>\`. It says the account infos borrow data that lives at least as long as \`'a\`, which is the whole instruction. Lifetimes never make data live longer; they let the compiler prove that no reference outlives its data.`,
        ),
        {
          id: "borrowing-code",
          type: "code",
          lang: "rust",
          runnable: false,
          caption: "Lifetimes in a native Solana entrypoint",
          source: `pub fn process_instruction<'a>(
    program_id: &Pubkey,
    accounts: &'a [AccountInfo<'a>],   // borrowed for this instruction
    data: &[u8],
) -> ProgramResult {
    let iter = &mut accounts.iter();
    let payer = next_account_info(iter)?;  // a shared borrow of one AccountInfo
    Ok(())
}`,
        },
        question(
          "q-borrowing",
          "borrowing",
          "You hold a shared borrow &vault, then try to take &mut vault in the same scope. What does the compiler say?",
          {
            ok: "Fine, as long as you don't write",
            error: "Error: cannot borrow as mutable because it is also borrowed as immutable",
            copy: "It silently copies vault",
          },
          "error",
          "Shared and mutable borrows cannot overlap.",
        ),
        question(
          "q-borrow-helper",
          "borrowing",
          "A helper only needs to read a Vault. How should it take the argument so the caller can keep using vault?",
          {
            owned: ["fn check(vault: Vault)", "copy-on-assign"],
            shared: "fn check(vault: &Vault)",
            clone: "fn check(vault: Vault) and call it with vault.clone()",
          },
          "shared",
          "A shared reference lends the value without moving it, and costs no copy.",
        ),
        question(
          "q-lifetimes",
          "lifetimes",
          "What does the 'a in AccountInfo<'a> do?",
          {
            extend: ["It keeps the account data alive after the instruction", "lifetimes-extend"],
            describe: "It tells the compiler how long the borrowed account data is valid",
            speed: "It makes the program faster",
          },
          "describe",
          "Lifetimes describe; they never extend.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "refcell",
      title: "Account data: the borrow rule at runtime",
      simpler: "Some books are behind a librarian's desk. The librarian checks the same lending rule when you ask, and says no if someone is already writing in it.",
      blocks: [
        text(
          "refcell-1",
          `Account lamports and data are wrapped in \`Rc<RefCell<...>>\`, so several \`AccountInfo\`s can point at them. The compiler cannot check RefCell borrows, so **the runtime does**:

- \`account.try_borrow_data()\` takes a shared borrow
- \`account.try_borrow_mut_data()\` takes a mutable borrow
- asking for a mutable borrow while any other borrow is alive returns an error, \`AccountBorrowFailed\`

Keep borrows short. Take the borrow, read or write, and let it drop at the end of a small block before you call another program or borrow again.`,
        ),
        compare(
          "refcell-compare",
          `let data = vault.try_borrow_mut_data()?;
let state = Vault::try_from_slice(&data)?;
// data still borrowed here...
invoke(&transfer_ix, &[vault.clone(), user.clone()])?; // fails: AccountBorrowFailed`,
          `let state = {
    let data = vault.try_borrow_data()?;
    Vault::try_from_slice(&data)?
}; // borrow dropped at the end of the block
invoke(&transfer_ix, &[vault.clone(), user.clone()])?;`,
          "The called program needs to borrow the vault too. Drop your borrow first by scoping it in a block.",
        ),
        question(
          "q-refcell",
          "refcell",
          "Why can AccountBorrowFailed appear even though the code compiled?",
          {
            compiler: "The compiler missed a bug",
            runtime: "RefCell borrows are checked at runtime, and a mutable borrow overlapped another borrow",
            network: "The network was slow",
          },
          "runtime",
          "RefCell moves the borrow check from compile time to runtime.",
          { difficulty: 2 },
        ),
        realCase(
          "refcell-case",
          "The borrow that broke the transfer",
          "A staking program read its vault state with try_borrow_mut_data, then called the System Program to pay out rewards.",
          "Every payout failed on devnet with AccountBorrowFailed, though unit tests of the math passed.",
          "The mutable borrow of the vault's data was still alive when the System Program tried to borrow the same account.",
          "The read moved into its own block so the borrow dropped before the call, and an integration test now runs the full payout.",
        ),
      ],
    },
    {
      id: "result",
      title: "Errors are values: Result and ?",
      simpler: "Instead of shouting and leaving the room, a function hands back a note: either the answer, or a clear reason it could not do the job.",
      blocks: [
        text(
          "result-1",
          `Rust has no exceptions. A function that can fail returns \`Result<T, E>\`: \`Ok(value)\` or \`Err(error)\`. Solana programs return \`ProgramResult\`, which is \`Result<(), ProgramError>\`.

The \`?\` operator is short for "if this is an error, return it now; otherwise give me the value". It also converts the error type with \`From\`, so your own error enum can turn into a \`ProgramError\`.

\`unwrap()\` and \`expect()\` **panic** on an error. On-chain, a panic aborts the instruction with a generic failure, and clients cannot tell what went wrong. Return a specific error instead.`,
        ),
        {
          id: "result-code",
          type: "code",
          lang: "rust",
          runnable: false,
          caption: "? passes errors up the call chain",
          source: `fn parse_amount(data: &[u8]) -> Result<u64, ProgramError> {
    let bytes: [u8; 8] = data
        .get(..8)
        .ok_or(ProgramError::InvalidInstructionData)?
        .try_into()
        .map_err(|_| ProgramError::InvalidInstructionData)?;
    Ok(u64::from_le_bytes(bytes))
}

fn deposit(data: &[u8]) -> ProgramResult {
    let amount = parse_amount(data)?; // returns early on error
    msg!("depositing {}", amount);
    Ok(())
}`,
        },
        {
          id: "result-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A model of Result and ?",
          source: `const ok = (v) => ({ ok: true, v });
const err = (e) => ({ ok: false, e });

function parseAmount(bytes) {
  if (bytes.length < 8) return err("InvalidInstructionData");
  return ok(bytes.length * 100);
}
const checkLimit = (n) => (n > 1000 ? err("AmountTooLarge") : ok(n));

function handle(bytes) {
  const a = parseAmount(bytes);
  if (!a.ok) return a; // what ? does
  const b = checkLimit(a.v);
  if (!b.ok) return b;
  return ok("deposited " + b.v);
}

for (const input of [[1, 2, 3], new Array(8).fill(0), new Array(20).fill(0)]) {
  const r = handle(input);
  console.log(r.ok ? r.v : "error: " + r.e);
}`,
          output: ["error: InvalidInstructionData", "deposited 800", "error: AmountTooLarge"],
        },
        question(
          "q-result",
          "result",
          "Instruction data is too short. Which is better on-chain?",
          {
            unwrap: ["data[..8].try_into().unwrap()", "unwrap-fine"],
            question: "Return ProgramError::InvalidInstructionData with ?",
            ignore: "Pad the data with zeros and continue",
          },
          "question",
          "A specific error tells the client what to fix. A panic only says the program failed.",
        ),
        realCase(
          "result-case",
          "The panic nobody could debug",
          "A lending program used unwrap() on every checked math call and account parse.",
          "Users saw 'Program failed to complete' with no code, and support could not tell bad input from a real bug.",
          "Each unwrap() turned an error into a panic, which hides the reason from clients and logs.",
          "The team replaced unwrap() with custom errors returned by ?, so each failure now has its own code and message.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Pass references (&T) to helpers instead of moving or cloning values",
      "Keep RefCell borrows of account data inside small blocks",
      "Return specific errors with ? from every fallible step",
    ],
    avoid: [
      "unwrap() and expect() in program code",
      "clone() just to silence the borrow checker",
      "Holding a data borrow across a call to another program",
    ],
  },

  explain: {
    prompt: "Explain ownership, borrowing and lifetimes in Rust, why Solana account data can fail to borrow at runtime, and how Result and ? handle errors.",
    modelAnswer:
      "Every Rust value has one owner and is dropped when the owner leaves scope; assigning a non-Copy value moves ownership, so the old name can no longer be used. You can borrow instead, either many shared references or a single mutable one, never both, which rules out data races. Lifetimes like 'a describe how long a borrow is valid so the compiler can prove references never outlive their data; they never extend anything. Solana account data sits in a RefCell, so the same borrow rule is checked at runtime, and an overlapping mutable borrow returns AccountBorrowFailed, which is why borrows should be short and dropped before calling another program. Errors are values: functions return Result, and ? returns the error to the caller and converts it, while unwrap panics and hides the reason.",
  },

  reviewQuestions: [
    reviewQuestion("r-copy", "ownership", "Which type is copied, not moved, on assignment?", { u64: "u64", string: "String", vec: "Vec<u8>" }, "u64", "Small fixed-size types implement Copy."),
    reviewQuestion("r-borrows", "borrowing", "How many mutable borrows of one value may exist at the same time?", { one: "One", two: "Two", many: "Any number" }, "one", "One mutable borrow, and no shared borrows while it lives."),
    reviewQuestion("r-refcell", "refcell", "Which call can fail at runtime with AccountBorrowFailed?", { mut: "try_borrow_mut_data()", key: "account.key", len: "data.len() on a slice you already own" }, "mut", "RefCell borrows are checked when you take them.", { difficulty: 2 }),
    reviewQuestion("r-q", "result", "What does ? do with an Err?", { panic: "Panics", returns: "Returns it from the current function", ignore: "Ignores it" }, "returns", "It returns early, converting the error with From."),
  ],

  summary: [
    "Each value has one owner; non-Copy values move on assignment",
    "Many shared borrows or one mutable borrow, never both",
    "Lifetimes describe how long borrows are valid; they never extend data",
    "Account data uses RefCell, so borrow conflicts fail at runtime",
    "Return Result and use ?; avoid unwrap() on-chain",
  ],

  sources: [
    { label: "The Rust Book: Ownership", url: "https://doc.rust-lang.org/book/ch04-01-what-is-ownership.html" },
    { label: "The Rust Book: References and borrowing", url: "https://doc.rust-lang.org/book/ch04-02-references-and-borrowing.html" },
    { label: "The Rust Book: Recoverable errors with Result", url: "https://doc.rust-lang.org/book/ch09-02-recoverable-errors-with-result.html" },
    { label: "Solana docs: Rust programs", url: "https://solana.com/docs/programs/rust" },
  ],
};
