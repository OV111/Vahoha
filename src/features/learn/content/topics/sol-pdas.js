// Same shape as react-code-splitting.js (learn_topics). Rust can't run in the lesson
// console, so Rust is shown as plain code and the runnable examples model the idea in JS.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "sol-pdas",
  title: "Program Derived Addresses (PDAs)",
  mystery: "A vault holds users' SOL, but no person has its private key, and no private key exists at all. So how does the program sign to pay users out?",
  minutes: 40,
  lang: "rust",
  requires: ["sol-native-program"],

  shortAnswer:
    "A PDA is an address derived from seeds and a program id, chosen so that it has no private key. Anyone can recompute it from the same seeds, which makes it a predictable home for state such as one vault per user. find_program_address tries bump values from 255 down until the address falls off the curve; store that canonical bump. Only the deriving program can sign for its PDA, by calling invoke_signed with the seeds and bump.",

  ideas: [
    { id: "pda", text: "A PDA is derived from seeds plus a program id and has no private key" },
    { id: "deterministic", text: "Anyone can recompute a PDA from its seeds, so seeds like ['vault', user] give one predictable account per user" },
    { id: "bump", text: "find_program_address tries bumps from 255 down; the first off-curve one is the canonical bump to store and reuse" },
    { id: "verify", text: "Verify a passed PDA by re-deriving it with your program id and the stored bump" },
    { id: "signing", text: "invoke_signed lets the deriving program sign for its PDA by supplying the seeds and bump" },
  ],

  misconceptions: [
    {
      id: "pda-has-key",
      belief: "A PDA has a private key that the program keeps secret",
      correction: "There is no private key at all; the address is chosen to be off the ed25519 curve. The runtime lets the deriving program sign by checking the seeds instead.",
    },
    {
      id: "any-bump",
      belief: "Any bump that produces a valid PDA is fine to accept",
      correction: "Several bumps can give valid PDAs for the same seeds. Accepting any of them lets one user own several 'unique' accounts. Use the canonical bump and store it.",
    },
    {
      id: "anyone-can-sign",
      belief: "Anyone who knows the seeds can sign for a PDA",
      correction: "Knowing the seeds lets anyone compute the address, but only the program whose id was used in the derivation can sign for it.",
    },
  ],

  sections: [
    {
      id: "what",
      title: "An address with no private key",
      simpler: "A PDA is like a safe whose combination is a recipe: anyone can find the safe from the recipe, but only one robot, the program, is allowed to open it.",
      blocks: [
        text(
          "what-1",
          `Normal addresses are public keys on the **ed25519 curve**, and each has a private key. A **Program Derived Address** is the hash of some **seeds**, a **bump** and a **program id**, chosen so that it lands **off** the curve. No private key can exist for it.

That gives you two useful properties:

- **Predictable**: anyone can recompute the address from the seeds, so clients don't need to store it
- **Program-controlled**: only the program used in the derivation can sign for it

Typical seeds: \`["vault", user_pubkey]\` for one vault per user, or \`["config"]\` for a single global config.`,
        ),
        {
          id: "what-code",
          type: "code",
          lang: "rust",
          runnable: false,
          caption: "Deriving a PDA",
          source: `let (vault_pda, bump) = Pubkey::find_program_address(
    &[b"vault", user.key.as_ref()],
    program_id,
);
// The same seeds and program id always give the same address`,
        },
        question(
          "q-pda",
          "pda",
          "Who holds the private key of a PDA?",
          {
            program: ["The program, which keeps it secret", "pda-has-key"],
            none: "Nobody: a PDA has no private key",
            deployer: "The deployer's wallet",
          },
          "none",
          "PDAs are off the curve, so no key exists. The program signs through invoke_signed.",
        ),
        question(
          "q-pda-why",
          "pda",
          "Why can't a program just store a normal keypair in an account and sign with it?",
          {
            size: "Keypairs are too big for accounts",
            public: "All account data is public, so the secret key would be visible to everyone",
            slow: "Signing with a keypair is too slow on-chain",
          },
          "public",
          "Programs can't keep secrets. PDAs give them signing power without any secret.",
        ),
        question(
          "q-deterministic",
          "deterministic",
          "A frontend needs Alice's vault address. What is the simplest way to get it?",
          {
            db: "Look it up in an off-chain database",
            derive: "Derive it from the seeds ['vault', Alice's key] and the program id",
            scan: "Scan every account on-chain",
          },
          "derive",
          "Deterministic addresses mean clients can compute where state lives.",
        ),
      ],
    },
    {
      id: "bump",
      title: "The bump and why it must be canonical",
      simpler: "The recipe needs one extra number to land off the curve. You try 255, then 254, and so on. The first one that works is the official number; write it down.",
      blocks: [
        text(
          "bump-1",
          `About half of all hashes land on the curve, so a single hash of the seeds might not work. \`find_program_address\` adds a one-byte **bump** and tries **255, 254, 253...** until the result is off the curve. The first one found is the **canonical bump**.

Searching costs compute, so:

- find the bump once, when the account is created
- **store it** in the account's data
- later, re-derive with \`create_program_address\` and the stored bump, which costs much less

Several lower bumps can also produce valid PDAs. If your program accepted any bump a client sends, one user could create several "unique" accounts. Always use the canonical one.`,
        ),
        {
          id: "bump-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A model of the bump search (on-curve bumps are made up)",
          source: `// Pretend these bumps land on the curve, so a private key could exist
const onCurveBumps = new Set([255, 254]);

function findProgramAddress(seeds, programId) {
  for (let bump = 255; bump >= 0; bump--) {
    if (onCurveBumps.has(bump)) {
      console.log("bump " + bump + ": on the curve, skip");
      continue;
    }
    return { address: [programId, ...seeds, bump].join(":"), bump };
  }
}

const pda = findProgramAddress(["vault", "alice"], "VaultProg");
console.log("found " + pda.address + " with bump " + pda.bump);
console.log("same seeds again: " + findProgramAddress(["vault", "alice"], "VaultProg").bump);`,
          output: [
            "bump 255: on the curve, skip",
            "bump 254: on the curve, skip",
            "found VaultProg:vault:alice:253 with bump 253",
            "bump 255: on the curve, skip",
            "bump 254: on the curve, skip",
            "same seeds again: 253",
          ],
        },
        question(
          "q-bump",
          "bump",
          "Your instruction accepts a bump from the client and derives the user's 'only' profile PDA with it. What can go wrong?",
          {
            nothing: ["Nothing, any valid bump gives a valid PDA", "any-bump"],
            many: "A user can create several profiles with different valid bumps",
            fail: "Every transaction fails",
          },
          "many",
          "Only the canonical bump gives one address per seed set. Derive or store it; don't trust the client's.",
          { difficulty: 2 },
        ),
        realCase(
          "bump-case",
          "Two airdrop claims per wallet",
          "An airdrop program marked each claim with a PDA from ['claim', wallet], using a bump passed in the instruction.",
          "Some wallets claimed the airdrop several times.",
          "The program accepted any bump that produced a valid PDA. Each different valid bump made a new 'claim' account, so the 'already claimed' check never saw the earlier one.",
          "The program now derives the canonical bump with find_program_address on first claim, and later checks use the stored bump.",
        ),
      ],
    },
    {
      id: "verify",
      title: "Verifying a PDA passed by the client",
      simpler: "When someone hands you a safe and says it's Alice's, you follow the recipe yourself and check you end up at the same safe.",
      blocks: [
        text(
          "verify-1",
          `Clients pass the PDA as an account. Your program must check it is **the** PDA you expect, not any account the client picked:

1. re-derive the address from the expected seeds, the stored bump and **your** program id
2. compare it with the passed account's key
3. also check the owner, as with any state account

Because the program id is part of the derivation, an attacker's program cannot produce your PDAs.`,
        ),
        compare(
          "verify-compare",
          `// trusts whatever vault account was passed
let vault = next_account_info(iter)?;`,
          `let vault = next_account_info(iter)?;
let expected = Pubkey::create_program_address(
    &[b"vault", user.key.as_ref(), &[state.bump]],
    program_id,
)?;
if *vault.key != expected {
    return Err(ProgramError::InvalidSeeds);
}`,
          "Re-derive with the stored bump and compare. The program id in the derivation ties the PDA to your program.",
        ),
        {
          id: "verify-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Checking passed accounts against the expected PDA",
          source: `const derive = (seeds, bump, program) => [program, ...seeds, bump].join(":");
const stored = { bump: 253 };
const expected = derive(["vault", "alice"], stored.bump, "VaultProg");

for (const key of ["VaultProg:vault:alice:253", "VaultProg:vault:alice:200", "MalloryProg:vault:alice:253"]) {
  console.log(key + " -> " + (key === expected ? "accepted" : "rejected"));
}`,
          output: [
            "VaultProg:vault:alice:253 -> accepted",
            "VaultProg:vault:alice:200 -> rejected",
            "MalloryProg:vault:alice:253 -> rejected",
          ],
        },
        question(
          "q-verify",
          "verify",
          "How do you confirm that the passed account is Alice's vault PDA?",
          {
            owner: "Check that it has data",
            derive: "Re-derive from ['vault', Alice's key] with the stored bump and your program id, then compare keys",
            signer: "Check that it signed",
          },
          "derive",
          "Re-derivation plus an owner check proves it is the expected account.",
        ),
      ],
    },
    {
      id: "signing",
      title: "invoke_signed: the program signs for its PDA",
      simpler: "The robot can't use a key, because there isn't one. Instead it shows the recipe to the guard, and the guard checks the robot is the one the recipe names.",
      blocks: [
        text(
          "signing-1",
          `When your program calls another program (a **CPI**) and a PDA must sign, use \`invoke_signed\` and pass the **seeds plus bump**. The runtime re-derives the address with **your program's id**. If it matches, that PDA counts as a signer for this call.

This is how vaults pay out: the vault is a PDA, and only the program that derived it can move its funds, following whatever rules its code enforces.`,
        ),
        {
          id: "signing-code",
          type: "code",
          lang: "rust",
          runnable: false,
          caption: "Paying out from a PDA that holds SOL (a System-owned PDA with no data)",
          source: `let seeds: &[&[u8]] = &[b"vault", user.key.as_ref(), &[bump]];

invoke_signed(
    &system_instruction::transfer(vault.key, user.key, amount),
    &[vault.clone(), user.clone(), system_program.clone()],
    &[seeds], // the runtime re-derives the PDA from these with our program id
)?;`,
        },
        question(
          "q-signing",
          "signing",
          "An attacker knows the vault's seeds and bump. Can their program call invoke_signed to sign for your vault?",
          {
            yes: ["Yes, the seeds are all you need", "anyone-can-sign"],
            no: "No, the runtime derives with the calling program's id, which gives a different address",
            sometimes: "Only if the vault is empty",
          },
          "no",
          "Signing is tied to the program id. Seeds being public is fine.",
          { difficulty: 2 },
        ),
        realCase(
          "signing-case",
          "One vault for everyone",
          "A tipping app derived its vault PDA from the seed ['vault'] alone, intending one vault per creator.",
          "All creators' tips landed in the same account, and payouts sent one creator's tips to another.",
          "Without the creator's key in the seeds, every derivation produced the same single address.",
          "The seeds became ['vault', creator_pubkey], old funds were migrated by an admin instruction, and tests now derive vaults for two creators and check they differ.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Program-owned state with a predictable address, such as one account per user",
      "Vaults and escrows that only the program can move funds from",
      "Global singletons like a config account with seeds ['config']",
    ],
    avoid: [
      "Accepting a bump from the client without checking it is canonical",
      "Seeds that leave out the user or item the account belongs to",
      "Calling find_program_address on every instruction when you stored the bump",
    ],
  },

  explain: {
    prompt: "Explain what a PDA is, what the bump is for, how a program verifies one, and how it signs for it.",
    modelAnswer:
      "A PDA is an address derived from seeds, a bump and a program id, chosen to be off the ed25519 curve so no private key exists. Anyone can recompute it from the seeds, which makes it a predictable place for state, like one vault per user from seeds such as 'vault' and the user's key. find_program_address tries bumps from 255 down and returns the first one that lands off the curve; that canonical bump should be stored, because other bumps can also produce valid PDAs and accepting them would allow duplicate accounts. To verify a passed PDA, the program re-derives it with its own program id and the stored bump and compares keys, plus an owner check. To sign, the program calls invoke_signed with the seeds and bump; the runtime re-derives with the caller's program id, so only the deriving program can sign.",
  },

  reviewQuestions: [
    reviewQuestion("r-key", "pda", "Why can't anyone sign for a PDA with a private key?", { secret: "The key is encrypted", none: "It is off the curve, so no private key exists", lost: "The deployer lost it" }, "none", "PDAs are chosen to have no key."),
    reviewQuestion("r-bump-start", "bump", "Where does find_program_address start its bump search?", { zero: "0", b255: "255", random: "A random value" }, "b255", "It counts down from 255."),
    reviewQuestion("r-store", "bump", "Why store the bump in the account?", { cheaper: "Re-deriving with a known bump is cheaper and always canonical", required: "The runtime requires it", rent: "To lower rent" }, "cheaper", "No search needed, and no chance of a non-canonical bump.", { difficulty: 2 }),
    reviewQuestion("r-sign", "signing", "Which call lets a program sign for its PDA?", { invoke: "invoke", signed: "invoke_signed", sign: "sign_pda" }, "signed", "invoke_signed takes the seeds and bump."),
    reviewQuestion("r-seeds", "deterministic", "For one vault per user, which seeds fit?", { vault: "['vault']", user: "['vault', user_pubkey]", time: "['vault', timestamp]" }, "user", "Include what makes each account unique."),
  ],

  summary: [
    "A PDA is derived from seeds plus a program id and has no private key",
    "Anyone can recompute a PDA, so it is a predictable home for state",
    "Use and store the canonical bump; never trust a client's bump",
    "Verify a passed PDA by re-deriving it with your program id",
    "invoke_signed lets only the deriving program sign for its PDA",
  ],

  sources: [
    { label: "Solana docs: Program Derived Addresses", url: "https://solana.com/docs/core/pda" },
    { label: "Solana docs: Cross Program Invocation", url: "https://solana.com/docs/core/cpi" },
    { label: "solana-program: Pubkey::find_program_address", url: "https://docs.rs/solana-program/latest/solana_program/pubkey/struct.Pubkey.html#method.find_program_address" },
  ],
};
