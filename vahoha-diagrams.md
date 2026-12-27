# Vahoha architecture diagrams (Mermaid)
Drawn from OV111/Vahoha at commit 306366a. Paste any block into GitHub, Notion, Obsidian or mermaid.live.

## 1. System overview

Every box is a real file or module. Frontend on Vercel, API on Render, data in MongoDB Atlas + Redis.

```mermaid
flowchart TB
    learner(("Learner"))

    subgraph FE["Frontend · React 19 + Vite · Vercel"]
        router["router.jsx<br/>lazy routes"]
        feats["src/features/*<br/>roadmap · learn · mentor · voice-exam<br/>judgment · capstone · teams · system-map<br/>coding-challenges · mastery · chat"]
        session["lib/session.js<br/>apiFetch · token in memory"]
        cache["useCachedResource<br/>+ queryInvalidation"]
        router --> feats --> cache --> session
    end

    subgraph API["Backend · Express 5 · Render · server.js"]
        mw["app.js middleware<br/>helmet · CORS · globalIpLimiter<br/>blockRecruiters · maintenance"]
        subgraph MODS["modules/&lt;name&gt; · route → validate Zod → controller → service"]
            mLearn["roadmap · exams · learn<br/>coding-challenges · mastery · readiness"]
            mAI["mentor · voice-exam · judgment<br/>capstone · teams ai-lead · system-map"]
            mPlat["auth · billing · chat · notifications<br/>hiring · recruiter · blogs · library"]
        end
        core["backend/services · learning core<br/>userProgress · layerUnlock · xpService<br/>learnerMastery · weakSpots · eventService"]
        llm["groqChat.js + groqGate.js<br/>one gate for every LLM call"]
        ws["websocket/ · Socket.IO<br/>chatHandler"]
        q["queues/notificationQueue<br/>workers/notificationWorker · BullMQ"]
        mw --> MODS
        MODS --> core
        mAI --> llm
        mPlat --> q
    end

    learner --> router
    session -- "HTTPS /api/*" --> mw
    session -. "SSE stream" .-> mAI
    feats -. "Socket.IO" .-> ws

    subgraph EXT["External"]
        groq["Groq<br/>gpt-oss-120b · gpt-oss-20b · Whisper"]
        gh["GitHub API<br/>capstone repos"]
        ext2["Polar · Resend · Cloudinary<br/>Sentry · PostHog · Judge0"]
    end

    llm --> groq
    mAI --> gh
    mPlat --> ext2

    subgraph DATA["Data"]
        mongo[("MongoDB Atlas<br/>native driver")]
        redis[("Redis")]
    end
    core --> mongo
    MODS --> mongo
    q --> redis
    ws --> mongo

    classDef fe fill:#d1fae5,stroke:#059669,color:#064e3b
    classDef api fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef ai fill:#fce7f3,stroke:#db2777,color:#831843
    classDef core fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef ext fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
    class router,feats,session,cache fe
    class mw,mLearn,mPlat,ws,q api
    class mAI,llm ai
    class core core
    class groq,gh,ext2 ext
```

## 2. Every AI feature and the one Groq gate

All chat completions go through services/ai/groqChat.js (token bucket, concurrency cap 8, priority queues, 429 pause). Voice transcription has its own gate.

```mermaid
flowchart LR
    subgraph CALLERS["AI features · callers"]
        direction TB
        mentor["Mentor DevBot<br/>mentor/streamService.js"]
        fold["Conversation folding<br/>mentor/summaryService.js"]
        title["Chat titles<br/>mentor/titleService.js"]
        teach["Teach-back grading<br/>modules/exams/services/teachBackEvaluatorService.js"]
        voice["Voice exam grading<br/>voice-exam/graderService + judgeService"]
        judg["Judgment debrief<br/>judgment/debriefService.js"]
        caprev["Capstone review<br/>capstone/reviewModel.js"]
        capdef["Capstone defense<br/>capstone/defenseService.js"]
        teamplan["Team AI plan + pulse<br/>teams/ai-lead/*"]
        cv["Team CV<br/>teams/membership/cvService.js"]
        smap["System-map understanding check<br/>system-map/understandingService.js"]
    end

    subgraph GATE["services/ai/groqChat.js → groqGate.js"]
        direction TB
        p0["priority 0 · continuation<br/>wait ≤ 20s"]
        p1["priority 1 · interactive<br/>wait ≤ 10s"]
        p2["priority 2 · background<br/>no wait, skipped if busy"]
        bucket["token bucket GROQ_GATE_TPM<br/>max 8 in flight<br/>pause on Groq 429"]
        p0 --> bucket
        p1 --> bucket
        p2 --> bucket
    end

    mentor -- "round 1" --> p1
    mentor -- "tool rounds 2..5" --> p0
    fold --> p2
    title --> p2
    teach --> p1
    voice --> p1
    judg --> p1
    caprev --> p1
    capdef --> p1
    teamplan --> p1
    cv --> p1
    smap --> p1

    m120["openai/gpt-oss-120b"]
    m20["openai/gpt-oss-20b"]
    whisper["Groq Whisper"]
    vgate["own gate<br/>voice-exam/transcribeService.js"]

    bucket --> m120
    bucket --> m20
    voice -. "audio" .-> vgate --> whisper

    busy["GroqBusyError<br/>'busy, try again in N s'<br/>message refunded"]
    bucket -. "can't start in time" .-> busy

    classDef ai fill:#fce7f3,stroke:#db2777,color:#831843
    classDef gate fill:#e0e7ff,stroke:#4f46e5,color:#312e81
    classDef model fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
    classDef warn fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class mentor,fold,title,teach,voice,judg,caprev,capdef,teamplan,cv,smap ai
    class p0,p1,p2,bucket,vgate gate
    class m120,m20,whisper model
    class busy warn
```

## 3. One mentor message, end to end

POST /api/mentor/stream → mentor.controller.js stream() → streamService.streamAgentResponse(). The turn is saved before 'done' is sent.

```mermaid
sequenceDiagram
    autonumber
    actor L as Learner
    participant UI as features/mentor
    participant R as mentor.routes.js
    participant C as mentor.controller stream()
    participant S as sessionService
    participant A as streamService
    participant X as learnerContextService
    participant T as agentTools
    participant G as groqChat + gate
    participant M as Groq gpt-oss-120b
    participant DB as MongoDB

    L->>UI: types message + optional files
    UI->>R: POST /api/mentor/stream
    R->>R: authenticate · aiBurstLimiter · validate streamSchema
    R->>C: stream(req, res)
    C->>DB: hasLiveDefense? hasLiveExam?
    alt defense or exam on the clock
        C-->>UI: 423 mentor paused
    end
    C->>S: reserveDailyMessage · atomic, learner's timezone, plan cap
    alt cap reached
        C-->>UI: 429 daily limit + resetAt
    end
    C->>S: get or create agent_session · pin challengeSlug
    C->>DB: trackEvent mentor_message
    C-)A: titlePromise · gpt-oss-20b, first message only
    C->>UI: open SSE text/event-stream
    C->>A: streamAgentResponse(live history, summary, activity)
    par load context in parallel
        A->>X: getLearnerContext → summarizeLearnerContext
        X->>DB: userProgress · examHistory · learnerMastery<br/>challengeResults · teach_back · teaching log · team stats
    and challenge chat
        A->>T: get_challenge_attempt
    and page names a topic
        A->>T: get_learner_context(topicSlug)
    end
    A->>A: buildBriefing system prompt · fit history to 24k tokens · fence files

    loop up to 5 tool rounds
        A->>G: chat.completions stream, tools on
        G->>M: request
        M-->>A: token deltas + tool_calls
        A-->>UI: delta events, through SolutionGuard in challenge chats
        opt model asked for tools
            A-->>UI: tool_call events
            A->>T: executeTool × N in parallel
            T->>DB: read progress / weak spots / concepts / library<br/>write log_weak_spot · log_teaching_attempt
            A-->>UI: tool_result summaries
        end
    end
    opt rounds ran out while still wanting tools
        A->>G: one last call with tools off
    end
    A-->>C: content · usage · challengeSlug · aborted

    C->>S: addUsageTokens · appendMessages ($push/$slice 20)
    C-)A: foldConversation · gpt-oss-20b background
    C->>DB: recordUsageEvent
    C-->>UI: title · usage · saved(messageId) · done
    Note over L,C: Stop button / tab close → AbortController stops the model,<br/>partial answer is saved. Failure before any answer → message refunded.
```

## 4. Inside the mentor agent loop

streamService.js + agentTools.js + solutionGuard.js. 12 tools, all scoped to the signed-in learner.

```mermaid
flowchart TB
    start(["streamAgentResponse"]) --> slug{"challenge pinned<br/>or activity.surface = challenge?"}
    slug -- yes --> protect["protectedSlug set<br/>prefetch get_challenge_attempt"]
    slug -- no --> topic{"page names a topic?"}
    topic -- yes --> tdetail["prefetch get_learner_context(topic)"]
    topic -- no --> ctx
    protect --> ctx
    tdetail --> ctx
    ctx["learner summary · memoized per turn<br/>fails soft → base prompt"] --> brief

    brief["buildBriefing<br/>SYSTEM_PROMPT + learner summary + activity line<br/>+ challenge focus or topic detail + conversation notes"] --> hist
    hist["buildTurnMessages<br/>stripOldAttachments · fitHistoryToTokenBudget 24k<br/>files wrapped in FILE markers as data"] --> round

    round["round n · groqChat stream, tools on<br/>n=1 interactive · n&gt;1 continuation"] --> out
    out["each text delta"] --> guard{"protectedSlug?"}
    guard -- yes --> sg["SolutionGuard<br/>code fences cut after 4 lines"] --> emit
    guard -- no --> emit["SSE delta to client"]

    round --> calls{"tool_calls?"}
    calls -- none --> finish
    calls -- yes --> run["run all tools in parallel<br/>executeTool · shared write budget<br/>results capped at 6000 chars"]

    subgraph TOOLS["agentTools.js"]
        direction LR
        r1["get_user_progress<br/>get_exam_history<br/>get_weak_spots<br/>get_learner_context"]
        r2["get_concept<br/>get_challenge_attempt<br/>get_capstone_status<br/>get_user_profile"]
        r3["search_posts<br/>search_library"]
        w1["WRITES<br/>log_weak_spot → recomputeMastery<br/>log_teaching_attempt"]
    end
    run --> TOOLS
    TOOLS --> opened{"opened a challenge<br/>not yet protected?"}
    opened -- yes --> reprotect["protect rest of turn<br/>rebuild system prompt"] --> more
    opened -- no --> more{"round &lt; 5?"}
    more -- yes --> round
    more -- no --> last["one final call, tools off"] --> finish

    finish{"empty answer?"} -- yes --> fb["fallback text"] --> ret
    finish -- no --> ret(["return content · usage · slug · aborted"])

    classDef ai fill:#fce7f3,stroke:#db2777,color:#831843
    classDef guard fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef tool fill:#fef3c7,stroke:#d97706,color:#78350f
    class round,brief,hist,ctx ai
    class sg,reprotect,protect guard
    class r1,r2,r3,w1,run tool
```

## 5. Learner model: how evidence becomes mastery

One learner model (learnerMastery), one XP ledger (awardXp), progression only from server-graded exams. The mentor reads this; it doesn't own it.

```mermaid
flowchart LR
    subgraph EVIDENCE["Evidence producers"]
        direction TB
        exam["Layer exam<br/>examEngineService<br/>shuffled, server-graded"]
        tb["Teach-back<br/>evaluateTeachBack + follow-up"]
        vx["Voice exam<br/>voiceExamService"]
        cap["Capstone review + defense"]
        chal["Coding challenges · Arena<br/>isolated-vm / Judge0"]
        mtool["Mentor tools<br/>log_weak_spot · log_teaching_attempt"]
        jd["Judgment simulator<br/>engine.js + debrief"]
    end

    subgraph STORE["backend/services · MongoDB collections"]
        direction TB
        eh[("examHistory")]
        tbs[("teach_back_sessions")]
        ws[("weakSpots")]
        cr[("challengeResults")]
        tlog[("mentor_teaching_log")]
        up[("userProgress")]
        xp[("usersStats · XP")]
        ev[("events · learningActivity")]
    end

    exam --> eh
    exam -- "pass ≥ EXAM_RULES" --> unlock["layerUnlock<br/>markLayerDone"] --> up
    exam -- "missed topics" --> ws
    exam --> award["awardXp"] --> xp
    tb --> tbs
    vx -- "failed criteria / resolved" --> ws
    cap -- "criteria ≤ 1" --> ws
    cap --> award
    chal --> cr
    mtool --> ws
    mtool --> tlog
    exam & tb & vx & cap & mtool -.-> track["trackEvent"] --> ev

    rec["recomputeMastery<br/>buildTopicStates · deriveTopicStatus<br/>topicKey slugs"]
    eh --> rec
    tbs --> rec
    ws --> rec
    rec --> lm[("learnerMastery<br/>shaky · developing · untested · solid")]

    lm --> next["getNextAction"]
    subgraph READERS["Readers"]
        direction TB
        mentorR["Mentor learner summary"]
        roadUI["Roadmap + mastery pages"]
        ready["Readiness / competencies"]
        hire["Hiring trust checks"]
        teamR["Team AI plan uses weak spots"]
    end
    lm --> mentorR
    next --> mentorR
    lm --> roadUI
    up --> roadUI
    lm --> ready --> hire
    ws --> teamR

    classDef prod fill:#d1fae5,stroke:#059669,color:#064e3b
    classDef store fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef core fill:#fce7f3,stroke:#db2777,color:#831843
    classDef read fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    class exam,tb,vx,cap,chal,mtool,jd prod
    class eh,tbs,ws,cr,tlog,up,xp,ev store
    class rec,lm,next,unlock,award core
    class mentorR,roadUI,ready,hire,teamR read
```

## 6. Capstone: repo review → timed defense → certificate

capstone/services/*. Untrusted repo text and answers are fenced with a random nonce per request; scanForInjection flags known patterns.

```mermaid
flowchart TB
    sub["Learner submits GitHub repo URL<br/>submissionService · githubUrl.js"] --> fetch
    fetch["repoFiles.js via githubClient<br/>list ≤ 1500 files · review ≤ 60<br/>12k chars/file · skip &gt; 200 KB · cap 80k total"] --> auto["autoChecks.js"]
    auto --> prompt["reviewPrompt.js · capstone-review-v3<br/>nonce-fenced repo text<br/>scanForInjection → admin flag"]
    prompt --> budget["tokenBudget.js<br/>fit input + max_tokens to GROQ_TPM_LIMIT"]
    budget --> model["reviewModel.runStructured<br/>gpt-oss-120b · strict JSON schema · temp 0<br/>callWithOneRetry"]
    model --> score["rubric 0–4 per criterion<br/>stored with prompt version + usage"]
    score -- "criterion ≤ 1" --> wsp["addWeakSpot → recomputeMastery"]
    score --> notif["notify → BullMQ notification"]
    score --> pass{"review passed?<br/>max 3 attempts per track"}
    pass -- no --> retry["resubmit"] --> sub
    pass -- yes --> dstart["startDefenseService<br/>questions written from learner's own code"]
    dstart --> live["timed question on the clock<br/>mentor paused · 423"]
    live --> ans["answerDefenseService<br/>paste + tab-switch counters recorded"]
    ans --> grade["gradeDefenseService<br/>answers nonce-fenced · strict JSON"]
    grade --> res{"defended?"}
    res -- yes --> cert["awardXp + ensureCertificate"]
    res -- no --> wsp

    classDef ai fill:#fce7f3,stroke:#db2777,color:#831843
    classDef sec fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef ok fill:#d1fae5,stroke:#059669,color:#064e3b
    class model,grade,dstart ai
    class prompt,budget,live sec
    class cert ok
```

## 7. Voice exam grading

voice-exam/services/*. Whisper transcribes, then a grader and a per-criterion judge give two opinions that are combined and verified.

```mermaid
flowchart TB
    start["startAttempt<br/>eligibility · reviewed rubric for layer"] --> turn
    turn["submitTurn<br/>audio or text"] --> stt{"audio?"}
    stt -- yes --> whisper["transcribeService<br/>Groq Whisper · own gate · max seconds"]
    stt -- no --> inj
    whisper --> inj["looksLikeInstruction?<br/>reject prompt-injection answers"]
    inj --> ge["gradeExplanation"]
    ge --> fu["gradeFollowUp<br/>one follow-up question"]
    fu --> fin["finalizeConcepts"]
    subgraph TWO["conceptGrader · two opinions"]
        direction TB
        g1["graderService.gradeTurns<br/>gpt-oss-120b"]
        g2["judgeService.judgeCriterion<br/>per criterion"]
        comb["combineOpinions · isDecisive<br/>verifyJudgement · keepBest"]
        g1 --> comb
        g2 --> comb
    end
    fin --> TWO
    TWO --> dec["decidePass"]
    dec -- pass --> ok["resolveWeakSpot · verified layer"]
    dec -- fail --> bad["addWeakSpot"]
    ok & bad --> ev["trackEvent → recomputeMastery"]

    classDef ai fill:#fce7f3,stroke:#db2777,color:#831843
    classDef sec fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class whisper,g1,g2,comb ai
    class inj sec
```

## 8. New ai/ service (TypeScript), from folder names only

NOT on GitHub yet: these files are added locally but not committed. Boxes are the folders in your screenshot; arrows are the usual flow for this layout and still need checking against the code. Push ai/ and I'll redraw this from the real files.

```mermaid
flowchart TB
    be["Express backend<br/>modules/mentor etc."] -- "HTTP · planned" --> api

    subgraph AI["ai/ · Node + TypeScript · Dockerfile · main.ts"]
        direction TB
        main["main.ts · bootstrap"] --> api["api/<br/>routes + request schemas"]
        api --> sec["security/<br/>auth · injection fencing"]
        sec --> bud["budgets/<br/>token + cost limits"]
        bud --> orch["orchestration/<br/>AI Mentor Orchestrator"]
        orch --> wf["workflows/<br/>multi-step flows"]
        orch --> ag["agents/<br/>teaching · planner · assessment · weakness"]
        ag --> cap["capabilities/<br/>tools the agents can call"]
        orch --> ctx["context/<br/>Learner Context Engine"]
        cap --> infra["infrastructure/<br/>LLM client · DB · RAG store"]
        ctx --> infra
        orch --> evs["events/<br/>emit learning events"]
        sh["shared/ · types + utils"]
        cfg["config/ · env"]
        evl["evaluation/ · evals"]
        tst["tests/"]
    end

    infra --> llm["LLM provider<br/>Groq today"]
    infra --> db[("MongoDB<br/>learnerMastery · weakSpots · examHistory")]
    evs --> core["backend learning core<br/>eventService · recomputeMastery"]

    classDef planned fill:#f1f5f9,stroke:#64748b,color:#0f172a,stroke-dasharray: 5 3
    class main,api,sec,bud,orch,wf,ag,cap,ctx,infra,evs,sh,cfg,evl,tst planned
```
