# Data collection

Goal: understand how learners really study (where they stall, what they skip, how they explain things) so the product and the mentor improve. Data about people is a liability as much as an asset, so every item here has a purpose, a consent and a retention time.

## Rules for adding anything

1. **Purpose:** one sentence naming the decision it informs. No purpose, no collection.
2. **Consent:** opt-in for anything beyond basic product analytics, asked in plain words at the moment it applies. Separate from Terms. Withdrawable in settings.
3. **Minimum:** the least that answers the question. Derived numbers (seconds, counts, scores) over raw recordings.
4. **Retention:** a delete date set at collection time. Raw recordings kept the shortest.
5. **Deletion:** a user's account deletion also removes their research data.
6. **Access:** who can open it, and logged. No raw recordings in analytics tools, prompts or screenshots.
7. **No children:** block collection for under-18 or unknown age until the policy says otherwise.
8. **Privacy page first:** `src/pages/Privacy.jsx` must describe it before the code ships. Ask the owner before enabling.
9. **Owner decides** which new types to start. This doc only lists options.

## Collected today (checked against the code)

| Data | Where | Purpose | Consent | Retention |
| --- | --- | --- | --- | --- |
| Product events (17 `captureEvent` calls) | PostHog | Funnel, 7-day return | None asked in the UI today. TODO: decide if a banner is needed (EU users) | TODO: set in PostHog |
| Exam attempts, answers, scores | MongoDB | Grading, mastery | Part of using the product | TODO |
| Learner mastery, mentor chat | MongoDB | The mentor and progress | Part of using the product | TODO |
| Voice exam: transcript text, audio seconds, flags | `voice_exam_attempts` | Grading | Consent to recording and transcription before each exam | TODO |
| Voice exam **audio** | **Not stored.** Sent to Groq Whisper and dropped | | | n/a |
| Errors | Sentry | Fixing bugs | Not asked | TODO |

Voice biometrics, stored audio and webcam are explicitly out of scope in [`VOICE_EXAM.md`](../product/VOICE_EXAM.md). Changing that is a product decision, not a refactor.

## Proposed: richer research data (needs the owner's decision)

| Idea | Learns | Risk | Safer version |
| --- | --- | --- | --- |
| **Screen and session replay** (PostHog recording) | Where learners get confused in a lesson or lab | Records typed code and explanations, which can hold private text | Opt-in only, mask inputs, only on lessons and labs, short retention |
| **Voice answers kept** (voice exam, explain-back) | How people explain a concept, which improves rubrics and graders | A voice is personal data and can identify someone. Training use needs its own consent | Keep the transcript, not the audio. Audio only with explicit opt-in and a delete date |
| **Video of a capstone defense** | Defense quality, public proof | Face and voice, publicly shareable | Optional, learner-controlled, never used for training without a separate yes |
| **Behavior timeline** (what they open, skip, re-read, time per step) | Lesson design, spaced review | Low, if no content is stored | Events with ids and durations only. This is the first one to build |
| **Think-aloud sessions** with pilot users | Why, not only what | Needs a consent form | Recorded by you in a call, with permission, stored privately and deleted after the notes |

**Suggested order:** behavior timeline → opt-in transcript research → think-aloud calls → session replay → recordings last, if ever.

## Open questions for the owner
1. Is the goal only to improve the product, or also to train or evaluate models? Training needs separate, explicit consent and a clear statement.
2. Where will learners be (EU/GDPR, Armenia, US)? This changes consent and deletion duties.
3. Do you want a consent banner for analytics, or analytics without personal identifiers?
4. Who may see raw research data besides you?

## Before launch
- [ ] Privacy Policy lists every row above, the processors (Groq, PostHog, Sentry, Resend, Cloudinary) and retention
- [ ] An opt-in screen and a settings toggle for research data
- [ ] A deletion path tested end to end
- [ ] A lawyer reads this and the Privacy page
