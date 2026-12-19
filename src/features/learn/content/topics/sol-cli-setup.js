// Same shape as react-code-splitting.js (learn_topics). The CLI runs on the learner's
// machine, so setup is taught with terminal blocks and the runnable examples model it in JS.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "sol-cli-setup",
  title: "Solana CLI, keypairs and clusters",
  mystery: "You deployed to devnet, switched terminals, and your next command spent real SOL on mainnet. Which file decided that?",
  minutes: 30,
  lang: "rust",
  requires: ["sol-accounts"],

  shortAnswer:
    "The Solana CLI reads one config file that names a cluster URL and a default keypair. A keypair file is a JSON array of 64 bytes holding your secret key, so whoever has it controls the wallet. Use devnet or a local test validator while learning, where SOL is free, and check solana config get before anything that spends real money.",

  ideas: [
    { id: "config", text: "The CLI's config file sets the cluster URL and the default keypair for every command" },
    { id: "keypair", text: "A keypair file holds the secret key; anyone with the file can sign as that wallet" },
    { id: "clusters", text: "Mainnet holds real value; devnet and a local validator are free places to learn and test" },
    { id: "airdrop", text: "Airdrops give free SOL only on devnet, testnet and local validators, and are rate-limited" },
  ],

  misconceptions: [
    {
      id: "keypair-is-address",
      belief: "The keypair file is just my address, so sharing it is fine",
      correction: "The address is the public key. The file also holds the secret key, so sharing it hands over the wallet.",
    },
    {
      id: "devnet-sol-real",
      belief: "Devnet SOL can be sold or moved to mainnet",
      correction: "Each cluster is a separate network. Devnet SOL has no value and never leaves devnet.",
    },
    {
      id: "cluster-per-terminal",
      belief: "Each terminal remembers its own cluster",
      correction: "The CLI config is one file in your home folder. Changing it in one terminal changes it for all of them.",
    },
  ],

  sections: [
    {
      id: "install",
      title: "Install the CLI and make a keypair",
      simpler: "Install the tool, then make your own key, the way you would cut a key for a new front door.",
      blocks: [
        text(
          "install-1",
          `The Solana CLI is maintained by **Anza**. It gives you \`solana\` (talk to a cluster), \`solana-keygen\` (make keys) and \`solana-test-validator\` (a full local chain).

On Windows, use **WSL** (a Linux shell inside Windows). The Solana toolchain is built for Linux and macOS.`,
        ),
        {
          id: "install-terminal",
          type: "terminal",
          title: "Install the CLI and create your first keypair",
          steps: [
            "Run the installer below, then open a new terminal so the PATH change applies",
            "Check the install with: solana --version",
            "Create a keypair with: solana-keygen new",
            "Write the seed phrase it prints on paper, not in a file in your project",
            "Print your address with: solana address",
          ],
          command: 'sh -c "$(curl -sSfL https://release.anza.xyz/stable/install)"',
          windows: "Run every command inside WSL (Ubuntu), not in PowerShell.",
          expect: "solana --version prints a version number, and solana address prints a base58 address. Your keypair is saved at ~/.config/solana/id.json.",
        },
        text(
          "install-2",
          `The keypair file is a JSON array of **64 numbers**. The first 32 are the **secret key**; the last 32 are the **public key**, which is your address. Anyone who reads this file can sign anything as you.

- never commit keypair files to git
- never paste them into chat, issues or a frontend
- keep real mainnet funds in a hardware or browser wallet, not in a CLI file`,
        ),
        {
          id: "install-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A pre-commit style check for keypair files",
          source: `const gitignore = ["node_modules", "target", ".env"];
const files = ["Cargo.toml", "src/lib.rs", "deploy-keypair.json", "id.json"];

const looksLikeKey = (f) => f.endsWith(".json") && /keypair|id\\.json/.test(f);

for (const f of files) {
  const ignored = gitignore.some((g) => f.startsWith(g));
  if (looksLikeKey(f) && !ignored) console.log("WARNING: " + f + " looks like a keypair and is not ignored");
}`,
          output: [
            "WARNING: deploy-keypair.json looks like a keypair and is not ignored",
            "WARNING: id.json looks like a keypair and is not ignored",
          ],
        },
        question(
          "q-keypair",
          "keypair",
          "A teammate asks you to send your id.json so they can 'see your address'. What do you send?",
          {
            file: ["The id.json file", "keypair-is-address"],
            address: "Only the output of solana address",
            both: "Both, it is the same thing",
          },
          "address",
          "The address is public. The file contains the secret key and gives full control of the wallet.",
        ),
        realCase(
          "keypair-case",
          "The keypair in the public repo",
          "A student pushed a hackathon project to a public GitHub repo, including the deploy keypair at the project root.",
          "Within minutes the wallet was emptied, and the program's upgrade authority was used to replace the program.",
          "Bots scan public repos for keypair-shaped JSON files. The file held both the secret key and the upgrade authority.",
          "Keypair files now live outside the project folder, *.json keypairs are in .gitignore, and upgrade authority is moved to a separate key after deploy.",
        ),
      ],
    },
    {
      id: "clusters",
      title: "Clusters: mainnet, devnet, testnet and local",
      simpler: "Mainnet is the real bank. Devnet is a practice bank with play money. A local validator is a toy bank on your own desk.",
      blocks: [
        text(
          "clusters-1",
          `A **cluster** is a separate Solana network with its own accounts and its own SOL.

| Cluster | Use it for | SOL |
|---|---|---|
| \`mainnet-beta\` | real users and real money | real |
| \`devnet\` | testing apps against a public network | free, from airdrops |
| \`testnet\` | validator and network testing | free |
| \`localhost\` | \`solana-test-validator\` on your machine | free, unlimited |

The same address exists on every cluster, but its balance and accounts are different on each one. Devnet SOL is worthless and stays on devnet.`,
        ),
        question(
          "q-clusters",
          "clusters",
          "Where should you try your first program deploy?",
          { mainnet: "mainnet-beta, to see real behaviour", devnet: "devnet or a local validator", testnet: "Anywhere, they share balances" },
          "devnet",
          "Devnet and local validators are free and safe. Mainnet costs real SOL.",
        ),
      ],
    },
    {
      id: "config",
      title: "The config file decides where commands go",
      simpler: "The CLI has one sticky note on the fridge: which bank and which key. Every command reads that note.",
      blocks: [
        text(
          "config-1",
          `Every \`solana\` command reads **one config file** at \`~/.config/solana/cli/config.yml\`. It holds the RPC URL and the default keypair path.

\`solana config set --url devnet\` changes it for **every terminal**, not just the current one. You can override it for a single command with \`--url\` (\`-u\`) and \`--keypair\` (\`-k\`).`,
        ),
        {
          id: "config-terminal",
          type: "terminal",
          title: "Point the CLI at devnet and get free SOL",
          steps: [
            "Show the current settings: solana config get",
            "Switch to devnet: solana config set --url devnet",
            "Ask the faucet for SOL: solana airdrop 2",
            "If the airdrop is rate-limited, use the web faucet at faucet.solana.com",
            "Check the balance: solana balance",
          ],
          command: "solana config get\nsolana config set --url devnet\nsolana airdrop 2\nsolana balance",
          windows: "Same commands inside WSL.",
          expect: "solana config get shows https://api.devnet.solana.com as the RPC URL, and solana balance shows the airdropped SOL.",
        },
        {
          id: "config-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "How the CLI turns a short name into a URL",
          source: `const clusters = {
  "mainnet-beta": "https://api.mainnet-beta.solana.com",
  devnet: "https://api.devnet.solana.com",
  testnet: "https://api.testnet.solana.com",
  localhost: "http://localhost:8899",
};
const short = { m: "mainnet-beta", d: "devnet", t: "testnet", l: "localhost" };

const resolve = (arg) => clusters[short[arg] || arg] || arg;

console.log(resolve("d"));
console.log(resolve("localhost"));
console.log(resolve("https://my-rpc.example.com"));`,
          output: ["https://api.devnet.solana.com", "http://localhost:8899", "https://my-rpc.example.com"],
        },
        question(
          "q-config",
          "config",
          "You run solana config set --url mainnet-beta in terminal A. Which cluster does a deploy in terminal B use?",
          {
            devnet: ["Still devnet, terminal B kept its own setting", "cluster-per-terminal"],
            mainnet: "mainnet-beta, because both read the same config file",
            none: "Neither until you restart",
          },
          "mainnet",
          "The config is one file. Run solana config get before deploying, or pass --url explicitly.",
          { difficulty: 2 },
        ),
        question(
          "q-config-override",
          "config",
          "You want one balance check on devnet without changing the config. Which command?",
          {
            url: "solana balance --url devnet",
            set: "solana config set --url devnet, then solana balance",
            env: "SOLANA=devnet solana balance",
          },
          "url",
          "--url (-u) overrides the config for that one command only.",
        ),
        realCase(
          "config-case",
          "The accidental mainnet deploy",
          "A developer checked mainnet balances in one terminal by switching the config, then went back to a deploy script in another terminal.",
          "The deploy spent several SOL in rent on mainnet for a half-finished program.",
          "The deploy script used the CLI's default cluster, which had been changed to mainnet-beta in the other terminal.",
          "Deploy scripts now pass --url explicitly and print the cluster and payer before asking for confirmation.",
        ),
      ],
    },
    {
      id: "airdrop",
      title: "Airdrops and the local validator",
      simpler: "The practice bank hands out play money, but only a little at a time. Your toy bank on your desk gives you as much as you want.",
      blocks: [
        text(
          "airdrop-1",
          `\`solana airdrop\` asks a **faucet** for free SOL. Faucets exist on devnet, testnet and local validators, never on mainnet. Public faucets are **rate-limited**, so large or repeated requests fail; the web faucet at faucet.solana.com is an alternative.

For fast, unlimited testing, run \`solana-test-validator\` in its own terminal and point the CLI at \`localhost\`. It is a full chain on your machine: you can reset it, airdrop as much as you need and deploy in seconds.`,
        ),
        question(
          "q-airdrop",
          "airdrop",
          "Your tests need hundreds of airdrops per run. What is the best setup?",
          {
            devnet: "Devnet's public faucet",
            local: "A local test validator",
            mainnet: ["Mainnet, with small amounts", "devnet-sol-real"],
          },
          "local",
          "The local validator has no rate limit and resets in seconds.",
        ),
        question(
          "q-local-cluster",
          "clusters",
          "You airdrop 500 SOL on your local validator. Where does that SOL exist?",
          {
            everywhere: "On every cluster, because the address is the same",
            local: "Only on your local validator",
            devnet: ["On devnet too", "devnet-sol-real"],
          },
          "local",
          "The address exists everywhere, but balances belong to one cluster.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "A local validator for fast unit and integration tests",
      "Devnet to test with wallets and other people before mainnet",
      "solana config get before any command that spends SOL",
    ],
    avoid: [
      "Keeping real funds in a CLI keypair file",
      "Committing any keypair JSON to git",
      "Relying on the default cluster inside deploy scripts",
    ],
  },

  explain: {
    prompt: "Explain what the CLI config file and a keypair file are, and how you choose a cluster safely.",
    modelAnswer:
      "The Solana CLI reads one config file that holds the RPC URL of the cluster and the path of the default keypair, and every command uses it unless I pass --url or --keypair. Because it is one file, changing it in one terminal affects all of them, so I check solana config get or pass --url in scripts. A keypair file is a JSON array of 64 bytes whose first half is the secret key, so anyone with the file controls the wallet; I never commit or share it. Mainnet holds real value, while devnet and a local test validator are free places to test, and only those have faucets for airdrops.",
  },

  reviewQuestions: [
    reviewQuestion("r-config", "config", "Where does a solana command get its cluster when you pass no --url?", { config: "From the CLI config file", env: "From the program's Cargo.toml", random: "It picks the fastest cluster" }, "config", "The config file sets the default URL and keypair."),
    reviewQuestion("r-key", "keypair", "What does a CLI keypair file contain?", { pub: ["Only the public address", "keypair-is-address"], both: "The secret key and the public key", seed: "Only the seed phrase" }, "both", "64 bytes: secret key then public key."),
    reviewQuestion("r-mainnet-airdrop", "airdrop", "Can you airdrop SOL on mainnet?", { yes: "Yes, with a small limit", no: "No, faucets only exist on test clusters" }, "no", "Mainnet SOL is real and is never given out by a faucet."),
    reviewQuestion("r-devnet", "clusters", "Can devnet SOL be moved to mainnet?", { yes: ["Yes, with a bridge", "devnet-sol-real"], no: "No, the clusters are separate networks" }, "no", "Each cluster has its own ledger and its own SOL."),
  ],

  summary: [
    "One CLI config file sets the cluster URL and default keypair for every terminal",
    "A keypair file holds the secret key: never commit or share it",
    "Learn on a local validator or devnet; mainnet costs real SOL",
    "Airdrops only exist on test clusters and are rate-limited",
    "Pass --url explicitly in deploy scripts",
  ],

  sources: [
    { label: "Solana docs: Installation", url: "https://solana.com/docs/intro/installation" },
    { label: "Anza docs: Solana CLI", url: "https://docs.anza.xyz/cli" },
    { label: "Solana docs: Clusters and RPC endpoints", url: "https://solana.com/docs/references/clusters" },
  ],
};
