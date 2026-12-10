# 🎓 Learning system

> **Status · 2026-12-09**
> - ✅ Step-by-step lesson player and Go deeper
> - ✅ **All 27 lessons of MERN layers 1–3 are written** (25 distinct topic pages, shared across tracks)
> - ✅ Roadmap tree tracks lesson progress automatically (localStorage until stage 3)
> - ✅ Mentor opens with lesson context (`lesson` surface)
> - ✅ Voice exam built, separate from the layer test
> - ⏳ One lab (mern-2, closures), see [`LAB_SYSTEM.md`](LAB_SYSTEM.md)
> - 🎯 **Pilot track: MERN, layers 1–3.** The gap is no longer writing: it is checking the lessons (verify script, review), labs, and putting them in front of users
>
> **Code:** `src/features/learn/` (topics in `content/topics/`, lesson-to-topic map in `content/topics/index.js`) · `src/features/labs/` · `src/features/roadmap/lib/nodeProgress.js`

## 💡 Why

A developer doesn't learn from an intro paragraph and a link to someone else's docs. They learn by **reading a real explanation, then writing code, getting feedback, and explaining it back.**

**The fair critique:** *"AI writes the code and explains anything on demand. Why a structured path?"* Part of it is right: memorizing syntax is mostly dead. But depth matters **more** now:

1. **The job shifts from writing code to judging it.** Reviewing AI output and spotting the subtle bug needs a mental model of how things work.
2. **AI is weakest exactly where depth matters:** concurrency, security, performance, system boundaries. Code that doesn't break in production is not cheap.

Also: you can't ask about what you don't know exists (the path is the map), and when everyone can produce code, the scarce hiring signal is **proof of understanding**. Early studies point the same way (Anthropic 2026 on skill formation with AI help; METR 2025 on experienced developers being slower with AI). *Re-check the exact numbers before quoting them publicly.*

> **Positioning:** *AI writes the code. Vahoha makes sure you understand it well enough to be the one in charge.*

| Idea | Where it lives | What the learner does |
| --- | --- | --- |
| Judge code, don't just write it | Lab task **`review`**, lesson step **"Where AI gets it wrong"** | Finds the hidden bug in plausible AI code, proves it with a test, fixes it |
| AI is weak on concurrency, security, performance, boundaries | Content rubric (stage 6) | Every lesson covers how the thing **fails in production** |
| Depth matters | **Go deeper** levels 3–4 | Reads how it works under the hood and why it was designed that way |
| Proof of understanding | **Explain back**, capstone defense | Explains in their own words |
| Use AI the right way | **Mentor hint ladder** | Gets nudges and hints, never the full answer in practice |

## 🗺️ The system at a glance

```mermaid
flowchart TB
    TRACK["🛤️ TRACK<br/>layers → capstone + defense"]
    LAYER["📚 LAYER<br/>lessons → test"]
    LESSON["📖 LESSON<br/>Learn → See it work → Check → Explain → Go deeper"]
    LAB["🧪 LAB<br/>Debug → Build → Review AI code"]
    DAILY["🔁 DAILY<br/>5-minute warm-up from weak topics"]

    TRACK --> LAYER --> LESSON --> LAB
    LESSON -. weak topics .-> DAILY
    LAB -. weak topics .-> DAILY
```

## 🧱 Architecture

**Today:** lesson content and lesson progress live in the browser. The server owns only what must be trusted: exams, unlocking and mastery.

```mermaid
flowchart LR
    subgraph FE["Frontend · src/features"]
        ROAD["roadmap<br/>tree + nodeProgress"]
        LEARN["learn<br/>LayerLearnPage · TopicPage"]
        TOPICS["content/topics/*.js<br/>25 topic pages, lazy chunks"]
        MAP["topics/index.js<br/>lesson slug → topicId"]
        LAB["labs<br/>sandbox worker, hint ladder"]
        LS[("localStorage<br/>lessonStatus · lessonProgress<br/>topicWork · labProgress")]
        MENT["mentor<br/>surface: lesson"]
    end

    subgraph BE["Backend · Express modules"]
        RM["roadmap<br/>/api/roadmaps"]
        EX["exams + voice-exam<br/>server-graded"]
        MS["mastery<br/>/api/mastery"]
        MN["mentor<br/>Groq, Socratic"]
        SV["services/<br/>layerUnlock · userProgressService<br/>learnerMasteryService · xpService"]
    end

    DB[("MongoDB<br/>roadmap_layers · userProgress<br/>learnerMastery")]

    ROAD --> LEARN
    LEARN --> MAP --> TOPICS
    LEARN --> LAB
    LEARN <--> LS
    LAB <--> LS
    ROAD <--> LS
    LEARN -. "page context" .-> MENT --> MN
    ROAD --> RM
    ROAD --> EX
    EX --> SV
    MN --> SV
    SV --> DB
    RM --> DB
    MS --> DB
    ROAD --> MS
```

**Who decides what**

| Fact | Owner | Why |
| --- | --- | --- |
| Lesson text, steps, Go deeper | Frontend files (`content/topics/`) | Public, pre-rendered, no secrets in them |
| Which lesson opens which topic | `content/topics/index.js` (`LESSON_TOPICS`) | Tracks share a topic; written once |
| Lesson status, explain-back text, lab progress | `localStorage` for now | Stage 3 moves it to the server |
| Layer unlocked | Server only (`layerUnlock.js`, passed exam in `userProgress`) | Never trust the client |
| What the learner knows | `learnerMastery` via `recomputeMastery` | One learner model |

**Where a lesson event goes today and after stage 3**

```mermaid
flowchart TB
    A["Learner finishes a lesson or lab task"] --> B["lessonStatus / labProgress"]
    B --> C{"Stage 3 done?"}
    C -- "No (today)" --> D[("localStorage<br/>this browser only")]
    C -- "Yes (planned)" --> E["POST lesson progress<br/>(lesson_progress collection)"]
    E --> F[("MongoDB")]
    D -. "not seen by the server,<br/>the mentor or the funnel" .-> G["Mentor and mastery see only exams,<br/>challenges and capstones"]
    F --> H["Mentor, /progress and funnel can read it"]
    H --> I["Stage 4 and 7: explain feedback and<br/>daily warm-up feed mastery"]
```

**Layer pass flow (server-authoritative, built)**

```mermaid
sequenceDiagram
    participant L as Learner
    participant UI as Frontend
    participant API as /api/exams
    participant U as layerUnlock
    participant DB as MongoDB
    L->>UI: Start layer test
    UI->>API: request attempt
    API-->>UI: shuffled questions, no answer key
    L->>UI: answers
    UI->>API: submit answers
    API->>API: grade on server (shared/exam.js thresholds)
    API->>DB: save attempt, userProgress, recomputeMastery, awardXp
    API->>U: pass? unlock layer N+1
    API-->>UI: result (no client score accepted)
```

## 📖 One lesson

Read first, then practice, the way programmers learn from a good book.

| Step | The learner | Research |
| --- | --- | --- |
| 📖 **Learn** | Reads a real explanation: how it works, with code | Explicit instruction for novices (Kirschner, Sweller & Clark 2006) |
| ▶️ **See it work** | Runs a working example in the browser | Worked examples (Sweller) |
| ❓ **Check** | 2–3 questions, at least one "predict the output" | Retrieval practice (Roediger & Karpicke 2006) |
| 🤖 **Where AI gets it wrong** | Judges a plausible AI answer: what breaks, and why | Erroneous examples (Adams et al. 2014) |
| 🗣️ **Explain** | Types the idea in own words; quick feedback, not graded | Self-explanation (Chi et al. 1994) |
| 🧠 **Go deeper** | Optional deeper levels (below) | |
| 🧪 **Lab** | Fix, write and review code against tests ([`LAB_SYSTEM.md`](LAB_SYSTEM.md)) | Use-Modify-Create (Lee et al. 2011) |

- **Mentor** knows the track, layer and lesson. Hint ladder: nudge → hint → fix.
- **Mastery:** every step feeds it. Weak topics return in the daily warm-up after 1, 3, 7 and 14 days (spaced repetition, Cepeda et al. 2006).
- **Progress is recorded by the system, never ticked by hand:** lesson opened → in progress; finished in the player (or its lab passed) → done; layer test passed → done for every lesson in the layer.
- **Tracks the browser can't run** (Python, Go, Rust…) replace the code steps with Foundations `predict`, `trace` and `observe` until a server sandbox exists.

## 🧠 Go deeper: the depth ladder

Go deeper is **our own detailed explanation** of each topic, written and reviewed in the same pipeline as lessons. Books and official docs are its sources, not its content.

| Level | Question | Example: JS event loop | Where |
| --- | --- | --- | --- |
| 1️⃣ Use it | How do I use it? | `setTimeout`, `await` | Lesson |
| 2️⃣ How it works | What happens? | Call stack, task queue | Lesson |
| 3️⃣ Under the hood | How is it built, and how does it break? | libuv, V8, microtasks vs macrotasks; a starved task queue in production | **Go deeper** |
| 4️⃣ Why this design | Tradeoffs and history | Why JS is single-threaded, vs threads | **Go deeper** |

Mastery records the deepest level reached. Deep pages are public and pre-rendered, which also makes them a source of search traffic.

## 🎙️ Layer exam

| | Checks | Status |
| --- | --- | --- |
| **MCQ** | Knowledge | Built (`examEngineService`). See [`EXAM_INTEGRITY.md`](EXAM_INTEGRITY.md) |
| **Voice defense** | Understanding: explain one random topic, answer 2 follow-ups, graded against a concept rubric | Built, a separate exam at `/voice-exam/:layerId`. Optional for the pilot (D1). See [`VOICE_EXAM.md`](VOICE_EXAM.md) |

## 🎯 Pilot: MERN

Everything is proven on one track before any other gets content.

| MERN layers 1–3 | Status |
| --- | --- |
| 📖 Lessons | ✅ **27 of 27 written** (mern-1: 9, mern-2: 8, mern-3: 10). ⏳ Not yet run through a verify script or hand-reviewed |
| 🧪 Labs | ⏳ 1 (mern-2 closures) |
| ❓ Test questions | ✅ 60 per layer written (`docs/exam-prompts/fullstack/mern-output.md`) · import and hand-check pending |
| 💻 Coding challenges | ✅ 5 per layer |
| 🚀 Capstone | ✅ exists |
| 🐛 Content bug | ✅ Fixed: the `react-events` page says pooling was removed in React 17. The roadmap title *"Synthetic events and event pooling in React"* still names it (ids are permanent, the title may change) |

> **Watch two numbers:** lesson completion (started → finished) and 7-day return. If they're low on 27 good lessons, more content won't fix it. No user has gone through them yet.

## 🧩 Open problem: layer depth

> **Status · 2026-11-25:** under discussion, nothing decided. Raised by the founder: 8 topics for Node & Express, or React Fundamentals followed by 8 for React Advanced, is not enough to make a developer.

**What we see.** 181 tracks, 1,846 layers, 14,913 lesson titles. 1,749 layers (95%) have exactly 8 lessons: the roadmaps were filled from one template (4 subtopics × 2), whatever the size of the topic.

**It is three problems, not one:**

| Problem | Question |
| --- | --- |
| **Coverage** | Is something important missing? (Exams, challenges and projects ask for things no lesson teaches.) |
| **Depth** | Can the learner *do* it after reading? |
| **Cost** | Who writes and maintains it all? |

More topics help only coverage. Sharing helps only cost. Neither gives depth: someone can read 22 Node topics and still not build an API.

**Ideas so far**

| Idea | Good | Problem |
| --- | --- | --- |
| ~22 core + 8 deep topics for layer 5 | Coverage | Too much to write, too long to finish, still only reading |
| Link to other paths (MERN → Node) | No writing | Learners leave and may not return; `node-dev` teaches Fastify and PostgreSQL, not Express and MongoDB; its topics aren't written |
| Shared modules (Node comes into MERN) | Written once, learner never leaves | Solves cost, not depth. Paths that differ in code (MongoDB or PostgreSQL auth) share only the theory |
| Audit prompt per layer (job tasks → skills → gaps) | Finds gaps | AI pads and invents: check against official docs, junior job posts, our own exams and challenges |
| **Milestones (leading idea)** | Depth | Below |

**Leading idea: layers differ in kind.** *Concept* layers (JavaScript, React basics) work as topic pages. *Craft* layers (Node & Express, MongoDB, deployment) become one project in checked milestones, and a topic opens when a milestone needs it. Example for `mern-5`, a blog API:

| # | Milestone | Needs |
| :---: | --- | --- |
| 1 | A server that answers | How Node waits, modules and npm |
| 2 | Posts: list, read, create | Routes, requests and responses, REST and status codes |
| 3 | Bad input is refused | Middleware, validation |
| 4 | Nothing crashes it | Async errors, error handler |
| 5 | 10,000 posts | Pagination and filters |
| 6 | Someone else can read the code | Structure, config, logs |
| 7 | Something breaks: find it | Debugging, judgment case |

A topic is core only if a milestone or the test can't be done without it, so the number of topics follows from the project (about 12 here). Deep extras are a short box in the topic or the Mentor, not pages.

**Constraints**
- Keep layer ids (`mern-5`): exams, rubrics, challenges and saved progress use them. Layers grow inside; they aren't split or renumbered.
- *Next* always stays in the learner's own path.
- Topics are shared by `topicId` (already true for the 27 written ones), and never linked while unwritten.

**Not known yet**
1. Finish line for a craft layer: *understand* Node and Express, or *have built* a working API? (Proposal: built. **Founder decides.**)
2. How to check Express code: server sandbox, or the learner's repo (the capstone review already reads repos).
3. Do learners prefer milestones or reading first? No user has tried either.

**Next step, before any code:** design `mern-5` on paper (milestones, topics, how each is checked), show it to 3 developers and ask: *"After this, could you build an API alone? What's missing?"*

## ⚖️ Decisions

| # | Decision | Status |
| :---: | --- | --- |
| **D1** | Voice gate | **Optional for the pilot** ("Verified" badge only). Gating unvalidated users adds friction before we know they want the product |
| **D2** | Content source | AI drafts in the lesson schema from fetched official docs → a script validates and runs the code → the founder reviews. One hand-written rubric decides what to keep |
| **D3** | Pilot | **MERN, layers 1–3** (decided 2026-10-20), for lessons, tests, challenges and capstone together |

## 🏗️ Build stages

Each stage ships on its own. A lesson without a content file keeps the old page, so there is no big-bang migration. **Order now:** finish 6 (verify and review) → 3 → labs → 4 → 7. Content was the bottleneck and is written, so checking it and user testing come next.

| Stage | What ships | Done when |
| --- | --- | --- |
| ✅ **1** | Step player: one step per screen (`?step=N`), questions between steps, live code panel, predict steps lock Run until answered, explain-back, Go deeper on the finish screen | Done 2026-10-18 |
| ✅ **Auto progress** | Roadmap tree shows lesson progress (`lessonStatus.js`, `nodeProgress.js`) | Done 2026-10-20 |
| 🟡 **6 · writing done, checking open** | Content pipeline: MERN layers 1–3 are written (27 lessons). Still open: a script that validates the lesson schema and runs the code, and the founder's review | A lesson verify script (not written yet) passes for mern-1..3 |
| **3** | Progress on the server: `lesson_progress` collection and API behind `lessonStatus.js` | Progress survives devices; the funnel can read it |
| **Labs** | More `code` labs (1 exists) ([`LAB_SYSTEM.md`](LAB_SYSTEM.md)) | A learner passes a lab in under 15 minutes |
| **4** | Explain gets AI feedback against `mustMention`; result feeds mastery | Weak explanations mark the topic `shaky` |
| ✅ **5** | Mentor opens with lesson context (`surface: "lesson"`) | Mentor's first reply names the lesson |
| **7** | Daily warm-up (spaced review, 1/3/7/14 days) | Due items appear on `/progress` |
| ✅ **8** | Voice exam (D1), separate from the layer test | A pass shows as "Verified" |
