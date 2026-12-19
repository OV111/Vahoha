// Same shape as rest-design.js (learn_topics). CI vs CD concepts and the
// GitHub Actions workflow that ties them together for a MERN app.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ci-cd-basics",
  title: "CI vs CD: continuous integration and deployment",
  mystery: "'It worked on my machine' shipped to production three times in one sprint — because integration only happened when someone manually deployed on Friday, and nobody had run the combined code together until then.",
  minutes: 30,
  lang: "js",
  requires: ["jest-basics", "test-coverage"],

  shortAnswer:
    "CI (continuous integration) automatically builds and tests every change — on every push/PR — so integration bugs surface immediately instead of at release time. CD (continuous delivery/deployment) automatically releases verified changes to an environment — staging on merge, production on approval or tag. CI answers 'does it work together?'; CD answers 'how does it get to users safely?'. They chain: green CI gates the deploy.",

  ideas: [
    { id: "ci-def", text: "CI = every push/PR triggers build + test automatically — integration happens continuously, not at release" },
    { id: "cd-def", text: "CD = verified changes deploy automatically — continuous delivery (manual prod approval) or continuous deployment (auto to prod)" },
    { id: "integration-bugs", text: "CI exists because merging code that was never tested together is where 'works on my machine' bugs are born" },
    { id: "pipeline", text: "A pipeline is ordered steps: install → lint → test → build → deploy — each gates the next" },
    { id: "green-gate", text: "Deploy only on green CI — a failing test must block the release, not warn and continue" },
    { id: "trunk-based", text: "CI pushes toward trunk-based development: small frequent merges keep the integrated state healthy" },
  ],

  misconceptions: [
    {
      id: "ci-is-cd",
      belief: "CI and CD are the same thing — continuous something",
      correction: "CI is about INTEGRATION (build+test every change); CD is about DELIVERY (release to environments). You can have CI without CD (tests run, deploys manual) — they're different stages.",
    },
    {
      id: "ci-slow",
      belief: "CI is a nice-to-have that slows down development",
      correction: "CI catches integration bugs at commit time instead of release time — the 10 minutes it costs per push saves hours of 'it worked yesterday' debugging. Slow CI is a pipeline problem, not a CI problem.",
    },
    {
      id: "deploy-anyway",
      belief: "If tests fail you can still deploy — just this once",
      correction: "A red pipeline means the integrated code is broken — deploying it ships the bug. The gate exists precisely for this moment; bypass it only for genuine emergencies with a rollback plan.",
    },
    {
      id: "big-bang",
      belief: "Integrate once at release — CI is overkill for small teams",
      correction: "The longer code stays unintegrated, the worse the merge. Small teams benefit MOST from CI — one bad merge can take down the only production app.",
    },
  ],

  sections: [
    {
      id: "defs",
      title: "CI vs CD, precisely",
      simpler:
        "CI is the daily standup where everyone's code gets checked together; CD is the delivery truck that ships the verified package. You can have the standup without the truck (manual releases), but the truck shouldn't leave without the standup.",
      blocks: [
        text(
          "defs-1",
          `The two are distinct stages of the same pipeline:

**CI — Continuous Integration:**
- Trigger: every push to any branch + every PR
- Does: checkout → install → lint → test → build
- Answers: 'does this code work TOGETHER with everything else?'
- Output: green/red status on the commit/PR

**CD — Continuous Delivery/Deployment:**
- Trigger: green CI on the target branch (or manual approval)
- Does: deploy to staging → (approval) → deploy to production
- Answers: 'how do verified changes reach users safely?'
- Output: live deployment + rollback path

\`\`\`
PR opened → CI runs (lint+test) → green → merge allowed
Merge to main → CI runs again → green → CD deploys to staging/prod
\`\`\`

Continuous **delivery** stops before prod (human approves); continuous **deployment** goes all the way automatically. Most teams start with delivery.`,
        ),
        question(
          "q-ci",
          "ci-def",
          "What does CI actually do on every push?",
          {
            test: "Builds and tests the integrated code automatically — surfaces merge bugs immediately",
            deploy: "Deploys to production",
            review: "Reviews the code quality manually",
          },
          "test",
          "CI = automated build+test on every change. CD is the separate deploy stage that follows green CI.",
        ),
        question(
          "q-delivery",
          "cd-def",
          "Continuous delivery vs continuous deployment?",
          {
            approve: "Delivery stops before prod for manual approval; deployment goes automatic all the way",
            same: "They're identical",
            staging: "Delivery deploys staging only",
          },
          "approve",
          "Delivery = automated up to prod with a human gate; deployment = fully automatic to prod.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "pipeline",
      title: "The pipeline: ordered gates",
      simpler:
        "A pipeline is an airport security line — each station checks something different, and missing your flight at any station means you don't board. A failing test is a missed flight: no deploy.",
      blocks: [
        text(
          "pipeline-1",
          `A typical MERN CI/CD pipeline:

\`\`\`
1. checkout        — get the code
2. install         — npm ci (reproducible, lockfile-based)
3. lint            — eslint must pass (0 errors)
4. unit tests      — jest, fast feedback
5. integration     — supertest + memory DB
6. build           — vite build must succeed
7. deploy staging  — auto on main merge
8. deploy prod     — manual approval or auto on tag
\`\`\`

Each step **gates** the next — a lint failure stops before tests even run (fast feedback); a test failure stops before build; a build failure stops before deploy. This ordering is deliberate: cheap checks first, expensive/dangerous last.

Key principle: **the pipeline IS the integration** — every step runs on the merged result, not individual branches in isolation. That's what 'continuous integration' means mechanically.`,
        ),
        {
          id: "pipeline-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Pipeline as a gate chain",
          source: `// Each stage only runs if all previous passed
const stages = ["lint", "unit", "integration", "build", "deploy"];
const results = { lint: "pass", unit: "pass", integration: "fail", build: "skip", deploy: "skip" };

let blocked = false;
for (const s of stages) {
  const r = results[s];
  console.log(s.padEnd(12), blocked ? "skipped (upstream failed)" : r);
  if (r === "fail") blocked = true;
}`,
          output: [
            "lint         pass",
            "unit         pass",
            "integration  fail",
            "build        skipped (upstream failed)",
            "deploy       skipped (upstream failed)",
          ],
        },
        question(
          "q-order",
          "pipeline",
          "Why does lint run before tests in the pipeline?",
          {
            cheap: "Cheap checks first — lint fails in seconds, tests take minutes; fast feedback on obvious problems",
            required: "It's required order",
            random: "No reason — order doesn't matter",
          },
          "cheap",
          "Order stages by cost: fast checks (lint) before slow ones (tests/build) so failures surface quickly.",
        ),
        question(
          "q-gate",
          "green-gate",
          "Tests fail on a PR but the deploy step is configured to 'continue on error'. What happens?",
          {
            ships: "Broken code deploys — the gate is decorative",
            blocked: "Deploy is blocked — that's the point of the gate",
            warn: "A warning is logged but deploy proceeds anyway",
          },
          "ships",
          "continue-on-error defeats the gate — a red pipeline must block deploy or the whole point is lost.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "why",
      title: "Why it matters: integration bugs",
      simpler:
        "Two developers each test their own code — it works. They merge — it breaks. CI is the referee that runs the COMBINED code before it reaches production, not after.",
      blocks: [
        text(
          "why-1",
          `The 'works on my machine' problem CI solves:

\`\`\`
Dev A: adds GET /api/users — works on their branch
Dev B: adds auth middleware — works on their branch
Both merge → auth middleware runs BEFORE the route → /api/users returns 401 for everyone
\`\`\`

Neither branch was broken alone — the INTEGRATION was. Without CI, this surfaces when someone deploys (or worse, when a user reports it). With CI, the merged result is built+tested on every push, and the 401 test fails immediately.

CI's deeper value: it makes **the main branch always deployable**. Trunk-based development depends on this — you can't merge 5 times a day if each merge risks breaking main for everyone else.

\`\`\`js
// The class of bug CI catches that unit tests miss:
// route mounting order, middleware conflicts, env var mismatches,
// shared-state collisions — all 'works alone, breaks together' issues`,
        ),
        realCase(
          "why-case",
          "The Friday deploy that broke prod",
          "A team merged 12 PRs over a week without CI — each tested in isolation. Friday's deploy combined them for the first time: a new auth middleware ran before a public route, and a renamed env var broke the payment webhook. Production was down 3 hours.",
          "12 individually-green changes combined into a broken production deploy.",
          "No continuous integration — code was never tested together until deploy day.",
          "Set up CI (lint+test on every PR); the same 12 changes would have failed on the second PR's pipeline, not Friday's deploy.",
        ),
        question(
          "q-integration",
          "integration-bugs",
          "What class of bugs does CI catch that per-branch testing misses?",
          {
            merge: "Integration bugs — code that works alone but breaks when combined (middleware order, route conflicts, env mismatches)",
            unit: "Unit test failures",
            style: "Code style issues",
          },
          "merge",
          "CI tests the MERGED result — that's what 'integration' means. Per-branch tests can't see cross-branch conflicts.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "setup",
      title: "Setting up CI/CD for MERN",
      simpler:
        "You don't build a pipeline — you declare one. A YAML file in .github/workflows says 'on every push, do these steps' and GitHub runs it. The platform (Vercel/Railway) handles deploy; the workflow handles verify.",
      blocks: [
        text(
          "setup-1",
          `The minimal CI workflow for a MERN app:

\`\`\`yaml
# .github/workflows/ci.yml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run lint          # gate 1
      - run: npm test              # gate 2 (unit + integration)
      - run: npm run build         # gate 3 — must compile
\`\`\`

CD is usually **platform-native** — Vercel deploys frontend on push to master, Railway deploys API — you don't write deploy steps in the workflow; you configure the platforms. The workflow's job is VERIFY (lint/test/build green); the platform's job is RELEASE (deploy on green).

For staging-first CD: add a staging branch or environment protection rules so prod deploys need approval.`,
        ),
        question(
          "q-split",
          "pipeline",
          "In a typical MERN setup, who does the deploy — the CI workflow or the platform?",
          {
            platform: "The platform (Vercel/Railway) — CI verifies, platform releases",
            workflow: "The CI workflow deploys everything",
            manual: "Manual deploys always",
          },
          "platform",
          "CI workflow = verify (lint/test/build); Vercel/Railway = release (auto-deploy on green). Separation of concerns.",
        ),
        question(
          "q-trunk",
          "trunk-based",
          "Why does CI enable trunk-based development?",
          {
            always: "Because main is always tested and deployable — small frequent merges stay safe",
            big: "It forces big-bang releases",
            slow: "It slows down merging",
          },
          "always",
          "CI keeps main green — you can merge often without fearing the integrated result is broken.",
        ),
        {
          id: "trunk-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Merge frequency vs integration risk",
          source: `// Big-bang: 10 branches merge at once — high conflict + bug risk
const bigBang = { branches: 10, testedTogether: false, risk: "high" };

// Trunk-based: merge daily, CI verifies each — low risk per merge
const trunk = { mergesPerDay: 5, ciVerified: true, risk: "low" };

console.log("big-bang risk:", bigBang.risk, "| trunk risk:", trunk.risk);
console.log("trunk merges/day:", trunk.mergesPerDay, "— each CI-verified");`,
          output: [
            "big-bang risk: high | trunk risk: low",
            "trunk merges/day: 5 — each CI-verified",
          ],
        },
        realCase(
          "setup-case",
          "The workflow that tested nothing",
          "A team's CI ran npm test but the test script pointed at a directory with no tests — '0 tests passed' counted as success. Coverage of actual code was zero for months.",
          "CI was green while testing nothing — false confidence.",
          "The test script/config was misconfigured — CI verified the pipeline ran, not that tests existed.",
          "Fixed the test path, added a 'tests found > 0' assertion to CI, and set a coverage floor so empty runs can't pass.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "CI on every push/PR: checkout → install → lint → test → build",
      "CD via platform auto-deploy on green main (Vercel/Railway)",
      "Staged delivery: staging auto, prod on approval/tag",
      "Fail the pipeline on any red step — no continue-on-error for tests",
    ],
    avoid: [
      "Deploying on red CI — the gate exists for this",
      "CI that runs but tests nothing (verify tests actually execute)",
      "Manual integration 'once a sprint' — that's the big-bang anti-pattern",
      "Slow pipelines nobody runs locally — optimize stage order",
    ],
  },

  explain: {
    prompt: "What are CI and CD, and how do they differ?",
    modelAnswer:
      "CI (continuous integration) automatically builds and tests every change on every push/PR — it answers 'does this code work together with everything else?' by running the merged result through lint, tests, and build on each commit. CD (continuous delivery/deployment) automatically releases verified changes — delivery stops before prod for manual approval, deployment goes all the way automatically. They're sequential stages: green CI gates the deploy. CI exists because code tested only in isolation breaks when integrated — middleware order conflicts, route collisions, env mismatches — the 'works on my machine' class of bugs that surface at release without it. A pipeline orders stages cheap-to-expensive (lint → unit → integration → build → deploy) so each gates the next. In practice for MERN: a GitHub Actions workflow handles verify (npm ci, lint, test, build), while Vercel/Railway handle release (auto-deploy on green main) — separation of concerns. The goal is a main branch that's always deployable, enabling trunk-based development.",
  },

  reviewQuestions: [
    reviewQuestion("r-ci", "ci-def", "CI does what on every push?", { test: "Build+test the integrated code automatically", deploy: "Deploy to prod", review: "Manual review" }, "test", "CI = automated verification of merged code."),
    reviewQuestion("r-cd", "cd-def", "CD is…", { release: "Automated release of verified changes to environments", test: "Running tests", build: "Building code" }, "release", "CD = delivery/deployment stage after green CI."),
    reviewQuestion("r-gate", "green-gate", "Tests fail but deploy continues — problem?", { yes: "Gate defeated — broken code ships", no: "Fine — tests are advisory", maybe: "Depends" }, "yes", "Red pipeline must block deploy or CI is decorative."),
    reviewQuestion("r-integration", "integration-bugs", "CI catches bugs that per-branch tests miss — like…", { merge: "Middleware order/route conflicts when code combines", unit: "Unit failures", style: "Lint errors" }, "merge", "CI tests the integrated result, not isolated branches."),
    reviewQuestion("r-split", "pipeline", "Who deploys in a typical MERN CI/CD setup?", { platform: "Vercel/Railway auto-deploy on green; workflow verifies", workflow: "The workflow deploys", manual: "Manual always" }, "platform", "CI verifies; platforms release."),
  ],

  summary: [
    "CI = build+test every change automatically; CD = release verified changes",
    "Delivery stops before prod for approval; deployment is fully automatic",
    "CI catches integration bugs — code that works alone but breaks combined",
    "Pipeline: cheap checks first (lint) → expensive last (deploy); each gates the next",
    "Green CI must gate deploy — never continue-on-error for tests",
    "MERN split: GitHub Actions verifies, Vercel/Railway releases",
  ],

  sources: [
    { label: "Martin Fowler — Continuous Integration", url: "https://martinfowler.com/articles/continuousIntegration.html" },
    { label: "GitHub Actions — Docs", url: "https://docs.github.com/en/actions" },
    { label: "Trunk Based Development", url: "https://trunkbaseddevelopment.com/" },
  ],
};
