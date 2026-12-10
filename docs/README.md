# Docs

Docs can lag behind the code; when they disagree, the code wins.

## What Vahoha is

A learning platform for developers. A learner picks a roadmap track and works through ordered layers. Each layer stays locked until a server-graded test is passed. Around that loop: coding challenges, labs, a mentor that knows the learner's weak spots, spoken voice exams graded against rubrics, a judgment simulator, capstone projects (AI repo review plus a timed defense), and Build Teams that turn merged pull requests into public evidence. Pre-pilot: no real users yet.

## Stack

| Part | Tech |
|---|---|
| Frontend | React 19, Vite 7, React Router 7, Zustand, Tailwind 4, CodeMirror 6, plain `fetch` hooks. SSR prerender pass for SEO |
| Backend | Node 22, Express 5 (ESM), MongoDB native driver, Zod, BullMQ + Redis, Socket.IO, `isolated-vm` code sandbox, JWT |
| AI | Groq (`openai/gpt-oss-120b`) |
| Services | Polar (billing), Resend (email), Cloudinary (media), GitHub API and OAuth, Google sign-in, PostHog |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas |
| Tests | Vitest (unit, frontend, integration, API, security, concurrency, WebSocket, queue, performance), Playwright e2e |

## Folder structure

```
src/               frontend: features/<name>/, pages/, components, hooks, lib, stores
backend/modules/   one folder per feature: routes, controllers, services, schemas, index.js
backend/services/  shared learning core (XP ledger, progress, mastery)
backend/seeders/   seeders and importers (roadmap, exams, challenges, capstones)
backend/scripts/   admin and maintenance scripts
config/            one Vitest config per test kind
tests/             Playwright specs
docs/              this folder
```

## engineering/ — how the system is built and run

| Doc | What it is |
|---|---|
| [`ARCHITECTURE.md`](engineering/ARCHITECTURE.md) | Stack, modules, data flow, known limits |
| [`DATA_MODEL.md`](engineering/DATA_MODEL.md) | Collections, fields, relationships, indexes (with an ER diagram) |
| [`API.md`](engineering/API.md) | Every endpoint: method, path, auth, notes |
| [`SECURITY.md`](engineering/SECURITY.md) | How security works, known risks, fix order, the original audit |
| [`DEPLOYMENT.md`](engineering/DEPLOYMENT.md) | Hosting, env vars, build and deploy, CI, seeding, pre-deploy checklist |
| [`RUNBOOK.md`](engineering/RUNBOOK.md) | What to do when something breaks: first five minutes, by symptom, rollback |
| [`AI.md`](engineering/AI.md) | Models, prompts, cost controls, guardrails, evals |
| [`BILLING.md`](engineering/BILLING.md) | Polar billing setup, plan gates and usage limits |
| [`FRONTEND_ENV.md`](engineering/FRONTEND_ENV.md) | Frontend build variables and the build-time check |
| [`voice-exam-rubric-review.md`](engineering/voice-exam-rubric-review.md) | Voice exam grading design: rubric-level judge, evidence points, evals |
| [`adr/`](engineering/adr/) | Architecture decision records (template plus four inferred decisions) |

## product/ — how features should behave

| Doc | What it is |
|---|---|
| [`EXAM_SYSTEM.md`](product/EXAM_SYSTEM.md) | The separate tests, what each proves, shared rules, what is needed |
| [`VOICE_EXAM.md`](product/VOICE_EXAM.md) | Voice exam: flow, grading, limits, data, what is needed |
| [`CAPSTONE.md`](product/CAPSTONE.md) | Capstone: repo checks, AI rubric review, defense, certificate, limits |
| [`CODING_CHALLENGES.md`](product/CODING_CHALLENGES.md) | Arena challenges: flow, run vs submit, grading, limits, integrity |
| [`JUDGMENT_SIMULATOR.md`](product/JUDGMENT_SIMULATOR.md) | Judgment scenarios: decisions, scoring, calibration, limits |
| [`EXAM_INTEGRITY.md`](product/EXAM_INTEGRITY.md) | The layer test's anti-cheating plan and its honest limits |
| [`VOICE_EXAM_INTEGRITY.md`](product/VOICE_EXAM_INTEGRITY.md) | Voice exam cheating: gaps, build order, ideas, open decisions |
| [`LEARNING_SYSTEM.md`](product/LEARNING_SYSTEM.md) | Read-then-practice lessons, Go deeper ladder, auto-tracked progress |
| [`LAB_SYSTEM.md`](product/LAB_SYSTEM.md) | Labs: shared lesson core plus per-track lab kinds |
| [`FOUNDATIONS_LESSON_GUIDE.md`](product/FOUNDATIONS_LESSON_GUIDE.md) | How to write Foundations lessons |
| [`BUILD_TEAMS_SPEC.md`](product/BUILD_TEAMS_SPEC.md) | Build Teams: matching, PR sync, defense, evidence |
| [`COMMUNITY.md`](product/COMMUNITY.md) | The community hub, blog, comments, follows, moderation gaps |

## founder/ — why, for whom, and how to find users

Founder-skill outputs (skills write here, keep the path) plus the outreach kit.

| Doc | What it is |
|---|---|
| [`facts.md`](founder/facts.md) | Checked facts about Vahoha |
| [`pitch.md`](founder/pitch.md) | One-page pitch |
| [`business-model.md`](founder/business-model.md) | Pricing and revenue hypotheses |
| [`mvp-scope.md`](founder/mvp-scope.md) | What is in and out for the pilot |
| [`metrics.md`](founder/metrics.md) | The few numbers to watch |
| [`go-to-market.md`](founder/go-to-market.md) | First 100 users |
| [`OUTREACH_KIT.md`](founder/OUTREACH_KIT.md) | Finding and interviewing the first users, the $15 payment ask |
| [`user-interviews.md`](founder/user-interviews.md) | Interview script |
| [`persona-gen.md`](founder/persona-gen.md), [`competitor-matrix.md`](founder/competitor-matrix.md), [`validate-idea.md`](founder/validate-idea.md) | Who it is for, who else is there, the idea verdict |
| [`FOUNDER_THINKING.md`](founder/FOUNDER_THINKING.md) | Learning plan: 7 founder concepts, the problem chain, products to reverse-engineer |

## Other folders

| Folder | What it is |
|---|---|
| [`challenge-prompts/`](challenge-prompts/) | Prompts and outputs for authoring coding challenges |
| [`exam-prompts/`](exam-prompts/) | Prompts and outputs for exam question banks, one folder per track group |
| [`capstone-prompts/`](capstone-prompts/) | Prompts and outputs for generating capstone briefs (`backend/scripts/capstonePrompt.js` writes here) |
| [`rubric-prompts/`](rubric-prompts/) | Prompts and outputs for voice-exam rubrics (`npm run prompts:rubrics`, `npm run import:rubrics`) |
| [`brand/`](brand/) | Brand assets, such as the Google sign-in logo |

## marketing/ — how learners find Vahoha

| Doc | What it is |
|---|---|
| [`README.md`](marketing/README.md) | Index, including the marketing docs that still live in `founder/` |
| [`POSITIONING.md`](marketing/POSITIONING.md) | Who it is for, what we may and may not claim |
| [`SEO.md`](marketing/SEO.md) | Prerendered lesson pages, Search Console checklist |
| [`CHANNEL_LOG.md`](marketing/CHANNEL_LOG.md) | Channels tried and results |

## finance/ — costs, unit economics, pricing tests

| Doc | What it is |
|---|---|
| [`README.md`](finance/README.md) | Index and what is not covered yet |
| [`COSTS.md`](finance/COSTS.md) | Monthly spend per service, planned and actual |
| [`UNIT_ECONOMICS.md`](finance/UNIT_ECONOMICS.md) | AI cost per learner against the Pro price |
| [`PRICING_TESTS.md`](finance/PRICING_TESTS.md) | Offers tried and outcomes |

## research/ — what we learn about learners

| Doc | What it is |
|---|---|
| [`README.md`](research/README.md) | Index and the rule for findings |
| [`DATA_COLLECTION.md`](research/DATA_COLLECTION.md) | What is collected, what is proposed, consent and retention rules |
| [`LEARNING_ANALYTICS.md`](research/LEARNING_ANALYTICS.md) | Events to track and the spreadsheet tabs |
| [`DECISIONS.md`](research/DECISIONS.md) | Product and business decisions log |
| [`PILOT_FINDINGS.md`](research/PILOT_FINDINGS.md) | Dated findings from real learners |
