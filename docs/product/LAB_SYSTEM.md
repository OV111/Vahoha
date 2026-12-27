# 🧪 Lab system

> **Status · 2026-11-09**
>
> - ✅ One real lab works end to end: mern-2, closures. Real grading in the sandboxed worker, hint ladder, solution, name-it, saved progress (localStorage), roadmap links both ways
> - ✅ `/labs` shows 10 lab rooms; `/labs/:room` lists a room's tracks; Foundations is a room with its own page
> - ⏳ Every other lesson shows "No lab for this lesson yet"
> - 🎯 Pilot: MERN layers 1–3
>
> Extends [`LEARNING_SYSTEM.md`](LEARNING_SYSTEM.md). **Lessons teach; labs are where the learner practices.**

## 1. At a glance

**One line:** lessons teach; the lab is a full-screen workspace with graded tasks, and its kind depends on the track.

|  |  |
| --- | --- |
| Built | `code` kind only: one real lab (mern-2, closures) |
| Rooms | 10 live at `/labs` and `/labs/:room` |
| Kinds | 1 built (`code`), 8 planned, 1 for no workspace (`none`) |
| A session | Debug → Build → Review AI code |
| Counts for real | nothing in the lab; XP and layer passes come from the server |

**Read in this order:** [idea](#2-the-idea-same-method-different-lab) → [session](#3-a-lab-session-three-tasks) → [rooms](#4-rooms-where-a-lab-lives) → [kinds](#5-kinds-the-workspace-per-track) → [what counts](#6-what-counts-and-what-can-be-faked) → [code](#7-code-layout) → [next](#8-next).

## 2. The idea: same method, different lab

How people learn is the same in every subject; what they practice on is not. Every track shares the lesson core (read, check, explain, go deeper). The lab is a full-screen workspace with graded tasks, and its kind depends on the track.

| | Route | What it is |
| --- | --- | --- |
| **Lesson** | `/learn/:track/:layer/:topic` | Read, predict/MCQ, explain back, Go deeper |
| **Lab** | `/learn/:track/:layer/:topic/lab?task=N` | Graded tasks: Debug → Build → Review AI code |
| **Lab hub** | `/labs`, `/labs/:room` | Labs grouped into rooms by how people practice |

### The loop

```text
Lesson            Lab                                   Done
read, check,  →   Debug → Build → Review AI code   →   layer card ticks
explain           (each task graded, hints if stuck)
```

Layer card (Learn → Lab → done) → lesson finish screen ("Practice it in the lab" or skip) → Debug → Build → Review AI code → lab complete. A lesson counts as done when its lab is passed; in a track with no lab, the lesson alone counts.

### Theory and practice are one pair

**The lab connects a topic's theory with practice.** Each topic has at most one lab, and that lab practices what its lesson just taught.

- **A lab trains its own topic.** Someone who read only that lesson and the ones before it can solve every task. A task that needs a later idea belongs in another lab.
- **Learn shows only theory.** On the layer page a topic carries a small Lab badge that opens its exact lab. Lab titles, tasks and descriptions stay in the lab.
- **The link is by key, never by title.** Lesson and lab share `<track>/<layer>/<lessonSlug>`, so renaming a title can't break the pair.
- **The badge shows the next step.** It lights up once the lesson is done, reads "Lab 1 of 3" while in progress, turns green when finished, and says "Lab soon" when there is none.

## 3. A lab session: three tasks

| Type | Color | The learner | Checked by |
| --- | --- | --- | --- |
| `fix` (Debug) | amber | Gets broken code with failing tests, fixes it, names the cause | Tests pass; cause matched |
| `write` (Build) | sky | Writes it from a near-empty stub | Tests pass |
| `review` (Review AI code) | rose | Reads AI-written code that passes its happy-path tests, finds what breaks in production, writes a test that proves it, fixes it, names the risk | Their test fails on `aiCode` and passes on their fix; hidden tests pass; risk matched |

**Why `review` matters:** most new code a developer touches is written by an AI, so the skill to practice is judging it. AI is weakest on **concurrency, security, performance and system boundaries**, so every `review` task hides a bug there. Step "prove it with a failing test" also makes the lab harder to finish by pasting it into an AI.

That is the bet behind the whole lab system: not "can you write code the model already writes", but "can you catch what it got wrong, and prove it". `review` is the only task type where a passing demo is not enough.

It is the code-sized version of the [judgment simulator](JUDGMENT_SIMULATOR.md) (`/judgment`): judge a decision, live with the consequences, then defend the call.

Example for MERN: an Express handler checks stock, then decrements it in two separate queries. It passes the given tests; two parallel orders oversell. The learner writes the parallel test, fixes it with an atomic update and names the **race condition**.

**Hint ladder:** nudge → hint → near answer, then "Show solution". Failed checks show *expected / received*, grouped as AI's tests · Your test · Hidden tests.

## 4. Rooms: where a lab lives

`src/features/labs/rooms.js`: 10 rooms that group labs by how people practice, not by topic name. A track's room comes from its roadmap category, with two hand-moved exceptions: **DB Engineer** (backend) practices in Databases, and **Security Dev** (backend) practices in Security. 181 tracks in total.

| # | Room | Tracks | Kinds it can use | Workspace | Proof the learner gives |
| --- | --- | --- | --- | --- | --- |
| 1 | Foundations | — | lesson practice, System Lab | Lesson plus System Lab | Predicted the failure, fixed it, defended the tradeoff |
| 2 | Build Software | 68 | `code`, `preview`, `python`, `diagram` | Editor and tests, live preview for UI | Tests pass, and their own test catches the AI's bug |
| 3 | Databases | 11 | `sql`, `nosql` | Query editor, schema designer, simulated cluster | Right rows, a good query plan, data that survives a failover |
| 4 | Data & AI | 20 | `python` | Python notebook in the browser | A metric beats the target, a wrong conclusion gets caught |
| 5 | Infrastructure & Cloud | 20 | `terminal` | Simulated terminal and config files | The system reaches the right state, the outage is fixed |
| 6 | Security | 13 | `terminal`, `code`, `none` | Simulated vulnerable app, logs and traffic | The flag is captured, the attack is blocked |
| 7 | Quality & Testing | 10 | `code`, `preview`, `terminal`, `none` | Seeded buggy app and a test editor | Every seeded bug is found and caught by a test |
| 8 | Blockchain & Web3 | 20 | `contract`, `code`, `preview` | Local chain and test wallet | The contract survives the attack test, balances are right |
| 9 | Quantum | 8 | `circuit`, `python` | Circuit simulator | The final state matches, the prediction was right |
| 10 | Games & Graphics | 11 | `preview`, `code`, `none` | Canvas or WebGL preview | The game behaves as specified, the shader renders right |

Kinds are the workspaces that fit each room's tracks (section 5 lists which tracks a kind serves). One room can run several, and the workspace switches per track, not per room.

Foundations is the odd room: its practice is free, login-less lessons plus the System Lab (`/labs/foundations/lab/<stage>`), not graded tasks, and a guest can finish all of it. See [`FOUNDATIONS_LESSON_GUIDE.md`](FOUNDATIONS_LESSON_GUIDE.md).

### What each room holds

Only Build Software has sections, one per category. The others are a flat list.

**Build Software (68).** The largest room, split into 5 sections.

- **Web (15):** Frontend Developer, MERN Developer, PERN Developer, T3 Stack Dev, Full Stack Engineer, MEAN Developer, JAMstack Developer, Django + React Dev, Ruby on Rails Dev, Next.js Full Stack Dev, Laravel + Vue Dev, SvelteKit Developer, Nuxt Developer, Astro Developer, Remix Developer.
- **Backend & APIs (12):** API Developer, Systems Dev, GraphQL Developer, Microservices Engineer, Go Developer, Rust Developer, Java Spring Dev, Python Backend Dev, gRPC Engineer, Node.js Developer, NestJS Developer, ASP.NET Core Dev.
- **Mobile (9):** React Native Dev, Flutter Dev, iOS Dev, Android Dev, Kotlin Developer, Swift Developer, .NET MAUI Dev, PWA Developer, Ionic Developer.
- **CS fundamentals (4):** Data Structures & Algorithms, Software Design & Architecture, LeetCode Patterns, System Design.
- **Languages (28):** Python, JavaScript, TypeScript, Go, Rust, Java, C++, C#, Ruby, PHP, C, Kotlin, Swift, Dart, Elixir, Scala, Haskell, Lua, R, Julia, Zig, Bash, Perl, Clojure, F#, Groovy, OCaml, Assembly.

**Databases (11).** DB Engineer, PostgreSQL DBA, MySQL DBA, MongoDB Admin, Data Modeler, NoSQL Engineer, Database Reliability Eng, Redis Engineer, Cassandra Engineer, Vector DB Engineer, Graph DB Engineer.

**Data & AI (20).**

- **AI/ML (12):** ML Engineer, Data Scientist, AI Developer, NLP Engineer, Computer Vision Engineer, LLM Engineer, MLOps Engineer, Data Engineer, Reinforcement Learning Engineer, Context Engineer, AI Agents Engineer, AI Coding Agents Engineer.
- **Data science (8):** Data Analyst, Data Scientist, Data Engineer, BI Developer, ML Analyst, Data Architect, Analytics Engineer, Statistician.

Data Scientist and Data Engineer appear twice, once per category, with separate roadmaps.

**Infrastructure & Cloud (20).**

- **DevOps (10):** Cloud Engineer, CI/CD Engineer, Site Reliability Engineer, Infrastructure Dev, Kubernetes Engineer, AWS Specialist, GCP Specialist, Azure Specialist, DevSecOps Engineer, Platform Engineer.
- **Cloud (10):** AWS Solutions Architect, Azure Architect, GCP Architect, Serverless Developer, Cloud Native Engineer, FinOps Engineer, Multi-Cloud Architect, Cloud Migration Specialist, Edge Computing Engineer, Observability Engineer.

**Security (13).** Security Dev, Penetration Tester, SOC Analyst, AppSec Engineer, Red Team Operator, Blue Team Defender, Cloud Security Engineer, Malware Analyst, GRC Analyst, Security Architect, Threat Hunter, Digital Forensics Analyst, Bug Bounty Hunter.

**Quality & Testing (10).** Automation Engineer, Manual Tester, Performance Tester, Security Tester, Mobile QA Engineer, API Tester, SDET, Chaos Engineer, Accessibility Tester, QA Lead.

**Blockchain & Web3 (20).**

- **Blockchain (10):** Smart Contract Dev, Ethereum Developer, Solana Developer, Blockchain Core Dev, Blockchain Security, Chain Architect, Bitcoin Developer, Cosmos Developer, Move Developer, Layer 2 Developer.
- **Web3 (10):** dApp Developer, Web3 Frontend, DeFi Developer, NFT Developer, Web3 Full Stack, Wallet Developer, GameFi Developer, DAO Developer, ZK Developer, Web3 Data / Indexer.

**Quantum (8).** Quantum Developer, Quantum Algorithms, Quantum ML, Quantum Cryptography, Quantum Researcher, Quantum Hardware Engineer, Quantum Optimization, Quantum Simulation.

**Games & Graphics (11).** Unity Dev, Unreal Dev, Web Game Dev, Game Designer, Godot Developer, Game AI Developer, Shader / Graphics Dev, Game Backend Dev, XR / AR / VR Dev, Gameplay Engineer, Game Tools Developer.

## 5. Kinds: the workspace per track

A kind is the workspace a track's labs open in. Only `code` exists today; the rest are the plan for tracks the code runner can't serve, and a track with no lab still gets full lessons (`none`).

The eight planned kinds sit between `code` and `none`: enough practice surfaces to cover every track without a real backend. One kind per track, so a learner gets faster at one workspace instead of relearning an editor every layer. A kind ships only when a real track needs it.

| Kind         | Practice surface              | Checker                         | Tracks                         | Runtime                  |
| ------------ | ----------------------------- | ------------------------------- | ------------------------------ | ------------------------ |
| ✅ `**code**` | Editor, Run, tests            | Arena test runner (worker)      | JS/TS, fullstack, Node backend | built                    |
| `sql`        | Query editor, result table    | Compare rows                    | Postgres, MySQL, data          | PGlite or sql.js         |
| `nosql`      | Query shell                   | Returned data and final state   | MongoDB, Redis, …              | in-browser engines       |
| `preview`    | HTML/CSS/React with live page | DOM assertions                  | frontend, web-game             | sandboxed iframe         |
| `python`     | Editor, Run, tests            | pytest-style asserts            | Python, AI/ML, data            | Pyodide                  |
| `circuit`    | Drag gates on qubits          | Final state vector              | quantum                        | small JS simulator       |
| `contract`   | Contract editor, deploy, call | Results, events, failed attacks | smart contracts, DeFi          | solc-js + in-browser EVM |
| `terminal`   | Commands, YAML, Dockerfiles   | Rule checks on the result       | DevOps, cloud, security        | simulated shell          |
| `diagram`    | Boxes and arrows              | Required parts and links        | system design                  | none                     |
| `none`       | No workspace                  | Lesson checks only              | GRC, manual QA, game design    | none                     |

### The built kind

`**code` — editor, Run, tests.** For JS/TS, fullstack and Node backend tracks.

- **The learner:** writes or fixes code in an editor, runs it, and reads test results.
- **Checked by:** the Arena's sandboxed worker. `review` adds the learner's own proof test on top of the hidden tests.

### The eight planned kinds

`**sql` — query editor and result table.** For database tracks (Databases room).

- **Why a kind:** the code runner only executes JS. SQL needs a server that keeps state between statements and hands rows back.
- **The learner:** writes real SQL against a seeded schema with enough rows to hurt, then tunes a query that is correct but slow.
- **Checked by:** compare returned rows and the final table state. `review` hides a query that returns the right rows while scanning the whole table.
- **Runtime:** PGlite (Postgres in WASM) or sql.js (SQLite).
- **Proves:** right rows and a query plan that holds up on real data.

`**nosql` — query shell and final state.** For MongoDB, Redis and other document/key-value tracks.

- **Why a kind:** the work is documents and commands, not tables. "Right rows" does not describe it; the state after the commands does.
- **The learner:** loads data, runs queries or commands, and checks the documents that come back and the state left behind.
- **Checked by:** returned data plus the final state. `review` hides a missing index, an unbounded query or a key with no expiry.
- **Runtime:** small in-browser engines (Mongo-compatible store, key-value store). No network, no shared cluster.
- **Proves:** the data model supports the queries, and the commands leave the store in the state the task asks for.

`**preview` — live page and DOM assertions.** For frontend, fullstack and web-game tracks.

- **Why a kind:** a UI bug can pass unit tests and still look broken. The learner has to see it.
- **The learner:** writes HTML/CSS/JS (or React) in an editor and watches the page update beside it.
- **Checked by:** DOM assertions plus a screenshot-level check. `review` hides an accessibility, overflow or layout bug that the happy path never shows.
- **Runtime:** sandboxed iframe. Nothing reaches the parent page or the host.
- **Proves:** the page does what the brief asks at the sizes given, not only at the tester's window.

`**python` — notebook and metric checks.** For AI/ML, data science and Python language tracks.

- **Why a kind:** the JS sandbox cannot run Python, and ML progress is measured by a metric, not a pass/fail assert.
- **The learner:** writes Python against a small dataset, runs it, and reads the output and metric.
- **Checked by:** pytest-style asserts for code, and a metric threshold for model/data tasks. `review` hides leakage, a wrong split or a metric that only looks good on the test set.
- **Runtime:** Pyodide in the browser. Small datasets shipped with the lab, no GPU, no real training.
- **Proves:** the code runs and the number is real: the metric beats the target and the wrong conclusion gets caught.

`**circuit` — gates on qubits and state prediction.** For quantum tracks.

- **Why a kind:** you cannot type a qubit. The practice is placing gates and predicting what the state becomes.
- **The learner:** drags gates onto qubits, predicts the measurement, then runs the circuit to check the prediction.
- **Checked by:** the final state vector and the learner's prediction. `review` hides a circuit that looks right on one qubit but never entangles.
- **Runtime:** a small JS simulator. Enough qubits to teach, not enough to be a research tool.
- **Proves:** the final state matches and the prediction was right, not just the run.

`**contract` — contract editor, deploy, call.** For blockchain and Web3 tracks.

- **Why a kind:** contracts need a chain, accounts, gas and events. None of that exists in a plain JS sandbox.
- **The learner:** writes a contract, deploys it to a local chain, calls it from a test wallet, and reads events and balances.
- **Checked by:** call results, emitted events and failed attacks. `review` hides a reentrancy hole, an unchecked call or a missing access check.
- **Runtime:** `solc-js` plus an in-browser EVM. Local and disposable; no testnet keys.
- **Proves:** the contract survives the attack test and balances end where they should.

`**terminal` — commands, config and resulting state.** For DevOps, cloud and security tracks.

- **Why a kind:** the work is the state of a machine: files, services, containers, logs, open ports. A code editor does not show that.
- **The learner:** runs commands and edits YAML or Dockerfiles against a simulated host, then checks what the host looks like.
- **Checked by:** rule checks on the resulting state (container running, port closed, secret removed, pipeline green). `review` hides a config that works until a restart or a failover.
- **Runtime:** a simulated shell. No real host, no real credentials, so a wrong command cannot damage anything.
- **Proves:** the system reaches the state the incident asks for, and the outage is actually fixed.

`**diagram` — boxes, arrows and a written tradeoff.** For system-design and architecture work.

- **Why a kind:** the deliverable is a design, not code. There is nothing to execute, so the check is structural.
- **The learner:** draws services, data stores and queues, then writes the tradeoff in a few sentences.
- **Checked by:** required components and required links, plus the learner's reasoning. There is no run, so a `review` task asks the learner to find the missing piece in someone else's design.
- **Runtime:** none. Boxes and arrows in the browser.
- **Proves:** the design has the parts the problem needs and the learner can defend why, which is also what the capstone defense tests for real.

Before building a new kind, write a short brief for that domain: what the job does, how pros test it, what proves progress, and what runs in the browser.

## 6. What counts (and what can be faked)

> [!WARNING]
> Grading runs in the browser: fast, free, works offline. **A browser result can be faked**, so it only drives practice progress. Anything that counts (XP, layer pass) comes from the server: the layer test, the capstone defense, `awardXp`.

### Where each signal comes from

| Signal | Comes from | Fakeable? | What it is still good for |
| --- | --- | --- | --- |
| Lab task passed | Browser (Arena worker) | Yes: the check runs on the learner's machine | Instant feedback, unlimited retries, works offline |
| Lab progress | localStorage | Yes: it is one key in devtools | Showing "done" in the UI. Nothing rests on it |
| The learner's solution | The learner, an AI, or a friend | Yes | Hidden tests make a copied wrong answer fail anyway |
| Hints and attempts | Browser | Yes, but faking them takes the same effort as doing the task | Shows where the learner struggled, which is where learning happened |
| Layer pass | Server exam | No: the client never sees the key | The only gate that unlocks the next layer |
| XP | `awardXp` on the server | No: one ledger, server-side | The score that other features read |
| Capstone | Server review plus a timed defense | Hard: it has to be defended live | The strongest proof the product has |

### An AI can write the answers

A learner can paste a task into an AI and get the solution. Not solved. Labs are practice: they award no real XP and nobody is judged on them. Proof comes from the layer test and the capstone defense.

### Ideas (not built): make the honest path shorter than the cheat

- **Accept the limit.** Labs are practice. Do not add anti-cheat that punishes anyone who is learning slowly; the layer test and the capstone defense are where honesty is enforced.
- **Grade on the server when it matters.** Send the task id and the learner's code to the worker and keep the hidden tests server-side. The browser result becomes a preview; the server result is the one recorded.
- **Vary the input.** Seed each attempt with different data (a different failing test, order, or dataset). A copied solution from last time no longer passes.
- **Keep the proof test.** `review` already requires the learner's own test to fail on the AI's code (`starter`) and pass on their fix. That is the one step an AI cannot skip for them, because the test has to match their change.
- **Ask for the name.** NameIt already asks for the cause or risk. Match against a short list of accepted phrases, and treat a miss as "try again", not as a fail.
- **Use hints and retries as signals, not bans.** A task passed after four hint steps still teaches; a task "passed" in 4 seconds with no edits is the suspicious one.
- **Ask for one sentence.** End a lab with "What would have broken in production?" and store the answer. It costs nothing and gives the learner a reason to think before moving on.
- **One attempt id per run.** If labs ever award XP, the server needs an attempt id, a rate limit and an audit row per grade, or the same reward can be farmed.

## 7. Code layout

```text
src/features/labs/
  LabsPage.jsx              /labs: the 10 rooms and their labs
  RoomPage.jsx              /labs/:room: one room's tracks and labs
  LabPage.jsx               /learn/:track/:layer/:topic/lab: the workspace
  rooms.js                  10 rooms; category -> room, plus 2 track overrides
  taskTypes.js              label, icon and colors per task type
  components/
    TaskStepper.jsx         Debug -> Build -> Review progress
    TaskBrief.jsx           prompt, goals, request
    Workspace.jsx           file tabs, editor, Run
    ResultsDock.jsx         passed / failed, grouped: AI's tests, your test, hidden
    HintLadder.jsx          nudge -> hint -> near answer, then the solution
    NameItCard.jsx          name the cause or risk
    LabCard.jsx             one lab in a room
    SplitCodeIcon.jsx/.css  the room icon
  content/
    schema.js               zod: lab + fix / write / review (tests only, not shipped)
    index.js                import.meta.glob loader: hasLab, loadLab
    manifest.js             lab metadata for the hub, without loading lab files
    <track>/<layer>/<lesson>.js   one lab per lesson, its own chunk
  lib/
    checkTask.js            grading rules per task type (pure; runner passed in)
    labProgress.js          finished tasks in localStorage; finishing the lab marks the lesson done
  hooks/
    useNextLab.js           the lab that fits the lesson the learner is on

backend/                    no lab module: grading stays in the browser
  modules/roadmap/          tracks and layers the lab URL is built from
  modules/exams/            the layer test; the pass that unlocks, not the lab
  services/progress/xpService.js     the only XP ledger; labs never write XP

shared/roadmapPaths.js      track ids and titles; rooms group these
```

- Labs live in their own files, not inside the lesson file, so a lab can exist before its lesson's steps are written.
- The file name is the lesson slug, so `loadLab(trackId, layerId, slug)` finds the lab by the same key the lesson page uses.
- The `review` task also carries `testFile`, `testStarter` and a reference `proofTest`; its `starter` is the AI's code.
- Grading is browser-side but not ad hoc: `checkTask` runs the learner's file against the task's tests through the same sandboxed worker the Arena uses (passed in as `run`), so the rules live in one pure function.
- `tests/unit/features/labs/content/labs.test.js` validates every lab against `schema.js` and keeps `manifest.js` in sync: every `solution` passes its `tests`, every `starter` fails them, each `review` `starter` passes `happyTests` but fails `tests`, and every lab maps to a room. A broken lab can't ship.
- Foundations is a separate feature: `src/features/foundations/` holds its topics, lessons and System Lab, and its routes live in `src/router.jsx`.

## 8. Next

| Step | What ships | Done when |
| --- | --- | --- |
| 1 | Labs for the rest of MERN layers 1–3, written with the lesson content pipeline | Every pilot lesson has a lab |
| 2 | `parsons` task type (order the lines) | One parsons task per lab |
| 3 | Track → kind mapping and `none` | A non-JS lesson shows no lab cleanly |
| 4 | Next kind by demand (likely `sql`) | Per kind |

| Waits for | Trigger to revisit |
| --- | --- |
| Second lab kind | Users ask for a track that needs it, or mern-2 lab completion is above 50% |
| AI-generated labs | 3+ hand-written labs pass review, so the generator has examples |
| Server grading | Labs start awarding XP |

> [!CAUTION]
> **Riskiest assumption:** learners open the lab instead of skipping to the next lesson. Test with 5 developers on mern-2 before building a second kind. **The number to watch:** lessons finished with the lab passed, per week.

## 9. Research behind it

- Explicit instruction before solving (Kirschner, Sweller & Clark 2006): lesson first, lab second. [paper](https://doi.org/10.1207/s15326985ep4102_1)
- PRIMM (Sentance et al. 2019) and Use-Modify-Create (Lee et al. 2011): work with given code first, then write new code. [PRIMM](https://doi.org/10.1080/08993408.2019.1608781) · [Use-Modify-Create](https://doi.org/10.1145/1929887.1929902)
- Finding and fixing errors teaches deeper than correct examples alone (Adams et al. 2014): task 1 is Debug, and `review` exists. [paper](https://doi.org/10.1016/j.chb.2014.03.053)
- Parsons problems teach as well as writing code in less time (Ericson et al. 2017). [paper](https://doi.org/10.1145/3141880.3141895)
- Step-level automatic feedback gets close to human tutoring (VanLehn 2011). [paper](https://doi.org/10.1080/00461520.2011.611369)
- Feedback that says what's wrong beats right/wrong (Hattie & Timperley 2007). [paper](https://doi.org/10.3102/003465430298487)
