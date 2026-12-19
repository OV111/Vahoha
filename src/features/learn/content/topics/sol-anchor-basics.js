// Same shape as react-code-splitting.js (learn_topics). Rust can't run in the lesson
// console, so Rust is shown as plain code and the runnable examples model the idea in JS.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "sol-anchor-basics",
  title: "Anchor: programs, account contexts and errors",
  mystery: "The client showed 'custom program error: 0x1771' — nobody on the team wrote that number anywhere. Where did it come from?",
  minutes: 40,
  lang: "rust",
  requires: ["sol-native-program"],

  shortAnswer:
    "Anchor is a framework that writes the boring and dangerous parts of a Solana program for you. Handlers go in a #[program] module and get a typed Context. A #[derive(Accounts)] struct declares every account and its checks, such as owner, signer and has_one, and Anchor runs them before your code. Each account type gets an 8-byte discriminator so one type can't be passed as another. #[error_code] gives your errors names, messages and codes starting at 6000.",

  ideas: [
    { id: "program", text: "Handlers live in a #[program] module, take a Context, and are dispatched by an 8-byte instruction discriminator" },
    { id: "accounts", text: "A #[derive(Accounts)] struct declares every account and its checks, which Anchor runs before the handler" },
    { id: "discriminator", text: "Account<'info, T> checks the owner and an 8-byte discriminator, so a different type can't be passed in" },
    { id: "errors", text: "#[error_code] errors get names, messages and codes from 6000, and require! returns them" },
    { id: "unchecked", text: "UncheckedAccount skips Anchor's checks, so it needs a /// CHECK: comment and your own validation" },
  ],

  misconceptions: [
    {
      id: "anchor-checks-everything",
      belief: "Anchor checks every account automatically, so I don't need to think about validation",
      correction: "Anchor runs the checks you declare. A missing has_one, or an UncheckedAccount, leaves the same holes as in native code.",
    },
    {
      id: "space-no-disc",
      belief: "An account's space is just the size of its struct",
      correction: "Anchor writes an 8-byte discriminator before the data, so space is 8 + the struct's size.",
    },
    {
      id: "error-codes-random",
      belief: "The hex error code in a failed transaction is random",
      correction: "Custom error codes are 6000 + the variant's position in your #[error_code] enum. 0x1771 is 6001, the second variant.",
    },
  ],

  sections: [
    {
      id: "program",
      title: "The #[program] module and handlers",
      simpler: "Anchor is a form-filling assistant. You write what each counter in the shop does, and it handles the door, the queue and the paperwork.",
      blocks: [
        text(
          "program-1",
          `In native code you wrote the entrypoint, decoded instruction data and dispatched by hand. Anchor generates all of that.

- every \`pub fn\` inside the \`#[program]\` module is an **instruction handler**
- its first argument is \`Context<T>\`, where \`T\` is the accounts struct for that instruction
- other arguments are the instruction's data, deserialized with Borsh for you
- Anchor picks the handler by an **8-byte discriminator**: the first 8 bytes of \`sha256("global:<handler_name>")\`, sent at the start of the instruction data

\`declare_id!\` records the program id so Anchor can check ownership against it.`,
        ),
        {
          id: "program-code",
          type: "code",
          lang: "rust",
          runnable: false,
          caption: "A small Anchor program",
          source: `use anchor_lang::prelude::*;

declare_id!("Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS");

#[program]
pub mod vault {
    use super::*;

    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
        require!(amount <= 1_000_000_000, VaultError::AmountTooLarge);
        let vault = &mut ctx.accounts.vault;
        vault.balance = vault.balance.checked_add(amount).ok_or(VaultError::Overflow)?;
        Ok(())
    }
}`,
        },
        question(
          "q-program",
          "program",
          "How does Anchor know which handler an instruction calls?",
          {
            name: "The handler name is sent as text",
            disc: "An 8-byte discriminator derived from the handler name, at the start of the instruction data",
            order: "The first byte is the handler's position",
          },
          "disc",
          "The first 8 bytes of sha256(\"global:deposit\") pick deposit.",
        ),
      ],
    },
    {
      id: "accounts",
      title: "#[derive(Accounts)]: checks as declarations",
      simpler: "Instead of a guard checking each item by hand, you print a checklist on the door. Anchor reads the checklist for every customer before they enter.",
      blocks: [
        text(
          "accounts-1",
          `Each handler has an **accounts struct**. Its field types and \`#[account(...)]\` constraints are checks that Anchor runs **before** your handler:

| You write | Anchor checks |
|---|---|
| \`Account<'info, Vault>\` | owner is this program, discriminator is \`Vault\`'s, data deserializes |
| \`Signer<'info>\` | the account signed |
| \`Program<'info, System>\` | it is the System Program |
| \`#[account(mut)]\` | the account is writable, and changes are saved |
| \`has_one = authority\` | \`vault.authority == authority.key()\` |

If any check fails, the handler never runs.`,
        ),
        compare(
          "accounts-compare",
          `// Native: checks written by hand
if vault.owner != program_id { return Err(ProgramError::IncorrectProgramId); }
if !authority.is_signer { return Err(ProgramError::MissingRequiredSignature); }
let state = Vault::deserialize(&mut &vault.data.borrow()[..])?;
if state.authority != *authority.key { return Err(ProgramError::InvalidAccountData); }`,
          `// Anchor: the same checks, declared
#[derive(Accounts)]
pub struct Deposit<'info> {
    #[account(mut, has_one = authority)]
    pub vault: Account<'info, Vault>,
    pub authority: Signer<'info>,
}

#[account]
pub struct Vault {
    pub authority: Pubkey,
    pub balance: u64,
}`,
          "Owner, discriminator, signer and authority checks are all in the struct. Forgetting one is still possible, but it is visible in one place.",
        ),
        question(
          "q-accounts",
          "accounts",
          "Which constraint makes Anchor check that vault.authority equals the authority account's key?",
          { mut: "mut", has: "has_one = authority", signer: "Signer<'info>" },
          "has",
          "has_one compares a stored key with the account of the same name.",
        ),
        question(
          "q-accounts-run",
          "accounts",
          "One of the declared account checks fails. When does your handler's code run?",
          {
            before: "Before the checks, so it can log the problem",
            never: "Never: Anchor returns the error before the handler starts",
            after: "After the checks, with the failing account set to None",
          },
          "never",
          "Declared checks run first. A failure stops the instruction before your code.",
        ),
        question(
          "q-unchecked",
          "unchecked",
          "Why does Anchor refuse to build an UncheckedAccount field without a /// CHECK: comment?",
          {
            style: "It is only a style rule",
            safety: "Anchor checks nothing about that account, so it makes you write down why that is safe and check it yourself",
            speed: "Comments make the program faster",
          },
          "safety",
          "UncheckedAccount is an escape hatch. The comment forces a deliberate decision.",
          { difficulty: 2 },
        ),
        realCase(
          "accounts-case",
          "The missing has_one",
          "An Anchor staking program had a withdraw instruction with a Stake account and a Signer named owner.",
          "Any signer could withdraw from any stake account by passing it with their own wallet.",
          "The struct checked that owner signed, but never tied the stake account to that owner: has_one = owner was missing.",
          "has_one = owner was added, and a test now tries to withdraw someone else's stake and expects an error.",
        ),
      ],
    },
    {
      id: "discriminator",
      title: "The account discriminator",
      simpler: "Every Anchor box gets a label sewn inside it saying what kind of box it is. Hand Anchor a 'config' box when it wants a 'vault' box, and it refuses.",
      blocks: [
        text(
          "discriminator-1",
          `\`#[account]\` gives a struct an **8-byte discriminator**: the first 8 bytes of \`sha256("account:Vault")\`. Anchor writes it at the start of the account's data when it creates the account, and checks it every time it loads the account.

That stops **type confusion**: passing a \`Config\` account where a \`Vault\` is expected, even though both are owned by your program and might parse.

It also means **space = 8 + the size of your struct**. Forget the 8 and the account is too small.`,
        ),
        {
          id: "discriminator-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A model of the discriminator check (prefixes are made up)",
          source: `const DISC = { Vault: "a1b2c3d4e5f60718", Config: "9a8b7c6d5e4f3021" };

function loadAccount(expected, hex) {
  if (hex.slice(0, 16) !== DISC[expected]) return "AccountDiscriminatorMismatch: expected " + expected;
  return "loaded " + expected + " with data " + hex.slice(16);
}

console.log(loadAccount("Vault", "a1b2c3d4e5f60718" + "00ff"));
console.log(loadAccount("Vault", "9a8b7c6d5e4f3021" + "00ff"));`,
          output: ["loaded Vault with data 00ff", "AccountDiscriminatorMismatch: expected Vault"],
        },
        question(
          "q-discriminator",
          "discriminator",
          "A Vault struct holds a Pubkey (32) and a u64 (8). How much space should init allocate?",
          {
            b40: ["40", "space-no-disc"],
            b48: "48: 8 for the discriminator plus 40",
            b32: "32",
          },
          "b48",
          "Always add 8 for the discriminator.",
          { kind: "predict" },
        ),
      ],
    },
    {
      id: "errors",
      title: "Custom errors with #[error_code]",
      simpler: "Instead of 'something went wrong', the program hands back a numbered card with a clear message, and the number always means the same thing.",
      blocks: [
        text(
          "errors-1",
          `\`#[error_code]\` turns an enum into program errors. Each variant gets:

- a **name** and a \`#[msg("...")]\` message
- a **code**: 6000 for the first variant, 6001 for the second, and so on (Anchor's own errors use codes below 6000)

\`require!(condition, MyError::Variant)\` returns the error if the condition is false. Clients see the code, often in hex, such as \`custom program error: 0x1771\`, and the IDL maps it back to the name and message.

Because codes follow **position**, never reorder or remove variants once clients depend on them; add new ones at the end.`,
        ),
        {
          id: "errors-code",
          type: "code",
          lang: "rust",
          runnable: false,
          caption: "Defining and returning errors",
          source: `#[error_code]
pub enum VaultError {
    #[msg("Deposit is larger than the limit")]
    AmountTooLarge,  // 6000
    #[msg("Balance overflow")]
    Overflow,        // 6001
}

require!(amount <= LIMIT, VaultError::AmountTooLarge);`,
        },
        {
          id: "errors-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Error codes follow the enum's order",
          source: `const errors = ["AmountTooLarge", "Overflow", "Unauthorized"];

errors.forEach((name, i) => {
  const code = 6000 + i;
  console.log(name + " = " + code + " (0x" + code.toString(16) + ")");
});`,
          output: ["AmountTooLarge = 6000 (0x1770)", "Overflow = 6001 (0x1771)", "Unauthorized = 6002 (0x1772)"],
        },
        question(
          "q-errors",
          "errors",
          "A transaction fails with custom program error: 0x1771. What is it?",
          {
            random: ["A random internal code", "error-codes-random"],
            second: "Your second #[error_code] variant, code 6001",
            anchor: "An Anchor framework error",
          },
          "second",
          "0x1771 is 6001. Look it up in your error enum or the IDL.",
          { difficulty: 2 },
        ),
        realCase(
          "errors-case",
          "The error messages that lied",
          "A team removed an unused variant from the middle of their error enum during a cleanup.",
          "The frontend started showing 'Vault is locked' when users actually hit the deposit limit.",
          "Every variant after the removed one shifted down by one code, but the frontend still mapped codes with the old IDL.",
          "The variant was put back as a deprecated placeholder, new errors are only appended, and the frontend now reads error names from the current IDL.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Anchor for most new programs: less boilerplate and declared checks",
      "has_one and Signer for every authority relationship",
      "A named #[error_code] for every failure a user could hit",
    ],
    avoid: [
      "UncheckedAccount when a typed account would work",
      "Reordering or removing error variants after release",
      "Forgetting the 8-byte discriminator in space",
    ],
  },

  explain: {
    prompt: "Explain how an Anchor program is structured, what the accounts struct and discriminators do, and how custom errors work.",
    modelAnswer:
      "Handlers are public functions in a #[program] module; each takes a Context for its accounts struct plus its arguments, and Anchor dispatches by an 8-byte discriminator from the handler name at the start of the instruction data. The #[derive(Accounts)] struct declares every account and its checks: Account<'info, T> checks the owner is this program and the 8-byte account discriminator matches T, Signer checks the signature, mut marks it writable, and has_one ties a stored key to another account. Anchor runs these before the handler, but only the checks I declare, and UncheckedAccount skips them, so it needs a CHECK comment and my own validation. The discriminator prevents type confusion and means space is 8 plus the struct. #[error_code] gives errors names, messages and codes starting at 6000 by position, and require! returns them.",
  },

  reviewQuestions: [
    reviewQuestion("r-signer", "accounts", "Which type makes Anchor check that an account signed?", { signer: "Signer<'info>", account: "Account<'info, T>", program: "Program<'info, System>" }, "signer", "Signer checks is_signer."),
    reviewQuestion("r-disc", "discriminator", "What does the account discriminator prevent?", { confusion: "Passing one account type where another is expected", rent: "Unpaid rent", replay: "Replay attacks" }, "confusion", "It labels each account's type."),
    reviewQuestion("r-first", "errors", "What code does the first #[error_code] variant get?", { zero: "0", k6: "6000", k1: "1000" }, "k6", "Custom codes start at 6000."),
    reviewQuestion("r-declared", "unchecked", "Does Anchor validate an UncheckedAccount?", { yes: ["Yes, fully", "anchor-checks-everything"], no: "No, you must check it yourself" }, "no", "It is an explicit escape hatch.", { difficulty: 2 }),
    reviewQuestion("r-context", "program", "What is the first argument of an Anchor handler?", { ctx: "Context<T>", data: "The raw instruction data", pid: "The program id" }, "ctx", "Context gives typed access to the validated accounts."),
  ],

  summary: [
    "Handlers live in #[program] and get a typed Context",
    "#[derive(Accounts)] declares checks that run before the handler",
    "Account<'info, T> checks owner and the 8-byte discriminator; space is 8 + struct",
    "#[error_code] errors have names, messages and codes from 6000 by position",
    "UncheckedAccount means you validate it yourself",
  ],

  sources: [
    { label: "Anchor docs", url: "https://www.anchor-lang.com/docs" },
    { label: "Anchor docs: Program structure", url: "https://www.anchor-lang.com/docs/basics/program-structure" },
    { label: "Solana docs: Anchor framework", url: "https://solana.com/docs/programs/anchor" },
  ],
};
