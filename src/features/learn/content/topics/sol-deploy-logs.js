// Same shape as react-code-splitting.js (learn_topics). Building and deploying happen on the
// learner's machine, so they are terminal blocks; the runnable examples model them in JS.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "sol-deploy-logs",
  title: "Building, deploying and reading program logs",
  mystery: "You rebuilt on a new laptop and deployed. It worked, but every client broke: the program now had a different address. What did the old laptop have that the new one didn't?",
  minutes: 35,
  lang: "rust",
  requires: ["sol-native-program", "sol-cli-setup"],

  shortAnswer:
    "cargo build-sbf compiles your program to a .so file and creates a program keypair whose public key is the program id. solana program deploy uploads the bytes and makes the program upgradeable, with your wallet as upgrade authority. Deploying locks rent for the program's size. msg! writes logs that you can stream with solana logs or read from a transaction, alongside how many compute units each call used.",

  ideas: [
    { id: "build", text: "cargo build-sbf produces the .so binary and a program keypair whose public key is the program id" },
    { id: "deploy", text: "solana program deploy uploads the binary and locks rent sized to the program" },
    { id: "authority", text: "Programs are upgradeable by default; the upgrade authority can replace the code or make it final" },
    { id: "logs", text: "msg! writes program logs, which you read with solana logs or from a transaction's log messages" },
    { id: "compute", text: "Logs also show compute units used, and logging itself costs compute" },
  ],

  misconceptions: [
    {
      id: "id-from-code",
      belief: "The program id is computed from the code, so rebuilding gives the same id",
      correction: "The program id is the public key of a keypair file. Lose the file and a rebuild makes a new keypair, so a new address.",
    },
    {
      id: "immutable-default",
      belief: "Deployed programs can never change",
      correction: "Programs are upgradeable by default. Whoever holds the upgrade authority can replace the code until it is set to final.",
    },
    {
      id: "logs-free",
      belief: "msg! is free, so log everything",
      correction: "Every log line costs compute units, and formatting with {} costs more. Logs are also truncated past a size limit.",
    },
  ],

  sections: [
    {
      id: "build",
      title: "Build: from Rust to a .so file",
      simpler: "Building turns your recipe into a sealed package, and also prints a unique house number where the package will live.",
      blocks: [
        text(
          "build-1",
          `Solana programs compile to **SBF** (Solana Bytecode Format), a variant of eBPF. \`cargo build-sbf\` builds your crate and writes two files to \`target/deploy/\`:

- \`vault.so\`: the program binary
- \`vault-keypair.json\`: a keypair whose **public key is the program id**

The program id is **not** derived from the code. It is this keypair. Keep the file safe and out of git: if you lose it, a rebuild makes a new keypair and a new address, and every client pointing at the old id breaks.`,
        ),
        {
          id: "build-terminal",
          type: "terminal",
          title: "Build your program",
          steps: [
            "Go to your program's folder (the one with Cargo.toml)",
            "Build it: cargo build-sbf",
            "List the output: ls target/deploy",
            "Print the program id: solana address -k target/deploy/vault-keypair.json",
          ],
          command: "cargo build-sbf\nls target/deploy\nsolana address -k target/deploy/vault-keypair.json",
          windows: "Run inside WSL.",
          expect: "target/deploy holds vault.so and vault-keypair.json, and solana address prints the program id.",
        },
        question(
          "q-build",
          "build",
          "Where does a program's id come from?",
          {
            code: ["A hash of the compiled code", "id-from-code"],
            keypair: "The public key of the program keypair file",
            cluster: "The cluster assigns one at deploy",
          },
          "keypair",
          "Same keypair, same id, whatever the code. New keypair, new id.",
        ),
        realCase(
          "build-case",
          "The program that moved",
          "A developer cloned their repo on a new laptop, ran cargo build-sbf and deployed an urgent fix.",
          "The deploy succeeded, but the frontend and partner bots kept calling the old program, which still had the bug.",
          "target/ was in .gitignore, so the program keypair never left the old laptop. The build created a new keypair, and the fix went to a new address.",
          "The keypair is now kept in the team's secret store, the program id is pinned in config, and the deploy script refuses to run if the keypair's address differs from it.",
        ),
      ],
    },
    {
      id: "deploy",
      title: "Deploy: upload and pay rent",
      simpler: "Deploying is moving the package into a storage unit. You pay a refundable deposit sized to the package.",
      blocks: [
        text(
          "deploy-1",
          `\`solana program deploy\` writes the binary to the cluster in many small transactions, first into a temporary **buffer** account, then into the program's **ProgramData** account.

The ProgramData account must be **rent-exempt** for the binary's size, so big programs lock real SOL. You also need extra SOL while the buffer exists. If a deploy fails midway, the buffer keeps its SOL until you close it with \`solana program close --buffers\`.`,
        ),
        {
          id: "deploy-terminal",
          type: "terminal",
          title: "Deploy to devnet and inspect the program",
          steps: [
            "Make sure the CLI points at devnet: solana config get",
            "Deploy with an explicit program id keypair",
            "Show the deployed program: solana program show <PROGRAM_ID>",
          ],
          command: "solana program deploy target/deploy/vault.so --program-id target/deploy/vault-keypair.json\nsolana program show <PROGRAM_ID>",
          windows: "Run inside WSL.",
          expect: "The deploy prints the program id and a signature. solana program show lists the ProgramData address, the upgrade authority (your wallet) and the data length.",
        },
        {
          id: "deploy-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Rough rent locked by a program of a given size",
          source: `const rentExempt = (bytes) => (128 + bytes) * 3480 * 2;

for (const kb of [50, 200, 400]) {
  const lamports = rentExempt(kb * 1024);
  console.log(kb + " KB program: about " + (lamports / 1e9).toFixed(2) + " SOL in rent");
}`,
          output: [
            "50 KB program: about 0.36 SOL in rent",
            "200 KB program: about 1.43 SOL in rent",
            "400 KB program: about 2.85 SOL in rent",
          ],
        },
        question(
          "q-deploy",
          "deploy",
          "Why does a bigger program cost more SOL to deploy?",
          {
            fee: "Transaction fees scale with code complexity",
            rent: "The ProgramData account must hold a rent-exempt deposit sized to the binary",
            tax: "Validators charge per instruction in the code",
          },
          "rent",
          "Deploying is creating a big account. Its deposit scales with its size.",
        ),
      ],
    },
    {
      id: "authority",
      title: "Upgrades and the upgrade authority",
      simpler: "Whoever holds the master key to the storage unit can swap the package at any time, until they melt the key.",
      blocks: [
        text(
          "authority-1",
          `By default, programs are **upgradeable**. The wallet that deployed is the **upgrade authority**: it can deploy new code to the same program id at any time.

- \`solana program show <id>\` shows the current authority
- \`solana program set-upgrade-authority <id> --new-upgrade-authority <key>\` hands it to another key, such as a multisig
- \`solana program set-upgrade-authority <id> --final\` makes the program **immutable forever**

The upgrade authority is the most powerful key your project has: it can replace all logic, including the logic that guards user funds.`,
        ),
        question(
          "q-authority",
          "authority",
          "A user asks whether your deployed program can still change. How do you check?",
          {
            never: ["It can't, deployed programs are fixed", "immutable-default"],
            show: "Run solana program show and look at the upgrade authority",
            source: "Read the source code",
          },
          "show",
          "If there is an authority, the code can change. 'none' means it is final.",
        ),
        question(
          "q-authority-final",
          "authority",
          "Your audited program should never change again. What do you run?",
          {
            final: "solana program set-upgrade-authority <id> --final",
            close: "solana program close <id>",
            delete: "Delete the program keypair file",
          },
          "final",
          "--final removes the authority for good. Deleting the keypair does not remove the upgrade authority, and close deletes the program.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "logs",
      title: "Logs and compute units",
      simpler: "Logs are notes your program writes on a whiteboard during each call. Writing notes takes time, and the whiteboard has a size limit.",
      blocks: [
        text(
          "logs-1",
          `\`msg!("deposit {}", amount)\` writes a **log line**. Logs are stored with each transaction and are your main debugging tool on-chain:

- \`solana logs <PROGRAM_ID>\` streams logs for your program as transactions land
- explorers and \`getTransaction\` show a transaction's log messages
- the runtime adds lines of its own: \`invoke [1]\`, \`success\` or the error, and **compute units consumed**

Each instruction has a **compute budget** (200,000 units by default, up to 1.4 million per transaction when requested). Logging is not free: every \`msg!\` costs compute, and formatting with \`{}\` costs much more. Logs are also **truncated** past a size limit, so huge dumps get cut off.`,
        ),
        {
          id: "logs-terminal",
          type: "terminal",
          title: "Watch your program's logs",
          steps: [
            "In one terminal, stream logs: solana logs <PROGRAM_ID>",
            "In another, send a transaction to your program (a client script or test)",
            "Watch the invoke, your Program log lines and the compute units consumed",
          ],
          command: "solana logs <PROGRAM_ID>",
          windows: "Run inside WSL.",
          expect: "Lines like 'Program log: deposit 1000' and 'Program <id> consumed 4210 of 200000 compute units' appear for each call.",
        },
        {
          id: "logs-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Pulling your own log lines and compute usage out of a transaction's logs",
          source: `const logs = [
  "Program VaultProg invoke [1]",
  "Program log: deposit 1000",
  "Program 11111111111111111111111111111111 invoke [2]",
  "Program 11111111111111111111111111111111 success",
  "Program log: new balance 1500",
  "Program VaultProg consumed 4210 of 200000 compute units",
  "Program VaultProg success",
];

const mine = logs.filter((l) => l.startsWith("Program log: ")).map((l) => l.slice(13));
console.log(mine.join(" | "));

const used = logs.find((l) => l.includes("consumed")).match(/consumed (\\d+)/)[1];
console.log("compute used: " + used);`,
          output: ["deposit 1000 | new balance 1500", "compute used: 4210"],
        },
        question(
          "q-logs",
          "logs",
          "How do you see what your program printed during a devnet transaction?",
          {
            stdout: "It prints to your terminal automatically",
            logs: "Stream solana logs <PROGRAM_ID>, or read the transaction's log messages",
            file: "Open target/deploy/logs.txt",
          },
          "logs",
          "Logs live on the cluster, attached to each transaction.",
        ),
        question(
          "q-compute",
          "compute",
          "A loop logs every item with msg!(\"item {} = {}\", i, v). The instruction starts failing with 'exceeded CUs meter'. Why?",
          {
            network: "The network is congested",
            logging: "Formatted logging inside the loop burns through the compute budget",
            size: ["Logs are free, so it must be the math", "logs-free"],
          },
          "logging",
          "Formatting is expensive on-chain. Log once with a summary, or only in debug builds.",
          { difficulty: 2 },
        ),
        realCase(
          "logs-case",
          "Debug logs that broke production",
          "A team added detailed msg! calls in a loop over all positions to chase a bug, and shipped them with the fix.",
          "Users with many positions started getting 'Computational budget exceeded' errors.",
          "Each formatted log cost hundreds of compute units, and the loop ran once per position, pushing big accounts over the limit.",
          "The detailed logs moved behind a debug feature flag, production logs one summary line, and tests now assert compute usage for a large account.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Pass --program-id explicitly when deploying",
      "Short, plain msg! lines at key steps",
      "solana program show before and after every upgrade",
    ],
    avoid: [
      "Losing or committing the program keypair",
      "Formatted logs inside loops",
      "Leaving a personal hot wallet as upgrade authority on mainnet",
    ],
  },

  explain: {
    prompt: "Explain what building and deploying a Solana program produce, who can change it afterwards, and how you debug it with logs.",
    modelAnswer:
      "cargo build-sbf compiles the program to an SBF .so file and creates a program keypair whose public key is the program id, so the id depends on that file, not on the code. solana program deploy uploads the binary through a buffer into a ProgramData account that must be rent-exempt for the binary's size, which locks SOL. Programs are upgradeable by default, and the deploying wallet becomes the upgrade authority, which can replace the code, hand the authority to another key, or make it final. msg! writes log lines that I read with solana logs or in a transaction's log messages, along with the compute units each program used. Logging costs compute, especially formatting, and logs are truncated past a limit, so I keep them short.",
  },

  reviewQuestions: [
    reviewQuestion("r-so", "build", "What does cargo build-sbf produce besides the .so?", { keypair: "A program keypair", idl: "An IDL file", wallet: "A new wallet with SOL" }, "keypair", "Its public key is the program id."),
    reviewQuestion("r-final", "authority", "What does --final do to a program?", { lock: "Removes the upgrade authority; the program can never change", pause: "Pauses it", hide: "Hides its code" }, "lock", "Final means immutable forever."),
    reviewQuestion("r-buffer", "deploy", "A deploy failed halfway. Where is the SOL you spent on the upload?", { gone: "Gone", buffer: "In a buffer account you can close to get it back", program: "In the program account" }, "buffer", "Close leftover buffers with solana program close --buffers.", { difficulty: 2 }),
    reviewQuestion("r-cu", "compute", "Which line in the logs tells you the compute used?", { consumed: "'Program <id> consumed N of M compute units'", invoke: "'Program <id> invoke [1]'", success: "'Program <id> success'" }, "consumed", "The runtime prints usage for each program."),
    reviewQuestion("r-logs", "logs", "Which command streams logs for one program?", { logs: "solana logs <PROGRAM_ID>", show: "solana program show", balance: "solana balance" }, "logs", "It follows the cluster in real time."),
  ],

  summary: [
    "cargo build-sbf makes the .so and a keypair; the keypair's public key is the program id",
    "Deploying locks rent sized to the binary",
    "Programs are upgradeable by default; guard the upgrade authority",
    "msg! logs show up in solana logs and in each transaction",
    "Logging costs compute; keep it short and out of loops",
  ],

  sources: [
    { label: "Solana docs: Deploying programs", url: "https://solana.com/docs/programs/deploying" },
    { label: "Anza docs: Deploy a program with the CLI", url: "https://docs.anza.xyz/cli/examples/deploy-a-program" },
    { label: "Solana docs: Fees and compute budget", url: "https://solana.com/docs/core/fees" },
  ],
};
