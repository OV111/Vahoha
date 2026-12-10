# Voice Exam Integrity — Anti-Cheating Plan

> Updated: 2026-12-09 (added the "Planned" and "Security" tables) · The voice exam's cheating notes. The layer test's are in `EXAM_INTEGRITY.md`; the capstone's and the Arena's are in `CAPSTONE.md` and `CODING_CHALLENGES.md`. Nothing here is built yet except what "Current state" lists.

## The honest constraint

An unproctored voice exam can't be cheat-proof. Someone can read an LLM's answer aloud from a second screen. The goal is to make that **slow, awkward and visible**, and to never claim more than the exam proves. Webcam proctoring stays ruled out (invasive, bad for B2C).

What a voice exam does better than MCQ: a fluent answer to a *follow-up the learner couldn't predict*, inside a tight time limit, is hard to relay through a second device.

## Current state (verified in code 2026-12-08)

- **Time is server-held.** 15 min per exam, 300 s for the explanation, 90 s per follow-up. The client only gets `secondsLeft`. Recordings longer than the limit (+10 s grace) are rejected.
- **Random question group** per attempt (`pickGroup`). The checklist behind it is never sent to the client, only group titles.
- **Follow-ups only for what the explanation left weak**, so a strong explanation faces fewer.
- **Limits:** 3 exams a day, 24 h cooldown after a fail, 45 min of audio a day per user, one live exam at a time, an answer can't be graded twice (`turnKey` + state claim).
- **Typed fallback exists**: paste is blocked, but typing is allowed. The result stores `spoken` (true only if every turn was audio), and the badge shows it. Typed passes are not blocked.
- **Prompt-injection flag:** `looksLikeInstruction` and a disputed second grader opinion set `flagged` on the attempt. It's a review flag, never an auto-fail.
- **Audio is never stored.** Consent is recorded (`consentAt`).
- A passed layer test is required first. Already verified layers run as `practice`.

## Planned (nothing here is built)

The fast view of where this goes next. The detail is in "Where to start" and "Ideas to work on later" below; the first two rows are the cheapest first steps.

| Addition | What it would do |
| --- | --- |
| Honest badge copy | Say "defended", never "verified", and show a typed pass as a lower tier than a spoken one |
| Review-only signals per turn | Store think time, tab leaves, paste attempts, words per minute and fillers; flag, never fail |
| Follow-ups built from the learner's own answer | Ends the leaked-question-list attack and makes a relayed answer slower than knowing |
| Tab leave on the voice exam | Reuse the MCQ leave reporting; show it on review, don't void the attempt |
| Admin review screen for flagged attempts | Transcript, signals and concept grades in one place; today only a read-only CLI lists them |
| Calibration sessions | Founder plays cheater and honest learner, so thresholds come from data instead of guesses |
| Time limits from pilot data | Separate thinking from speaking time, an answer floor, and extra time on request |
| Speech-to-text handling | Re-record on low confidence and grade the idea, not the spelling |
| A ladder for a flagged learner | Flag → review → live check → longer cooldown, with neutral wording |
| Transcript retention and deletion | A stated lifetime, and a way to delete a transcript without losing the result |
| An audit trail | Record who opened a flagged exam and what they decided; the CLI is read-only and leaves no trace |
| One integrity event shape | The same flag record across voice exam, capstone and Arena, for one review queue |

Still ruled out: webcam proctoring, voice biometrics, audio watermark checks, and storing any audio.

## Security (built today)

This is not about catching a cheater. It is what protects the learner and the service.

| Area | What is built |
| --- | --- |
| Access | Every route is behind `authenticate`. An attempt is read with `loadOwn`, scoped to `userId`, so another learner's id answers 404, not their answers. There is no admin API: review is the read-only CLI `backend/scripts/listFlaggedVoiceExams.js`, which leaves the learner's identity out of its default list |
| Input | Zod on every body and param: layer slug, a 24-character attempt id, a UUID `turnKey`, an answer of at most 8000 characters, and `consent: true` is required before an exam can start |
| Upload | busboy caps it at 10 MB, one file and four fields. The format comes from the file's first bytes, never the browser's label; anything else is rejected. The recording lives in RAM only, at most 12 at a time |
| A pass can't be forged | Pass, concept states and grades are computed only on the server. No route accepts a score. `turnKey` plus a state claim make a double submit return the saved answer instead of grading twice |
| Cost and abuse | 10 AI requests a minute per user (counters in Redis), 3 exams a day, a 24 h cooldown after a fail, 45 min of audio a day per user, and 25,000 s a day across all users (Groq's own cap is 28,800). Whisper bills a rejected recording too, so retry spam spends the learner's own allowance |
| Untrusted answers | The judge is told the text is data and to ignore grading instructions; `"""` fences are stripped before it is inserted, and `looksLikeInstruction` raises a flag. Every claimed evidence quote is checked against the real transcript, so the model can't invent proof |
| Privacy | Audio is never written to disk or storage; the buffer is dropped after transcription. Only the transcript is kept, so the learner can see exactly what was graded, and account deletion removes the attempts |

What this does not cover: no proctoring or identity check, client-reported signals can be spoofed, and there is no retention limit on transcripts. Those are listed below and in "Planned".

## Gaps (what a cheater uses today)

| # | Attack | Why it works today |
| --- | --- | --- |
| 1 | Read an LLM answer aloud from a second screen or phone | Nothing measures how the answer was delivered |
| 2 | Type the answer from a second screen | Paste is blocked, retyping is not; typed passes still earn the badge |
| 3 | Share the follow-up questions | Follow-ups are fixed text per subtopic (`s.followUp`), so a leaked list covers every learner |
| 4 | Switch tabs to ask an LLM | The voice exam reports no tab leaves (the MCQ test does) |
| 5 | Someone else takes the exam | No identity link beyond the login |
| 6 | Play synthesized audio into the mic | Whisper transcribes any audio |

#5 and #6 are low priority before the pilot: they cost the cheater effort and don't scale.

## Where to start (cheapest, most signal first)

Do these in order. Each one is small, and none auto-fails anyone.

1. **Decide the claim first (free).** Say "defended", not "verified", wherever the badge is described. A typed pass is a lower tier than a spoken pass: show it that way, or make typed answers `practice` only. This is a product decision for the owner.
2. **Record review-only signals per turn.** Store on each turn: seconds from the question appearing to recording start, tab leaves and paste attempts during the turn (the page already knows), words per minute (`text` words / `audioSec`), and filler/self-correction count. Add them to `flagged` reasons. Flag, never fail. This gives real data to set thresholds from, instead of guessing.
3. **Vary the follow-ups.** Today they're static. Ask the model for a follow-up built from the learner's own explanation (their wording, their gap), checked against the same hidden checklist. A leaked question list then stops working. Fence the learner's text as untrusted input (see `docs/engineering/AI.md`).
4. **Tab leave on the voice exam, review-only.** Reuse the MCQ leave reporting. Show it on the review screen, don't void the attempt: the learner may need a doc or their own repo.
5. **A review screen for flagged attempts** (admin, `requireAdmin`): transcript, signals, concept grades. There is no admin screen yet; a read-only CLI (`backend/scripts/listFlaggedVoiceExams.js`) lists them.
6. **Calibrate by hand.** Run 5 sessions where the founder plays a cheater (reads an LLM answer) and 5 honest ones. Check which signals separate them before turning any into a rule.

Not worth it now: voice biometrics, audio watermark checks, webcam.

## Ideas to work on later

Ideas only: nothing here is decided or built. Each ends with what the owner has to choose.

### 1. Tab switching

- The page reports each leave (`visibilitychange`, and `blur` as a backup) with the time away. The server counts them per attempt and per turn, the same way `POST /api/exams/leave` does for the MCQ test.
- The server timer keeps running while the tab is hidden, so leaving buys no extra time.
- A leave while the recorder is running is the strongest signal: there's no reason to look elsewhere mid-answer.
- On a phone, leaving the page often stops the recording. Tell the learner before the exam starts, so a dropped recording isn't read as cheating.
- **Choose:** warn on the first leave and flag on the second (recommended: review-only), or void like the MCQ test. The MCQ rule may be too harsh here: a voice exam is long, and a notification or a dropped call shouldn't cost a try.

### 2. Reading from a phone or second screen

Can't be detected directly. A phone camera is invisible to us. So the plan is to make reading **worse than knowing**:

- **Follow-ups built from the learner's own words** (see step 3 above). A relayed LLM answer can't prepare for "you said X a minute ago, so what happens when Y?".
- **Questions tied to their own work:** their capstone, their repo, an example of their choosing. An LLM only knows this if the cheater feeds it in, which costs time.
- **Short windows for follow-ups** (90 s now). Typing a question into a phone and reading back the answer eats most of it.
- **Delivery signals (flag only):** long silence before the first word, then a flat, even pace; almost no fillers or self-corrections; sentence structure that sounds written; the same phrasing as a known LLM answer. None of these is proof. Used together they send an attempt to review.
- **Be honest in the copy.** Say the exam is defended, not proctored.
- **Choose:** how many signals must agree before an attempt is flagged. Set it from the calibration sessions (step 6), not by guessing.

### 3. How to handle a flagged user

A flag is a question for a human, not a verdict. Suggested ladder:

1. **Flag stored** with reason codes (`late_start`, `tab_leave`, `read_pace`, `instruction_text`, `disputed_grade`). Nothing changes for the learner yet.
2. **Reviewer opens it:** transcript, signals, concept grades. Outcome is *clear*, *ask for a live check*, or *hold the badge*.
3. **Live check:** a short call or a fresh exam with new follow-ups, in the reviewer's presence. This is the real test, and it's cheap at pilot size.
4. **Repeated flags** on one account: longer cooldown, and the badge is held until a live check passes.
5. **Wording to the learner:** neutral and short ("We'd like to check this one with you"), never "you cheated". Offer a way to answer or appeal.

Keep the reasons and the reviewer's decision on the attempt. Keep the audio off the server, as now.

**Choose:** whether a held badge is visible to others (the profile) or only to the learner, and who reviews while it's just the founder.

### 4. The correct time to finish

Today: 15 min total, 300 s for the explanation, 90 s per follow-up, a 30 s upload grace, 2 s minimum. The numbers are a guess. Better to set them from data:

- Log per turn: time before recording started, `audioSec`, and word count. After the pilot, set each limit near the 90th percentile of honest attempts, plus a little room.
- **Separate thinking time from speaking time.** A short think window (about 15 s) before the recorder opens, then a speaking limit. This stops both "no time to think" complaints and long idle gaps used to look things up.
- **Total deadline = the sum of the segments you actually asked for**, not a flat 15 min, so a learner with two follow-ups isn't given the time of five.
- **A floor as well as a ceiling:** a 20 s "explanation" of a 5-minute topic is a thin answer, not a fast one. Today only 2 s and 3 words are rejected.
- **Extra time on request** for non-native speakers and for disabilities, granted by the owner and recorded on the attempt. Don't make the default so tight that these learners are the ones who fail.
- **Choose:** the real numbers, after the pilot has data.

### 5. Wrong words (speech-to-text errors and the learner's own slips)

Whisper mishears technical terms and accents ("Redux" → "Redox", "Kubernetes" → "Cuban 80s"). That can fail an honest learner, which is worse than missing a cheater.

- **Already done:** the vocabulary prompt carries the checklist titles, language is fixed, silence is dropped, and the learner can see the transcript that was graded.
- **Tell the grader the text is speech-to-text.** Near-miss spellings of a technical term count as the term when the surrounding explanation shows the concept. Grade the idea, not the spelling.
- **Keep Whisper's confidence per turn** (`avg_logprob`, `no_speech_prob`). If the average is low, ask for a re-record at no cost (like the "couldn't hear" case), instead of grading shaky text.
- **Don't let learners edit the transcript before grading.** It would be an easy hole: they could fix it into a better answer. If correction is ever allowed, show it as a second, flagged version and grade the original.
- **Track disputes:** when the second grader disagrees (`secondOpinion`), check whether a misheard word caused it. A term that is often misheard goes into the vocabulary prompt.
- **A learner saying the wrong term** (right idea, wrong name) is partial credit, not a fail: the rubric criterion should say which wording is acceptable.
- **Choose:** how many free re-records a learner gets per answer.

### Open decisions (owner)

| Decision | Options |
| --- | --- |
| Typed answers | Lower tier, practice only, or same as spoken |
| Tab leave | Review flag only, or void after N leaves |
| Held badge | Visible to others, or only to the learner |
| Time limits | Keep, or set from pilot data (recommended) |
| Free re-records | 0, 1 or 2 per answer |
| Extra time | Who grants it, and how it's recorded |

## Rules to keep

- Signals are **review flags**. They never change the grade, the pass, XP or mastery. A false accusation costs more than a missed cheater.
- Signals come from the browser, so a modified client can stay silent. Server-measured values (timing between serve and upload, `audioSec`, word count) are the ones to trust most.
- Don't log audio. Only derived numbers (seconds, counts) are stored.
- Keep the thresholds in `backend/modules/voice-exam/lib/constants.js`, not inline.

## How to test it worked

- **Read-aloud test:** read a ChatGPT answer into the exam. Speech should be flagged (steady pace, no hesitation, late start), and the follow-up should still be unpredictable.
- **Leak test:** two accounts get the same explanation gap. Their follow-ups should differ in wording.
- **Typed test:** a typed pass shows as typed everywhere the badge appears.
- **Honest test:** someone who studied, with a pause and a self-correction, is **not** flagged.
