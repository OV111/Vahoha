# Full Stack Engineer: the 16-layer track

Status 2026-12-26: the 16 layers are in `src/data/roadmaps/fullstack.json`, uncommitted. Still to do: seed the database, write exams and rubrics for the six new layers, write the missing lessons, and update dated topics in the existing layers.

One main full-stack track instead of several similar ones. It extends `fullstack-engineer` with the best of MERN, PERN and Next.js, plus TypeScript and AI.

**Rules for the track**

- TypeScript in everything after layer 3.
- PostgreSQL is the main database. MongoDB is taught as a choice.
- Vite, Vitest, `fetch` with TanStack Query, React Router 7. No CRA, Jest or Axios.
- One project, a team task app, grows through every layer.
- Layers 1–12 are the **core**. Layers 13–16 are **advanced**.

"Ready" lists topics already written in `src/features/learn/content/topics`. "To write" lists lessons with no topic yet.

## Core

### 1. Web Fundamentals (`fullstack-engineer-1`, existing)
**Outcome:** build a responsive page that everyone can use.
**Topics:** semantic HTML and accessibility; box model, flexbox and grid; mobile-first design; JavaScript basics; DOM and events; DevTools and the network tab
**Ready:** `web-rendering` `web-semantic-html` `web-box-model` `web-flex-grid` `web-responsive` `js-basics` `web-dom` `web-events` `web-devtools`
**To write:** nothing
**Project:** the task app as a static, responsive page

### 2. Modern JavaScript (`fullstack-engineer-11`, new)
**Outcome:** read and write async JavaScript without guessing.
**Topics:** scope and closures; array methods; destructuring and modules; promises and async/await; the event loop; fetch and error handling
**Ready:** `js-closures` `js-array-methods` `js-destructuring` `js-modules` `js-promises` `js-promise-combinators` `js-event-loop` `js-fetch` `js-errors`
**To write:** nothing
**Project:** load tasks from a public API and handle every failure

### 3. TypeScript (`fullstack-engineer-12`, new)
**Outcome:** make the compiler catch mistakes before users do.
**Topics:** structural typing and strict mode; object types and unions; narrowing; generics; utility types; checking outside data at runtime with Zod
**Ready:** `ts-type-system` `ts-compiler-setup` `ts-object-types` `ts-tagged-unions` `ts-narrowing` `ts-generics` `ts-utility-types` `ts-runtime-validation`
**To write:** nothing
**Project:** convert the app to strict TypeScript with no `any`

### 4. React (`fullstack-engineer-2`, existing)
**Outcome:** build a UI from components and know why it re-renders.
**Topics:** JSX, components and props; state and events; lists and conditional rendering; forms; effects and when not to use them; lifting state
**Ready:** `react-jsx` `react-props` `react-state` `react-events` `react-lists` `react-forms` `react-effects` `react-lifting-state` `react-rendering`
**To write:** the Vite dev server and build output
**Project:** rebuild the task board in React

### 5. React in Real Apps (`fullstack-engineer-13`, new)
**Outcome:** structure a multi-page app and put each kind of state in the right place.
**Topics:** routing and nested layouts; custom hooks; server state with TanStack Query; mutations and optimistic updates; client state with Zustand; code splitting and measured performance
**Ready:** `react-router` `react-custom-hooks` `server-state` `react-query-cache` `react-query-mutations` `zustand-selectors` `react-context` `react-code-splitting` `react-memoization`
**To write:** styling with Tailwind and reusable components
**Check:** `react-router` for v6-only wording
**Project:** add pages, filters in the URL and instant updates

### 6. Node and Express (`fullstack-engineer-3`, existing)
**Outcome:** build a clear REST API that fails safely.
**Topics:** the Node runtime and event loop; routing and middleware; REST design and status codes; validation with Zod; central error handling; configuration
**Ready:** `node-event-loop` `express-middleware` `express-router` `http-methods` `http-status-codes` `rest-design` `api-validation` `api-errors` `node-config-env`
**To write:** async errors in Express 5
**Project:** the task API, in TypeScript

### 7. PostgreSQL and SQL (`fullstack-engineer-4`, existing, deeper)
**Outcome:** design a schema and find out why a query is slow.
**Topics:** schema design; keys and constraints; joins; aggregates and CTEs; indexes and `EXPLAIN ANALYZE`; transactions
**Ready:** `db-schema-design` `db-normalization` `db-keys-constraints` `sql-joins` `sql-aggregates` `sql-subqueries-ctes` `db-indexes` `db-query-execution` `db-transactions`
**To write:** SELECT, INSERT, UPDATE and DELETE basics
**Project:** the schema for users, teams and tasks

### 8. The Data Layer (`fullstack-engineer-14`, new)
**Outcome:** connect code to data safely and choose a database for a reason.
**Topics:** connection pooling; parameterized queries and SQL injection; Prisma schema and queries; migrations and seeding; the N+1 problem; SQL or MongoDB
**Ready:** `db-connections` `sql-injection` `db-migrations` `db-n-plus-one` `db-sql-vs-nosql` `document-modeling` `mongodb-basics`
**To write:** Prisma schema and relations; Prisma queries and nested writes
**Project:** move the API to PostgreSQL through Prisma

### 9. Connecting Frontend and Backend (`fullstack-engineer-5`, existing)
**Outcome:** ship a feature from the database to the screen.
**Topics:** CORS and preflight; the dev proxy; a typed API client; types shared by both sides; pagination; loading, error and empty states
**Ready:** `cors` `vite-proxy` `ts-typed-api-data` `ts-schema-libraries` `rest-design` `react-fetching`
**To write:** cursor and offset pagination end to end; React error boundaries
**Project:** the first full version of the app

### 10. Auth and Security (`fullstack-engineer-6`, existing)
**Outcome:** protect users, and explain each attack you stopped.
**Topics:** password hashing; sessions or JWTs; secure cookies and CSRF; roles and ownership checks; XSS and the OWASP Top 10; sign-in with OAuth
**Ready:** `password-hashing` `auth-sessions` `jwt` `cookies-csrf` `auth-middleware` `authorization` `xss` `owasp-top-10` `rate-limiting`
**To write:** OAuth and OpenID Connect sign-in
**Project:** accounts, teams and roles

### 11. Testing (`fullstack-engineer-9`, existing, moved earlier)
**Outcome:** change code without fear.
**Topics:** what to test; unit tests with Vitest; API tests with Supertest; component tests; mocking; end-to-end tests with Playwright
**Ready:** `test-pyramid` `ts-testing` `supertest` `react-testing` `mocking` `ts-typed-mocks` `test-coverage`
**To write:** Playwright basics; stable end-to-end tests
**Project:** test the paths that would hurt most if they broke

### 12. API Design and Performance (`fullstack-engineer-7`, existing)
**Outcome:** keep an API fast and readable as it grows.
**Topics:** services and repositories; HTTP caching; caching with Redis; background jobs; structured logging; query tuning
**Ready:** `db-indexes` `db-n-plus-one` `rate-limiting` `db-query-execution`
**To write:** services and repositories; HTTP caching; Redis caching and invalidation; background jobs; structured logging
**Project:** measure one slow endpoint, fix it, and prove it

## Advanced

### 13. Next.js and Server Rendering (`fullstack-engineer-15`, new)
**Outcome:** choose where code runs, and why.
**Topics:** the App Router; server and client components; static, dynamic and streaming rendering; caching and revalidation; Server Actions; SEO and Core Web Vitals
**Ready:** `web-vitals`
**To write:** the App Router; server and client components; rendering modes; caching; Server Actions; metadata and SEO
**Project:** a public, server-rendered page for each team

### 14. Docker (`fullstack-engineer-8`, existing)
**Outcome:** run the whole app the same way on any machine.
**Topics:** images and layers; writing a Dockerfile; multi-stage builds; Compose; volumes and networks; health checks
**Ready:** `docker-images`
**To write:** Compose for several services; volumes and networks; health checks and startup order
**Project:** start the app, database and cache with one command

### 15. CI/CD, Deployment and Monitoring (`fullstack-engineer-10`, existing)
**Outcome:** release often, notice problems first, and undo them quickly.
**Topics:** CI pipelines; platforms and secrets; managed databases; production migrations; zero-downtime releases and rollback; logs, errors and alerts
**Ready:** `ci-cd-basics` `github-actions` `deploy-platforms` `ts-ci-quality` `db-migrations`
**To write:** zero-downtime releases and rollback; error tracking and alerts; managed or self-hosted databases
**Project:** the app live, with a rollback you have practised

### 16. AI in Real Work (`fullstack-engineer-16`, new)
**Outcome:** use AI without trusting it blindly, and build a feature on top of it.
**Topics:** reviewing AI-written code; giving a coding agent context and limits; calling a model API and streaming; structured outputs; search over your own data (RAG); prompt injection, evals and cost
**Ready:** `llm-structured-outputs`
**To write:** reviewing AI-written code; working with coding agents; model APIs and streaming; RAG basics; prompt injection; evals and cost
**Project:** an assistant that turns notes into tasks, with tests for its mistakes

## What building it needs

- **Order.** New layers take ids 11–16. The seeder links each layer to the one before it in the JSON array, so layers must sit in the array in teaching order, with `order` renumbered to match.
- **Core and advanced.** Set `stage` on every layer and `required: false` on 13–16. The capstone then needs only the core.
- **Exams.** The six new layers need exam questions and rubrics. Existing layers whose topics change need theirs reviewed.
- **Capstone.** Check that the current brief still fits the new core.
- **Seeding.** `npm run seed:roadmap` writes to the database, so it needs the owner's approval.

## Open decisions

1. Should layers 13–16 be optional for the capstone?
2. Prisma or Drizzle in layer 8? This draft uses Prisma because other tracks already teach it.
3. When should PERN and MERN leave the menu?
