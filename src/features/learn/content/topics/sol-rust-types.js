// Same shape as react-code-splitting.js (learn_topics). Rust can't run in the lesson
// console, so Rust is shown as plain code and the runnable examples model the idea in JS.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "sol-rust-types",
  title: "Structs, enums, traits and Cargo for Solana programs",
  mystery: "The compiler said: expected `Pubkey`, found `Pubkey`. The same type, the same name. Why would Rust reject it?",
  minutes: 40,
  lang: "rust",
  requires: ["sol-rust-ownership"],

  shortAnswer:
    "Structs describe the fixed layout of an account's data, and enums describe the instructions a program accepts, with match forcing you to handle every case. Traits are shared behaviour, often added with derive, and generics let one function work for many types, at the cost of a bigger program binary. Cargo builds the program: a workspace groups crates, and Cargo.lock pins versions so two copies of the same crate don't end up in one build.",

  ideas: [
    { id: "structs", text: "A struct with fixed-size fields gives an account a predictable layout and size" },
    { id: "enums", text: "An enum with data models a program's instructions, and match makes you handle every variant" },
    { id: "traits", text: "Traits describe shared behaviour; derive adds common traits like Debug or serialization for you" },
    { id: "generics", text: "Generics are compiled into one copy per type, which grows the program binary" },
    { id: "cargo", text: "Cargo workspaces and Cargo.lock keep every crate on one version of each dependency" },
  ],

  misconceptions: [
    {
      id: "struct-size-flexible",
      belief: "An account grows automatically when a struct gets a new field",
      correction: "Account size is set when the account is created. Adding a field means reallocating the account or creating a new version of it.",
    },
    {
      id: "same-name-same-type",
      belief: "Two types with the same name and path are always the same type",
      correction: "If Cargo pulls in two versions of a crate, each has its own Pubkey type, and Rust treats them as different types.",
    },
    {
      id: "generics-free",
      belief: "Generics have no cost in a compiled program",
      correction: "Each type used with a generic function gets its own compiled copy. On Solana, a bigger binary means more rent to deploy.",
    },
  ],

  sections: [
    {
      id: "structs",
      title: "Structs give account data a shape",
      simpler: "A struct is a printed form with fixed boxes. Every copy of the form has the same boxes in the same places, so it is easy to read.",
      blocks: [
        text(
          "structs-1",
          `An account's data is raw bytes. A **struct** tells your program how to read them. When every field has a fixed size, the whole account has a fixed size, and you know exactly how many bytes to allocate and how much rent to pay.

| Type | Bytes |
|---|---|
| \`bool\`, \`u8\` | 1 |
| \`u64\`, \`i64\` | 8 |
| \`Pubkey\` | 32 |
| \`String\`, \`Vec<T>\` | 4 (length) + contents |

Variable-length fields like \`String\` and \`Vec\` need a **maximum length** you choose, because the account cannot grow on its own.`,
        ),
        {
          id: "structs-code",
          type: "code",
          lang: "rust",
          runnable: false,
          caption: "A vault account's layout",
          source: `pub struct Vault {
    pub is_initialized: bool, // 1
    pub owner: Pubkey,        // 32
    pub balance: u64,         // 8
    pub bump: u8,             // 1
    pub created_at: i64,      // 8
}
// 50 bytes in total`,
        },
        {
          id: "structs-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Adding up a struct's size",
          source: `const sizes = { bool: 1, u8: 1, u64: 8, i64: 8, Pubkey: 32 };
const vault = [["is_initialized", "bool"], ["owner", "Pubkey"], ["balance", "u64"], ["bump", "u8"], ["created_at", "i64"]];

let total = 0;
for (const [field, type] of vault) {
  total += sizes[type];
  console.log(field + ": " + type + " = " + sizes[type]);
}
console.log("total: " + total + " bytes");`,
          output: [
            "is_initialized: bool = 1",
            "owner: Pubkey = 32",
            "balance: u64 = 8",
            "bump: u8 = 1",
            "created_at: i64 = 8",
            "total: 50 bytes",
          ],
        },
        question(
          "q-structs",
          "structs",
          "You add a 32-byte field to Vault after thousands of vaults exist. What happens to the old accounts?",
          {
            grow: ["They grow by 32 bytes automatically", "struct-size-flexible"],
            stay: "They keep their old size; you must reallocate or migrate them",
            delete: "They are deleted",
          },
          "stay",
          "Size is fixed at creation. Plan for migrations, or leave spare bytes for future fields.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "enums",
      title: "Enums model instructions",
      simpler: "An enum is a menu. Each dish has its own options, and the kitchen must know how to cook every dish on the menu.",
      blocks: [
        text(
          "enums-1",
          `A Rust **enum** can carry data in each variant, which makes it a perfect fit for "which action, with which arguments". The first byte of instruction data usually picks the variant, and the rest holds its fields.

\`match\` must handle **every** variant. If you add \`Withdraw\` and forget to handle it, the program does not compile. That is a safety net, not a chore.`,
        ),
        {
          id: "enums-code",
          type: "code",
          lang: "rust",
          runnable: false,
          caption: "Instructions as an enum",
          source: `pub enum VaultInstruction {
    Initialize,
    Deposit { amount: u64 },
    Withdraw { amount: u64 },
}

match instruction {
    VaultInstruction::Initialize => initialize(accounts),
    VaultInstruction::Deposit { amount } => deposit(accounts, amount),
    VaultInstruction::Withdraw { amount } => withdraw(accounts, amount),
}`,
        },
        {
          id: "enums-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Decoding a tag byte and a little-endian u64",
          source: `const variants = ["Initialize", "Deposit", "Withdraw"];

function decode(bytes) {
  const tag = bytes[0];
  if (tag >= variants.length) return "error: unknown instruction " + tag;
  const name = variants[tag];
  if (name === "Initialize") return name;
  const amount = bytes.slice(1, 9).reduce((sum, b, i) => sum + b * 256 ** i, 0);
  return name + " { amount: " + amount + " }";
}

console.log(decode([0]));
console.log(decode([1, 232, 3, 0, 0, 0, 0, 0, 0]));
console.log(decode([2, 16, 39, 0, 0, 0, 0, 0, 0]));
console.log(decode([7]));`,
          output: ["Initialize", "Deposit { amount: 1000 }", "Withdraw { amount: 10000 }", "error: unknown instruction 7"],
        },
        question(
          "q-enums",
          "enums",
          "You add a Close variant to the instruction enum but forget to handle it in match. What happens?",
          {
            runtime: "It compiles, and Close fails at runtime",
            compile: "It does not compile: match is not exhaustive",
            ignore: "Close is silently ignored",
          },
          "compile",
          "match must cover every variant, so missing handlers are caught before deploy.",
        ),
      ],
    },
    {
      id: "traits",
      title: "Traits and generics",
      simpler: "A trait is a skill badge, like 'can be printed' or 'can be saved'. A generic function says: give me anything with this badge.",
      blocks: [
        text(
          "traits-1",
          `A **trait** is a set of methods a type promises to have. \`#[derive(...)]\` writes common ones for you: \`Debug\` for printing, \`Clone\`, \`PartialEq\`, and \`BorshSerialize\`/\`BorshDeserialize\` for turning account data into bytes and back.

**Generics** let one function work with many types that share a trait:

\`\`\`rust
fn load<T: BorshDeserialize>(account: &AccountInfo) -> Result<T, ProgramError>
\`\`\`

The compiler makes a **separate copy** of \`load\` for every \`T\` you use it with. That keeps it fast, but each copy adds to the program's binary, and on Solana a bigger binary costs more rent to deploy and can hit size limits. Use generics where they remove real repetition.`,
        ),
        compare(
          "traits-compare",
          `fn load_vault(a: &AccountInfo) -> Result<Vault, ProgramError> { /* ... */ }
fn load_config(a: &AccountInfo) -> Result<Config, ProgramError> { /* same code */ }
fn load_user(a: &AccountInfo) -> Result<User, ProgramError> { /* same code */ }`,
          `fn load<T: BorshDeserialize>(a: &AccountInfo) -> Result<T, ProgramError> {
    let data = a.try_borrow_data()?;
    T::deserialize(&mut &data[..]).map_err(|_| ProgramError::InvalidAccountData)
}`,
          "One generic function replaces three copies in the source. The binary still has one compiled copy per type used.",
        ),
        question(
          "q-traits",
          "traits",
          "What does #[derive(BorshSerialize)] on a struct do?",
          {
            runtime: "Checks the struct at runtime",
            impl: "Generates the code that turns the struct into bytes",
            account: "Creates an account for the struct",
          },
          "impl",
          "derive writes the trait implementation at compile time.",
        ),
        question(
          "q-generics",
          "generics",
          "A generic helper is used with 12 different account types. What happens to the program binary?",
          {
            same: ["Nothing, generics are free", "generics-free"],
            grows: "It contains a compiled copy for each type, so it grows",
            smaller: "It gets smaller",
          },
          "grows",
          "Monomorphization makes one copy per type. Watch binary size on-chain.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "cargo",
      title: "Cargo workspaces and dependency versions",
      simpler: "Cargo is the kitchen manager who buys ingredients. If two cooks order the same spice from two different years, the dishes stop matching.",
      blocks: [
        text(
          "cargo-1",
          `A Solana project is usually a **Cargo workspace**: one \`Cargo.toml\` at the root lists member crates, such as each program and a shared library. A program crate builds a \`cdylib\`, the shared library format the Solana loader runs.

\`Cargo.lock\` records the exact version of every dependency. **Commit it.** It makes builds repeatable, which matters for programs you will verify on-chain later.

The classic trap is **two versions of the same crate**. If your program uses one version of \`solana-program\` and a dependency pulls another, each copy defines its own \`Pubkey\`, and Rust reports "expected \`Pubkey\`, found \`Pubkey\`". Fix it by aligning versions, and check with \`cargo tree -d\`, which lists duplicated crates.

To practise Rust itself, **Rustlings** is a set of small broken exercises you fix one by one in your terminal.`,
        ),
        {
          id: "cargo-code",
          type: "code",
          lang: "toml",
          runnable: false,
          caption: "A workspace and a program crate",
          source: `# Cargo.toml (root)
[workspace]
members = ["programs/*"]
resolver = "2"

# programs/vault/Cargo.toml
[lib]
crate-type = ["cdylib", "lib"]`,
        },
        question(
          "q-cargo",
          "cargo",
          "The compiler says expected `Pubkey`, found `Pubkey`. What is the likely cause?",
          {
            typo: "A typo in the import",
            versions: "Two versions of the same Solana crate in the dependency tree",
            nightly: "You need the nightly compiler",
            same: ["Rust is wrong; they are the same type", "same-name-same-type"],
          },
          "versions",
          "Each crate version defines its own types. Align versions and check with cargo tree -d.",
        ),
        question(
          "q-lock",
          "cargo",
          "Should a Solana program's repo commit Cargo.lock?",
          {
            yes: "Yes, so every build uses the same dependency versions",
            no: "No, it is generated and should be ignored",
            ci: "Only in CI",
          },
          "yes",
          "Repeatable builds matter for programs, especially ones you will verify on-chain.",
        ),
        realCase(
          "cargo-case",
          "The upgrade that broke every Pubkey",
          "A team bumped one helper crate to its latest release a week before launch.",
          "The program stopped compiling with dozens of 'expected Pubkey, found Pubkey' errors.",
          "The new helper depended on a newer Solana crate, so two versions of Pubkey ended up in the build.",
          "They pinned the helper to a release matching their Solana version, ran cargo tree -d in CI to catch duplicates, and planned the Solana upgrade separately.",
        ),
        realCase(
          "space-case",
          "The username that did not fit",
          "A social app stored a username String in each profile account and sized accounts for the name the user typed at sign-up.",
          "When users later changed to a longer name, the update instruction failed.",
          "The account was exactly as big as the first name. A longer String needs more bytes than the account has.",
          "Profiles are now sized for a maximum name length of 32 characters, and the program rejects longer names with a clear error.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Fixed-size structs for account state, with a max length for every String or Vec",
      "An enum plus match for instruction dispatch",
      "A Cargo workspace with a committed Cargo.lock",
    ],
    avoid: [
      "Generic helpers for one or two types, which only grow the binary",
      "Upgrading one Solana-related crate without the others",
      "Unbounded Vec or String fields in account data",
    ],
  },

  explain: {
    prompt: "Explain how structs, enums, traits and generics are used in a Solana program, and why Cargo dependency versions matter.",
    modelAnswer:
      "A struct with fixed-size fields gives an account a predictable layout and size, so I know how many bytes to allocate; variable fields need a chosen maximum because accounts do not grow on their own. An enum with data describes the program's instructions, and match makes me handle every variant, so a forgotten instruction is a compile error. Traits describe shared behaviour, and derive generates common ones such as Debug and Borsh serialization. Generics let one function work for many types, but the compiler makes a copy per type, which grows the binary and the deploy cost. Cargo builds the program as a cdylib inside a workspace; Cargo.lock pins versions, and two versions of the same Solana crate create two incompatible Pubkey types.",
  },

  reviewQuestions: [
    reviewQuestion("r-pubkey", "structs", "How many bytes does a Pubkey take?", { b8: "8", b32: "32", b64: "64" }, "b32", "A public key is 32 bytes."),
    reviewQuestion("r-match", "enums", "Why is match useful for instruction dispatch?", { fast: "It is faster than if", exhaustive: "It forces you to handle every variant", dynamic: "It loads handlers at runtime" }, "exhaustive", "A missing variant is a compile error."),
    reviewQuestion("r-derive", "traits", "What does derive do?", { gen: "Generates trait implementations at compile time", runtime: "Adds runtime checks", account: "Allocates accounts" }, "gen", "It writes the boilerplate for you."),
    reviewQuestion("r-dupes", "cargo", "Which command lists crates that appear in more than one version?", { tree: "cargo tree -d", build: "cargo build --release", fmt: "cargo fmt" }, "tree", "cargo tree -d shows duplicates.", { difficulty: 2 }),
  ],

  summary: [
    "Fixed-size structs give accounts a known layout and size",
    "Instruction enums plus match catch missing handlers at compile time",
    "Traits are shared behaviour; derive generates common ones",
    "Generics compile to one copy per type and grow the binary",
    "Commit Cargo.lock and keep one version of each Solana crate",
  ],

  sources: [
    { label: "The Rust Book: Structs", url: "https://doc.rust-lang.org/book/ch05-00-structs.html" },
    { label: "The Rust Book: Enums and pattern matching", url: "https://doc.rust-lang.org/book/ch06-00-enums.html" },
    { label: "The Rust Book: Generics and traits", url: "https://doc.rust-lang.org/book/ch10-00-generics.html" },
    { label: "The Cargo Book: Workspaces", url: "https://doc.rust-lang.org/cargo/reference/workspaces.html" },
    { label: "Rustlings", url: "https://rustlings.rust-lang.org" },
  ],
};
