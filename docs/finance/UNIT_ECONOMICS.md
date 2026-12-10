# Unit economics

What one learner costs, against what they might pay. All numbers are estimates until measured.

## AI cost per learner (caps are in code)

| Feature | Cap | Cost to measure |
| --- | --- | --- |
| Mentor | 30 messages a day, 20-turn window (`DAILY_MESSAGE_CAP`) | Tokens per message |
| Teach-back | 40 a day, 10 a minute | Whisper audio plus grading tokens |
| Voice exam | TODO: read the cap from `voice-exam` | Whisper plus rubric grading |
| Capstone review and defense | 3 attempts (`MAX_ATTEMPTS`) | Stored `usage` fields |
| Layer exams | none, fixed question bank | $0 |

## To measure
- [ ] Price one heavy mentor day and one capstone review from the stored `usage` data.
- [ ] Average AI cost per active learner per month.
- [ ] Compare with the Pro hypothesis ($15 a month).

| Date | Active learners | AI cost | Cost per learner | Source |
| --- | --- | --- | --- | --- |
| | | | | |

## Read this way
At $15 and about $1.50 worst-case AI cost, margin is not the risk. Getting and keeping payers is. See [`business-model.md`](../founder/business-model.md).
