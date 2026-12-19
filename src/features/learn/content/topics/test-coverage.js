// Same shape as jest-basics.js (learn_topics). Coverage measurement and CI
// integration for the MERN testing layer.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "test-coverage",
  title: "Coverage reports and CI gates",
  mystery: "Coverage showed 94% — and a critical checkout bug shipped anyway. The uncovered 6% was exactly the payment retry logic nobody ever executed. What did coverage measure?",
  minutes: 30,
  lang: "js",
  requires: ["jest-basics"],

  shortAnswer:
    "jest --coverage instruments your code and reports statements/branches/functions/lines percentages via Istanbul. Coverage tells you what RAN, not what's CORRECT — a high number with weak assertions is worthless. Use it to find untested paths (the uncovered red lines), not as a vanity metric. Gate CI on a floor (e.g. 70%) to prevent regression, and treat uncovered critical paths — payments, auth, data loss — as bugs regardless of the percentage.",

  ideas: [
    { id: "what-it-is", text: "Coverage = which lines/branches/functions executed during tests — instrumentation counts execution, not correctness" },
    { id: "four-metrics", text: "Statements, branches, functions, lines — branch coverage is usually lowest and most valuable (untested if/else paths)" },
    { id: "not-correctness", text: "100% coverage with weak assertions proves nothing — coverage measures execution, not verification" },
    { id: "find-gaps", text: "Use the report to find untested PATHS — uncovered branches are where bugs hide" },
    { id: "ci-gate", text: "A coverage floor in CI prevents regression — but set it at 'don't get worse', not an arbitrary high number" },
    { id: "critical-paths", text: "Payments, auth, data deletion deserve 100% regardless of the global average" },
  ],

  misconceptions: [
    {
      id: "coverage-goal",
      belief: "The goal is 100% coverage — chase the number",
      correction: "Coverage is a map, not a score. 100% with assert(true) tests is theater. Aim for meaningful coverage of critical paths; the number follows.",
    },
    {
      id: "covered-tested",
      belief: "If a line is covered, it's tested",
      correction: "Covered means it EXECUTED — it could have run with wrong inputs, wrong assertions, or been skipped mid-branch. Coverage ≠ correctness.",
    },
    {
      id: "exclude-files",
      belief: "Exclude hard-to-test files from coverage to hit the target",
      correction: "Excluding files hides real gaps. If a file can't be tested, that's a design problem (untestable code) — fix the design or accept the gap honestly.",
    },
    {
      id: "one-shot",
      belief: "Run coverage once at the end — it's a final check",
      correction: "Coverage in CI on every PR catches untested NEW code before merge. As a post-hoc report it only tells you what you already shipped.",
    },
  ],

  sections: [
    {
      id: "metrics",
      title: "What coverage actually measures",
      simpler:
        "Coverage is a security camera log — it shows which hallways were walked through, not whether anyone locked the doors.",
      blocks: [
        text(
          "metrics-1",
          `Jest uses Istanbul to instrument code and report four metrics:

| Metric | Counts | Typical gap |
| --- | --- | --- |
| **Statements** | Executable lines run | Untouched functions |
| **Branches** | if/else, ternary, &&/|| paths taken | The 'else' nobody hits |
| **Functions** | Functions called at least once | Dead code, error handlers |
| **Lines** | Physical lines executed | ≈ statements |

\`\`\`
if (user.isAdmin) { doAdmin(); } else { doUser(); }
// covering only the 'if' = 50% branch coverage
// the 'else' path is completely untested
\`\`\`

Branch coverage is usually the lowest and most valuable — it reveals untested decision paths. A function can be 100% line-covered while its error branch never ran.`,
        ),
        {
          id: "metrics-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Branch coverage gap, simulated",
          source: `// Only the 'admin' path is tested — 'user' path is uncovered
function access(user) {
  if (user.isAdmin) return "full";
  return "limited"; // ← never runs in tests
}

const tested = [access({ isAdmin: true })];
console.log("covered paths:", tested.length, "of 2");
console.log("uncovered return:", '"limited" never executed');`,
          output: [
            'covered paths: 1 of 2',
            'uncovered return: "limited" never executed',
          ],
        },
        question(
          "q-branch",
          "four-metrics",
          "A function has if/else — tests only exercise the 'if'. What's uncovered?",
          {
            else: "The else branch — branch coverage < 100%",
            nothing: "Nothing — the function was called",
            line: "The whole function",
          },
          "else",
          "Line/function coverage can be 100% while branch coverage exposes the untested else path.",
          { difficulty: 2 },
        ),
        question(
          "q-metrics",
          "what-it-is",
          "Coverage percentage tells you…",
          {
            ran: "Which code paths executed during tests — NOT whether they're correct",
            correct: "The code is correct",
            secure: "The code is secure",
          },
          "ran",
          "Coverage = execution map. Correctness requires assertions; security requires threat modeling.",
        ),
      ],
    },
    {
      id: "gaps",
      title: "Reading the report: finding real gaps",
      simpler:
        "The coverage report is a weather map of your codebase — red means 'never exercised', and the red spots cluster exactly where bugs breed: error handlers, edge cases, permission checks.",
      blocks: [
        text(
          "gaps-1",
          `Generate and read the report:

\`\`\`
npx jest --coverage
# or: npm test -- --coverage
\`\`\`

Outputs: terminal table + \`coverage/lcov-report/index.html\` (open in browser — click any file to see line-by-line highlighting: green = covered, red = never ran, yellow = partial branch).

What to look for:

- **Red error handlers** — catch blocks, 500 responses, retry logic. Untested error paths are where production surprises live.
- **Yellow partial branches** — an if with only one side tested.
- **Entire red files** — either dead code (delete it) or untestable design (refactor).
- **Critical paths at 0%** — auth, payments, deletes. These aren't 'gaps', they're incidents waiting.

\`\`\`
// jest.config — exclude noise from the report
collectCoverageFrom: [
  'src/**/*.js',
  '!src/**/*.test.js',
  '!src/main.jsx',      // entry point — not unit-testable
]`,
        ),
        question(
          "q-find",
          "find-gaps",
          "The most valuable thing in a coverage report is…",
          {
            red: "The uncovered paths — especially error handlers and edge cases",
            total: "The total percentage number",
            green: "The green lines",
          },
          "red",
          "The number is vanity; the red/yellow paths show where bugs can hide untested.",
        ),
        realCase(
          "gaps-case",
          "The 94% that shipped a payment bug",
          "Coverage showed 94% — the uncovered lines were the payment retry/fallback logic. A Stripe timeout in production hit exactly that path for the first time ever.",
          "Payments failed silently for 2 hours; the 'well-tested' code had never run its error path.",
          "High global coverage masked 0% coverage on the critical error-handling branch.",
          "Added targeted tests for the retry path (mock Stripe failures), enforced 100% on the payments module specifically.",
        ),
      ],
    },
    {
      id: "ci",
      title: "CI gates and coverage thresholds",
      simpler:
        "A coverage threshold is the 'minimum grade' on the fridge — it doesn't make the food better, but it stops it from rotting further. Set it at 'don't regress', not at 'perfect'.",
      blocks: [
        text(
          "ci-1",
          `Configure thresholds in Jest config:

\`\`\`js
// jest.config.js
module.exports = {
  collectCoverageFrom: ["src/**/*.js", "!src/**/*.test.js"],
  coverageThreshold: {
    global: {
      statements: 70,
      branches: 65,
      functions: 70,
      lines: 70,
    },
    // stricter on critical modules
    "./src/payments/**": { statements: 95, branches: 90 },
    "./src/auth/**": { statements: 95, branches: 90 },
  },
};
\`\`\`

In CI (GitHub Actions):

\`\`\`yaml
- run: npm test -- --coverage
# Jest exits non-zero if below threshold → PR check fails
\`\`\`

Rules for sane thresholds:

- Set the floor at **current coverage minus a small margin** — 'don't get worse', not an aspirational target nobody can reach.
- **Critical modules get higher floors** — payments/auth/deletes deserve near-100%.
- Never lower a threshold to make CI pass — that defeats the gate. Add tests or consciously accept the gap.
- Coverage on NEW code matters most — a PR that adds untested code should fail review regardless of global %.`,
        ),
        question(
          "q-threshold",
          "ci-gate",
          "Where should the global coverage floor be set?",
          {
            current: "At current coverage (or just below) — prevent regression, not chase perfection",
            hundred: "At 100% — always",
            zero: "At 0% — it's just informational",
          },
          "current",
          "A floor at current level stops decline; 100% is unachievable theater; 0% gates nothing.",
          { difficulty: 2 },
        ),
        question(
          "q-critical",
          "critical-paths",
          "Payments module at 80% coverage while global is 90%. Action?",
          {
            raise: "Raise the payments threshold to ~95% and add tests for its uncovered paths",
            ok: "Fine — global average is good",
            lower: "Lower global threshold to match",
          },
          "raise",
          "Critical paths deserve stricter floors than the global average — risk isn't evenly distributed.",
        ),
        {
          id: "ci-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Coverage math: what 'executed' means",
          source: `// Coverage counts execution — it says nothing about assertions
let executed = 0, asserted = 0;

function riskyPath(input) {
  executed++;
  if (input > 0) return "positive";
  return "non-positive"; // branch never taken in tests
}

// A test that calls it — line covered
riskyPath(5);
// ...but no assertion on the return value
asserted += 0;

console.log("lines executed:", executed, "| assertions made:", asserted);`,
          output: ["lines executed: 1 | assertions made: 0"],
        },
        question(
          "q-notcorrect",
          "not-correctness",
          "A test calls riskyPath(5) but never asserts the return value. Coverage shows…",
          {
            covered: "The line as covered — execution happened, correctness unverified",
            fail: "Coverage fails — no assertion",
            partial: "50% covered",
          },
          "covered",
          "Coverage instruments execution only — a test with no assertions still 'covers' the lines it runs.",
          { difficulty: 3 },
        ),
        realCase(
          "ci-case",
          "The threshold that caught the regression",
          "A refactor dropped branch coverage from 72% to 61% — the global threshold (65%) failed CI on the PR. Without it, three untested error paths would have merged.",
          "CI blocked the PR; the team added tests for the missing branches before merge.",
          "A coverage floor at 'don't regress' caught untested new code at PR time.",
          "Kept the threshold; added the missing branch tests — coverage back above floor, PR merged.",
        ),
      ],
    },
    {
      id: "practice",
      title: "Coverage in practice",
      simpler:
        "Run it, read the red, test the paths that matter, gate the floor — coverage is a habit, not a milestone.",
      blocks: [
        text(
          "practice-1",
          `The weekly rhythm:

1. **Run** \`npm test -- --coverage\` — open \`coverage/lcov-report/index.html\`
2. **Sort by lowest coverage** — start with files/branches most likely to hide bugs
3. **Prioritize**: error handlers > edge cases > happy paths > utilities
4. **Test the path, not the line** — a test that hits the else branch matters more than one that re-hits the if
5. **Gate in CI** — threshold prevents silent regression on every PR

\`\`\`js
// What 'testing the path' looks like
// NOT: expect(fn()).toBeTruthy() — executes lines, verifies nothing
// YES: cover the branch AND assert its outcome
it("rejects expired tokens", async () => {
  const res = await verifyToken(expiredToken);
  expect(res.valid).toBe(false);  // the else path ran AND it's correct
});
\`\`\``,
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "jest --coverage to find untested paths (red/yellow in the HTML report)",
      "Branch coverage as the primary gap-finder",
      "CI thresholds set at current-minus-margin to prevent regression",
      "Higher floors on critical modules (payments, auth, deletes)",
    ],
    avoid: [
      "Chasing 100% — coverage measures execution, not correctness",
      "Excluding hard files to hit the number",
      "Lowering thresholds to make CI pass",
      "Treating the global % as meaningful when critical paths are red",
    ],
  },

  explain: {
    prompt: "How do coverage reports work and how should you use them?",
    modelAnswer:
      "jest --coverage uses Istanbul to instrument code and report four metrics — statements, branches, functions, lines — showing which paths executed during tests. Coverage measures execution, not correctness: a line can be covered with wrong assertions or skipped mid-branch. Read the HTML report (coverage/lcov-report/index.html) for line-by-line red/yellow/green highlighting and sort by lowest coverage to find real gaps — error handlers, edge cases, permission checks cluster there. Branch coverage is usually lowest and most valuable because it exposes untested if/else paths. Use coverage to find untested PATHS, not as a score: prioritize error handling and critical flows (payments, auth, deletes) for near-100% regardless of global average. Gate CI with coverageThreshold set at current-minus-margin — 'don't regress' — with stricter floors on critical modules. Never lower thresholds to pass CI or exclude files to hit a number; that defeats the gate.",
  },

  reviewQuestions: [
    reviewQuestion("r-metric", "four-metrics", "Which coverage metric exposes untested if/else paths?", { branch: "Branch coverage", lines: "Line coverage", funcs: "Function coverage" }, "branch", "Branches track each side of conditionals."),
    reviewQuestion("r-correct", "not-correctness", "100% coverage means…", { ran: "All code executed — says nothing about correctness", correct: "Code is correct", secure: "Code is secure" }, "ran", "Coverage = execution map, not verification."),
    reviewQuestion("r-find", "find-gaps", "Best use of the coverage report?", { gaps: "Find uncovered paths — error handlers, edge cases", total: "Read the total %", green: "Count green lines" }, "gaps", "Red/yellow paths show where bugs hide."),
    reviewQuestion("r-gate", "ci-gate", "Coverage threshold should be…", { floor: "Current coverage minus margin — prevent regression", hundred: "100%", zero: "0%" }, "floor", "Gate 'don't get worse', not perfection."),
    reviewQuestion("r-critical", "critical-paths", "Payments at 80% while global is 90% → ?", { raise: "Raise payments threshold + add tests", ok: "Accept it", lower: "Lower global" }, "raise", "Critical paths get stricter floors."),
  ],

  summary: [
    "Coverage = which paths executed, not whether they're correct",
    "Four metrics: statements, branches, functions, lines — branch is the gap-finder",
    "Read the HTML report for red/yellow paths — error handlers and edge cases cluster there",
    "Critical modules (payments, auth) deserve near-100% regardless of global %",
    "CI threshold = 'don't regress' floor, not a vanity target",
    "Never exclude files or lower thresholds to pass — that defeats the gate",
  ],

  sources: [
    { label: "Jest — Coverage", url: "https://jestjs.io/docs/configuration#collectcoverage-boolean" },
    { label: "Istanbul — Coverage Concepts", url: "https://istanbul.js.org/" },
    { label: "GitHub Actions — Jest coverage gate", url: "https://docs.github.com/en/actions" },
  ],
};
