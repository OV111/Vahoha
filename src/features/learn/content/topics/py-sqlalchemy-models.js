// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-sqlalchemy-models",
  title: "Declarative models and relationships in SQLAlchemy 2.0",
  mystery: "A product page loaded 100 posts and made 101 database queries. Every query was fast — 2 ms each — and the page still took 400 ms. The ORM wasn't slow. It was just asked the same question 100 times. What was it asking?",
  minutes: 35,
  lang: "python",
  requires: ["py-annotations", "py-dataclasses", "db-schema-design", "db-n-plus-one"],

  shortAnswer:
    "SQLAlchemy 2.0 maps Python classes to tables with DeclarativeBase, Mapped[] annotations and mapped_column(). relationship() turns foreign keys into Python attributes — but lazy loading (the default) fires a SELECT per access, which is the N+1 trap. joinedload/selectinload consolidate those into one or two queries.",

  ideas: [
    { id: "declarative", text: "DeclarativeBase + Mapped[] + mapped_column() maps a class to a table — the class IS the schema" },
    { id: "relationship", text: "relationship() exposes FK associations as attributes; back_populates keeps both sides in sync" },
    { id: "lazy-nplusone", text: "Lazy loading (default) SELECTs per relationship access — 100 parents = 100 extra queries" },
    { id: "eager-load", text: "joinedload = one JOIN; selectinload = one extra IN query — both beat N+1" },
    { id: "many-to-many", text: "Many-to-many needs an association table (secondary=...) — SQLAlchemy manages the link rows" },
    { id: "column-types", text: "mapped_column types mirror SQL: String, Integer, DateTime, ForeignKey, JSON" },
  ],

  misconceptions: [
    {
      id: "relationship-is-join",
      belief: "relationship() runs a JOIN when you access the attribute",
      correction: "relationship() is lazy by default — it emits a separate SELECT per access, not a JOIN. That's exactly what causes N+1.",
    },
    {
      id: "backref-enough",
      belief: "backref= is all you need for bidirectional relationships",
      correction: "backref works but is implicit and deprecated in favor of back_populates — which requires relationship() on BOTH sides and keeps the pair explicit.",
    },
    {
      id: "load-everything",
      belief: "Always eager-load every relationship to be safe",
      correction: "Eager-loading everything pulls data you may not need and can create cartesian products. Load what's used; joinedload for one-to-many, selectinload for collections.",
    },
  ],

  sections: [
    {
      id: "declarative",
      title: "DeclarativeBase: classes as tables",
      simpler:
        "SQLAlchemy 2.0 style declares a base class once, then each model is a normal Python class with Mapped[] annotations and mapped_column() calls. The annotations ARE the column types — no separate Table() definition needed.",
      blocks: [
        {
          id: "dm-1",
          type: "text",
          body: `The 2.0 pattern — one base, annotated classes:\n\n\`\`\`python\nfrom sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column\nfrom sqlalchemy import String, ForeignKey\n\nclass Base(DeclarativeBase):\n    pass\n\nclass User(Base):\n    __tablename__ = "users"\n\n    id: Mapped[int] = mapped_column(primary_key=True)\n    name: Mapped[str] = mapped_column(String(100))\n    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)\n    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())\n\`\`\`\n\nWhat each piece does:\n\n- ` + "`DeclarativeBase`" + ` — subclass once; every class extending it becomes a mapped table\n- ` + "`Mapped[T]`" + ` — the Python-side type; SQLAlchemy reads it for column type AND nullability (Optional = nullable)\n- ` + "`mapped_column()`" + ` — column config: primary_key, unique, index, server_default, ForeignKey\n- ` + "`__tablename__`" + ` — explicit table name (snake_case convention)\n\nThis replaces the 1.x style (` + "`Column(Integer)`" + ` + ` + "`declarative_base()`" + `) — don't mix them. The annotations also feed type checkers: ` + "`user.name`" + ` is ` + "`str`" + `, not ` + "`Any`" + `.`,
        },
        {
          id: "dm-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from datetime import datetime\nfrom sqlalchemy import String, DateTime, func\nfrom sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column\n\nclass Base(DeclarativeBase):\n    pass\n\nclass Product(Base):\n    __tablename__ = "products"\n\n    id: Mapped[int] = mapped_column(primary_key=True)\n    sku: Mapped[str] = mapped_column(String(64), unique=True)\n    name: Mapped[str] = mapped_column(String(200))\n    price_cents: Mapped[int]          # money as integer cents, not float\n    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())\n\n# Money note: price_cents as int avoids float rounding — $19.99 = 1999`,
        },
        {
          id: "q-declarative",
          type: "question",
          ideaId: "declarative",
          kind: "choice",
          prompt: "In `id: Mapped[int] = mapped_column(primary_key=True)`, what does Mapped[int] control?",
          options: [
            { id: "type", text: "Both the Python attribute type AND the inferred SQL column type/nullability" },
            { id: "runtime", text: "Only documentation — runtime ignores it" },
            { id: "python-only", text: "Only the Python type, not the column" },
          ],
          answerId: "type",
          why: "Mapped[T] is dual-purpose: it annotates the attribute and tells SQLAlchemy the column type. Optional[X] makes the column nullable.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "relationships",
      title: "relationship(): foreign keys as attributes",
      simpler:
        "A ForeignKey column stores the id; relationship() lets you write post.author instead of a manual join. back_populates on both sides keeps them consistent. The trap is lazy loading — see next section.",
      blocks: [
        {
          id: "rel-1",
          type: "text",
          body: `One-to-many (User has many Posts):\n\n\`\`\`python\nclass User(Base):\n    __tablename__ = "users"\n    id: Mapped[int] = mapped_column(primary_key=True)\n    posts: Mapped[list["Post"]] = relationship(back_populates="author")\n\nclass Post(Base):\n    __tablename__ = "posts"\n    id: Mapped[int] = mapped_column(primary_key=True)\n    author_id: Mapped[int] = mapped_column(ForeignKey("users.id"))\n    author: Mapped["User"] = relationship(back_populates="posts")\n\`\`\`\n\n- ` + "`ForeignKey('users.id')`" + ` — the actual DB constraint; the "many" side holds it\n- ` + "`relationship(back_populates=...)`" + ` — declares the Python-side link on BOTH classes; keeps ` + "`user.posts`" + ` and ` + "`post.author`" + ` consistent\n- ` + "`Mapped[list['Post']]`" + ` — forward reference as string; ` + "`Mapped['User']`" + ` on the other side\n- Direction matters: ` + "`uselist=False`" + ` or ` + "`Mapped['User']`" + ` (non-collection) = many-to-one\n\nMany-to-many needs an association table:\n\n\`\`\`python\npost_tags = Table(\n    "post_tags", Base.metadata,\n    Column("post_id", ForeignKey("posts.id"), primary_key=True),\n    Column("tag_id", ForeignKey("tags.id"), primary_key=True),\n)\n\nclass Post(Base):\n    tags: Mapped[list["Tag"]] = relationship(secondary=post_tags, back_populates="posts")\n\`\`\`\n\nThe ` + "`secondary=`" + ` table's rows are managed by SQLAlchemy — you never write them by hand.`,
        },
        {
          id: "rel-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# usage — the ORM hides the JOINs\nuser = session.get(User, 1)\nfor post in user.posts:        # lazy: SELECT * FROM posts WHERE author_id=1\n    print(post.title, post.author.name)  # author already in identity map — free`,
        },
        {
          id: "q-backpopulates",
          type: "question",
          ideaId: "relationship",
          kind: "choice",
          prompt: "Why declare relationship() on BOTH sides with back_populates instead of one side + backref?",
          options: [
            { id: "explicit", text: "Explicit pair keeps both attributes in sync and is the modern recommended style" },
            { id: "required", text: "backref doesn't work anymore" },
            { id: "faster", text: "It's faster at runtime" },
          ],
          answerId: "explicit",
          why: "back_populates requires both sides declared — clearer, type-checker friendly, and the current docs' recommendation over backref.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "nplusone",
      title: "Lazy loading and the N+1 trap",
      simpler:
        "Accessing a relationship fires a SELECT — every time, per object. 100 posts each touching .author = 100 extra queries. eager loading options consolidate them.",
      blocks: [
        {
          id: "np-1",
          type: "text",
          body: `Lazy loading is the default:\n\n\`\`\`python\nposts = session.scalars(select(Post)).all()   # 1 query\nfor p in posts:\n    print(p.author.name)                      # +1 query PER post → 101 total\n\`\`\`\n\nEach ` + "`p.author`" + ` access emits ` + "`SELECT * FROM users WHERE id = ?`" + ` — that's the N+1 (db-n-plus-one covers the general pattern).\n\nFix with eager loading at query time:\n\n\`\`\`python\nfrom sqlalchemy.orm import joinedload, selectinload\n\n# ONE query with a JOIN (best for many-to-one: each post has ONE author)\nposts = session.scalars(\n    select(Post).options(joinedload(Post.author))\n).all()\n\n# TWO queries total: posts, then authors WHERE id IN (...) — best for collections\nusers = session.scalars(\n    select(User).options(selectinload(User.posts))\n).all()\n\`\`\`\n\nWhen to use which:\n\n- ` + "`joinedload`" + ` — many-to-one/one-to-one; single JOIN, row multiplication risk on collections\n- ` + "`selectinload`" + ` — one-to-many/many-to-many; second query with IN, no row multiplication\n- ` + "`subqueryload`" + ` — like selectin but via subquery; rare need\n- ` + "`lazy=\"selectin\"`" + ` on the relationship() — default eager strategy for that attribute everywhere\n\nRule of thumb: collections → selectinload, single references → joinedload. And only load what the code path actually uses — eager-loading everything trades N+1 for over-fetching.`,
        },
        {
          id: "np-case",
          type: "realCase",
          title: "The endpoint that made 10,000 queries",
          situation: "A /feed endpoint returned 50 posts with author names. It took 300 ms in staging and timed out under load.",
          problem: "Logs showed ~51 SELECTs per request — one for posts, fifty for authors.",
          cause: "post.author lazy-loaded once per post inside a serialization loop. Each access was 'just one query' — 2 ms — but 50 of them serialized.",
          fix: "select(Post).options(joinedload(Post.author)) — one JOIN, one query, ~15 ms. The ORM relationship stayed; only the loading strategy changed.",
        },
        {
          id: "q-nplusone",
          type: "question",
          ideaId: "lazy-nplusone",
          kind: "choice",
          prompt: "50 posts each accessing .author.name inside a loop produces how many queries with lazy loading?",
          options: [
            { id: "fifty-one", text: "51 — 1 for posts + 50 for authors" },
            { id: "one", text: "1 — the ORM caches everything" },
            { id: "fifty", text: "50 — authors only" },
          ],
          answerId: "fifty-one",
          why: "Lazy loading emits one SELECT per relationship access per object — 50 posts = 50 author queries plus the initial post query.",
          difficulty: 1,
        },
        {
          id: "q-eager",
          type: "question",
          ideaId: "eager-load",
          kind: "choice",
          prompt: "user.posts is a one-to-many collection of 500 posts. Best eager-load strategy?",
          options: [
            { id: "selectin", text: "selectinload — one extra IN query, no row multiplication" },
            { id: "joined", text: "joinedload — always best" },
            { id: "lazy", text: "Leave lazy — collections are cheap" },
          ],
          answerId: "selectin",
          why: "joinedload on a collection JOINs and multiplies rows (user × 500 posts); selectinload fetches posts in one IN query.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "practice",
      title: "A complete model set",
      simpler:
        "Real models combine everything: typed columns, FK constraints, bidirectional relationships, and explicit loading strategies at query time.",
      blocks: [
        {
          id: "pr-1",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from datetime import datetime\nfrom sqlalchemy import String, DateTime, ForeignKey, Table, Column, func\nfrom sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship\n\nclass Base(DeclarativeBase):\n    pass\n\npost_tags = Table(\n    "post_tags", Base.metadata,\n    Column("post_id", ForeignKey("posts.id"), primary_key=True),\n    Column("tag_id", ForeignKey("tags.id"), primary_key=True),\n)\n\nclass User(Base):\n    __tablename__ = "users"\n    id: Mapped[int] = mapped_column(primary_key=True)\n    email: Mapped[str] = mapped_column(String(255), unique=True)\n    posts: Mapped[list["Post"]] = relationship(back_populates="author")\n\nclass Tag(Base):\n    __tablename__ = "tags"\n    id: Mapped[int] = mapped_column(primary_key=True)\n    name: Mapped[str] = mapped_column(String(50), unique=True)\n    posts: Mapped[list["Post"]] = relationship(secondary=post_tags, back_populates="tags")\n\nclass Post(Base):\n    __tablename__ = "posts"\n    id: Mapped[int] = mapped_column(primary_key=True)\n    title: Mapped[str] = mapped_column(String(300))\n    author_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)\n    author: Mapped["User"] = relationship(back_populates="posts")\n    tags: Mapped[list["Tag"]] = relationship(secondary=post_tags, back_populates="posts")\n    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())`,
        },
        {
          id: "pr-anatomy",
          type: "text",
          body: `Design decisions visible in the model:\n\n- ` + "`author_id`" + ` carries BOTH ` + "`ForeignKey`" + ` (DB-level constraint) and ` + "`index=True`" + ` (query speed — see db-indexes)\n- ` + "`back_populates`" + ` pairs: User.posts ↔ Post.author, Tag.posts ↔ Post.tags — every relationship declared on both sides\n- ` + "`secondary=post_tags`" + ` for the many-to-many; the Table object lives at module level, not inside a class\n- ` + "`server_default=func.now()`" + ` — DB sets created_at, not Python (consistent across writers)\n- String FK references (` + "`\"users.id\"`" + `) avoid class-definition-order problems\n\nLoading strategy is a QUERY-TIME decision, not a model decision: ` + "`select(Post).options(joinedload(Post.author), selectinload(Post.tags))`" + ` — author via JOIN (many-to-one), tags via IN (collection).`,
        },
        {
          id: "q-models",
          type: "question",
          ideaId: "column-types",
          kind: "choice",
          prompt: "Why store price as `price_cents: Mapped[int]` instead of `price: Mapped[float]`?",
          options: [
            { id: "float", text: "Float can't represent decimals exactly — 0.1+0.2 != 0.3; integer cents are exact" },
            { id: "speed", text: "Ints are faster" },
            { id: "required", text: "SQLAlchemy requires it" },
          ],
          answerId: "float",
          why: "Binary floating point can't represent most decimals exactly — money needs integer cents (or Numeric).",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "DeclarativeBase + Mapped[] + mapped_column() for all new SQLAlchemy 2.0 models",
      "back_populates on both sides of every relationship",
      "joinedload for many-to-one, selectinload for collections",
      "Explicit secondary= table for many-to-many",
      "server_default for DB-managed columns like created_at",
    ],
    avoid: [
      "1.x style Column()/declarative_base() in new code",
      "Lazy loading in loops over collections — the N+1 trap",
      "backref= when back_populates is clearer",
      "Float columns for money — use integer cents or Numeric",
    ],
  },

  explain: {
    prompt: "Explain SQLAlchemy 2.0's declarative model style, how relationships map to the database, and how to avoid the N+1 problem.",
    modelAnswer:
      "SQLAlchemy 2.0 uses DeclarativeBase: subclass it once, then each model is a class with __tablename__, Mapped[T] annotations (which set both Python type and SQL column type/nullability) and mapped_column() for constraints like primary_key, unique, index, server_default, ForeignKey. relationship() exposes foreign-key associations as Python attributes — declare it on both sides with back_populates; many-to-many uses an association Table via secondary=. The critical performance issue is lazy loading: the default strategy emits a SELECT per relationship access, so iterating 100 posts and touching .author produces 101 queries (N+1). Fix at query time with joinedload (single JOIN, best for many-to-one) or selectinload (one IN query, best for collections). Load only what's needed — eager-loading everything trades N+1 for over-fetching.",
  },

  reviewQuestions: [
    {
      id: "r-mapped",
      ideaId: "declarative",
      kind: "choice",
      prompt: "Mapped[str] on a model attribute does what?",
      options: [
        { id: "both", text: "Sets Python type AND SQLAlchemy column type/nullability" },
        { id: "doc", text: "Documentation only" },
        { id: "python", text: "Python type only" },
      ],
      answerId: "both",
      why: "Mapped[T] is read by SQLAlchemy for column mapping AND by type checkers for the attribute.",
      difficulty: 2,
    },
    {
      id: "r-backpopulates",
      ideaId: "relationship",
      kind: "choice",
      prompt: "back_populates requires:",
      options: [
        { id: "both", text: "relationship() declared on both classes, naming each other" },
        { id: "one", text: "Only one side" },
        { id: "fk", text: "Only the ForeignKey" },
      ],
      answerId: "both",
      why: "back_populates pairs two explicit relationship() declarations — the modern style over backref.",
      difficulty: 2,
    },
    {
      id: "r-nplusone",
      ideaId: "lazy-nplusone",
      kind: "choice",
      prompt: "100 orders each accessing .customer.name lazy-loaded = queries:",
      options: [
        { id: "hundred-one", text: "101 — 1 + 100 lazy SELECTs" },
        { id: "one", text: "1 JOIN" },
        { id: "hundred", text: "100, no initial query" },
      ],
      answerId: "hundred-one",
      why: "Lazy = one SELECT per access per object.",
      difficulty: 1,
    },
    {
      id: "r-eager",
      ideaId: "eager-load",
      kind: "choice",
      prompt: "For a one-to-many collection eager load, prefer:",
      options: [
        { id: "selectin", text: "selectinload — avoids JOIN row multiplication" },
        { id: "joined", text: "joinedload always" },
        { id: "subquery", text: "subqueryload always" },
      ],
      answerId: "selectin",
      why: "Collections multiply rows under JOIN; selectinload's IN query doesn't.",
      difficulty: 3,
    },
  ],

  summary: [
    "DeclarativeBase + Mapped[] + mapped_column() = the 2.0 model style",
    "relationship() + back_populates on both sides; secondary= for many-to-many",
    "Lazy loading default → N+1; joinedload (many-to-one) / selectinload (collections)",
    "Mapped[T] drives both Python typing and SQL column mapping",
    "Integer cents or Numeric for money — never float",
  ],

  sources: [
    { label: "SQLAlchemy 2.0 docs: Mapped Classes", url: "https://docs.sqlalchemy.org/en/20/orm/mapping_styles.html" },
    { label: "SQLAlchemy 2.0 docs: Relationship Loading", url: "https://docs.sqlalchemy.org/en/20/orm/loading_relationships.html" },
    { label: "SQLAlchemy 2.0 docs: Declarative Tables", url: "https://docs.sqlalchemy.org/en/20/orm/declarative_tables.html" },
  ],
};
