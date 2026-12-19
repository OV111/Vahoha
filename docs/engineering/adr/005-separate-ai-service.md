# ADR 005: A separate AI service (`ai/`)

- **Status:** proposed
- **Date:** 2026-12-19
- **Basis:** **inferred** from the code in `ai/` (confirm with the owner).

## Context

AI work is spread across backend modules: mentor streaming and `solutionGuard`, grading, debriefs, voice exams. Each one builds its own prompt, calls Groq on its own and applies its own limits. More AI jobs are planned (judgment, capstone defense, teach-back, team pulse), and each new one would repeat that wiring.

The AI side also needs things the rest of the backend doesn't: a model budget per learner (Groq free plan), traces for each run, offline evals and attack suites, and type-checked prompt and output contracts.

ADR 003 keeps one Express process. This decision makes the first exception to it.

## Decision

Move AI work into a second deployable, `ai/`: a TypeScript service (Express 5, Groq, Mongo native driver, Zod) that only the backend calls.

- **Boundary.** The backend decides what is true (pass/fail, unlocks, XP, mastery). The AI service decides how to ask the model. It may *suggest* a result, but only the backend *records* it. The service reads backend collections and writes only to `ai*` collections.
- **Trust.** Every request is HMAC-signed by the backend (`api/middleware/service-auth.ts`). The learner id comes from the signed header, never from the body. The caller can't choose the model.
- **Shape.** `api/` (HTTP) → `orchestration/` (pipeline, no domain logic) → `capabilities/<name>/` (one AI job: schema, prompt, settings, output check). Context, infrastructure and shared ports sit beside it. Guardrails, budgets and observability plug in as orchestration middleware, so queue jobs and evals get them too, not only HTTP calls.

## Alternatives considered

| Option | Why not |
|---|---|
| Keep AI inside `backend/modules/` (ADR 003 as is) | Each AI job keeps its own prompt, limits and Groq calls. Budgets, traces and evals would have to be added module by module. |
| A shared `backend/services/ai/` layer | Fixes the duplication, but AI load and failures stay in the API process, and the code stays untyped JavaScript. |
| A hosted agent platform | Harder to enforce server-side grounding and answer-key rules, plus another vendor and its cost. |

## Consequences

- Good: one pipeline for every AI job. Limits, traces and evals are written once. Capabilities can be tested with fakes (`OrchestratorDeps`). A slow or failing model call can't block the API process.
- Bad / costs: a second deploy (Render) and a shared secret to rotate. The service and the backend must agree on the signing string and the Mongo document shapes, which nothing checks automatically. TypeScript inside a JavaScript repo. While both mentor paths exist, `solutionGuard` and the prompt are duplicated and must be kept in step.
- Its env vars live in `ai/config/env.ts`, not in `backend/config/env.js`. That's an exception to the AGENTS.md rule.
- Revisit if: the extra deploy costs more than it saves while the mentor is still the only capability. In that case, fold the pipeline back into the backend as a module.

## Build order

The service is usable only after steps 1–3, when the mentor matches the backend mentor. Each step after that adds what the current mentor doesn't have.

1. **Backend wiring.** A backend signer, and the mentor calling the service behind a flag.
2. **Streaming.** Mentor replies stream, as they do today.
3. **Budgets.** Per-learner limits and the `aiUsage` log. Fill in `costUsd`.
4. **Guardrails** (`security/`). Port the backend's input checks as middleware.
5. **Observability** (`events/`). A trace for each run in `aiEvents`.
6. **Evaluation.** The mentor eval set and attack suite. Never runs in a request.
7. **Mentor tools.** Tool calling in the orchestrator, and the tool instructions back in the prompt.
8. **Memory.** Session summaries, titles and `aiLearnerInsights`.
9. **More capabilities**, one at a time: judgment debrief, challenge explanation, teach-back, voice exam, capstone review, team and CV.
10. **`workflows/` and `agents/`**, only when a capability needs multiple steps or a tool loop.

Fill in each repository in `infrastructure/repositories/` when a capability first needs it.

Once step 3 is live and the flag is on for all learners, delete the backend's own mentor Groq path. That ends the duplication.

## Evidence

`ai/README.md`, `ai/main.ts`, `ai/orchestration/core/orchestrator.service.ts`, `ai/capabilities/mentor/`, `ai/api/middleware/service-auth.ts`. Commits `66bf62e`, `74c8bee`.
