## Part 1: Project summary

**Vahoha: a learning platform for developers that checks whether they understood**
Lead applicant: Vahe Ohanyan, 22, Yerevan, Armenia · vahoha.com · ohanyanv703@gmail.com · +37477500099

### The problem

Armenia's tech sector keeps growing, and companies keep saying the same thing: many people have learned to code, and few are ready for real work. Self-taught developers and course graduates learn from YouTube, online courses and now AI, but nothing checks whether they understood. A certificate proves someone finished a course, not that they can build, debug or explain their work. AI makes this worse: anyone can now generate code that runs, so "my project works" no longer shows skill. Juniors can't prove they are ready, and they stay stuck at entry level.

### The solution

Vahoha turns a learning roadmap into a set of gates. A learner picks a track (backend, cybersecurity, full-stack, AI engineering and more, in 15 categories) and moves through it layer by layer. **Each layer stays locked until the learner passes an exam graded on the server.** Answer keys never reach the browser, questions are shuffled every attempt, and a failed exam names the exact weak topics. Around this loop:

- **AI mentor** that knows the learner's progress and weak spots, and teaches by asking questions instead of handing over answers.
- **Voice exams:** the learner explains a topic out loud, graded against a rubric.
- **Judgment simulator:** realistic engineering scenarios where the learner makes decisions under pressure.
- **210+ coding challenges** in a secure sandbox.
- **Capstone and timed defense:** the learner builds a real project, gets an AI code review, then defends their own code against a timer. A pass gives a public certificate page.

The result is a public record of what a developer built and could explain, not just what they finished.

### Innovation

Roadmaps and AI tutors already exist (roadmap.sh, Codecademy, Boot.dev). None of the platforms we reviewed in 2026 makes a learner **defend their own code** or ties progress to graded proof of understanding. In the AI era, what matters is whether a developer can explain, debug and judge code. Vahoha trains and proves exactly that.

### Impact for Armenia

- **Learners:** a free path from beginner to job-ready, with proof employers can check. It matters most for people outside Yerevan, career switchers, and students who can't pay for a bootcamp.
- **Bootcamps:** Picsart Academy, Armenian Code Academy (ACA) and TUMO Labs already train strong students. Vahoha adds what a course alone can't: graded checks between lessons, a mentor that knows each student's weak spots, and a defended capstone graduates can show employers.
- **Universities:** students at Yerevan State University (YSU), the National Polytechnic University of Armenia (NPUA) and others learn theory but often graduate without real project practice. Vahoha gives them a free, practical path alongside their studies.
- **IT sector and economy:** a stronger pipeline of juniors ready for real work, and a way for companies to see what a candidate actually understands. Armenia's advantage is its people.

### Founder

I am the solo founder and built Vahoha end to end: React frontend, Node.js backend, MongoDB, AI mentor and grading, a secure code runner, billing and security. I have a Bachelor of Finance from the Armenian State University of Economics (ASUE), studied computer science at Picsart Academy, I also worked for 1.5 years at Picsart, and until July 2026 was a full-stack developer at Optimum Partners Forbes, building production fintech services in TypeScript and Go. Having learned through both university and a bootcamp, I saw how many people finish a course without being ready for real work. That is why I started Vahoha. I built it with no funding and no team, on free tiers of cloud services.

### Progress so far

- **Working product at vahoha.com:** gated roadmaps with server-graded exams, AI mentor, voice exams, 210+ coding challenges, 17 published capstones with AI review and timed defense, public certificates, and a community with blogs, profiles and chat.
- **Large learning map:** 181 tracks in 15 categories, with 1,846 layers and more than 11,000 topics.
- **16 months of steady work:** about 800 commits since August 2025, 29 backend modules, about 200,000 lines of code and content, by one person.
- **Built for real use:** 185 automated test files run on every change, a security audit with fixes, rate limits and error monitoring. The full learning loop is tracked end to end, so the pilot measures real pass and return rates from day one.
- **Founder credentials:** Claude Certified Architect – Foundations and Claude Platform 101 (Anthropic).

**12-month plan**

| When | Milestone |
|---|---|
| Jan-Mar 2027 | Pilot with Armenian students on one track; measure exam pass and return rates |
| Apr-Jun 2027 | Full track live, first layers in Armenian, partnerships with 2-3 universities or bootcamps |
| Jul-Sep 2027 | First cohort does capstones and defenses; local tech companies view candidate profiles |
| Oct-Dec 2027 | Pro plan tested (unlimited AI, proof features), aiming to cover running costs |

### Use of the grant

The grant pays for one next step: **the first real pilot in Armenia**, and a year of running costs that keeps it free for learners. Most of it pays for AI (Anthropic Claude) and hosting; the full budget is attached.

### Growth potential

Core learning stays free. A Pro plan (unlimited AI mentor and proof features) is built and ready to switch on once learners show they value it. AI costs about $1-1.50 per active learner per month, so heavy users on Pro can cover the cost. Once it works in Armenia it works anywhere, because the content and grading are already in English.

---

## Part 2: Budget (AMD 2,000,000)

Next step funded: **a 12-month pilot with Armenian learners**. Rate used: 1 USD ≈ 390 AMD.

| Item | What it pays for | AMD |
|---|---|---|
| AI for learners (Anthropic Claude API) | The AI mentor, exam and voice-exam grading, capstone code reviews and defenses for every pilot learner, free for them, for 12 months (plan below) | 900,000 |
| Hosting and infrastructure | API server, database (MongoDB Atlas), Redis, code-runner server, email sending, domain, for 12 months | 400,000 |
| Exam and lesson content review | Paid review of exam answer keys and lessons by experienced Armenian developers, so learners never fail on a wrong key | 300,000 |
| Armenian-language content | Translating and adapting the first layers of the pilot track into Armenian | 200,000 |
| Pilot outreach | Workshops and events at universities and coding clubs, printed materials, travel outside Yerevan | 120,000 |
| Reserve | Unexpected costs, IP or company registration | 80,000 |
| **Total** | | **2,000,000** |

**AI plan: the right Claude model for each job.** Each task uses the cheapest model that does it well, so the money reaches more learners.

| Job | Model | Price per 1M tokens (input / output) | Why |
|---|---|---|---|
| Mentor chat, hints, quick checks (most traffic) | Claude Haiku 5.5 | $0.10 / $0.50 | Fast and very cheap, good enough for Socratic tutoring |
| Exam, teach-back and voice-exam grading | Claude Sonnet 5.5 | $2 / $10 | Grading must be fair and consistent |
| Capstone code review and timed defense | Claude Opus 5.5 | $4 / $20 | The hardest judgment: reading a whole project and questioning the learner on it |

Repeated instructions are cached (cached input costs about 10% of the normal price), and non-urgent jobs such as nightly reports run in batches at half price.

Estimated cost: about **$1-1.50 per active learner per month**. The AI line (about $2,300) covers about **150-200 active learners for 12 months**.

| Phase | Learners | How AI is used |
|---|---|---|
| Now: pilot (2027) | 150-200 Armenian students | Paid from this grant. Free for learners, with daily limits so no one runs the budget out |
| Later: growth (2028 on) | Thousands | Free plan keeps the cheap models with daily limits. Pro plan pays for unlimited mentor use and Opus-level reviews, so AI costs are covered by the users who use it most |

---
