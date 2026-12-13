// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-sqlalchemy-session",
  title: "The Session: unit of work, flush vs commit, identity map",
  mystery: "Two requests ran at the same time. Request A updated a user's email but hadn't committed yet — and request B's query returned A's uncommitted value. Tests never caught it because each test used a fresh session. What did the two requests share that they shouldn't have?",
  minutes: 35,
  lang: "python",
  requires: ["py-sqlalchemy-models", "db-transactions", "py-context-managers"],

  shortAnswer:
    "The Session is the unit of work: it tracks every object you touched, batches changes, and writes them in ONE transaction on commit. flush() sends SQL inside the transaction without committing; commit() ends it. The identity map guarantees one Python object per row per session — which is why sessions must be per-request, never shared or long-lived.",

  ideas: [
    { id: "unit-of-work", text: "Session tracks all loaded/dirty objects and flushes changes together — the unit of work pattern" },
    { id: "flush-vs-commit", text: "flush() emits SQL inside the open transaction; commit() makes it durable — flush ≠ commit" },
    { id: "identity-map", text: "One Python object per row per session — repeated queries return the SAME instance" },
    { id: "session-scope", text: "Session per request/task — a shared session leaks uncommitted state between users" },
    { id: "rollback", text: "rollback() undoes pending changes AND expires objects — call it in except/finally" },
    { id: "select-20", text: "SQLAlchemy 2.0 queries: session.scalars(select(Model).where(...)) — no legacy Query API" },
  ],

  misconceptions: [
    {
      id: "flush-is-commit",
      belief: "session.flush() saves the data permanently",
      correction: "flush() only sends SQL inside the open transaction — nothing is durable until commit(). A rollback after flush undoes it all.",
    },
    {
      id: "one-session",
      belief: "One global Session is fine — it's just a connection wrapper",
      correction: "The Session holds identity-map state AND an open transaction. Sharing it across requests leaks uncommitted objects and dirty state between users — a corruption bug that never reproduces in single-session tests.",
    },
    {
      id: "autocommit", belief: "The Session auto-commits like old 0.x behavior",
      correction: "Since 1.4/2.0 the Session does NOT autocommit — you must call commit() explicitly. 'It worked before' code that relied on autocommit silently lost writes.",
    },
  ],

  sections: [
    {
      id: "uow",
      title: "The unit of work: change tracking",
      simpler:
        "The Session watches every object you load or create. When you modify an attribute it marks the object dirty; on flush it computes the minimal SQL to sync the DB with your changes — inserts, updates, deletes batched into one transaction.",
      blocks: [
        {
          id: "uow-1",
          type: "text",
          body: `What the Session actually does:\n\n\`\`\`python\nuser = session.get(User, 1)     # SELECT — object now TRACKED\nuser.name = "Ada"               # marks dirty — NO SQL yet\npost = Post(title="hi", author=user)\nsession.add(post)                  # marks pending — NO SQL yet\n\nsession.flush()                   # INSERT post + UPDATE user — inside txn, NOT committed\n# ... more work ...\nsession.commit()                  # transaction ends — durable\n\`\`\`\n\nKey mechanics:\n\n- **Tracking**: objects become persistent on load/add; attribute changes are detected automatically (no save() call needed)\n- **flush()**: emits pending SQL (INSERT/UPDATE/DELETE) inside the CURRENT transaction — you can keep working after it\n- **commit()**: commits the transaction AND expires all objects by default (next attribute access re-SELECTs)\n- **expire_on_commit=False**: engine/sessionmaker option — keeps attributes loaded after commit (fewer surprise queries, staler data)\n- **Identity map**: ` + "`session.get(User, 1)`" + ` twice returns the SAME Python object — guaranteed within a session\n- **Dirty checking**: only changed columns go into UPDATE — ` + "`user.name = x`" + ` doesn't rewrite every column\n\nThe unit-of-work value: you express intent ('change these objects'), the Session figures out the minimal SQL and ordering — including dependency ordering for FK constraints (insert author before post).`,
        },
        {
          id: "uow-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from sqlalchemy import select\nfrom sqlalchemy.orm import Session\n\ndef rename_user(session: Session, user_id: int, name: str) -> User:\n    user = session.scalar(select(User).where(User.id == user_id))\n    if user is None:\n        raise ValueError("no such user")\n    user.name = name          # dirty — no SQL yet\n    session.flush()           # UPDATE inside txn — get PKs/constraints checked NOW\n    return user               # still uncommitted!\n\n# caller decides when to commit — the function only staged the change`,
        },
        {
          id: "q-flush",
          type: "question",
          ideaId: "flush-vs-commit",
          kind: "choice",
          prompt: "After session.flush(), another process queries the DB. Can it see your changes?",
          options: [
            { id: "no", text: "No — flush is inside the uncommitted transaction; only your session sees it" },
            { id: "yes", text: "Yes — flush writes permanently" },
            { id: "maybe", text: "Depends on isolation level" },
          ],
          answerId: "no",
          why: "flush emits SQL but doesn't commit — other transactions can't see uncommitted writes (that's what transactions ARE).",
          difficulty: 2,
        },
      ],
    },
    {
      id: "scope",
      title: "Session scope: per request, never shared",
      simpler:
        "A Session is a workspace, not a connection. Give each request its own — open it, do work, commit or rollback, close it. A shared session means request A's uncommitted objects are visible inside request B's transaction.",
      blocks: [
        {
          id: "sc-1",
          type: "text",
          body: `The dangerous pattern — module-level session:\n\n\`\`\`python\nsession = Session(engine)          # ONE session for the whole app — WRONG\n\n@app.get("/users/{id}")\ndef get_user(id: int):\n    return session.get(User, id)   # shares state with every other request\n\`\`\`\n\nWhy it corrupts:\n\n- Request A loads user, modifies email — dirty, uncommitted\n- Request B queries — the identity map may return A's DIRTY object\n- A crashes before commit — B's 'read' saw data that never existed\n- Identity map collisions: two requests get the SAME Python object for a row\n\nThe correct pattern — session per unit of work (FastAPI dependency):\n\n\`\`\`python\nfrom collections.abc import Iterator\nfrom sqlalchemy.orm import Session\n\ndef get_session() -> Iterator[Session]:\n    with Session(engine) as session:      # __enter__/__exit__ = begin/close\n        try:\n            yield session\n            session.commit()\n        except Exception:\n            session.rollback()\n            raise\n\`\`\`\n\nOr the context-manager shorthand — ` + "`with Session(engine) as s:`" + ` auto-begins on first use and closes on exit (rollback if uncommitted).\n\nRules:\n\n- One session per REQUEST (web) or per TASK (async — see py-sqlalchemy-async)\n- Never store sessions in globals, class attributes, or thread-locals beyond the request\n- Session ≠ connection: the session CHECKS OUT a pooled connection lazily on first query and returns it on close/commit`,
        },
        {
          id: "sc-case",
          type: "realCase",
          title: "The email that appeared before it was saved",
          situation: "A support tool let agents edit user profiles. Occasionally an agent saw a colleague's unsaved email change — then it 'reverted' a minute later.",
          problem: "Intermittent 'ghost' data — hard to reproduce, worse under load.",
          cause: "The app used one global Session. Agent A's uncommitted edit sat in the shared identity map; Agent B's query returned the same dirty object. When A's request ended without commit, B saw the phantom value vanish.",
          fix: "Session-per-request via a dependency. Each request now gets a fresh identity map — no cross-request visibility, ever.",
        },
        {
          id: "q-scope",
          type: "question",
          ideaId: "session-scope",
          kind: "choice",
          prompt: "Why can't two concurrent requests share one Session safely?",
          options: [
            { id: "state", text: "The identity map + open transaction leak uncommitted/dirty objects between them" },
            { id: "locks", text: "Sessions hold DB locks" },
            { id: "speed", text: "It's slower" },
          ],
          answerId: "state",
          why: "Session state (tracked objects, pending changes, open txn) is per-session — sharing it mixes two units of work into one.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "queries",
      title: "2.0-style queries: select() and scalars()",
      simpler:
        "SQLAlchemy 2.0 dropped the legacy Query API. You build select() statements and execute them through the session — scalars() for single-column/entity results, scalars().all() for lists.",
      blocks: [
        {
          id: "q-1",
          type: "text",
          body: `The 2.0 query style — explicit, composable, type-checked:\n\n\`\`\`python\nfrom sqlalchemy import select\n\n# single entity\nuser = session.scalar(select(User).where(User.id == 1))\n\n# list of entities\nusers = session.scalars(select(User).where(User.active == True)).all()\n\n# specific columns — returns Rows, not entities\nrows = session.execute(\n    select(User.name, User.email).where(User.active == True)\n).all()\n\n# count\ncount = session.scalar(select(func.count()).select_from(User))\n\n# get by PK — shortcut, checks identity map first\nuser = session.get(User, 1)\n\`\`\`\n\nKey methods:\n\n- ` + "`session.scalar(stmt)`" + ` — exactly one value (or None)\n- ` + "`session.scalars(stmt)`" + ` — ScalarResult: iterate entities/values; \`.all()\`, \`.first()\`, \`.one()\`\n- ` + "`session.execute(stmt)`" + ` — full Result with rows/columns\n- ` + "`session.get(Model, pk)`" + ` — by primary key; returns identity-mapped instance if already loaded\n- ` + "`select()`" + ` builds the statement — ` + "`.where()`" + `, ` + "`.order_by()`" + `, ` + "`.limit()`" + `, ` + "`.join()`" + ` chain like SQL\n\nLegacy ` + "`session.query(User).filter_by(...)`" + ` still works in 2.0 but is legacy — don't write new code with it. ` + "`session.get()`" + ` vs ` + "`select().where(pk)`" + `: get() checks the identity map first (may avoid a query); select always hits the DB pattern unless cached.`,
        },
        {
          id: "q-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from sqlalchemy import select, func\n\n# top 10 recent active users\nstmt = (\n    select(User)\n    .where(User.active == True, User.deleted_at.is_(None))\n    .order_by(User.created_at.desc())\n    .limit(10)\n)\nusers = session.scalars(stmt).all()\n\n# aggregate — count per status\nstmt = (\n    select(Order.status, func.count())\n    .group_by(Order.status)\n)\nfor status, n in session.execute(stmt).all():\n    print(status, n)`,
        },
        {
          id: "q-select",
          type: "question",
          ideaId: "select-20",
          kind: "choice",
          prompt: "What's the difference between session.scalar(select(User).where(...)) and session.get(User, 1)?",
          options: [
            { id: "map-vs-query", text: "get() checks the identity map first — may return cached object without SQL; scalar(select) always queries" },
            { id: "same", text: "Nothing — identical" },
            { id: "pk-only", text: "get only works on integers" },
          ],
          answerId: "map-vs-query",
          why: "get() is identity-map-aware; select() builds a real query. get is for PK lookups, select for everything else.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "practice",
      title: "A complete request lifecycle",
      simpler:
        "The production pattern: dependency yields a session → handler queries/changes → dependency commits on success, rolls back on exception, closes always.",
      blocks: [
        {
          id: "pr-1",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from collections.abc import Iterator\nfrom fastapi import Depends\nfrom sqlalchemy import select\nfrom sqlalchemy.orm import Session\n\ndef get_session() -> Iterator[Session]:\n    with Session(engine) as session:\n        try:\n            yield session\n            session.commit()          # success path\n        except Exception:\n            session.rollback()          # failure path — undo pending\n            raise\n        # __exit__ closes — returns connection to pool\n\n@app.patch("/users/{user_id}")\ndef update_user(\n    user_id: int,\n    payload: UserUpdate,\n    session: Session = Depends(get_session),\n):\n    user = session.get(User, user_id)\n    if user is None:\n        raise HTTPException(404)      # rollback happens in dependency\n    for k, v in payload.model_dump(exclude_unset=True).items():\n        setattr(user, k, v)           # dirty tracking — no save() call\n    session.flush()                    # constraints checked NOW, still uncommitted\n    return user                        # dependency commits after return`,
        },
        {
          id: "pr-anatomy",
          type: "text",
          body: `Every piece has a job:\n\n- ` + "`Depends(get_session)`" + ` — FastAPI calls the generator per request; session lifecycle is automatic\n- ` + "`session.get()`" + ` — identity-map lookup; returns the SAME object if already loaded this request\n- ` + "`setattr`" + ` loop — dirty tracking detects changes; no explicit save\n- ` + "`flush()`" + ` — surface constraint violations (unique, FK) BEFORE commit so the handler can still react\n- ` + "`commit()`" + ` in the dependency — ONLY on success; exceptions → ` + "`rollback()`" + `\n- ` + "`with Session()`" + ` — ` + "`__exit__`" + ` returns the pooled connection even on exception\n\nWhy flush before return: constraint errors surface while you can still return a 4xx instead of a 500 at commit time.`,
        },
        {
          id: "q-lifecycle",
          type: "question",
          ideaId: "unit-of-work",
          kind: "choice",
          prompt: "Why does the dependency commit AFTER the handler returns rather than inside it?",
          options: [
            { id: "deferred", text: "So any exception in serialization/response still triggers rollback — commit only on fully successful request" },
            { id: "speed", text: "It's faster" },
            { id: "required", text: "SQLAlchemy requires it" },
          ],
          answerId: "deferred",
          why: "Committing in the dependency's success path means the transaction covers the whole request — errors anywhere roll back cleanly.",
          difficulty: 3,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Session per request via dependency injection (FastAPI) or context manager",
      "session.get() for PK lookups — identity-map aware",
      "select() + scalars() for 2.0-style queries",
      "flush() to surface constraint errors before commit",
      "expire_on_commit=False when post-commit access patterns need it",
    ],
    avoid: [
      "Global/module-level Session — state leaks between requests",
      "session.query() legacy API in new code",
      "Calling commit() inside helper functions — let the outer scope decide",
      "Keeping sessions open across requests or storing them in caches",
    ],
  },

  explain: {
    prompt: "Explain the Session as a unit of work, flush vs commit, the identity map, and why sessions must be per-request.",
    modelAnswer:
      "The Session is SQLAlchemy's unit of work: it tracks every loaded or added object, detects attribute changes automatically, and on flush() emits the minimal INSERT/UPDATE/DELETE SQL inside the current transaction. commit() ends the transaction durably; flush() alone leaves changes uncommitted and invisible to other transactions. The identity map guarantees one Python object per database row per session — repeated loads return the same instance. This is exactly why sessions must be scoped per request: a shared session's identity map and open transaction leak uncommitted state between concurrent requests, producing 'ghost' reads that never reproduce in tests. The production pattern is a dependency that yields a fresh Session per request, commits on success, rolls back on exception, and closes to return the pooled connection. Queries use the 2.0 style — select() statements executed via session.scalar/scalars/execute, with session.get() for identity-map-aware PK lookups.",
  },

  reviewQuestions: [
    {
      id: "r-flush",
      ideaId: "flush-vs-commit",
      kind: "choice",
      prompt: "session.flush() vs session.commit():",
      options: [
        { id: "diff", text: "flush emits SQL inside the txn; commit makes it durable" },
        { id: "same", text: "Identical" },
        { id: "flush-only", text: "flush commits, commit flushes" },
      ],
      answerId: "diff",
      why: "flush = SQL sent but transaction open; commit = transaction ended, durable.",
      difficulty: 1,
    },
    {
      id: "r-identity",
      ideaId: "identity-map",
      kind: "choice",
      prompt: "session.get(User, 1) called twice in one session returns:",
      options: [
        { id: "same", text: "The same Python object — identity map" },
        { id: "two", text: "Two different objects" },
        { id: "none", text: "None the second time" },
      ],
      answerId: "same",
      why: "Identity map: one object per row per session — the second get returns the cached instance.",
      difficulty: 2,
    },
    {
      id: "r-scope",
      ideaId: "session-scope",
      kind: "choice",
      prompt: "A global Session shared across requests causes:",
      options: [
        { id: "leak", text: "Uncommitted/dirty objects visible across requests — corruption bugs" },
        { id: "slow", text: "Just slower queries" },
        { id: "fine", text: "Nothing — sessions are stateless" },
      ],
      answerId: "leak",
      why: "Session state is per-unit-of-work — sharing mixes concurrent work into one identity map/transaction.",
      difficulty: 2,
    },
    {
      id: "r-20",
      ideaId: "select-20",
      kind: "choice",
      prompt: "SQLAlchemy 2.0 query style uses:",
      options: [
        { id: "select", text: "select() + session.scalars()/scalar()/execute()" },
        { id: "query", text: "session.query() legacy API" },
        { id: "raw", text: "Raw SQL strings only" },
      ],
      answerId: "select",
      why: "2.0 style is select() statements; session.query() is legacy.",
      difficulty: 1,
    },
  ],

  summary: [
    "Session = unit of work: tracks changes, flushes minimal SQL in one txn",
    "flush() = SQL sent, uncommitted; commit() = durable",
    "Identity map: one object per row per session — hence per-request scope",
    "Never share a Session across requests — state leaks between users",
    "2.0 queries: select() + scalars()/scalar()/execute(); get() for PK lookups",
  ],

  sources: [
    { label: "SQLAlchemy 2.0 docs: Session Basics", url: "https://docs.sqlalchemy.org/en/20/orm/session_basics.html" },
    { label: "SQLAlchemy 2.0 docs: Using the Session", url: "https://docs.sqlalchemy.org/en/20/orm/session.html" },
    { label: "SQLAlchemy 2.0 docs: Querying", url: "https://docs.sqlalchemy.org/en/20/orm/queryguide/" },
  ],
};
