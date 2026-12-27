# Coding Challenges (the Arena)

> Written 2026-12-09. Verified in code the same day: `backend/modules/coding-challenges`, `src/features/coding-challenges`. Cheating defenses are in "Integrity" below; the layer test's are in `EXAM_INTEGRITY.md`. Where this sits among the tests: `EXAM_SYSTEM.md`.

## What it is

A catalog of small, auto-graded programming problems, each attached to a track and a layer. The learner writes code in the browser, runs the visible tests for free, then submits: the server runs hidden tests and decides. A first solve pays XP and records mastery evidence.

It is **practice, not a gate.** A challenge unlocks nothing, and passing one proves less than the layer test or the capstone.

About 210 are seeded today, mostly for `api-dev`, `mern`, `node-dev` and `web-game`, plus a set for JavaScript and one sample each in Python, Ruby, PHP, Java, C++ and Go.

## Flow

1. **Pick.** `/coding-challenges` (filters: track, layer, type, difficulty, tags, time, status), the daily challenge, or the layer progress ring in the sidebar.
2. **Start.** One attempt per learner per challenge, created or resumed. The draft autosaves on every edit.
3. **Solve.** Edit the starter file. The test file is read-only.
4. **Run.** Visible tests in a throwaway Web Worker. Free, unlimited, advisory.
5. **Hints.** Revealed one at a time. A hint may cost XP; the cost is set per hint.
6. **Submit.** The server runs the hidden tests. Pass means every hidden test passes.
7. **Explain (optional).** After a solve, explain the approach in 80–3000 characters; the AI scores four points and pays a small XP bonus once.

## Run vs Submit

| | Run (browser) | Submit (server) |
| --- | --- | --- |
| Where | `testRunner.worker.js`, one worker per run | `services/runnerService.js` (isolated-vm) or Judge0 |
| Tests used | The visible test file | `hiddenTests` / `hiddenCases`, never sent to the client |
| Cost | Free for us | Uses the daily submission quota |
| Authority | Advisory: fast feedback, can be faked | **The only result that counts**: XP, solved status, mastery |
| Timeout | 5 s hard kill from the hook | 64 MB and 5 s inside the isolate |

## Languages

| Languages | Where they run | Notes |
| --- | --- | --- |
| JavaScript, TypeScript | Local isolated-vm sandbox, against the JS hidden tests | Default. TypeScript has its types removed before grading, so a type error never fails a challenge |
| Python, Ruby, PHP, Java, C++, Go | Judge0, against data cases | Only for challenges that define `hiddenCases`. The starter for each language is generated from the challenge's one function spec |

## Grading rules

- **All-or-nothing.** Every hidden test must pass; there is no partial credit. Partial XP would make the economy incoherent, because hints are paid for in XP.
- **Hidden tests and the reference solution never leave the server.** Browse and detail responses strip them in the service layer, not the controller.
- **First solve pays; re-solves pay nothing.** Otherwise a solved challenge is an infinite XP faucet.
- **Hints charge atomically.** The XP charge and the reveal are separate conditional updates; if two requests race, the loser is refunded.
- **The server decides.** No route accepts a client score or a client pass. The submit route is rate-limited and quota-checked before any code runs.
- **A failed runner costs nothing.** If the sandbox is unavailable (production without `isolated-vm`), the learner gets a 503 and does not lose a submission.
- **Explain bonus:** four points at 0–2 each (approach, why it works, cost, edge cases); at least 60% pays 10 XP, once per challenge.

## Limits

| Limit | Value |
| --- | --- |
| Graded submissions per UTC day | 30 free, 300 pro (`submissionQuotaService.js`) |
| Attempts per challenge | 1 per learner, resumed (unique index on user + challenge) |
| Run timeout | 5 s, browser and server |
| Server sandbox | isolated-vm, 64 MB, fails closed in production |
| Explanation | 80–3000 chars; 4 points × 0–2; 10 XP once |

The daily cap applies even while billing is inert: it is abuse protection first, a plan perk second.

## XP

- **Earned on the first solve only.** The challenge's own `xp` is paid once per learner per challenge; a re-solve pays 0, so a solved problem cannot be farmed.
- **Spent on hints.** A hint's cost comes out of `xpTotal` with a guarded update, so the balance never goes negative; two racing reveals are refunded.
- **A small bonus for explaining:** 10 XP once, when the four-point explanation clears 60%.
- **Nothing else earns XP:** not a run, not a failed submission, not opening the problem.
- **Paid through the ledger.** `awardXp` (`backend/services/progress/xpService.js`) is the only writer. `userProgress.xpTotal` is the balance; `xpAwards` explains every point.
- **Later:** bonus XP for the daily challenge (needs fresh content every week, and the Arena is outside pilot scope), a small payout for an approved proposal (admin review already exists), and a weekly opt-in leaderboard on top of today's per-layer board.
- **Never:** XP that buys a skip, an extra exam attempt or a hint inside an exam, or XP bought with money. XP measures effort, never proof.

## Data

- `challenges`: the problem, rubric-free reference `solution`, `hiddenTests` or `hiddenCases`, hints with their XP cost, `starterFiles`, `functionSpec`.
- `challenge_attempts`: draft files, hints revealed, XP spent, last result, explanation.
- `challengeResults`: solved status per learner and challenge; feeds the leaderboard, progress rings and streaks.
- `challenge_integrity`: first-solve review flags, kept apart from the attempt so they never reach the learner.
- `submission_usage`: the atomic daily counter, TTL-cleaned.
- Events: attempt started, submission graded, challenge solved, explanation graded.

## Integrity

- The problem statement can't be selected or copied (`NoCopy`).
- A **first passing** submission is flagged when a paste of 200+ characters was reported, or when the code was added faster than anyone can type (measured by the server from the attempt's start time).
- Flags **never** change the verdict or the XP. Both signals have innocent explanations, so they mark a solve for a human to look at.
- The real defense is the hidden test set: editing the visible test file cannot manufacture a pass.
- Not stopped: a second device, an AI writing the solution, or a modified client that never reports pastes. This is why a challenge is practice and cannot unlock anything.

## Code layout

```text
src/features/coding-challenges/
  CodingChallenges.jsx      /coding-challenges: catalog, filters, leaderboard
  ChallengeArena.jsx        /coding-challenges/:id: problem, editor, run, submit
  pages/                    propose a challenge, admin review of proposals
  components/arena/         ProblemPanel, CodePanel, HintsPanel, SubBar, ExplainSolution
  components/catalog/       hero, filters, cards, progress, leaderboard
  hooks/                    useCodeRunner (browser), useArenaSubmit, useArenaHints
  lib/testRunnerCore.js     the test globals the visible and hidden tests use
  lib/testRunner.worker.js  the throwaway worker
  lib/integrityFlags.js     client-side counters sent with a submission
  lib/statuses.js           solved / in-progress labels

backend/modules/coding-challenges/
  index.js                  the module's only entry point
  routes/                   catalog, attempts, submissions, proposals
  services/challengeService.js    catalog reads; strips answers
  services/attemptService.js      start/resume, autosave, paid hints
  services/submissionService.js   the authority: hidden tests, XP, flags
  services/runnerService.js       isolated-vm sandbox (fails closed)
  services/judgeRunnerService.js  Judge0 for the other six languages
  services/submissionQuotaService.js  atomic daily cap
  services/explanationService.js  AI-graded "explain your solution" bonus
  lib/integrityFlags.js     pure flag rules, unit-tested

shared/challengeLanguages.js   language list, starters, judge eligibility
shared/challengeExplain.js     the four explanation points and the bonus
```

## What is needed

1. **An admin screen for `challenge_integrity`.** Flags are stored and nothing reads them today.
2. **One integrity event shape** shared with the capstone and voice exam (`EXAM_SYSTEM.md`, item 2), so one review screen can read all of them.
3. **Flag thresholds from pilot data.** 200 characters and 10 chars/second are guesses.
4. **Say which languages a challenge offers.** Judge languages depend on data cases; the picker should not imply every challenge supports every language.
5. **More challenge supply.** Four tracks carry almost all of it.
6. **A hint-spend policy.** Hints draw from the same XP balance the learner earns; there is no daily cap.
7. **Pass rate per challenge** from events, so a test nobody passes is found and fixed.

## Not needed now

Anti-cheat that blocks copying a solution out, webcam checks, a separate desktop app, or making a challenge gate progression. The layer test and the capstone are where honesty is enforced.
