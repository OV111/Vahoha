// Same shape as mysql-config.js (learn_topics). A concept topic for the
// Node/Express tracks; the mechanism is the same for any runtime that reads
// process.env or its equivalent.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "node-config-env",
  title: "Environment variables and config",
  mystery: "A typo — DB_URL instead of DATABASE_URL — crashed nothing at boot. It crashed on the first request, three days into production. Why didn't anything catch it?",
  minutes: 25,
  lang: "js",
  requires: ["js-modules"],

  shortAnswer:
    "Environment variables carry what changes between machines: URLs, ports, secrets. dotenv loads a local .env file into process.env for development; deployed platforms set the variables directly. Read them once into a config module, convert them from strings, and validate at startup so a missing or malformed value fails fast with a clear message. .env files are gitignored and never reach the client.",

  ideas: [
    { id: "per-env", text: "The same build runs everywhere; env vars carry what differs per environment" },
    { id: "dotenv-local", text: "dotenv fills process.env from a .env file locally; platforms set the vars directly in production" },
    { id: "one-place", text: "Read env vars once in one config module instead of scattering process.env through the code" },
    { id: "strings", text: "process.env values are always strings; convert and validate them before use" },
    { id: "fail-fast", text: "Validate at startup: a missing var should crash the boot, not the first request" },
    { id: "secrets", text: "Secrets live in env vars or a secret store, never in code and never in the client bundle" },
  ],

  misconceptions: [
    {
      id: "env-committed",
      belief: "Committing .env is fine if the repo is private, or if you 'clean it up later'",
      correction: ".env in git history is a leak the moment it is pushed — bots scan public commits within minutes, and private repos get copied, forked and shared. Rotate every secret that ever touched it.",
    },
    {
      id: "scatter-env",
      belief: "Reading process.env.DATABASE_URL wherever you need it is simplest",
      correction: "Scattered reads mean typos nobody catches, values parsed five different ways, and no single place to validate. One config module, imported where needed, keeps it honest.",
    },
    {
      id: "env-typed",
      belief: "process.env.PORT is a number, like every other config value",
      correction: "Every env var is a string. PORT arrives as \"3000\", and a missing var arrives as undefined — both need handling before use.",
    },
    {
      id: "dotenv-everywhere",
      belief: "You need dotenv and a .env file in production too",
      correction: "dotenv is a local-dev convenience. Deployed platforms inject the variables into the process; shipping .env files to production mixes secrets into your artifacts.",
    },
  ],

  sections: [
    {
      id: "per-env",
      title: "Same code, different settings",
      simpler:
        "One restaurant recipe, but each branch buys from a different supplier and opens at a different hour. The recipe doesn't change; the details do.",
      blocks: [
        text(
          "per-env-1",
          `Your laptop, staging and production run the **same build**. What differs is the surroundings: the database URL, the port, the log level, the secret keys.

Hard-coding those values means a different build per environment — or worse, dev settings leaking into production. Environment variables solve it: the code reads \`process.env\`, and each machine provides its own values. This is the 'config' part of the twelve-factor app: **store config in the environment, not in code**.

Two consequences follow. First, every value arrives as a **string** — or \`undefined\` when it is missing. Second, the set of required variables is part of your app's contract, so it deserves one checked place, not fifty scattered reads.`,
        ),
        {
          id: "per-env-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Env vars are strings; convert before you trust them",
          source: `const env = { PORT: "3000", DEBUG: "true" }; // process.env is always strings

const config = {
  port: Number(env.PORT),        // "3000" -> 3000
  debug: env.DEBUG === "true",   // "false" is truthy! compare explicitly
};

console.log("port + 1:", config.port + 1);
console.log("debug:", config.debug);`,
          output: ["port + 1: 3001", "debug: true"],
        },
        question(
          "q-per-env",
          "per-env",
          "Why keep configuration in environment variables instead of the code?",
          {
            same: "So the same build can run on a laptop, in staging and in production with different settings",
            speed: "Because env vars are faster to read than constants",
            secret: "Because env vars are encrypted",
          },
          "same",
          "The code stays identical; the environment supplies what differs. Env vars are not encrypted — that is what secret stores are for.",
        ),
        question(
          "q-strings",
          "strings",
          "process.env.PORT is \"3000\" and process.env.MISSING is undefined. What breaks if you do config.port + 1 directly?",
          {
            nothing: "Nothing, env vars behave like normal values",
            concat: "You get \"30001\" string concatenation, and undefined crashes where it is used",
            nan: "You always get NaN",
          },
          "concat",
          "Env values are strings. Convert them once, in the config module, and handle the missing case there too.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "dotenv",
      title: ".env files and dotenv",
      simpler:
        "A notebook of keys kept in the drawer, not pinned to the door. dotenv reads the notebook into the environment when the app starts locally.",
      blocks: [
        text(
          "dotenv-1",
          `Locally, you keep secrets and settings in a **.env** file next to the project:

\`\`\`
DATABASE_URL=mongodb://localhost:27017/app
PORT=5000
JWT_SECRET=dev-only-secret
\`\`\`

The **dotenv** package reads that file and copies each line into \`process.env\`. Call \`dotenv.config()\` **first**, before anything reads the variables — usually the first line of your entry file.

Two rules keep this safe:

- **.env goes in .gitignore**, always. Commit a **.env.example** with placeholder values instead, so teammates know which variables exist.
- In **production you do not need dotenv**. The platform (Render, Vercel, Docker, Kubernetes) injects the variables into the process. dotenv is the local-dev convenience that makes \`process.env\` work the same way everywhere.

Never prefix a real secret with \`VITE_\` — anything with that prefix is inlined into the public frontend bundle.`,
        ),
        {
          id: "dotenv-code",
          type: "code",
          lang: "js",
          runnable: false,
          caption: "Load dotenv before anything else touches process.env",
          source: `import "dotenv/config"; // or: import dotenv from "dotenv"; dotenv.config();

import { config } from "./config.js"; // reads process.env — must come after

const app = express();
app.listen(config.port);`,
        },
        question(
          "q-dotenv",
          "dotenv-local",
          "Where do environment variables come from in production?",
          {
            file: "A .env file shipped with the build",
            platform: "The hosting platform injects them into the process",
            code: "They are hard-coded at build time",
          },
          "platform",
          "dotenv exists for local development. Platforms like Render or Vercel set the variables directly; you never ship .env files.",
        ),
        question(
          "q-gitignore",
          "secrets",
          "A teammate asks to commit .env 'just this once' because the repo is private. What is the right answer?",
          {
            never: "Never — git history keeps it forever, and private repos get copied and shared. Use .env.example and rotate anything that leaked",
            private: "Fine, private repos are safe",
            later: "Fine, as long as you delete it before the public launch",
          },
          "never",
          "Once pushed, the secret is in history and every clone. Rotation is the only fix; prevention is the .gitignore entry.",
        ),
      ],
    },
    {
      id: "one-place",
      title: "One config module",
      simpler:
        "One recipe card lists every ingredient once. If each cook reads the pantry themselves, someone always grabs the wrong jar.",
      blocks: [
        text(
          "one-place-1",
          `If every file reads \`process.env\` itself, you get \`process.env.DB_URL\` in one place and \`process.env.DATABASE_URL\` in another — and nothing catches the typo until something breaks. Parsing happens five different ways, defaults disagree, and tests cannot inject clean values.

Instead, **one module owns config**: it reads \`process.env\` once at startup, converts types, applies defaults, and exports a plain object the rest of the app imports.

\`\`\`js
// config.js — the only file that touches process.env
export const config = {
  port: Number(process.env.PORT ?? 5000),
  databaseUrl: process.env.DATABASE_URL,
  isProd: process.env.NODE_ENV === "production",
};
\`\`\`

Now \`import { config } from "./config.js"\` gives every file the same typed values, and there is exactly one place to change how config works.`,
        ),
        question(
          "q-scatter",
          "one-place",
          "Why is reading process.env.DATABASE_URL inside five different files a problem?",
          {
            slow: "It is measurably slower",
            drift: "Typos and inconsistent parsing slip through, and there is no single place to validate or test",
            none: "It is not a problem; it is the normal pattern",
          },
          "drift",
          "One config module means one spelling, one conversion, one validation — and tests can import the same object.",
        ),
        question(
          "q-default",
          "one-place",
          "PORT is unset on a developer's machine. What should the config module do?",
          {
            crash: "Crash, because every variable must be set",
            default: "Fall back to a sensible dev default like 5000, and only require it where it truly matters",
            guess: "Pick a random free port",
          },
          "default",
          "Dev convenience matters: defaults for optional values, hard requirements only for things like DATABASE_URL and secrets.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "validate",
      title: "Validate at startup, fail fast",
      simpler:
        "Check the ingredients before you start cooking, not after the first guest has been served.",
      blocks: [
        text(
          "validate-1",
          `A missing variable does not announce itself. \`process.env.DATABASE_URL\` is just \`undefined\`; the app boots happily and the first database call — maybe hours later, on the first real request — fails with a confusing error.

So the config module **validates before the server listens**: list the required variables, check they exist and look right, and if anything is missing, print exactly what is wrong and exit.

\`\`\`js
const required = ["DATABASE_URL", "JWT_SECRET"];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error("Missing env vars:", missing.join(", "));
  process.exit(1);
}
\`\`\`

A schema library (Zod, envalid, env-schema) does the same with types and formats — \`PORT\` must be a number in range, \`DATABASE_URL\` must parse as a URL. Failing at boot turns a production incident into a deploy that never went live.`,
        ),
        {
          id: "validate-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The same check, runnable",
          source: `const required = ["PORT", "DATABASE_URL", "JWT_SECRET"];
const env = { PORT: "5000", JWT_SECRET: "dev" }; // DATABASE_URL missing

const missing = required.filter((k) => !env[k]);
console.log(missing.length ? "refusing to boot, missing: " + missing.join(", ") : "config ok");`,
          output: ["refusing to boot, missing: DATABASE_URL"],
        },
        realCase(
          "validate-case",
          "The typo that shipped",
          "A service moved to a new hosting platform. The env var was set as DB_URL in the dashboard; the code read DATABASE_URL.",
          "Deploys went green and health checks passed — the app did not touch the database at boot. Three days later the first real user request crashed it, and every request after.",
          "Nothing validated the config at startup, so the missing variable stayed invisible until the code path that needed it ran.",
          "The config module now lists required variables and exits with their names if any are missing. The deploy fails in seconds, with a message that says exactly what to fix.",
        ),
        question(
          "q-fail-fast",
          "fail-fast",
          "Why validate env vars at startup instead of letting the app crash later?",
          {
            later: "Later crashes give more information",
            boot: "A missing var fails the deploy in seconds with a clear message, instead of an incident on the first real request",
            never: "There is no difference",
          },
          "boot",
          "Failing fast moves the error from production traffic to the deploy pipeline, where it is cheap and obvious.",
        ),
      ],
    },
    {
      id: "secrets",
      title: "Secrets stay server-side",
      simpler:
        "The safe is behind the counter, not on the shop floor. Anything a browser downloads is public, no matter how hidden the file looks.",
      blocks: [
        text(
          "secrets-1",
          `Env vars are the right *place* for secrets, but they are not magic:

- **Never commit them.** \`.env\` is gitignored; \`.env.example\` documents names with fake values.
- **Never ship them to the client.** In a Vite app, anything named \`VITE_*\` is inlined into the public bundle — a \`VITE_API_KEY\` is a published key. Backend secrets stay in the backend's environment.
- **Use a secret store in production** when you can: the platform's encrypted env vars, AWS Secrets Manager, Vault. Env vars are visible to anyone who can read the process or its config.
- **Rotate on suspicion.** A secret that touched git history, a screenshot or a log is compromised, even if you deleted the file.

Treat env vars as 'configuration the machine provides', and secrets as 'keys that must never be readable by anyone but the server'.`,
        ),
        realCase(
          "secrets-case",
          "The .env that shipped",
          "A developer committed .env 'temporarily' to share a staging setup with a teammate, then removed it in the next commit.",
          "Two weeks later the staging database credentials appeared in a public scraper dump of GitHub commits. The database was being read by strangers.",
          "Deleting the file does not remove it from git history — every clone and every fork still has it, and scanners index commits, not current files.",
          "All credentials in that file were rotated, .env was added to .gitignore with a pre-commit check, and .env.example was committed with placeholders so the required names stay documented.",
        ),
        question(
          "q-secret",
          "secrets",
          "A React app needs to call a paid third-party API. Where should the API key live?",
          {
            vite: "In a VITE_* variable so the frontend can call the API directly",
            proxy: "On the backend, which calls the API server-side; the frontend never sees the key",
            hidden: "In the frontend code with an obscure name",
          },
          "proxy",
          "Anything VITE_* ships in the public bundle. Keys the browser must not see belong behind your own API.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Loading local secrets and settings with dotenv before app code runs",
      "Centralizing process.env reads in one validated config module",
      "Failing the boot when a required variable is missing",
      "Keeping secrets out of git and out of the client bundle",
    ],
    avoid: [
      "Committing .env or relying on 'private repo' as protection",
      "Reading process.env in many files with different spellings",
      "Shipping .env files or VITE_* secrets to production/frontend",
    ],
  },

  explain: {
    prompt: "How should a Node/Express app handle configuration and secrets across development and production?",
    modelAnswer:
      "The same build runs everywhere, so anything that differs per environment — database URL, port, log level, secrets — comes from environment variables, not the code. Locally, dotenv loads a gitignored .env file into process.env before the app reads it; in production the platform injects the variables directly, so no .env ships with the build. All process.env reads happen once in a single config module that converts the always-string values, applies dev defaults, and validates required variables at startup — a missing DATABASE_URL should fail the boot with a clear message, not crash on the first request days later. Secrets never go in git (.env.example documents the names instead) and never reach the client: VITE_* variables are inlined into the public bundle, so anything the browser must not see stays on the server or in a secret store.",
  },

  reviewQuestions: [
    reviewQuestion("r-strings", "strings", "What type is every process.env value?", { string: "Always a string, or undefined when missing", number: "Whatever type the .env line looks like", bool: "Booleans for true/false values" }, "string", "Convert and validate them in the config module."),
    reviewQuestion("r-dotenv", "dotenv-local", "When do you need dotenv?", { always: "In every environment including production", local: "For local development; platforms inject env vars in production", never: "Never, .env files are obsolete" }, "local", "dotenv makes process.env work the same locally; deployed platforms set the vars directly."),
    reviewQuestion("r-one-place", "one-place", "Where should process.env be read?", { everywhere: "In whichever file needs the value", module: "Once, in a single config module that exports typed values", nowhere: "Never, use a config file instead" }, "module", "One module means one spelling, one conversion, one validation."),
    reviewQuestion("r-fail", "fail-fast", "DATABASE_URL is missing. When should the app notice?", { boot: "At startup, before it serves requests", first: "On the first request that needs the database", never: "It has a built-in fallback" }, "boot", "Validate required vars before listening; fail the deploy, not production traffic."),
    reviewQuestion("r-secret", "secrets", "Can a secret be safe in the frontend if the variable name is obscure?", { yes: "Yes, obscure names are hidden", no: "No — VITE_* values ship in the public bundle; keep keys on the server" }, "no", "The bundle is public. Anything the browser can read is published."),
  ],

  summary: [
    "Env vars carry what differs per environment; the same build runs everywhere",
    "dotenv loads .env locally; platforms inject vars in production",
    "Read process.env once in a config module and convert the strings",
    "Validate required vars at startup and fail fast",
    ".env is gitignored; .env.example documents the names",
    "Secrets never reach the client — VITE_* ships in the public bundle",
  ],

  sources: [
    { label: "Node.js — process.env", url: "https://nodejs.org/api/process.html#processenv" },
    { label: "dotenv — npm", url: "https://www.npmjs.com/package/dotenv" },
    { label: "The Twelve-Factor App — Config", url: "https://12factor.net/config" },
    { label: "Vite — Env variables and modes", url: "https://vite.dev/guide/env-and-mode.html" },
  ],
};
