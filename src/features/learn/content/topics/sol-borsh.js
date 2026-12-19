// Same shape as react-code-splitting.js (learn_topics). Rust can't run in the lesson
// console, so Rust is shown as plain code and the runnable examples model the idea in JS.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "sol-borsh",
  title: "Borsh: turning account data into bytes",
  mystery: "A harmless refactor swapped two fields in a struct. After the upgrade, every user's level read as 1 and their points as 117 million. No data was written. What changed?",
  minutes: 35,
  lang: "rust",
  requires: ["sol-rust-types"],

  shortAnswer:
    "Borsh is the binary format most Solana programs use for account and instruction data. It is deterministic: the same value always gives the same bytes. It writes fields in declaration order with no names, integers in little-endian, and a 4-byte length before every String and Vec. Because the bytes carry no field names, changing the order or type of fields breaks every account already written.",

  ideas: [
    { id: "deterministic", text: "Borsh is deterministic: one value always produces exactly the same bytes" },
    { id: "layout", text: "Fields are written in declaration order, with no names, and integers are little-endian" },
    { id: "lengths", text: "String and Vec get a 4-byte length prefix; Option and enums get a 1-byte tag" },
    { id: "order", text: "Reordering or retyping fields makes old accounts decode into wrong values" },
    { id: "trailing", text: "try_from_slice fails when the account has spare bytes; deserialize from a slice reader instead" },
  ],

  misconceptions: [
    {
      id: "borsh-like-json",
      belief: "Borsh stores field names like JSON, so field order doesn't matter",
      correction: "Borsh stores only values, in order. The reader relies entirely on the struct definition to know which bytes are which field.",
    },
    {
      id: "extra-bytes-ignored",
      belief: "Extra zero bytes at the end of an account are ignored when deserializing",
      correction: "try_from_slice requires every byte to be used and fails with 'Not all bytes read'. Read with deserialize(&mut &data[..]) when the account has spare space.",
    },
    {
      id: "big-endian",
      belief: "Numbers are stored with the biggest byte first",
      correction: "Borsh uses little-endian: the smallest byte comes first, so 258 is stored as 2, 1, 0, 0...",
    },
  ],

  sections: [
    {
      id: "why",
      title: "Why Solana needs a strict format",
      simpler: "If two people write the same shopping list, Borsh makes sure they write it with exactly the same letters in exactly the same order, every time.",
      blocks: [
        text(
          "why-1",
          `Account data is just bytes, and many parties read it: your program, other programs, wallets, indexers and frontends. They all need to agree on what the bytes mean.

**Borsh** (Binary Object Representation Serializer for Hashing) is built for this:

- **deterministic**: one value has exactly one byte form, so hashes and signatures over data are stable
- **compact**: no field names, no padding
- **fast** to read in a program with a tight compute budget

JSON would be bigger, slower, and could write the same object in several ways, for example with different key order or spaces.`,
        ),
        question(
          "q-deterministic",
          "deterministic",
          "Why does it matter that Borsh is deterministic?",
          {
            pretty: "It makes data easier to read",
            same: "Every program and client produce the same bytes for the same value, so hashes and comparisons are stable",
            small: "It makes data smaller",
          },
          "same",
          "With one valid byte form, everyone agrees on the data and its hash.",
        ),
      ],
    },
    {
      id: "layout",
      title: "What the bytes look like",
      simpler: "Borsh writes values one after another like beads on a string. Long things get a little tag saying how long they are.",
      blocks: [
        text(
          "layout-1",
          `Borsh writes each field **in the order it is declared**, with no names:

| Type | Bytes |
|---|---|
| \`u8\`, \`bool\` | 1 |
| \`u32\` / \`u64\` | 4 / 8, little-endian |
| \`String\` | u32 length, then UTF-8 bytes |
| \`Vec<T>\` | u32 count, then each item |
| \`Option<T>\` | 0 for None, or 1 then the value |
| enum | u8 variant index, then that variant's fields |

**Little-endian** means the least significant byte comes first: 258 is \`2 1 0 0 0 0 0 0\` as a u64.`,
        ),
        {
          id: "layout-code",
          type: "code",
          lang: "rust",
          runnable: false,
          caption: "Deriving Borsh on a struct",
          source: `use borsh::{BorshDeserialize, BorshSerialize};

#[derive(BorshSerialize, BorshDeserialize)]
pub struct Player {
    pub name: String,  // 4-byte length + bytes
    pub points: u64,   // 8 bytes, little-endian
    pub active: bool,  // 1 byte
}

let bytes = borsh::to_vec(&player)?;`,
        },
        {
          id: "layout-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Writing { name: \"ada\", points: 258, active: true } the Borsh way",
          source: `function serialize(p) {
  const name = new TextEncoder().encode(p.name);
  const buf = new Uint8Array(4 + name.length + 8 + 1);
  const view = new DataView(buf.buffer);
  view.setUint32(0, name.length, true);          // length prefix, little-endian
  buf.set(name, 4);                               // UTF-8 bytes
  view.setBigUint64(4 + name.length, BigInt(p.points), true);
  buf[4 + name.length + 8] = p.active ? 1 : 0;
  return Array.from(buf);
}

const bytes = serialize({ name: "ada", points: 258, active: true });
console.log(bytes.join(" "));
console.log("length: " + bytes.length);`,
          output: ["3 0 0 0 97 100 97 2 1 0 0 0 0 0 0 1", "length: 16"],
        },
        question(
          "q-layout",
          "layout",
          "How is the u64 value 258 written by Borsh?",
          {
            le: "2 1 0 0 0 0 0 0",
            be: ["0 0 0 0 0 0 1 2", "big-endian"],
            text: "The characters '2', '5', '8'",
          },
          "le",
          "Little-endian: the lowest byte first.",
        ),
        question(
          "q-lengths",
          "lengths",
          "How many bytes does the String \"sol\" take in Borsh?",
          { three: "3", seven: "7", eight: "8" },
          "seven",
          "4 bytes of length plus 3 bytes of text.",
          { kind: "predict", difficulty: 2 },
        ),
        question(
          "q-enum-tag",
          "lengths",
          "An enum has the variants Initialize, Deposit, Withdraw. What is the first byte of Withdraw { amount } in Borsh?",
          { two: "2", three: "3", name: "The text 'Withdraw'" },
          "two",
          "The variant index, counting from 0, is written as one byte, then the fields.",
          { kind: "predict" },
        ),
      ],
    },
    {
      id: "order",
      title: "Field order is part of your data format",
      simpler: "If you swap two beads on the string, the reader still counts beads in the old order and gets every value wrong.",
      blocks: [
        text(
          "order-1",
          `Because the bytes carry no names, the struct definition **is** the format. Once accounts exist on-chain:

- never reorder fields
- never change a field's type
- add new fields only at the end, and only if the account has room or you reallocate it

To change the layout properly, add a \`version\` field at the start from day one, and write a migration that reads the old layout and writes the new one.`,
        ),
        {
          id: "order-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Old bytes read with a reordered struct",
          source: `// Written with the old struct: points: u32, then level: u8
const bytes = [1, 0, 0, 0, 7];

// The new struct swapped them: level: u8, then points: u32
const level = bytes[0];
const points = bytes.slice(1, 5).reduce((s, b, i) => s + b * 256 ** i, 0);

console.log("old reading: points=1 level=7");
console.log("new reading: level=" + level + " points=" + points);`,
          output: ["old reading: points=1 level=7", "new reading: level=1 points=117440512"],
        },
        compare(
          "order-compare",
          `#[derive(BorshSerialize, BorshDeserialize)]
pub struct Profile {
    pub level: u8,    // moved up in a "tidy" refactor
    pub points: u32,
}`,
          `#[derive(BorshSerialize, BorshDeserialize)]
pub struct Profile {
    pub version: u8,  // from day one
    pub points: u32,
    pub level: u8,
    pub badges: u16,  // new fields only at the end
}`,
          "Order is the format. A version byte lets you migrate on purpose instead of corrupting data by accident.",
        ),
        question(
          "q-order",
          "order",
          "A teammate sorts struct fields alphabetically for readability. Accounts already exist. What happens?",
          {
            nothing: ["Nothing, Borsh matches by name", "borsh-like-json"],
            corrupt: "Existing accounts decode into the wrong fields",
            error: "The compiler refuses the change",
          },
          "corrupt",
          "The compiler can't know about on-chain data. Treat field order as frozen.",
        ),
        realCase(
          "order-case",
          "The refactor that rewrote everyone's score",
          "A game reordered two fields of its player struct to group related data, then upgraded the program.",
          "Every player's level showed as 1 and points showed as huge numbers. Leaderboards were garbage.",
          "Old accounts still held the old byte order. The new struct read the same bytes as different fields.",
          "The team rolled back, restored the field order, added a version byte, and shipped the new layout with a migration instruction.",
        ),
      ],
    },
    {
      id: "trailing",
      title: "Reading accounts with spare space",
      simpler: "If a box is bigger than what you packed, the reader must stop when the items end, not complain about the empty space.",
      blocks: [
        text(
          "trailing-1",
          `Accounts are often created **bigger** than the data needs, to leave room for growth. That trips up \`try_from_slice\`: it insists that every byte is used, and fails with **"Not all bytes read"** when there is spare space.

Read with a slice reader instead, which stops after the struct ends:

\`\`\`rust
let profile = Profile::deserialize(&mut &data[..])?;
\`\`\`

Writing is similar: serialize into the start of the account's data and leave the rest as is.`,
        ),
        question(
          "q-trailing",
          "trailing",
          "An account is 100 bytes, and the struct uses 60. try_from_slice returns an error. Why?",
          {
            corrupt: "The data is corrupted",
            unused: "try_from_slice requires every byte to be read, and 40 bytes were left",
            ignored: ["It shouldn't fail; extra bytes are ignored", "extra-bytes-ignored"],
          },
          "unused",
          "Use deserialize with a slice reader for accounts with spare space.",
          { difficulty: 2 },
        ),
        realCase(
          "trailing-case",
          "The account that grew and stopped loading",
          "A program reallocated its config account to add room for future settings.",
          "Right after the resize, every instruction failed with 'Not all bytes read'.",
          "The program loaded config with try_from_slice, which fails when the data has unused trailing bytes.",
          "Loading switched to deserialize(&mut &data[..]), and tests now include an account with spare space.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Account and instruction data in native Solana programs",
      "Any data that is hashed or compared byte for byte",
      "A version byte at the start of every account struct",
    ],
    avoid: [
      "Reordering or retyping fields of deployed accounts",
      "try_from_slice on accounts with spare space",
      "Unbounded Vec or String fields without a size limit",
    ],
  },

  explain: {
    prompt: "Explain how Borsh lays out a struct in bytes, and why changing a deployed struct can corrupt data.",
    modelAnswer:
      "Borsh writes each field in declaration order with no field names: integers in little-endian, bool as one byte, String and Vec as a 4-byte length followed by the contents, Option as a 0 or 1 tag, and enums as a one-byte variant index then the variant's fields. It is deterministic, so every program and client produce the same bytes for the same value. Since the bytes carry no names, the struct definition is the format: reordering or retyping fields makes existing accounts decode into wrong values without any error. New fields go at the end, ideally with a version byte and a migration. When an account has spare space, try_from_slice fails because not all bytes were read, so I deserialize from a slice reader instead.",
  },

  reviewQuestions: [
    reviewQuestion("r-option", "lengths", "How is Option::None written?", { zero: "A single 0 byte", nothing: "No bytes at all", null: "The text 'null'" }, "zero", "None is a 0 tag; Some is a 1 tag followed by the value."),
    reviewQuestion("r-names", "layout", "Does Borsh store field names?", { yes: ["Yes, like JSON", "borsh-like-json"], no: "No, only values in declaration order" }, "no", "The struct definition tells the reader which bytes are which."),
    reviewQuestion("r-add", "order", "Where can you safely add a new field to a deployed struct?", { start: "At the start", end: "At the end, with room in the account", anywhere: "Anywhere" }, "end", "Existing fields keep their offsets.", { difficulty: 2 }),
    reviewQuestion("r-det", "deterministic", "Borsh is called deterministic because:", { same: "One value always gives the same bytes", random: "It adds a random salt", fast: "It is fast" }, "same", "One value, one byte form."),
    reviewQuestion("r-trailing", "trailing", "Which call tolerates spare bytes after the struct?", { slice: "deserialize(&mut &data[..])", strict: ["try_from_slice(&data)", "extra-bytes-ignored"] }, "slice", "The slice reader stops at the end of the struct."),
  ],

  summary: [
    "Borsh is deterministic: one value, one byte form",
    "Fields are written in order, with no names; integers are little-endian",
    "String and Vec have a 4-byte length; Option and enums have a 1-byte tag",
    "Never reorder or retype fields of deployed accounts; add at the end",
    "Use deserialize with a slice reader when accounts have spare space",
  ],

  sources: [
    { label: "Borsh specification", url: "https://borsh.io" },
    { label: "borsh crate documentation", url: "https://docs.rs/borsh" },
    { label: "Solana docs: Rust programs", url: "https://solana.com/docs/programs/rust" },
  ],
};
