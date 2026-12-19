// Same shape as react-code-splitting.js (learn_topics). Rust can't run in the lesson
// console, so Rust is shown as plain code and the runnable examples model the idea in JS.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "sol-native-program",
  title: "A native program: entrypoint, accounts and checks",
  mystery: "The vault's withdraw only let the stored authority take funds, and the code compared keys. A stranger still emptied it. Which check was missing?",
  minutes: 45,
  lang: "rust",
  requires: ["sol-accounts", "sol-transactions", "sol-borsh"],

  shortAnswer:
    "A native Solana program has one entrypoint, process_instruction, which receives the program id, the accounts and the instruction data. It decodes the data to pick an action, takes accounts by position, and must check them itself: is the account owned by this program, did the right key sign, is it the expected account. The runtime only enforces ownership of writes and the signer and writable flags; everything else is your job.",

  ideas: [
    { id: "entrypoint", text: "Every call enters through one function that receives the program id, the accounts and the instruction data" },
    { id: "decode", text: "The program decodes instruction data into an action and rejects anything it does not recognise" },
    { id: "accountinfo", text: "AccountInfo exposes key, owner, lamports, data and the is_signer and is_writable flags" },
    { id: "signer", text: "A signer check proves the expected authority approved the transaction; comparing keys alone does not" },
    { id: "owner-check", text: "An owner check proves an account's data was written by this program and is not a fake" },
  ],

  misconceptions: [
    {
      id: "runtime-checks-all",
      belief: "The runtime checks that the right accounts were passed",
      correction: "The runtime only checks signatures, write flags and that only owners change data. Whether an account is the one you expect is up to your code.",
    },
    {
      id: "key-equals-signed",
      belief: "If the passed authority key matches the stored authority, the authority approved it",
      correction: "Anyone can pass any public key. Only is_signer proves that the holder of that key signed this transaction.",
    },
    {
      id: "data-is-trusted",
      belief: "If an account's data parses as my struct, it is my account",
      correction: "Anyone can create an account with the same bytes under their own program. Check owner == program_id before trusting the data.",
    },
  ],

  sections: [
    {
      id: "entrypoint",
      title: "One entrypoint for every call",
      simpler: "A program is a shop with one front door. Every customer comes through it with a note saying what they want and which items they brought.",
      blocks: [
        text(
          "entrypoint-1",
          `A native program (written without a framework like Anchor) declares a single **entrypoint**. The \`entrypoint!\` macro turns the raw input the runtime passes into three arguments:

- \`program_id\`: this program's own address
- \`accounts\`: the accounts listed in the instruction, **in order**
- \`instruction_data\`: the raw bytes the client sent

From there you decode the data, pick the handler and return \`Ok(())\` or an error.`,
        ),
        {
          id: "entrypoint-code",
          type: "code",
          lang: "rust",
          runnable: false,
          caption: "The entrypoint and dispatch",
          source: `use borsh::BorshDeserialize;
use solana_program::{
    account_info::AccountInfo, entrypoint, entrypoint::ProgramResult,
    program_error::ProgramError, pubkey::Pubkey,
};

entrypoint!(process_instruction);

pub fn process_instruction(
    program_id: &Pubkey,
    accounts: &[AccountInfo],
    instruction_data: &[u8],
) -> ProgramResult {
    let ix = VaultInstruction::try_from_slice(instruction_data)
        .map_err(|_| ProgramError::InvalidInstructionData)?;

    match ix {
        VaultInstruction::Deposit { amount } => deposit(program_id, accounts, amount),
        VaultInstruction::Withdraw { amount } => withdraw(program_id, accounts, amount),
    }
}`,
        },
        question(
          "q-entrypoint",
          "entrypoint",
          "Which three things does process_instruction receive?",
          {
            right: "The program id, the accounts and the instruction data",
            wallet: "The user's wallet, a balance and a signature",
            state: "The program's stored state, the caller and a timestamp",
          },
          "right",
          "Everything else, including state, arrives as accounts.",
        ),
        question(
          "q-decode",
          "decode",
          "A client sends instruction data with an unknown variant tag. What should the program do?",
          {
            default: "Run the first handler as a default",
            error: "Return InvalidInstructionData",
            ignore: "Return Ok(()) and do nothing",
          },
          "error",
          "Reject what you don't understand. Silent success hides client bugs and attacks.",
        ),
      ],
    },
    {
      id: "accountinfo",
      title: "AccountInfo: what you get for each account",
      simpler: "For every item a customer brings, the shop gets a tag: whose item it is, whether the customer signed for it, and whether the shop may change it.",
      blocks: [
        text(
          "accountinfo-1",
          `Each account arrives as an \`AccountInfo\`:

| Field | Meaning |
|---|---|
| \`key\` | the account's address |
| \`owner\` | the program that owns it |
| \`is_signer\` | did this key sign the transaction? |
| \`is_writable\` | may this transaction change it? |
| \`lamports\`, \`data\` | balance and bytes, behind \`RefCell\` |
| \`executable\` | is it a program? |

Accounts come **by position**. Take them with \`next_account_info\`, in the order your instruction documents. If the client passes them in another order, nothing stops it except your checks.

The runtime rejects changes to an account not marked writable, and rejects data changes by a program that is not the owner. It checks nothing else about which account is which.`,
        ),
        question(
          "q-accountinfo",
          "accountinfo",
          "Which AccountInfo field tells you whether the key approved this transaction?",
          { signer: "is_signer", writable: "is_writable", owner: "owner", exec: "executable" },
          "signer",
          "is_signer is set by the runtime from the transaction's signatures.",
        ),
        question(
          "q-writable",
          "accountinfo",
          "The client forgot to mark the vault as writable, and your program changes its data. What happens?",
          {
            saved: "The change is saved anyway, because your program owns the vault",
            rejected: "The runtime rejects the instruction, because the account was not writable",
            ignored: "The change is silently dropped and the instruction succeeds",
          },
          "rejected",
          "Ownership and the writable flag are both needed to change an account.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "checks",
      title: "The checks you must write",
      simpler: "The shop door checks that receipts are real. But whether this customer is allowed to take this item, only the shop's own rules can decide.",
      blocks: [
        text(
          "checks-1",
          `For every account, ask three questions:

1. **Owner**: is it owned by the program you expect? Your state accounts must be owned by \`program_id\`, or anyone could hand you a look-alike account they created.
2. **Signer**: if the action needs someone's approval, is that account \`is_signer\`? Comparing keys is not enough: anyone can pass any key.
3. **Identity**: is it the specific account you expect, for example the authority stored in the vault, or the PDA you derive?

Write each check as an early \`return Err(...)\` before you touch any data.`,
        ),
        compare(
          "checks-compare",
          `fn withdraw(program_id: &Pubkey, accounts: &[AccountInfo], amount: u64) -> ProgramResult {
    let iter = &mut accounts.iter();
    let vault = next_account_info(iter)?;
    let authority = next_account_info(iter)?;
    let state = Vault::deserialize(&mut &vault.data.borrow()[..])?;
    if state.authority != *authority.key {
        return Err(ProgramError::InvalidAccountData);
    }
    // moves lamports...
}`,
          `fn withdraw(program_id: &Pubkey, accounts: &[AccountInfo], amount: u64) -> ProgramResult {
    let iter = &mut accounts.iter();
    let vault = next_account_info(iter)?;
    let authority = next_account_info(iter)?;
    if vault.owner != program_id {
        return Err(ProgramError::IncorrectProgramId);
    }
    if !authority.is_signer {
        return Err(ProgramError::MissingRequiredSignature);
    }
    let state = Vault::deserialize(&mut &vault.data.borrow()[..])?;
    if state.authority != *authority.key {
        return Err(ProgramError::InvalidAccountData);
    }
    // moves lamports...
}`,
          "The left version trusts a key comparison. Anyone can pass the stored authority's public key without signing, and anyone can pass a fake vault. The right version checks owner, signer and identity.",
        ),
        {
          id: "checks-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A model of withdraw with and without the signer check",
          source: `const PROGRAM = "VaultProg";
const vault = { key: "vault1", owner: PROGRAM, data: { authority: "alice", balance: 50 } };
// Mallory passes Alice's public key but cannot sign for it
const passedAuthority = { key: "alice", isSigner: false };

function withdraw(vault, authority, checkSigner) {
  if (vault.owner !== PROGRAM) return "error: IncorrectProgramId";
  if (checkSigner && !authority.isSigner) return "error: MissingRequiredSignature";
  if (vault.data.authority !== authority.key) return "error: wrong authority";
  return "paid out " + vault.data.balance;
}

console.log("without signer check: " + withdraw(vault, passedAuthority, false));
console.log("with signer check: " + withdraw(vault, passedAuthority, true));`,
          output: ["without signer check: paid out 50", "with signer check: error: MissingRequiredSignature"],
        },
        question(
          "q-signer",
          "signer",
          "The program checks that the passed authority key equals the vault's stored authority, but not is_signer. Is that safe?",
          {
            safe: ["Yes, only Alice knows her key", "key-equals-signed"],
            unsafe: "No, public keys are public; anyone can pass Alice's key without signing",
            depends: "Only on mainnet",
          },
          "unsafe",
          "A key is an address, not a proof. is_signer is the proof.",
          { difficulty: 2 },
        ),
        realCase(
          "checks-case",
          "The vault anyone could empty",
          "A native vault program stored an authority key and compared it to the account passed as authority in withdraw.",
          "An attacker withdrew from many vaults by passing each vault's stored authority public key, without any of their signatures.",
          "The program compared keys but never checked authority.is_signer. Public keys are visible on-chain to everyone.",
          "Withdraw now checks owner, then is_signer, then the stored key, and each check has a negative test.",
        ),
      ],
    },
    {
      id: "owner",
      title: "The owner check stops look-alike accounts",
      simpler: "Anyone can print a fake receipt that looks exactly like yours. Only receipts from your own printer count, so check which printer made it.",
      blocks: [
        text(
          "owner-1",
          `Account data is just bytes, and anyone can create an account holding **exactly** the bytes your struct expects, under their own program. If your code only parses the data, it cannot tell the difference.

The fix is one line: \`if account.owner != program_id { return Err(...) }\`. Only your program can write accounts it owns, so the owner proves the data came from your code. For accounts that must be one specific address, such as a config, also compare the key, or make it a PDA you derive.`,
        ),
        {
          id: "checks-run-owner",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A model of the owner check rejecting a look-alike account",
          source: `function loadVault(acc) {
  if (acc.owner !== "VaultProg") return "rejected " + acc.key + ": owned by " + acc.owner;
  return "loaded " + acc.key;
}

// Same bytes as a real vault, but created by Mallory's program
const fake = { key: "fakeVault", owner: "MalloryProg", data: { authority: "mallory", balance: 1000000 } };

console.log(loadVault(fake));
console.log(loadVault({ key: "vault1", owner: "VaultProg" }));`,
          output: ["rejected fakeVault: owned by MalloryProg", "loaded vault1"],
        },
        question(
          "q-owner",
          "owner-check",
          "An attacker passes an account whose bytes parse perfectly as your Vault struct. What stops your program from trusting it?",
          {
            parse: ["Nothing, it parsed, so it's valid", "data-is-trusted"],
            owner: "Checking vault.owner == program_id",
            runtime: ["The runtime, which only passes accounts you own", "runtime-checks-all"],
          },
          "owner",
          "Only your program can write accounts it owns, so the owner check proves the data is yours.",
        ),
        realCase(
          "owner-case",
          "The fake config account",
          "A program read a fee rate from a config account that clients passed in.",
          "An attacker passed their own account with a fee rate of zero and traded without fees.",
          "The program parsed the config but never checked that it was owned by the program, nor that it was the one expected config address.",
          "The config is now a PDA the program derives itself, and the program checks both its address and its owner.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Native programs when you need full control of compute and binary size",
      "An owner, signer and identity check for every account before using it",
      "Documented account order for every instruction",
    ],
    avoid: [
      "Trusting account data because it parses",
      "Comparing keys without checking is_signer",
      "Accepting unknown instruction tags as a default action",
    ],
  },

  explain: {
    prompt: "Walk through how a native Solana program handles a call, and which account checks it must do itself.",
    modelAnswer:
      "The runtime calls one entrypoint, process_instruction, with the program id, the accounts listed in the instruction in order, and the raw instruction data. The program decodes the data into an instruction enum, rejecting unknown data, and dispatches to a handler that takes accounts by position. Each AccountInfo has the key, owner, lamports, data and the is_signer and is_writable flags. The runtime only enforces signatures, write flags and that only the owner changes data, so the program must check the rest: that state accounts are owned by this program so they are not look-alikes, that the authority actually signed rather than just having its key passed, and that each account is the specific one expected, such as the stored authority or a derived PDA.",
  },

  reviewQuestions: [
    reviewQuestion("r-order", "accountinfo", "How does a native handler know which account is the vault?", { position: "By its position in the accounts list", name: "By its name", type: "The runtime labels it" }, "position", "Accounts arrive in order; document and check it."),
    reviewQuestion("r-signer", "signer", "Which check proves approval?", { signer: "authority.is_signer", key: ["authority.key == stored key", "key-equals-signed"], writable: "authority.is_writable" }, "signer", "Only a signature proves approval."),
    reviewQuestion("r-owner", "owner-check", "Why check vault.owner == program_id?", { speed: "Speed", fake: "To reject look-alike accounts created by other programs", rent: "To pay rent" }, "fake", "Only your program can write accounts it owns.", { difficulty: 2 }),
    reviewQuestion("r-unknown", "decode", "What should unknown instruction data return?", { ok: "Ok(())", err: "InvalidInstructionData", panic: "A panic" }, "err", "A clear error tells the client what went wrong."),
    reviewQuestion("r-entry", "entrypoint", "Where does a native program keep its state between calls?", { globals: "Global variables", accounts: "In accounts passed to the entrypoint", entry: "In the entrypoint macro" }, "accounts", "Programs are stateless; state comes in as accounts."),
  ],

  summary: [
    "One entrypoint gets the program id, the accounts and the instruction data",
    "Decode the data into an enum and reject anything unknown",
    "Accounts arrive by position; AccountInfo carries owner, signer and writable flags",
    "Check owner, signer and identity yourself before using an account",
    "The runtime does not know which account is which",
  ],

  sources: [
    { label: "Solana docs: Rust programs", url: "https://solana.com/docs/programs/rust" },
    { label: "Solana docs: Program structure", url: "https://solana.com/docs/programs/rust/program-structure" },
    { label: "solana-program crate: AccountInfo", url: "https://docs.rs/solana-program/latest/solana_program/account_info/struct.AccountInfo.html" },
  ],
};
