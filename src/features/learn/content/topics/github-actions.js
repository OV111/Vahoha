// Same shape as ci-cd-basics.js (learn_topics). GitHub Actions workflows and
// secrets management for the MERN deploy pipeline.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "github-actions",
  title: "GitHub Actions: workflows and secrets",
  mystery: "A workflow 'worked' on the author's machine but failed for everyone else — it hardcoded node 18 while the repo needed 22, and used a secret name that only existed in one environment.",
  minutes: 35,
  lang: "js",
  requires: ["ci-cd-basics", "deploy-platforms"],

  shortAnswer:
    "A GitHub Actions workflow is a YAML file in .github/workflows triggered by events (push, pull_request, schedule). Jobs run steps on hosted runners: checkout, setup-node, npm ci, lint, test, build. Secrets (API keys, tokens) live in repo/environment secrets and are injected as env vars — never hardcode them. For deploys, platforms like Vercel/Railway auto-deploy on push, so the workflow's job is verify (test+build green); deploy steps are optional for self-hosted targets.",

  ideas: [
    { id: "workflow-yaml", text: "Workflows are YAML in .github/workflows/*.yml — name, on (triggers), jobs with steps" },
    { id: "triggers", text: "on: push/pull_request/schedule/workflow_dispatch control when jobs run — scope branches to avoid noise" },
    { id: "steps", text: "Steps run shell commands or actions (uses:) — checkout, setup-node, npm ci, npm test, npm run build" },
    { id: "secrets", text: "Secrets live in repo/environment settings → injected as env vars via secrets.NAME — never in code or logs" },
    { id: "env-scopes", text: "env: can be workflow/job/step level — keep secrets scoped as narrowly as possible" },
    { id: "verify-vs-deploy", text: "Workflow verifies (lint/test/build); platforms deploy (Vercel/Railway) — don't duplicate deploy logic unless self-hosting" },
  ],

  misconceptions: [
    {
      id: "secret-in-code",
      belief: "Put API keys directly in the workflow YAML for convenience",
      correction: "Workflow files are in the repo — anyone with read access sees the secrets, and they persist in git history forever. Use repo/environment secrets injected via secrets.NAME.",
    },
    {
      id: "echo-secret",
      belief: "echo $SECRET is fine for debugging — it's masked anyway",
      correction: "GitHub masks exact secret values in logs, but transformations (base64, substrings, JSON.stringify) can leak parts. Never print secrets — even masked, partial exposure happens.",
    },
    {
      id: "latest-node",
      belief: "Use the latest Node version in setup-node — always up to date",
      correction: "Pin to your project's version (.node-version / engines) — 'latest' can break your build when a new Node releases. Match what developers and production use.",
    },
    {
      id: "deploy-in-workflow",
      belief: "The workflow must deploy the app — that's what CI/CD means",
      correction: "For Vercel/Railway, platforms auto-deploy on push — the workflow only needs to VERIFY (test+build green). Adding deploy steps duplicates platform logic and creates two sources of truth.",
    },
  ],

  sections: [
    {
      id: "basics",
      title: "Workflow anatomy",
      simpler:
        "A workflow is a recipe card: 'when X happens (trigger), do these steps in order on a fresh computer (runner)'. GitHub provides the computer; you provide the recipe.",
      blocks: [
        text(
          "basics-1",
          `A workflow file lives at \`.github/workflows/ci.yml\`:

\`\`\`yaml
name: CI

on:
  push:
    branches: [master, main]
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4        # get the code
      - uses: actions/setup-node@v4      # install Node
        with:
          node-version: 22               # match .node-version!
          cache: npm                     # cache node_modules
      - run: npm ci                      # clean install from lockfile
      - run: npm run lint                # gate 1
      - run: npm test                    # gate 2
      - run: npm run build               # gate 3
\`\`\`

The parts: \`on\` = triggers (push to master/main + every PR), \`jobs\` = parallel work units, \`steps\` = ordered commands. Each \`uses:\` is a prebuilt action; \`run:\` is a shell command. The whole thing runs on a fresh Ubuntu VM — nothing persists between runs except cached deps.`,
        ),
        {
          id: "basics-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Trigger matching, simulated",
          source: `// Which events fire the workflow?
const workflow = { on: { push: { branches: ["master", "main"] }, pull_request: {} } };
const events = [
  { type: "push", branch: "master" },
  { type: "push", branch: "feature-x" },  // NOT in branches list
  { type: "pull_request", branch: "feature-x" },
  { type: "push", branch: "main" },
];

for (const e of events) {
  const fires = e.type === "pull_request" ||
    (e.type === "push" && workflow.on.push.branches.includes(e.branch));
  console.log(e.type, "on", e.branch, "->", fires ? "runs" : "skipped");
}`,
          output: [
            "push on master -> runs",
            "push on feature-x -> skipped",
            "pull_request on feature-x -> runs",
            "push on main -> runs",
          ],
        },
        question(
          "q-anatomy",
          "workflow-yaml",
          "What are the three parts every workflow YAML needs?",
          {
            trio: "name, on (triggers), jobs with steps",
            trio2: "name, secrets, deploy",
            trio3: "trigger, secret, runner",
          },
          "trio",
          "name identifies it, on: defines triggers, jobs: contains the ordered steps that run on a fresh runner.",
        ),
        question(
          "q-trigger",
          "triggers",
          "on: push with branches: [master] means the workflow runs when…",
          {
            master: "Pushed to master only — feature branches don't trigger it",
            all: "Any push to any branch",
            pr: "Only on pull requests",
          },
          "master",
          "branches: filters pushes to those branches — combine with pull_request: to also run on PRs.",
        ),
        question(
          "q-node",
          "steps",
          "Why pin node-version: 22 instead of 'latest' in setup-node?",
          {
            match: "Matches .node-version/engines — 'latest' can break builds when Node releases",
            speed: "It's faster",
            required: "GitHub requires it",
          },
          "match",
          "Reproducible builds need the same Node everywhere — dev, CI, production. Pin it.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "secrets",
      title: "Secrets: repo settings, never code",
      simpler:
        "Secrets are the combination to the safe — you write it on the deposit box (repo settings), never on the postcard (workflow YAML) that everyone can read.",
      blocks: [
        text(
          "secrets-1",
          `Secrets live in **repo Settings → Secrets and variables → Actions** (or Environment secrets for per-env values):

\`\`\`yaml
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - run: npm run deploy
        env:
          RAILWAY_TOKEN: \${{ secrets.RAILWAY_TOKEN }}   # injected as env var
          API_KEY: \${{ secrets.API_KEY }}
\`\`\`

Rules:

- **\`secrets.NAME\`** references the stored value — it's masked in logs automatically
- **Scope narrowly** — set env vars at step/job/workflow level, only where needed
- **Environment secrets** — for staging vs prod values, use GitHub Environments with protection rules
- **Never echo them** — \`echo \${{ secrets.KEY }}\` is masked but transformations can leak; don't print secrets even for debugging
- **Rotate** — if a secret leaks (committed, logged), rotate it immediately; git history keeps it forever

\`\`\`yaml
# WRONG — secret visible to anyone with repo read access
env:
  API_KEY: sk_live_abc123

# RIGHT — stored in Settings, referenced by name
env:
  API_KEY: \${{ secrets.API_KEY }}
\`\`\``,
        ),
        question(
          "q-store",
          "secrets",
          "Where do GitHub Actions secrets live?",
          {
            settings: "Repo Settings → Secrets and variables → Actions — injected via secrets.NAME",
            yaml: "In the workflow YAML file",
            code: "In the source code",
          },
          "settings",
          "Secrets are stored encrypted in repo/environment settings — the YAML only references them by name.",
        ),
        question(
          "q-mask",
          "secrets",
          "GitHub masks secrets in logs — is echoing them safe?",
          {
            no: "No — masking covers exact values but transformations (base64, substrings) can leak parts",
            yes: "Yes — masking makes it safe",
            debug: "Only in debug mode it's unsafe",
          },
          "no",
          "Masking is best-effort — never print secrets; if debugging needs them, check the value elsewhere securely.",
          { difficulty: 2 },
        ),
        realCase(
          "secrets-case",
          "The API key in git history",
          "A developer committed .env.production with live Stripe keys 'temporarily'. They deleted the file in the next commit — but git history kept it. The key was live for 3 weeks before someone noticed.",
          "Production Stripe key exposed in repo history; potential fraud charges.",
          "Secrets committed to git — deletion doesn't remove history; the key stayed accessible.",
          "Rotated the key immediately, added .env* to .gitignore + a pre-commit secret scanner (gitleaks), and documented the rotation.",
        ),
        realCase(
          "node-case",
          "The workflow that only worked locally",
          "CI passed on the author's machine but failed for teammates — the author's global npm had drifted to newer package versions than the lockfile, so local lint passed while CI's fresh npm ci install failed on the locked versions.",
          "Green locally, red in CI — 'works on my machine' inside the pipeline itself.",
          "Environment drift — local node_modules had drifted from package-lock.json; npm ci in CI installed the locked versions which behaved differently.",
          "Switched local dev to npm ci + added engines/node-version pinning so local and CI run identical dependency trees.",
        ),
      ],
    },
    {
      id: "deploy",
      title: "Verify vs deploy: who does what",
      simpler:
        "The workflow is the inspector — it checks the package. Vercel/Railway is the delivery truck — it ships the verified package. You don't need the inspector to also drive.",
      blocks: [
        text(
          "deploy-1",
          `For a MERN app on Vercel + Railway, the division of labor:

\`\`\`
GitHub Actions workflow (verify):
  push/PR → checkout → npm ci → lint → test → build → green ✓

Vercel (frontend deploy):
  push to master → build → deploy dist/ → preview/prod URL
  (configured in Vercel dashboard, NOT in the workflow)

Railway (API deploy):
  push to master → npm install → npm start → api URL
  (configured in Railway dashboard, NOT in the workflow)
\`\`\`

The workflow's job ends at **green build** — it proves the code is sound. Platforms watch the repo independently and deploy on push. You do NOT need deploy steps in the workflow unless you're self-hosting (SSH to a VPS, kubectl, etc.).

When you DO add deploy steps: for self-hosted targets, use secrets for SSH keys/tokens, add environment protection rules (require approval for prod), and make deploy idempotent (safe to re-run).`,
        ),
        question(
          "q-who",
          "verify-vs-deploy",
          "In a Vercel+Railway MERN setup, what should the GitHub Actions workflow do?",
          {
            verify: "Verify only — lint, test, build green. Platforms handle deploy",
            deploy: "Deploy both frontend and API itself",
            both: "Verify AND deploy everything",
          },
          "verify",
          "Platforms auto-deploy on push — duplicating deploy logic in the workflow creates two sources of truth.",
        ),
        question(
          "q-selfhost",
          "verify-vs-deploy",
          "When would you add deploy steps to the workflow?",
          {
            self: "Self-hosted targets — VPS via SSH, Kubernetes, custom infra the platforms don't cover",
            always: "Always — it's required",
            never: "Never under any circumstances",
          },
          "self",
          "Managed platforms (Vercel/Railway) handle deploy; workflows deploy only for self-hosted/custom targets.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "advanced",
      title: "Beyond basics: caching, matrices, environments",
      simpler:
        "Once the basic pipeline works, three upgrades matter: dependency caching (speed), matrix builds (test multiple versions), and environments (staging vs prod secrets + approvals).",
      blocks: [
        text(
          "advanced-1",
          `Production-grade workflow features:

**Caching** — already in the basic setup via \`cache: npm\`, but you can cache build output too:

\`\`\`yaml
- uses: actions/cache@v4
  with:
    path: node_modules
    key: \${{ runner.os }}-npm-\${{ hashFiles('package-lock.json') }}
\`\`\`

**Matrix builds** — test across Node versions or OS:

\`\`\`yaml
strategy:
  matrix:
    node: [20, 22]
jobs:
  test:
    steps:
      - uses: actions/setup-node@v4
        with: { node-version: \${{ matrix.node }} }
\`\`\`

**Environments** — separate secrets + protection rules for staging/prod:

\`\`\`yaml
jobs:
  deploy-prod:
    environment: production   # requires approval if protection rules set
    steps:
      - run: ./deploy.sh
        env: { API_KEY: \${{ secrets.API_KEY }} }
\`\`\`

Environment secrets override repo secrets for that environment — staging gets staging DB, prod gets prod DB, and prod deploys can require manual approval.`,
        ),
        {
          id: "advanced-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Environment secret resolution",
          source: `// How secrets resolve: environment > repo > none
const repoSecrets = { API_KEY: "repo-level-key" };
const envSecrets = {
  staging: { API_KEY: "staging-key" },
  production: { API_KEY: "prod-key" },
};

function resolve(env) {
  return envSecrets[env]?.API_KEY || repoSecrets.API_KEY;
}

console.log("staging:", resolve("staging"));
console.log("production:", resolve("production"));
console.log("preview:", resolve("preview")); // falls back to repo`,
          output: [
            "staging: staging-key",
            "production: prod-key",
            "preview: repo-level-key",
          ],
        },
        question(
          "q-env-secrets",
          "env-scopes",
          "Environment secrets differ from repo secrets how?",
          {
            override: "Environment secrets override repo secrets for jobs targeting that environment",
            same: "They're identical",
            public: "Environment secrets are public",
          },
          "override",
          "environment: production pulls prod secrets; staging pulls staging — same secret NAME, different values per env.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Workflow YAML in .github/workflows for verify (lint/test/build) on push/PR",
      "secrets.NAME for all sensitive values — repo or environment scoped",
      "Pin node-version to match .node-version/engines",
      "Environments for staging/prod secret separation + approval gates",
    ],
    avoid: [
      "Secrets in workflow YAML or source code — use secrets store",
      "echo/print secrets even 'for debugging' — masking isn't perfect",
      "node-version: latest — pin to match the project",
      "Duplicating platform deploy logic in workflows for Vercel/Railway",
    ],
  },

  explain: {
    prompt: "How do GitHub Actions workflows and secrets work for a MERN app?",
    modelAnswer:
      "A workflow is a YAML file in .github/workflows triggered by events (on: push/pull_request/schedule). Jobs run ordered steps on fresh Ubuntu runners: actions/checkout gets the code, actions/setup-node installs Node (pin the version to match .node-version, never 'latest'), then run steps execute npm ci, lint, test, build — each gating the next. Secrets (API keys, tokens) are stored encrypted in repo Settings → Secrets and variables → Actions or in Environments for per-env values, and injected into steps via env: with secrets.NAME — never hardcode them in YAML (it's in git history forever), never echo them (masking is best-effort), and rotate immediately if leaked. For a MERN app on Vercel+Railway, the workflow's job is verify only — platforms auto-deploy on push, so duplicating deploy steps creates two sources of truth. Add deploy steps only for self-hosted targets (SSH, kubectl), using environment protection rules for prod approval gates. Advanced: npm caching for speed, matrix builds for multi-version testing, and environment-scoped secrets so staging and prod get different values under the same names.",
  },

  reviewQuestions: [
    reviewQuestion("r-yaml", "workflow-yaml", "Workflows live at…", { path: ".github/workflows/*.yml with on/jobs/steps", src: "src/workflows/", root: "Root directory" }, "path", "YAML files in .github/workflows define triggers and jobs."),
    reviewQuestion("r-secret", "secrets", "Secrets should be…", { store: "In repo/environment secrets, referenced via secrets.NAME", code: "In the YAML file", env: "In .env committed" }, "store", "Never in code — git history keeps them forever."),
    reviewQuestion("r-node", "steps", "setup-node version should be…", { pin: "Pinned to match .node-version/engines", latest: "latest", any: "Any version" }, "pin", "Reproducible builds need consistent Node everywhere."),
    reviewQuestion("r-who", "verify-vs-deploy", "For Vercel+Railway, workflow should…", { verify: "Verify only — platforms deploy on push", deploy: "Deploy everything itself", both: "Verify and deploy" }, "verify", "CI verifies; platforms release — don't duplicate."),
    reviewQuestion("r-env", "env-scopes", "Environment secrets…", { override: "Override repo secrets per environment (staging vs prod)", same: "Same as repo secrets", public: "Are public" }, "override", "Same NAME, different values per environment."),
  ],

  summary: [
    "Workflows = YAML in .github/workflows, triggered by on: events, run on fresh runners",
    "Steps: checkout → setup-node (pinned) → npm ci → lint → test → build",
    "Secrets in repo/environment settings → secrets.NAME — never in code or logs",
    "Environment secrets give staging/prod different values + approval gates",
    "Workflow verifies; Vercel/Railway deploy — don't duplicate",
    "Add deploy steps only for self-hosted targets",
  ],

  sources: [
    { label: "GitHub Actions — Documentation", url: "https://docs.github.com/en/actions" },
    { label: "GitHub Actions — Secrets", url: "https://docs.github.com/en/actions/security-guides/using-secrets-in-github-actions" },
    { label: "GitHub Actions — Environments", url: "https://docs.github.com/en/actions/deployment/targeting-different-environments/using-environments-for-deployment" },
  ],
};
