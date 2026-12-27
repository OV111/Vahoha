# Vahoha AI service

The AI orchestration layer of Vahoha. It turns a request from the backend
("the learner asked the mentor X") into a safe, grounded model answer.

**One rule above all:** the learning ecosystem (backend) decides what is true.
This service decides how to ask the model. It may *suggest* (a grade, a weak
spot), but only the backend *records* (progress, unlocks, XP, mastery).

It is a separate TypeScript service (Express 5, Groq, MongoDB native driver,
Zod). The rest of the repo is JavaScript; this folder is the exception.

## Boundary

| AI service owns | Backend owns |
|---|---|
| Prompts, capabilities, tool definitions | Sessions, layer unlocks, pass/fail |
| The model loop, streaming, output guards | XP (`awardXp`), mastery (`recomputeMastery`) |
| Model choice, the Groq gate, retries | Answer keys, exam rules, daily limits |
| Run logs, Sentry, evals | All learner data and every write |

The service owns **no learner data**. A request carries only the learner's own
input and **refs** (a turn id, a document URL, a rubric id, a topic). The service reads what it needs
through the backend's signed internal routes (`backend/modules/ai-bridge`), which
reuse the backend's own services, so there is one copy of every data rule.
Tools run in the backend too, writes included.

## Request flow

```
Backend ──► api/              signed { input, refs }
              │
              ▼
        orchestration/        the order of steps, no domain logic
        1. resolve capability (by name) and validate input
        2. middleware.beforeRun                guardrails, budgets (later)
        3. gather context ──► backend client   briefing, CV text, rubric (via refs)
        4. model ──► llm gateway               tier → model, priority, gate, retries
             single answer (+1 repair), or agent loop: model ⇄ tools (backend)
        5. validate output, middleware.afterRun
              │
              ▼
API ──► Backend             JSON, or server-sent events for a stream
```

## Folders

| Folder | Job | Status |
|---|---|---|
| `api/` | Routes, `{ input, refs }` bodies, SSE with heartbeats. Cheap header check before the body is read, then the signature; each signature is accepted once (replays refused); JSON 404 and errors that never echo the body | done |
| `orchestration/` | The pipeline: single answer and agent loop, middleware hooks | done |
| `capabilities/` | One folder per AI job | 5 built, the rest are empty placeholders |
| `infrastructure/` | Groq client, LLM gateway + gate, backend client, Mongo (optional) | done |
| `shared/` | Types and ports (`types/`), errors, constants, pricing, request signing | done |
| `config/` | Env vars | done |
| `context/` | Renders the backend's learner view (`coaching` or `debrief` scope) into one fenced `<learner_context>` block with a fixed size, most important lines first. Grading capabilities get none. The old direct-Mongo builder is kept but not wired | done |
| `evaluation/` | Eval cases run through the real orchestrator with a fake backend and a scripted or live model. Never runs in a request | teach-back cases |
| `orchestration/monitoring/` | One JSON log line per run (tokens, cost, time, near-limit warnings); real failures to Sentry when `SENTRY_DSN` is set | done |
| `security/` | `fence()` for untrusted text, secret redaction and hidden-character stripping on every model call (guard middleware), contact details out of CVs, a prompt size cap | done |
| `orchestration/resilience/` | Wraps the LLM gateway. After an outage a call gets one second chance: the small model for capabilities with `model.fallback: "small"` (mentor, cv-review), else the same model once more (never a weaker grader). A circuit per tier: 5 outages in a row → fail fast for 30s, then one probe. The SDK itself does not retry (`GROQ_MAX_RETRIES=0`), so every retry goes through the gate | done |
| `tests/` | Orchestrator unit tests | later |
| `budgets/` | Every capability's limits (`limits.ts`). Enforces each run's `maxInputTokens` and `maxCostUsd` before every model round (`budget_exceeded`), and cuts tool results that would not fit the next one (`tool-guard.ts`). Cost is in `usage.costUsd`, priced per tier (`shared/pricing.ts`) | done |
| `agents/` | Agents that bring their own tools, one folder each: `constants`, `schema`, `prompt`, `helpers`, `tools`, `index`. Listed in `agents/registry.ts`. The mentor's tools run in the backend, so it stays in `capabilities/` | `repo-explorer` |
| `workflows/`, `events/`, other `orchestration/*` | Not needed yet; remove if they stay empty | parked |

### Capabilities

A capability **describes** one AI job: input and output schemas, what context it
needs, model settings (tier, priority, JSON schema), and either how to build one
answer (`buildMessages`, `parse`, `check`) or an agent turn (`agent`: tools and a
per-turn object for the loop). It never calls Groq or the backend itself.

| Capability | Kind | Reads (via refs) |
|---|---|---|
| `mentor` | streamed agent, 12 tools | turn briefing |
| `mentor-title` | single answer, small model, background | nothing |
| `mentor-summary` | single answer, small model, background | nothing |
| `cv-review` | strict JSON | CV text |
| `teach-back` | strict JSON, grade + follow-up in one call | rubric |
| `repo-explorer` | streamed agent, 1 tool that runs here (`read_file`) | public GitHub repository, read directly from GitHub; no caller in the backend yet |

Empty placeholders, by priority: `judgment-debrief`, `challenge-explanation`,
`voice-exam`, `capstone-review`, `system-understanding`, `team-plan`, `team-pulse`,
and for labs `lab-hint`, `lab-review`, `ai-code-review-grade`, `ticket-critique`,
`triage-debrief`.

The backend moves a feature here only when it is listed in `AI_SERVICE_FEATURES`
(`mentor`, `cv-review`, `teach-back`); otherwise it calls Groq itself.

### Evaluation

```
evaluation/
  run.ts          entry: args, cases, report; exit 1 on a failure
  cases/          one file per capability; index.ts lists every case
  fixtures/       the data and scripted replies each case file uses
  scorers/        reusable checks: common, then one file per capability
  services/       run one case through the orchestrator, run the whole suite
  llm/            the models: scripted (fake), Groq (live), and a request recorder
  repositories/   the fake backend, answered from a case's fixtures
  report/         prints results by capability, failures first
  config/         Groq settings for live runs
  constants/      llm, fake data, report
  helpers/        args, checks, prompts, report text
  types/          case, check, fixture, result and run shapes
```

Import another folder through its `index.ts`. `fixtures/` has none, because its
files reuse names such as `refs` and `reply`; import those files directly.

Fake mode checks the code around the model (fences, repair round, errors) and
skips quality checks, since the answer is scripted. `--live` runs the same cases
against Groq and adds the quality checks (`liveOnly`).

## Calling the service

Only the backend calls it, and it calls the backend back, both signed the same
way (`shared/service-signature.ts`, `backend/utils/serviceSignature.js`):

```
x-vahoha-timestamp: <unix ms>          rejected if more than 60s off
x-vahoha-learner:   <user id, 24 hex>  the learner; never taken from the body
x-vahoha-signature: hex HMAC-SHA256(AI_SERVICE_SECRET,
                      `${timestamp}.${METHOD}.${pathWithQuery}.${learnerId}.${sha256hex(rawBody)}`)
```

The backend uses a feature here only when it is listed in its
`AI_SERVICE_FEATURES` (e.g. `mentor,cv-review,teach-back`); otherwise it calls Groq itself.
`mentor` covers `mentor-title` and `mentor-summary` too.

## Middleware

Two layers, on purpose:

- **API middleware** (`api/middleware/`) is about the HTTP request: request id,
  service auth, validation, errors. It knows nothing about AI.
- **Orchestration middleware** (`orchestration/core/middleware/`) is about the
  AI run: hooks `beforeRun`, `beforeModel`, `afterModel`, `afterRun`, `onError`.
  Guardrails, budgets and observability plug in here, so queue jobs and evals
  that skip HTTP still get them. A hook throws an `OrchestrationFailure`
  (`blocked`, `budget_exceeded`) to stop the run.

## Rules

- **Never trust the caller for identity.** The learner id comes from the
  backend's signed request, not from the body.
- **Untrusted text is data.** Learner input, history and repo content are
  fenced in the prompt and never treated as instructions.
- **Validate model output** against the capability's schema before returning.
- **No direct writes, and reads go through the backend.** Mongo is optional and
  only feeds the old `learner` context need.
- **The caller cannot pick the model.** Model and limits come from the
  capability and config.
- **Env vars** are declared only in `config/env.ts`.

## Run

```bash
cd ai
npm install
npm run build
npm start          # node dist/main.js
npm run typecheck  # service + evals, no output
npm run eval       # eval cases with a scripted model: free, no network
npm run eval -- teach-back --tag=attack   # one capability, one tag
npm run eval:live  # same cases against Groq (GROQ_API_KEY), costs tokens
npm run check      # typecheck + eval, what CI would run
```

Evals (`evaluation/`) build to `dist/eval` with `tsconfig.eval.json`, so they never
ship in `dist/` with the service.

Env vars: see `.env.example` (`AI_SERVICE_SECRET`, `BACKEND_URL`, `GROQ_API_KEY`,
`GROQ_MODEL`, `GROQ_SMALL_MODEL`, the gate, timeouts; `MONGO_URI` optional; `GITHUB_TOKEN` optional, raises GitHub's
limit from 60 to 5000 requests an hour).
The gate's `GROQ_GATE_TPM` is this service's share of the key: the backend's own
gate still paces the features it runs itself.

## Deploy

Render web service `vahoha-ai` (free plan) in the root `render.yaml`, built from
this folder's `Dockerfile`. Its URL is public, but every `/api/ai` call must be
signed with `AI_SERVICE_SECRET`. Free instances sleep after ~15 min idle, so
move it to a private service (paid) before a real pilot.

1. Create it from the Blueprint, in the backend's region.
2. On `vahoha-ai` set `AI_SERVICE_SECRET`, `BACKEND_URL` (`https://api.vahoha.com`),
   `GROQ_API_KEY`, `GROQ_GATE_TPM`, `SENTRY_DSN`.
3. On the backend set the same `AI_SERVICE_SECRET` and `AI_SERVICE_URL`
   (`https://vahoha-ai.onrender.com`), then turn features on in `AI_SERVICE_FEATURES`.

## Roadmap

1. Run the evals, then fill `cv-review` and `mentor-safety` cases.
2. Deploy (see above) and switch features on one at a time, `cv-review` first.
3. Next capabilities: `judgment-debrief`, `challenge-explanation`, `voice-exam`.
4. `tests` as needs show up.
