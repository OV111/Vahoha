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
| Prompts, capabilities, model calls | Layer unlocks, pass/fail |
| Learner context for prompts | XP (`awardXp`), mastery (`recomputeMastery`) |
| Guardrails on input and output | Answer keys, exam rules |
| AI usage, traces, AI memory (`ai*` collections) | Roadmaps, lessons, users |

The service **reads** backend collections and **writes only** to its own
`ai*` collections (`aiUsage`, `aiLearnerInsights`, `aiEvents`, ...).

## Request flow

```
Backend ──► api/            auth, validate, errors
              │
              ▼
        orchestration/      runs the steps in order, owns no logic
        1. guard input      ──► guardrails/
        2. check budget     ──► budgets/
        3. route            ──► capabilities/registry  (surface → capability)
        4. gather context   ──► context/  +  memory/
        5. build prompt     ──► capabilities/<name>/prompt
        6. call model       ──► infrastructure/llm
        7. check output     ──► capabilities/<name>/guard  +  guardrails/
        8. record           ──► budgets/ (usage), observability/ (trace)
        9. return
              │
              ▼
API ──► Backend             saves anything real through its own services
```

The orchestrator is the conductor: it knows the order, not the details.
Every other folder can be built and tested on its own.

## Folders

| Folder | Job | Status |
|---|---|---|
| `api/` | Talks to the backend: routes, auth, validation, error handler | partial |
| `orchestration/` | The pipeline above | stub |
| `capabilities/` | What the AI can do. One folder per job | next |
| `context/` | Collects learner state and renders one fenced prompt section | done |
| `memory/` | Conversation trimming, session summaries, insights | later |
| `guardrails/` | Shared input/output checks (injection, size, PII) | later |
| `budgets/` | Per-learner limits and the usage log | later |
| `observability/` | Traces and events for each run | later |
| `evaluation/` | Offline evals and attack suites. Never runs in a request | later |
| `infrastructure/` | Outside systems: LLM client, Mongo, repositories | partial |
| `shared/` | Types and ports used across folders | done |
| `config/` | Loads and validates env vars | done |

### Capabilities

A capability is one AI job with its own prompt, output shape and rules.

```
capabilities/
  registry.ts            surface → capability
  capability.types.ts    the contract every capability follows
  mentor/
    index.ts             the definition
    prompt.ts            system rules + message builder
    schema.ts            input and output shapes (Zod)
    guard.ts             its own output checks (e.g. solutionGuard)
```

A capability **describes** the job: what input it takes, what context it
needs, model settings, how to build messages, how to check the output. It
never calls Groq, Mongo or the backend itself; the orchestrator does.

Planned: `mentor` (first), `grading`, `debrief`, `voice-exam`, `judgment`,
`capstone-defense`. A multi-step flow (workflow) or tool loop (agent) lives
inside the capability that needs it, not in a folder of its own.

### Context

`buildLearnerContext` reads progress, mastery, recent exams, weak spots and
the current layer through `LearnerContextPort`. One failing source becomes a
warning, never a failed turn. `toLearnerContextPrompt` renders it as one
`<learner_context>` block that the orchestrator injects into the prompt.

## Calling the service

Only the backend calls it. Every request under `/api/ai` is signed
(`api/middleware/service-auth.ts`):

```
x-vahoha-timestamp: <unix ms>          rejected if more than 60s off
x-vahoha-learner:   <user id, 24 hex>  the learner; never taken from the body
x-vahoha-signature: hex HMAC-SHA256(AI_SERVICE_SECRET,
                      `${timestamp}.${METHOD}.${pathWithQuery}.${learnerId}.${sha256hex(rawBody)}`)
x-request-id:       optional, reused as the run's request id
```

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
- **Backend collections are read-only** from here.
- **The caller cannot pick the model.** Model and limits come from the
  capability and config.
- **Env vars** are declared only in `config/env.ts`.

## Run

```bash
cd ai
npm install
npm run build
npm start          # node dist/main.js
```

Env vars: see `.env.example` (`MONGO_URI`, `MONGO_DB_NAME`, `GROQ_API_KEY`,
`GROQ_MODEL`, timeouts).

## Roadmap

1. Cleanup: folder layout, fix known bugs, `tsc` passing.
2. Capability contract, registry and `mentor` (port prompt and solutionGuard
   from the backend mentor).
3. Orchestrator wired end to end.
4. Server boots: Mongo connect, `listen`, health route.
5. Service-to-service auth with the backend; backend calls it behind a flag.
6. Then: model gateway hardening, guardrails, budgets, observability, evals,
   memory, more capabilities.
