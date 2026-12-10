# Learning analytics

How we record what learners do, so we can see where the loop (study, test, come back) breaks. The rules for any new collection (purpose, consent, retention) are in [`DATA_COLLECTION.md`](DATA_COLLECTION.md). This doc is the plan: what to track and where the numbers live.

## Questions it must answer

| Question | Number | Needs |
| --- | --- | --- |
| Do learners finish a lesson? | Started to finished, per lesson | `lesson_started`, `lesson_completed` |
| Where do they stall inside a lesson? | Last step reached, time per step | `lesson_step_viewed` |
| Does the lab help? | Lab started, passed, hints used | `lab_started`, `lab_task_passed`, `lab_hint_used` |
| Do they take the layer test, and pass? | Attempts, pass rate, weak topics | Server data (`exam attempts`) |
| Do they come back? | Share returning within 7 days and starting a second layer (pilot exit number) | Signup date plus activity dates |
| What does the mentor get asked? | Questions per lesson, "idk" rate | `ai_agent_message_sent` |

## Events today vs needed

Today `captureEvent` fires: `lesson_completed`, `ai_agent_message_sent`, `coding_challenge_submitted`, `capstone_submission_completed`, `track_onboarding_completed`, `share_created`, `blog_liked`, `blog_saved`, `challenge_proposal_submitted`.

Missing for the questions above: `lesson_started`, `lesson_step_viewed`, `lab_started`, `lab_task_passed`, `lab_hint_used`, `exam_started`. Add them only after the owner approves and the Privacy page covers them.

**Event rules:** ids and durations only, never typed code, explanations or chat text. One name per action, `noun_verb`. Always send `trackId`, `layerId` and `slug`. Always through `captureEvent`, never `posthog.capture`.

## Where lesson data lives (a gap)

Lesson status and lab progress are in `localStorage`, so the server cannot count them. Until stage 3 (server-side `lesson_progress`), the only lesson numbers come from PostHog events. This is why `lesson_started` matters.

## Spreadsheets

While there are few users, a sheet beats a dashboard. Keep them in one shared workbook, `Vahoha research.xlsx` (or Google Sheets), **outside the repo**: they hold names and emails. One row per fact, one tab per sheet. Dates as `YYYY-MM-DD`.

| Tab | Columns | Filled by | Feeds |
| --- | --- | --- | --- |
| **People** | id (P01…), source (Reddit, Discord…), date contacted, replied?, interviewed?, track, consent given (date) | You | Outreach funnel, [`user-interviews.md`](../founder/user-interviews.md) |
| **Interviews** | person id, date, length, job-hunting months, pain in their words, would pay?, quote | You | [`PILOT_FINDINGS.md`](PILOT_FINDINGS.md) |
| **Sessions** | person id, date, lesson, steps finished, stalled at, what they said, bug found | You while watching | Lesson fixes |
| **Weekly metrics** | week, new signups, lessons started, lessons finished, 7-day return, layer tests taken, passed, mentor messages | You, from PostHog and the DB | The two pilot numbers |
| **Funnel** | week, contacted, replied, interviewed, signed up, finished a lesson, took a test, paid | You | [`go-to-market.md`](../founder/go-to-market.md) |
| **Costs** | month, service, amount, note | You, from invoices | [`../finance/COSTS.md`](../finance/COSTS.md) |
| **AI usage** | week, feature, calls, tokens, estimated cost | From stored `usage` fields | [`../finance/UNIT_ECONOMICS.md`](../finance/UNIT_ECONOMICS.md) |
| **Pricing tests** | date, offer, price, shown to, paid | You | [`../finance/PRICING_TESTS.md`](../finance/PRICING_TESTS.md) |

**Privacy for the sheets:** use ids (P01) in every tab except People. Keep contact details only in People. Do not paste voice, video or private code. Delete a person's rows when they ask. Share the workbook with nobody by default.

## Review rhythm
- **Weekly (15 min):** fill Weekly metrics and Funnel, write one line in [`PILOT_FINDINGS.md`](PILOT_FINDINGS.md).
- **After every 5 sessions:** list the top three stall points and fix the biggest.
- **Record decisions** in [`DECISIONS.md`](DECISIONS.md).

## Later
Once there are around 50 users, move the weekly numbers to a PostHog dashboard and keep the sheets for interviews and costs only.
