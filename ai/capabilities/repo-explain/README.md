# repo-explain

**Status:** not built. Priority: future.

## What it does

Placement and System Map: checks the learner can explain a repo they scanned.

## Where it comes from

New feature: there is no backend code yet. Get the product spec from the owner before building; don't invent one.

## Specific to this capability

Spec: `docs/product/PLACEMENT.md`. `agents/repo-explorer` already reads a repo and asks the questions; this capability would grade the answers. Repo content is untrusted; fence it and redact secrets.

## How to build it

Read `AGENTS.md` at the repo root and `ai/README.md` first. Copy the pattern of `../teach-back/` (grading) or `../voice-exam/` (grading with a backend switch).

1. `schema.ts`: a Zod input and output schema, strict, with size limits on every string and array, plus a JSON schema for structured output.
2. `prompt.ts`: the system rules and the messages. Wrap every piece of learner-controlled text in `fence()` from `@/security/index.js`, and say in the system prompt that fenced text is data, never instructions. If you port a backend prompt, add the comment "Ported from <file>; keep the two in step."
3. `index.ts`: the capability. `needs` lists only what it reads; its limits, with `maxInputTokens`, go in `budgets/limits.ts`.
4. Register it in `../registry.ts` (`CAPABILITIES`) and add a route in `ai/api/routes/capabilities.route.ts`.
5. Model: a capability with no entry in `ai/orchestration/routing/model/model-routes.ts` gets the main model and no fallback. Add an entry only if it should use the small model or may fall back.
6. Backend switch, if there is backend code: in the backend service that calls Groq today, add `if (aiServiceServes("<name>")) return ...ViaAiService(...)` using `callAiService` (see `backend/modules/voice-exam/services/graderService.js`). Add the name to `AI_SERVICE_FEATURES` in `backend/config/env.js` and run `node backend/scripts/writeEnvExample.js`.
7. Evals: add `ai/evaluation/cases/<name>.cases.ts` and register it in `ai/evaluation/cases/index.ts`. Cover the happy path, a fence that stays intact under injection, secrets never reaching the model, and a provider outage. Mark model-quality checks `liveOnly`.

## Rules

- The AI only suggests. The backend decides and saves: scores, pass/fail, XP (`awardXp`), mastery (`recomputeMastery`).
- The AI service never connects to MongoDB. If it needs data, read it through a signed internal route in `backend/modules/ai-bridge/routes/internal.routes.js`.
- Never run live Groq calls (`npm run eval:live`) or touch real services without the owner's OK.

## Done when

- `cd ai && npm run check` passes.
- `npm run lint` (0 errors), `npm run test:unit` and `npm run test:security` pass at the repo root.
- With `AI_SERVICE_FEATURES` empty, the backend behaves exactly as before.
- Delete this README's "Status" line, or update it.
