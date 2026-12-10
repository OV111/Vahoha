# Capstone and Defense

> Written 2026-12-09. Verified in code the same day: `backend/modules/capstone`, `src/features/capstone`. Cheating defenses are in "Integrity" below; the layer test's are in `EXAM_INTEGRITY.md`. Where this sits among the tests: `EXAM_SYSTEM.md`.

## What it is

The final project of a track. The learner builds a real repository, submits the link, passes automated checks, an AI rubric review and a timed typed defense about their own code. A pass issues a **certificate** and pays 300 XP.

It is the strongest proof the product has, and the wording stays honest: the certificate says **"AI-reviewed"**, never "verified" or "proctored". The learner can be helped by another AI during the typed defense.

## Flow

| # | Stage | Status | What happens |
| --- | --- | --- | --- |
| 1 | Eligible? | — | Every required layer of the track has a passed exam; a brief exists; no attempt is open; not already passed; under the attempt cap; cooldown over |
| 2 | Start | `started` | The latest brief is used and one twist from its pool is assigned to this attempt |
| 3 | Build | `started` | The learner builds a public GitHub repo on their own connected account |
| 4 | Submit | `checking` → `submitted` | Automated checks run on the repo. A failed check sends them back to `started`; **no attempt is used up** |
| 5 | Review | `reviewing` | The AI scores the rubric at the pinned commit; the server computes the weighted total |
| 6 | Defense | `defense` | 5 questions about their own files, one at a time, 3 minutes each, typed |
| 7 | Result | `passed` / `failed` | Pass: certificate plus 300 XP. Fail: 72 h cooldown and the attempt is used |

Eligibility reads `exam_attempts`, never `userProgress.completedLayers`: the roadmap has a "mark complete" toggle a learner can click without proving anything.

`checking` and `reviewing` are short locks. A lock older than its stale window is treated as a crashed request, so nobody is stuck, and an infrastructure error during the review releases the attempt back to `submitted` without costing it.

## The brief and the twist

Seeded per track (`backend/seeders/capstones/`). A brief carries the project summary, requirements (some with an automated `check`), and a weighted rubric of criteria scored 0–4.

- The **latest** brief is used when an attempt starts, so editing a brief never changes an attempt already in flight.
- The **twist** is assigned at start from the brief's pool and is part of the requirements; a missing twist lowers Correctness.
- Weights, pass marks and the twist pool stay server-side and leave only through `lib/publicView.js`.

## Automated checks (no LLM)

`lib/autoChecks.js` is pure: the service gathers facts from GitHub and Mongo, this module judges them.

**A failed check rejects the submission** (the learner fixes it and resubmits):
- the repository belongs to the learner's connected GitHub account (compared to the owner GitHub reports, not the URL typed);
- the repo is public and not empty;
- size and file count within limits;
- created after the capstone was first started;
- every requirement that has a `check` is present;
- the same tree was not submitted by another learner.

**Flags never fail a submission**; they are for the admin view: fewer than 5 commits, commit history predating the start, an identical tree seen from another learner.

## AI rubric review

1. Claim the attempt (`submitted` → `reviewing`), one atomic update, so two requests cannot review twice.
2. List the files at the pinned commit, pick what fits the budget, download them (about 5 GitHub calls).
3. Build the prompt: repository text is wrapped in delimiters carrying a random per-review nonce, so a learner cannot forge a closing delimiter and write instructions.
4. The model scores each criterion 0–4 with evidence that must cite files it was actually shown. It never sees weights or the pass mark.
5. `scoreReview` computes the weighted total and the pass/fail. Default pass mark **0.7**; a brief may override it.
6. Low criteria (score ≤ 1) become weak spots for the layer that teaches them, whatever the outcome.

Infrastructure failures (GitHub, Groq) release back to `submitted` so a learner can retry. A rubric fail ends the attempt and starts the cooldown.

## Defense

- **5 questions**, each about a specific file and line in the learner's own code, generated from the review and covering different files.
- **3 minutes per question**, server-timed from when the question is first served, plus 15 s of network grace. A late answer is kept for the admin and scores 0.
- Answers are typed, up to 3000 characters. The answer box refuses paste.
- **3 sessions** per attempt; a failed session waits the cooldown. Failing the last one fails the attempt.
- Answers are untrusted input: nonce-delimited, instructions to the grader score the answer 0 and raise a flag.
- `scoreDefense` is the mean on a 0–100 scale. Pass mark **0.6** by default.

## Certificate

- Issued on pass as an **immutable snapshot**: brief, repo, pinned commit, scores, assessment wording.
- Public verify page at `/verify/:publicId` (12-character unguessable id, rate-limited per IP).
- The only mutable fields are `revokedAt` / `revokedReason`, set by an admin.
- A Pro feature while billing is enforced; inert today.
- 300 XP is awarded once, through `awardXp`, and revoked with the certificate.

## XP

- **300 XP on the first pass of a track**, paid once (`XP_AMOUNTS.capstone`) when the defense passes. A re-take or a second pass on the same track pays nothing.
- **Revoked with the certificate:** an admin who revokes a certificate or overrides an attempt to failed takes the XP back (`revokeCapstoneXp`), floored at 0.
- **Never on a failed rubric or defense,** and never a second time for the same track.
- The certificate is already the reward; XP is the spendable bonus, not the proof.

## Limits

| Limit | Value |
| --- | --- |
| Failed attempts per track | 3 (`MAX_ATTEMPTS`); free 1 when billing is enforced |
| Cooldown after a fail | 72 h |
| Submissions per day | 10 |
| Repo size / files | 25 MB / 1500 files |
| Review input budget | 80,000 chars, max 60 files, 12,000 per file |
| Rubric pass mark | 0.7 (default, per brief) |
| Defense pass mark | 0.6 (default, per brief) |
| Defense questions | 5 × 3 min, 3 sessions |
| Answer length | 3000 chars |

## Data

- `capstone_briefs`: title, summary, requirements, weighted rubric, twist pool, pass marks, `reviewed` state.
- `capstone_attempts`: status, brief, twist, submission, review, defense sessions, certificate link.
- `capstone_submissions`: repo, pinned head commit, check results, flags.
- `capstone_reviews`: per-criterion scores, evidence, summary, total, passed.
- `capstone_defenses`: questions, answers, per-question grades, integrity counters, result.
- `capstone_certificates`: the snapshot above plus the public id.
- Events: attempt started, submitted, reviewed, defense started, graded, passed.

## Integrity

- Question and statement text can't be copied. The answer box refuses paste and drop, so answers are typed.
- Paste attempts and tab switches are stored per question for the admin view. They **never** change the grade, and a tab leave is **not** punished: the question links to the learner's own file on GitHub, so leaving to read it is expected.
- The mentor is paused while a defense question is on the clock.
- Repository content and answers are scanned for prompt injection; a hit is an admin flag, and the nonce delimiters are the actual defence.
- Admin routes (`/api/capstone/admin`) use `requireAdmin`: list attempts, read the full detail with flags, override a result, revoke a certificate.
- Not stopped: another AI helping with the typed answers, a second device, or a repo copied from someone outside Vahoha. That is why the certificate says "AI-reviewed", not "verified".

## Code layout

```text
src/features/capstone/
  CapstonePage.jsx          /capstone and /capstone/:trackId
  CertificatePage.jsx       /verify/:publicId (public) and the learner's certificates
  CapstoneAdminPage.jsx     admin: attempts, flags, override, revoke
  hooks/useCapstone.js      status, start, submit, review, defense
  components/               stepper, submission panel, review criteria, defense questions
  lib/steps.js              the stepper's stages
  lib/nodeState.js          roadmap node state

backend/modules/capstone/
  index.js                  the module's only entry point
  routes/                   learner, admin, certificates
  lib/constants.js          every number above
  lib/startRules.js         can this learner start? (pure)
  lib/autoChecks.js         submission checks and flags (pure)
  lib/reviewPrompt.js       prompt, schema, scoring, injection scan (pure)
  lib/defense.js            question and grading prompts, timing, scoring (pure)
  lib/pathCompletion.js     every required layer passed, from exam_attempts
  lib/publicView.js         the only way internal fields leave
  services/capstoneService.js    status and start
  services/submissionService.js  GitHub facts, claim, checks, release
  services/reviewService.js      claim, budget, model, score, release
  services/defenseService.js     sessions, timer, grading, result
  services/certificateService.js snapshot, public id, revocation
```

## What is needed

1. **Hand-review the seeded briefs.** Almost every track has one; their rubrics and twists are the weakest link.
2. **A flag policy:** flag, review, live check, hold the certificate. Today flags are visible to admins but nothing acts on them (`EXAM_SYSTEM.md`, item 9).
3. **One integrity event shape** shared with the Arena and voice exam, so one queue reads all flags.
4. **Requirements that can be checked.** Only some brief requirements carry an automated `check`; the rest rely on the rubric alone.
5. **Questions aimed at the weakest criteria and the flags,** not only at the review's criteria.
6. **Pass rates per criterion** after the pilot, to find rubric criteria nobody can pass.
7. **Recruiter-facing certificate copy** that states plainly what was and was not verified.
8. **A repo-freshness check** for the case where work predates the capstone but is re-committed after it.

## Not needed now

Webcam proctoring, a live human reviewer per capstone, running the learner's code on our servers, or a second "verified" tier. The typed defense plus the rubric is the current bar, and it is stated as such.
