// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-sqlalchemy-async",
  title: "Async SQLAlchemy: async engine, AsyncSession, asyncpg",
  mystery: "A FastAPI app used the normal sync Session inside async handlers 'because it worked in tests'. Under real load, the event loop froze — every endpoint stalled whenever anyone touched the database. What did the sync Session do that async code can't tolerate?",
  minutes: 30,
  lang: "python",
  requires: ["py-sqlalchemy-session", "py-asyncio-basics", "py-concurrency-models"],

  shortAnswer:
    "Async SQLAlchemy uses create_async_engine (asyncpg driver) and AsyncSession — every database call is awaited, yielding to the event loop instead of blocking it. Lazy relationship loads must be awaited too (selectinload/joinedload avoid that). One AsyncSession per task — never shared across concurrent tasks.",

  ideas: [
    { id: "async-engine", text: "create_async_engine + asyncpg driver — the URL uses postgresql+asyncpg://" },
    { id: "async-session", text: "AsyncSession mirrors Session but all DB methods are coroutines — await them" },
    { id: "no-blocking", text: "Sync Session inside async handler blocks the event loop — freezes ALL requests" },
    { id: "await-lazy", text: "Lazy loads are sync under the hood — awaitable attributes or eager loading required" },
    { id: "eager-load", text: "selectinload/joinedload fetch relationships in the original query — avoids N+1 AND async issues" },
    { id: "session-per-task", text: "One AsyncSession per asyncio task — sharing across tasks corrupts state" },
  ],

  misconceptions: [
    {
      id: "sync-in-async",
      belief: "A sync Session works fine inside an async FastAPI handler",
      correction: "Sync DB calls block the event loop thread — every other request freezes while the query runs. Tests pass with one user; production falls over under concurrency.",
    },
    {
      id: "await-everything",
      belief: "Every attribute access needs await in async SQLAlchemy",
      correction: "Only database-touching operations are coroutines — scalars(), execute(), commit(), refresh(). Loaded attributes are plain values. But lazy relationship loads DO hit the DB and must be eager-loaded or awaited.",
    },
    {
      id: "share-session",
      belief: "One AsyncSession can be shared across concurrent tasks like a connection",
      correction: "AsyncSession is not safe for concurrent use — tasks interleave mid-transaction and corrupt each other's unit of work. One session per task/request.",
    },
  ],

  sections: [
    {
      id: "engine-session",
      title: "create_async_engine and AsyncSession",
      simpler:
        "Swap create_engine for create_async_engine with the asyncpg driver, and Session for AsyncSession — then every database call becomes await. Everything else about the session (unit of work, identity map) is the same.",
      blocks: [
        {
          id: "as-1",
          type: "text",
          body: `\`\`\`python\nfrom sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker\n\nengine = create_async_engine(\n    "postgresql+asyncpg://user:pass@host/db",\n    pool_size=10,\n    max_overflow=5,\n    pool_pre_ping=True,\n)\n\nasync_session = async_sessionmaker(engine, expire_on_commit=False)\n\`\`\`\n\nThe async session lifecycle:\n\n\`\`\`python\nasync with async_session() as session:\n    user = await session.get(User, 1)        # coroutine — MUST await\n    user.name = "Ada"\n    await session.commit()                    # coroutine\n\`\`\`\n\nWhat's different from sync:\n\n- ` + "`session.get/scalar/scalars/execute/commit/rollback/flush/refresh`" + ` are ALL coroutines — forget ` + "`await`" + ` and you get "coroutine was never awaited" warnings or silent no-ops\n- ` + "`async with`" + ` instead of ` + "`with`" + ` — the session's enter/exit are async\n- ` + "`async_sessionmaker`" + ` replaces ` + "`sessionmaker`" + `\n- Everything else identical: identity map, unit of work, ` + "`select()`" + ` queries, relationships\n\nDriver choice: ` + "`asyncpg`" + ` is the fast default for Postgres. ` + "`postgresql+asyncpg://`" + ` — install with ` + "`uv add sqlalchemy[asyncio] asyncpg`" + `.`,
        },
        {
          id: "as-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from sqlalchemy import select\nfrom sqlalchemy.ext.asyncio import AsyncSession\n\nasync def get_user(session: AsyncSession, user_id: int) -> User | None:\n    return await session.get(User, user_id)\n\nasync def list_active(session: AsyncSession) -> list[User]:\n    stmt = select(User).where(User.active == True)\n    result = await session.scalars(stmt)\n    return result.all()\n\n# FastAPI dependency — async generator\nasync def get_session() -> AsyncIterator[AsyncSession]:\n    async with async_session() as session:\n        try:\n            yield session\n            await session.commit()\n        except Exception:\n            await session.rollback()\n            raise`,
        },
        {
          id: "q-await",
          type: "question",
          ideaId: "async-session",
          kind: "choice",
          prompt: "In an async handler, calling session.get(User, 1) WITHOUT await:",
          options: [
            { id: "warn", text: "Returns a coroutine — 'never awaited' warning, query never runs" },
            { id: "works", text: "Works fine — await is optional" },
            { id: "error", text: "SyntaxError at compile time" },
          ],
          answerId: "warn",
          why: "AsyncSession methods are coroutines — without await nothing executes and Python warns at GC.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "lazy-loads",
      title: "Lazy loads must be eager in async",
      simpler:
        "Accessing user.posts in async SQLAlchemy tries to run a sync lazy-load query — which fails (or blocks). Load relationships eagerly with selectinload/joinedload so they're fetched in the original query.",
      blocks: [
        {
          id: "ll-1",
          type: "text",
          body: `The trap:\n\n\`\`\`python\nuser = await session.get(User, 1)\nposts = user.posts          # lazy load — SYNC query inside async context\n# MissingGreenlet: greenlet_spawn has not been called\n\`\`\`\n\nLazy loading needs to run sync DB code — impossible inside the async greenlet. Solutions:\n\n1. **Eager load** — fetch relationships in the original query (best):\n\n\`\`\`python\nfrom sqlalchemy.orm import selectinload\n\nstmt = (\n    select(User)\n    .where(User.id == 1)\n    .options(selectinload(User.posts))\n)\nuser = await session.scalar(stmt)\nposts = user.posts            # already loaded — no query\n\`\`\`\n\n- ` + "`selectinload`" + ` — separate IN query per relationship (good for collections)\n- ` + "`joinedload`" + ` — SQL JOIN in the same query (good for many-to-one)\n- ` + "`subqueryload`" + ` — subquery variant\n\n2. **Awaitable attributes** — opt-in lazy loading that works in async:\n\n\`\`\`python\nfrom sqlalchemy.ext.asyncio import AsyncAttrs\n\nclass User(AsyncAttrs, Base):\n    posts: Mapped[list["Post"]] = relationship(back_populates="author")\n\nuser = await session.get(User, 1)\nposts = await user.awaitable_attrs.posts   # explicitly awaited lazy load\n\`\`\`\n\nEager loading is almost always better — it also fixes the N+1 problem (see db-n-plus-one).`,
        },
        {
          id: "ll-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from sqlalchemy import select\nfrom sqlalchemy.orm import joinedload, selectinload\n\n# many-to-one: author on each post — joinedload\nstmt = (\n    select(Post)\n    .options(joinedload(Post.author))\n    .limit(50)\n)\nposts = (await session.scalars(stmt)).all()\nfor p in posts:\n    print(p.author.name)          # no extra queries — JOINed\n\n# one-to-many: posts on each user — selectinload\nstmt = (\n    select(User)\n    .options(selectinload(User.posts))\n    .where(User.active == True)\n)\nusers = (await session.scalars(stmt)).all()\n# posts already loaded for ALL users in one extra IN query`,
        },
        {
          id: "q-lazy",
          type: "question",
          ideaId: "await-lazy",
          kind: "choice",
          prompt: "user.posts inside async code raises MissingGreenlet. The best fix?",
          options: [
            { id: "eager", text: "Eager-load with selectinload/joinedload in the original query" },
            { id: "await-attr", text: "Always use awaitable_attrs — never eager load" },
            { id: "ignore", text: "Wrap in try/except and retry" },
          ],
          answerId: "eager",
          why: "Eager loading fetches in the original query — avoids both the async error AND N+1. awaitable_attrs works but still issues a query per access.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "concurrency",
      title: "One session per task — async gotchas",
      simpler:
        "An AsyncSession can't be shared across concurrent asyncio tasks — they interleave inside the same transaction. Give each task/request its own session, like sync per-request but stricter.",
      blocks: [
        {
          id: "cc-1",
          type: "text",
          body: `The rule: ` + "`AsyncSession`" + ` is bound to ONE task at a time. Concurrent tasks sharing a session interleave queries inside the same transaction — identity map confusion, dirty state crossing tasks, deadlocks.\n\nCorrect patterns:\n\n\`\`\`python\n# FastAPI — dependency per request\nasync def get_session() -> AsyncIterator[AsyncSession]:\n    async with async_session() as s:\n        yield s\n\n# asyncio.gather — each task gets its OWN session\nasync def fetch_user(uid: int) -> User | None:\n    async with async_session() as session:      # per-task session\n        return await session.get(User, uid)\n\nresults = await asyncio.gather(*(fetch_user(i) for i in ids))\n\`\`\`\n\nOther gotchas:\n\n- **Don't share sessions in ` + "`asyncio.gather`" + `** — pass session FACTORY or create inside each coroutine\n- **` + "`session.run_sync()`" + `** — escape hatch to run sync code (rare)\n- **Pool is async too** — ` + "`AsyncAdaptedQueuePool`" + ` checks out via await; sizing rules same as sync (see py-sqlalchemy-pool)\n- **Greenlet dependency** — async SQLAlchemy uses greenlet; works on CPython, needs care with alternative loops\n- **expire_on_commit=False recommended** — post-commit attribute access in async triggers a lazy refresh that needs await — surprising MissingGreenlet errors`,
        },
        {
          id: "cc-case",
          type: "realCase",
          title: "The endpoint that worked alone but broke under load",
          situation: "A /dashboard endpoint gathered stats from 5 queries via asyncio.gather — all sharing one AsyncSession injected by a dependency.",
          problem: "Intermittent MissingGreenlet and 'session is already flushing' errors only under concurrent load.",
          cause: "gather() runs coroutines CONCURRENTLY on the same session — the 5 tasks interleaved flush/commit state. Single-user tests never triggered it.",
          fix: "Each gather branch opened its own AsyncSession via async_session(). Concurrent queries, isolated transactions, errors gone.",
        },
        {
          id: "q-share",
          type: "question",
          ideaId: "session-per-task",
          kind: "choice",
          prompt: "Why can't concurrent asyncio tasks share one AsyncSession?",
          options: [
            { id: "interleave", text: "Tasks interleave inside one transaction — identity map and dirty state cross-contaminate" },
            { id: "speed", text: "It's just slower" },
            { id: "locks", text: "Sessions hold row locks" },
          ],
          answerId: "interleave",
          why: "AsyncSession isn't concurrency-safe — like sync Session, it's one unit of work; concurrent tasks must each have their own.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "create_async_engine + asyncpg for Postgres in async apps",
      "async_sessionmaker + async with AsyncSession — same lifecycle as sync",
      "await every DB method: get/scalar/scalars/execute/commit/flush/refresh",
      "selectinload/joinedload eager loading — avoids MissingGreenlet AND N+1",
      "One AsyncSession per request/task — never shared in gather()",
      "expire_on_commit=False to avoid post-commit refresh surprises",
    ],
    avoid: [
      "Sync Session inside async handlers — blocks the event loop",
      "Lazy relationship access without eager loading or awaitable_attrs",
      "Sharing one session across asyncio.gather tasks",
      "Forgeting await — coroutines silently don't run",
    ],
  },

  explain: {
    prompt: "Explain async SQLAlchemy: create_async_engine, AsyncSession, why lazy loads fail, and the one-session-per-task rule.",
    modelAnswer:
      "Async SQLAlchemy mirrors the sync API with coroutines: create_async_engine with the asyncpg driver (postgresql+asyncpg://) and async_sessionmaker produce AsyncSession, used via 'async with'. Every database-touching method — get, scalar, scalars, execute, commit, flush — must be awaited or the query silently never runs. The critical difference: lazy relationship loads issue sync queries, which cannot run inside the async greenlet — accessing user.posts raises MissingGreenlet. Fix by eager-loading with selectinload (collections) or joinedload (many-to-one) in the original query, which also prevents N+1. AsyncSession is a single unit of work and is not concurrency-safe: tasks sharing one session interleave inside the same transaction and corrupt each other, so asyncio.gather branches each need their own session. expire_on_commit=False is recommended because post-commit attribute access triggers an async refresh that surprises with MissingGreenlet.",
  },

  reviewQuestions: [
    {
      id: "r-engine",
      ideaId: "async-engine",
      kind: "choice",
      prompt: "For async Postgres with SQLAlchemy you use:",
      options: [
        { id: "asyncpg", text: "create_async_engine with postgresql+asyncpg://" },
        { id: "sync", text: "Regular create_engine — it auto-detects async" },
        { id: "aiosqlite", text: "Only SQLite is supported async" },
      ],
      answerId: "asyncpg",
      why: "Async engines need an async driver — asyncpg is the Postgres default.",
      difficulty: 1,
    },
    {
      id: "r-missing-greenlet",
      ideaId: "await-lazy",
      kind: "choice",
      prompt: "user.posts raises MissingGreenlet in async code because:",
      options: [
        { id: "sync-lazy", text: "Lazy loading runs sync DB code that can't execute in the async greenlet" },
        { id: "bug", text: "It's a SQLAlchemy bug" },
        { id: "await", text: "You forgot await on the session" },
      ],
      answerId: "sync-lazy",
      why: "Lazy loads are synchronous under the hood — eager-load or use awaitable_attrs.",
      difficulty: 2,
    },
    {
      id: "r-per-task",
      ideaId: "session-per-task",
      kind: "choice",
      prompt: "asyncio.gather with 5 coroutines should use:",
      options: [
        { id: "five", text: "5 separate AsyncSessions — one per task" },
        { id: "one", text: "One shared AsyncSession — it's faster" },
        { id: "sync", text: "Sync sessions in threads" },
      ],
      answerId: "five",
      why: "Sessions aren't concurrency-safe — concurrent tasks need isolated sessions/transactions.",
      difficulty: 2,
    },
    {
      id: "r-block",
      ideaId: "no-blocking",
      kind: "choice",
      prompt: "A sync Session inside an async FastAPI handler causes:",
      options: [
        { id: "freeze", text: "Event loop blocks — all requests stall during DB calls" },
        { id: "fine", text: "Nothing — it just works" },
        { id: "warn", text: "A deprecation warning" },
      ],
      answerId: "freeze",
      why: "Sync DB calls block the event loop thread — the whole app freezes per query.",
      difficulty: 2,
    },
  ],

  summary: [
    "create_async_engine + asyncpg; async_sessionmaker + async with AsyncSession",
    "All DB methods are coroutines — await get/scalar/execute/commit",
    "Lazy loads fail with MissingGreenlet — eager-load with selectinload/joinedload",
    "One AsyncSession per task — never share across gather()",
    "expire_on_commit=False avoids post-commit refresh surprises",
  ],

  sources: [
    { label: "SQLAlchemy docs: Asyncio Platform", url: "https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html" },
    { label: "SQLAlchemy docs: AsyncEngine / create_async_engine", url: "https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html#sqlalchemy.ext.asyncio.create_async_engine" },
    { label: "asyncpg documentation", url: "https://magicstack.github.io/asyncpg/" },
  ],
};
