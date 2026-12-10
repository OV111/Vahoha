# Judgment Simulator

> Written 2026-12-09. Verified in code the same day: `backend/modules/judgment`, `src/features/judgment`. Where it sits among the tests: `EXAM_SYSTEM.md` (it is not one).

## What it is

A short engineering simulation. The learner runs a small product for a few weeks, makes one decision per week, and says why. Choices move real meters and have consequences later; at the end the run is scored and debriefed.

It teaches judgment, not facts: there is no single right answer, only trade-offs. It is **practice**, gives no badge, unlocks nothing, and pays no XP. Your own future references it next to code review, because judging a decision and living with it is the same skill.

## Flow

| Stage | What happens |
| --- | --- |
| Pick | `/judgment` lists every scenario with the learner's open run and best score |
| Start | One open run per scenario; a second click resumes instead of starting over |
| Decide | One event, three options, a free-text reason (10–1000 chars) and a confidence (50 / 70 / 90) |
| Live with it | Meters change: users and stability (0–100), budget (no floor below 0). A shortcut can come back as a consequence event weeks later |
| Finish | After the last decision the run scores itself by rules, then one AI call grades the reasons and writes the debrief |
| Debrief | What a senior would weigh, the best option where there was one, a principle, the learner's own reason and feedback, plus a calibration read |

## Scoring

- **Choices are scored by rules.** Every option carries a hidden `quality` (1 = what a senior would do, 0.5 = defensible, 0 = weak). The best option's position varies, so "always pick B" does not work.
- **Reasons are scored 0–3 by the AI:** 0 repeats the option, 1 is vague, 2 names a trade-off, 3 names the trade-off, the risk and the cost or the alternative.
- **The total is 70% choices + 30% reasons** when the review parsed. If the AI fails, the debrief still shows, `aiReviewed` is false, and the score rests on the choices alone.
- **Calibration compares confidence with results**, not with the answer: average confidence against the real hit rate, with a 15-point margin for calibrated / overconfident / underconfident.
- **The AI never sees or changes the score.** It grades the learner's reasons and writes feedback; `scoreRun` computes the number.

## Limits

| Limit | Value |
| --- | --- |
| New runs per UTC day | 5 (resuming an open run is free) |
| Open runs per scenario | 1 (unique partial index) |
| Reason | 10–1000 characters |
| Confidence | 50, 70 or 90 |
| Scenarios | 1 today (`backend-startup`, 6 decisions over 8 weeks) |
| XP | none |

## Data

- `judgment_runs`: scenario, meters, flags, slot, decisions (option, reason, confidence), state, the AI review and its tokens, timestamps.
- Removed with the account (`judgment_runs` is in the account-deletion list).
- It can appear on the recruiter scorecard, but that section is **off by default** (`recruiterData.js`): one scenario is too little to rank anyone on.

## Integrity

- **Nothing to fake into a credential.** There is no pass, no badge and no XP, so copying an answer gains nothing durable.
- **The options' quality and senior notes stay server-side** until the run is finished; a client cannot read the right answer mid-run.
- **A decision is applied once.** The update is filtered on the run's slot, so two tabs cannot both answer the same event.
- **The learner's reason is untrusted.** It is fenced before it reaches the model, the model is told it is data, and its output must pass a schema; the score never depends on the model.
- Not stopped: asking another person or an LLM what to pick. That is acceptable, because the result is practice and not evidence.

## Code layout

```text
src/features/judgment/
  JudgmentHubPage.jsx      /judgment: scenarios, open run, best score, daily quota
  JudgmentRunPage.jsx      /judgment/run/:runId: event, options, reason, meters, debrief
  components/              DecisionCard, Meters, Debrief, RunHistory
  hooks/useJudgmentRun.js  one run's state and the submit call
  lib/constants.js         confidence levels, verdict labels, calibration copy

backend/modules/judgment/
  index.js                 the module's only entry point
  routes/                  scenarios, runs, decisions
  lib/engine.js            pure: next event, effects, score, calibration, debrief rows
  lib/constants.js         daily cap, reason length, confidence levels
  content/                 hand-written scenarios and the principles they cite
  content/principles.js    the six senior principles every debrief points back to
  services/runService.js   start/resume, apply a decision, list, summary
  services/debriefService.js  one prompt, reasoning 0–3, feedback, summary
```

## What is needed

1. **More scenarios.** One backend startup is not a subject. Aim for a starter scenario per track, and keep them hand-written: comparable scores need a fixed world.
2. **A cheaper way to author them.** The content file is long; a small schema check or a preview mode would stop broken `requires`/`slot` links reaching learners.
3. **Calibration from data.** The 15-point margin and the 70/30 split are guesses; log both parts separately and check over real runs.
4. **Decide whether it becomes evidence.** Today it feeds nothing. If it should count for readiness or mastery, that is a product decision, not a code change.
5. **Recruiter default.** Keep the scorecard section off until there are enough scenarios for a score to mean something.
6. **Reason-grade reliability.** Run the debrief prompt on known weak and strong reasons, the way the voice rubric was reviewed.

## Not needed now

Proctoring, XP, a pass/fail badge, or AI-generated scenarios. It is practice; a fake score costs the learner nothing worth protecting.
