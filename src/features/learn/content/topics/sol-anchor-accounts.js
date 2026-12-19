// Same shape as react-code-splitting.js (learn_topics). Rust can't run in the lesson
// console, so Rust is shown as plain code and the runnable examples model the idea in JS.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "sol-anchor-accounts",
  title: "Creating accounts in Anchor: init, space, seeds and bump",
  mystery: "Users found that calling 'claim daily reward' twice gave them a fresh account with zero points and a new reward every time. The account already existed. Why was it reset?",
  minutes: 40,
  lang: "rust",
  requires: ["sol-anchor-basics", "sol-pdas"],

  shortAnswer:
    "The init constraint creates an account for you: it calls the System Program, pays rent from the payer, allocates space and writes the discriminator. Space is 8 plus the struct's size, and #[derive(InitSpace)] with #[max_len] computes it. Adding seeds and bump makes the account a PDA that Anchor derives and verifies, and ctx.bumps gives you the canonical bump to store. init_if_needed also runs on accounts that already exist, so the handler must not reset them.",

  ideas: [
    { id: "init", text: "init creates the account through the System Program, paid by a mut Signer payer, and fails if it already exists" },
    { id: "space", text: "space must be 8 for the discriminator plus the struct size; InitSpace with max_len computes it" },
    { id: "seeds", text: "seeds and bump make Anchor derive the PDA and check the passed account matches it" },
    { id: "stored-bump", text: "Store ctx.bumps.<name> at init, and later use bump = account.bump instead of searching again" },
    { id: "init-if-needed", text: "init_if_needed runs the handler on existing accounts too, so it can reinitialise state by mistake" },
  ],

  misconceptions: [
    {
      id: "init-if-needed-safe",
      belief: "init_if_needed is just a more convenient init",
      correction: "It skips creation when the account exists but still runs your handler, so code that sets initial values resets real data. It is behind a feature flag for that reason.",
    },
    {
      id: "string-grows",
      belief: "A String field can hold any length because Strings grow",
      correction: "The account's space is fixed at init. A longer String fails to serialize. Set #[max_len] and check input length.",
    },
    {
      id: "bump-free",
      belief: "Writing bump with no value on every instruction costs nothing",
      correction: "A bare bump makes Anchor search for the canonical bump each time, which costs compute. Store it once and pass bump = account.bump.",
    },
  ],

  sections: [
    {
      id: "init",
      title: "init: Anchor creates the account",
      simpler: "Instead of renting a locker yourself, you tell the assistant: make a locker this size, the customer pays, label it 'Profile'.",
      blocks: [
        text(
          "init-1",
          `With \`#[account(init, payer = user, space = ...)]\`, Anchor creates the account before your handler runs. It:

1. calls the System Program to create the account, with the rent-exempt deposit paid by \`payer\`
2. allocates \`space\` bytes and assigns the account to your program
3. writes the 8-byte discriminator

So the struct needs three things: the new account, a \`payer\` that is \`#[account(mut)]\` and a \`Signer\`, and \`system_program: Program<'info, System>\`. If the account **already exists**, \`init\` fails. That is a feature: it stops anyone from initialising the same account twice.`,
        ),
        {
          id: "init-code",
          type: "code",
          lang: "rust",
          runnable: false,
          caption: "Creating a profile PDA with init",
          source: `#[derive(Accounts)]
pub struct CreateProfile<'info> {
    #[account(
        init,
        payer = user,
        space = 8 + Profile::INIT_SPACE,
        seeds = [b"profile", user.key().as_ref()],
        bump
    )]
    pub profile: Account<'info, Profile>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[account]
#[derive(InitSpace)]
pub struct Profile {
    pub authority: Pubkey,
    #[max_len(32)]
    pub name: String,
    pub bump: u8,
}

pub fn create_profile(ctx: Context<CreateProfile>, name: String) -> Result<()> {
    require!(name.len() <= 32, ProfileError::NameTooLong);
    let profile = &mut ctx.accounts.profile;
    profile.authority = ctx.accounts.user.key();
    profile.name = name;
    profile.bump = ctx.bumps.profile;
    Ok(())
}`,
        },
        question(
          "q-init",
          "init",
          "Which accounts must a struct with init include besides the new account?",
          {
            payer: "A mut Signer payer and the System Program",
            only: "Nothing else",
            token: "The Token Program",
          },
          "payer",
          "Someone pays rent, and the System Program creates the account.",
        ),
        question(
          "q-init-twice",
          "init",
          "An attacker calls create_profile again for a profile that already exists, hoping to overwrite it. What happens?",
          {
            overwrite: "The profile is overwritten with fresh values",
            fail: "init fails because the account is already in use",
            merge: "The new values are merged in",
          },
          "fail",
          "init refuses existing accounts, which is exactly what protects them.",
        ),
      ],
    },
    {
      id: "space",
      title: "Getting space right",
      simpler: "Measure the box before you buy it: the label inside takes 8 bytes, and every list needs room for its longest allowed length.",
      blocks: [
        text(
          "space-1",
          `Space is fixed at creation. Get it wrong and either you waste rent or writes fail.

\`#[derive(InitSpace)]\` adds \`INIT_SPACE\`, the struct's maximum size. Variable fields need \`#[max_len(...)]\`:

- \`String\` with \`#[max_len(32)]\`: 4 + 32 bytes
- \`Vec<u64>\` with \`#[max_len(10)]\`: 4 + 10 × 8 bytes

Then \`space = 8 + Profile::INIT_SPACE\`. And still check input in the handler: \`max_len\` only sizes the account, it does not stop a user from sending a 100-character name.`,
        ),
        {
          id: "space-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "What InitSpace adds up",
          source: `const fields = [
  ["authority", "Pubkey", 32],
  ["name", "String max 32", 4 + 32],
  ["scores", "Vec<u64> max 10", 4 + 10 * 8],
  ["bump", "u8", 1],
];

fields.forEach(([name, type, bytes]) => console.log(name + " (" + type + "): " + bytes));
const body = fields.reduce((sum, f) => sum + f[2], 0);
console.log("INIT_SPACE = " + body + ", space = 8 + " + body + " = " + (8 + body));`,
          output: [
            "authority (Pubkey): 32",
            "name (String max 32): 36",
            "scores (Vec<u64> max 10): 84",
            "bump (u8): 1",
            "INIT_SPACE = 153, space = 8 + 153 = 161",
          ],
        },
        question(
          "q-space",
          "space",
          "A profile has #[max_len(32)] on name. A user sends a 50-character name and the handler doesn't check it. What happens?",
          {
            grows: ["The account grows to fit", "string-grows"],
            fails: "Saving the account fails, because the data no longer fits in its space",
            cut: "The name is cut to 32 characters",
          },
          "fails",
          "Space is fixed. Reject long input with a clear error before writing.",
          { difficulty: 2 },
        ),
        realCase(
          "space-case",
          "The bio field that broke updates",
          "A social program sized profile accounts with #[max_len(64)] on bio but never checked bio length in update_profile.",
          "Users with long bios got an opaque serialization error, and support could not explain it.",
          "Anchor saved the account after the handler, and a bio longer than 64 bytes did not fit in the allocated space.",
          "update_profile now returns a named BioTooLong error with require!, and the frontend counts bytes, not characters, since emoji take several bytes.",
        ),
      ],
    },
    {
      id: "seeds",
      title: "seeds and bump: PDAs without the boilerplate",
      simpler: "You give the assistant the recipe. It finds the safe, checks the one you brought is the same safe, and remembers the extra number for next time.",
      blocks: [
        text(
          "seeds-1",
          `Adding \`seeds = [...]\` and \`bump\` to an account makes Anchor:

- derive the PDA from the seeds and your program id
- check that the passed account **is** that PDA
- give you the canonical bump in \`ctx.bumps.<field_name>\`

At **init**, write a bare \`bump\` and store \`ctx.bumps.profile\` in the account. In **later instructions**, write \`bump = profile.bump\`. A bare \`bump\` makes Anchor search for the canonical bump again every time, which costs extra compute.`,
        ),
        compare(
          "seeds-compare",
          `#[derive(Accounts)]
pub struct UpdateProfile<'info> {
    #[account(mut, seeds = [b"profile", authority.key().as_ref()], bump)]
    pub profile: Account<'info, Profile>,
    pub authority: Signer<'info>,
}`,
          `#[derive(Accounts)]
pub struct UpdateProfile<'info> {
    #[account(
        mut,
        seeds = [b"profile", authority.key().as_ref()],
        bump = profile.bump,
        has_one = authority
    )]
    pub profile: Account<'info, Profile>,
    pub authority: Signer<'info>,
}`,
          "Both verify the PDA. The right one skips the bump search and also ties the profile to its authority.",
        ),
        question(
          "q-seeds",
          "seeds",
          "What does the seeds constraint check on an existing account?",
          {
            exists: "That the account exists",
            matches: "That the passed account's address equals the PDA derived from those seeds and your program id",
            signer: "That the PDA signed",
          },
          "matches",
          "seeds plus bump proves the account is the expected PDA.",
        ),
        question(
          "q-stored-bump",
          "stored-bump",
          "In an update instruction, why write bump = profile.bump instead of a bare bump?",
          {
            same: ["No difference at all", "bump-free"],
            cheaper: "It reuses the stored canonical bump instead of searching, which saves compute",
            required: "Bare bump is not allowed after init",
          },
          "cheaper",
          "Searching for the bump costs compute on every call.",
        ),
      ],
    },
    {
      id: "init-if-needed",
      title: "init_if_needed and reinitialisation",
      simpler: "'Make a locker if there isn't one' sounds handy, until the assistant also empties the existing locker every time because your instructions said 'start with an empty locker'.",
      blocks: [
        text(
          "iin-1",
          `\`init_if_needed\` creates the account if it is missing and **does nothing** if it exists. Either way, **your handler runs**. Any line like \`profile.points = 0\` then wipes real data on every call.

Anchor hides it behind a Cargo feature, \`init-if-needed\`, so you opt in on purpose. Prefer a separate \`create\` instruction with plain \`init\`. If you do use \`init_if_needed\`, guard initial values with a check, for example only set them when the account is new.`,
        ),
        {
          id: "iin-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "init versus init_if_needed",
          source: `const chain = new Map();

function init(key, data) {
  if (chain.has(key)) return "error: account " + key + " already in use";
  chain.set(key, { ...data });
  return "created " + key;
}
function initIfNeeded(key, data) {
  if (!chain.has(key)) chain.set(key, { ...data });
  return chain.get(key);
}

console.log(init("profile:alice", { points: 0 }));
chain.get("profile:alice").points = 500;
console.log(init("profile:alice", { points: 0 }));

// A daily-claim handler written as if the account were always new
function claim(key) {
  const profile = initIfNeeded(key, { points: 0 });
  profile.points = 0;
  profile.points += 10;
  return key + " points: " + profile.points;
}
console.log(claim("profile:alice"));`,
          output: ["created profile:alice", "error: account profile:alice already in use", "profile:alice points: 10"],
        },
        question(
          "q-iin",
          "init-if-needed",
          "A handler with init_if_needed sets profile.points = 0 before adding the reward. What happens for an existing profile?",
          {
            safe: ["Nothing, init_if_needed skips existing accounts entirely", "init-if-needed-safe"],
            reset: "The handler still runs and resets the points",
            error: "The transaction fails",
          },
          "reset",
          "Only creation is skipped. The handler always runs.",
          { difficulty: 2 },
        ),
        realCase(
          "iin-case",
          "The daily reward that reset everything",
          "A game used init_if_needed on a player account in its claim_daily instruction so new players needed only one transaction.",
          "Players noticed claim_daily reset their streak and level, and some reset them on purpose to replay early rewards.",
          "The handler set every field to its starting value, then added the reward. With init_if_needed, that code also ran on existing players.",
          "Account creation moved to a separate create_player instruction with init, and claim_daily now only updates the account.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "init with seeds and bump for program-owned state",
      "#[derive(InitSpace)] plus #[max_len] for sizing",
      "bump = account.bump in every instruction after creation",
    ],
    avoid: [
      "init_if_needed when a separate create instruction would do",
      "Hand-counted space without the 8-byte discriminator",
      "Trusting max_len to validate user input",
    ],
  },

  explain: {
    prompt: "Explain what init does in Anchor, how to size an account, how seeds and bump work, and why init_if_needed is risky.",
    modelAnswer:
      "init makes Anchor create the account before the handler: it calls the System Program with a mut Signer payer who pays the rent-exempt deposit, allocates the given space, assigns the account to my program and writes the discriminator, and it fails if the account already exists. Space is 8 for the discriminator plus the struct size, which InitSpace computes using max_len for Strings and Vecs; I still validate input length because space is fixed. seeds and bump make Anchor derive the PDA, check the passed account matches, and expose the canonical bump in ctx.bumps, which I store so later instructions can use bump = account.bump without searching. init_if_needed skips creation for existing accounts but still runs the handler, so code that sets starting values can reset real data.",
  },

  reviewQuestions: [
    reviewQuestion("r-exists", "init", "What does init do if the account already exists?", { skip: "Skips it", fail: "Fails the instruction", reset: "Resets it" }, "fail", "That prevents double initialisation."),
    reviewQuestion("r-space", "space", "space for a struct with INIT_SPACE = 40?", { s40: "40", s48: "8 + 40 = 48", s80: "80" }, "s48", "Add the 8-byte discriminator."),
    reviewQuestion("r-bumps", "stored-bump", "Where do you read the canonical bump at init?", { ctx: "ctx.bumps.<account name>", data: "The instruction data", seed: "The last seed" }, "ctx", "Anchor fills ctx.bumps during validation."),
    reviewQuestion("r-iin", "init-if-needed", "Why is init_if_needed behind a feature flag?", { slow: "It is slow", reinit: "It can reinitialise existing accounts by mistake", new: "It is experimental syntax" }, "reinit", "The handler runs on existing accounts too.", { difficulty: 2 }),
    reviewQuestion("r-seeds", "seeds", "What does seeds plus bump verify?", { pda: "The account is the expected PDA", owner: "Only the owner", signer: "That the PDA signed" }, "pda", "It re-derives the address and compares."),
  ],

  summary: [
    "init creates the account: payer pays rent, System Program allocates, discriminator written",
    "space = 8 + INIT_SPACE; use max_len for Strings and Vecs, and validate input",
    "seeds and bump derive and verify the PDA; ctx.bumps holds the canonical bump",
    "Store the bump and use bump = account.bump afterwards",
    "init_if_needed still runs your handler on existing accounts",
  ],

  sources: [
    { label: "Anchor docs: Account constraints", url: "https://www.anchor-lang.com/docs/references/account-constraints" },
    { label: "Anchor docs: Program Derived Address", url: "https://www.anchor-lang.com/docs/basics/pda" },
    { label: "Anchor docs: Space reference", url: "https://www.anchor-lang.com/docs/references/space" },
  ],
};
