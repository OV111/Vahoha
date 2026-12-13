// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-docs-frameworks",
  title: "Docs tooling and the web framework landscape",
  mystery: "A library's README said 'see the docs' — the docs were a wiki last updated in 2019, built on a Sphinx theme from Python 2.7. Users filed issues about features that didn't exist in the documented API. What should the docs pipeline have guaranteed?",
  minutes: 25,
  lang: "python",
  requires: ["py-annotations"],

  shortAnswer:
    "Sphinx is the heavyweight standard (docs.python.org is built on it) — reStructuredText, extensions, autodoc from docstrings. MkDocs is the lightweight modern choice — Markdown + Material theme. For web frameworks: FastAPI for typed async JSON APIs, Django for full-stack batteries-included, Flask for minimal flexibility.",

  ideas: [
    { id: "sphinx", text: "Sphinx: reStructuredText → HTML/PDF, autodoc pulls docstrings, huge extension ecosystem" },
    { id: "mkdocs", text: "MkDocs: Markdown → site, Material theme, simpler than Sphinx — great for guides and smaller projects" },
    { id: "autodoc", text: "Sphinx autodoc/MkDocs mkdocstrings generate API docs FROM docstrings — keep docstrings current or docs lie" },
    { id: "docs-in-ci", text: "Build docs in CI on every PR — broken docs = broken build, same gate as tests" },
    { id: "fastapi", text: "FastAPI: modern async JSON APIs, type-hint driven validation (Pydantic), auto OpenAPI docs" },
    { id: "django-flask", text: "Django: full-stack monolith (ORM, admin, auth, templates); Flask: minimal WSGI core you assemble yourself" },
  ],

  misconceptions: [
    {
      id: "docs-after",
      belief: "Write docs after the code is finished",
      correction: "Docs drift instantly — docstrings-as-source + CI doc builds keep them honest. Treat documentation like code: versioned, reviewed, built.",
    },
    {
      id: "sphinx-everything",
      belief: "Sphinx is always the right docs tool",
      correction: "Sphinx's power costs complexity (reST, conf.py, extensions). For guides/tutorials MkDocs+Markdown is simpler; for API reference Sphinx autodoc is stronger.",
    },
    {
      id: "flask-dead",
      belief: "Flask is outdated — everyone uses Django or FastAPI",
      correction: "Flask is still widely used for microservices, CLIs-with-APIs, and projects wanting minimal structure. 'Minimal' is a feature, not a flaw.",
    },
  ],

  sections: [
    {
      id: "docs-tools",
      title: "Sphinx vs MkDocs: two philosophies",
      simpler:
        "Sphinx is the venerable standard — powerful, complex, reStructuredText-based, powers docs.python.org. MkDocs is the modern lightweight option — Markdown in, polished site out, with the Material theme.",
      blocks: [
        {
          id: "dt-1",
          type: "text",
          body: `Sphinx (the standard):\n\n  uv add --dev sphinx sphinx-rtd-theme\n  sphinx-quickstart docs\n  # edit docs/*.rst, conf.py extensions\n  sphinx-build -b html docs docs/_build\n\n- Source format: reStructuredText (.rst) — more expressive than Markdown, steeper learning curve\n- autodoc extension pulls docstrings into API reference automatically\n- Massive extension ecosystem: autodoc, napoleon (Google/NumPy docstring styles), intersphinx (link to other projects' docs), math, diagrams\n- powers docs.python.org, NumPy, Pandas — the 'serious library' choice\n- conf.py is Python — full programmatic control over the build\n\nMkDocs (the modern choice):\n\n  uv add --dev mkdocs mkdocs-material\n  # mkdocs.yml + docs/*.md\n  mkdocs serve        # live preview\n  mkdocs build        # → site/\n\n- Source format: plain Markdown — what everyone already writes\n- Material theme: fast, searchable, versioning built-in\n- mkdocstrings plugin gives Sphinx-like autodoc from docstrings\n- Simpler config (YAML vs Python), faster onboarding\n- Great for project docs, guides, changelogs; Sphinx still wins for huge API references\n\nDecision: API-heavy library with big docstring surface → Sphinx. Guides, tutorials, smaller projects, Markdown-preferring team → MkDocs. Both build in CI the same way.`,
        },
        {
          id: "dt-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# Docstrings feed BOTH tools — write them well once\n\ndef fetch_user(user_id: int) -> dict | None:\n    """Fetch a user by ID.\n\n    Args:\n        user_id: The user's primary key.\n\n    Returns:\n        User dict with id/name/email, or None if not found.\n\n    Raises:\n        ConnectionError: If the database is unreachable.\n    """\n    ...`,
        },
        {
          id: "q-docs",
          type: "question",
          ideaId: "sphinx",
          kind: "choice",
          prompt: "What's the main practical difference between Sphinx and MkDocs?",
          options: [
            { id: "format-power", text: "Sphinx uses reST with deep extension ecosystem; MkDocs uses Markdown with simpler config" },
            { id: "speed", text: "MkDocs is always faster" },
            { id: "python", text: "Sphinx requires Python 2" },
          ],
          answerId: "format-power",
          why: "Sphinx trades simplicity for power (reST, autodoc, extensions); MkDocs optimizes for Markdown simplicity.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "frameworks",
      title: "The web framework landscape",
      simpler:
        "Three dominant choices: FastAPI for modern typed async APIs (Pydantic validation + auto OpenAPI), Django for full-stack applications (ORM, admin, auth included), Flask for minimal APIs where you assemble what you need.",
      blocks: [
        {
          id: "fw-1",
          type: "text",
          body: `FastAPI — the modern default for APIs:\n\n  from fastapi import FastAPI\n  from pydantic import BaseModel\n\n  app = FastAPI()\n\n  class Item(BaseModel):\n      name: str\n      price: float\n\n  @app.post("/items")\n  async def create(item: Item) -> dict:\n      return {"name": item.name, "taxed": item.price * 1.2}\n\n- Type hints DO the work: request validation, serialization, OpenAPI spec — all generated\n- Async-native (ASGI/uvicorn) — pairs with asyncio knowledge from py-asyncio-*\n- Auto docs at /docs (Swagger) and /redoc — interactive API explorer free\n- Pydantic models = your py-typed-containers knowledge applied\n- Best for: JSON APIs, microservices, ML backends, anything typed\n\nDjango — the batteries-included monolith:\n\n- ORM + migrations, admin panel, auth, forms, templating, i18n — all built in\n- 'Batteries included' = fast to a complete app, heavier to customize\n- Synchronous tradition (async views added later); ASGI support exists\n- Best for: content sites, SaaS dashboards, apps needing admin + auth + ORM out of the box\n\nFlask — the minimal core:\n\n- Tiny WSGI framework — routing + request/response; you add what you need\n- Huge extension ecosystem (Flask-SQLAlchemy, Flask-Login...)\n- Best for: microservices, prototypes, teams wanting explicit control\n- 'Micro' means YOU own: validation, serialization, async story, structure`,
        },
        {
          id: "fw-compare",
          type: "compare",
          wrong: `# Flask — you assemble everything yourself\n@app.route("/items", methods=["POST"])\ndef create():\n    data = request.get_json()\n    if not data or "name" not in data:   # manual validation\n        return {"error": "bad"}, 400\n    # manual serialization, manual docs, manual async`,
          right: `# FastAPI — types drive everything\n@app.post("/items")\nasync def create(item: Item) -> dict:\n    return {"name": item.name, "taxed": item.price * 1.2}\n# validation, serialization, OpenAPI docs — free`,
          why: "FastAPI's type-hint-driven design generates validation + docs from signatures; Flask gives you the skeleton and you build the rest.",
        },
        {
          id: "q-frameworks",
          type: "question",
          ideaId: "fastapi",
          kind: "choice",
          prompt: "Where do FastAPI's request validation and OpenAPI docs come from?",
          options: [
            { id: "typehints", text: "Type annotations + Pydantic models — the signature IS the schema" },
            { id: "decorators", text: "Manual decorator configuration" },
            { id: "runtime", text: "Runtime introspection of requests" },
          ],
          answerId: "typehints",
          why: "FastAPI reads type hints at startup — Item(BaseModel) becomes the request schema, response model, and OpenAPI spec automatically.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "practice",
      title: "Docs and framework choices in practice",
      simpler:
        "The mature pattern: docstrings are the source of truth, a docs tool renders them in CI, and the framework choice follows the problem — API service → FastAPI, full app → Django, minimal service → Flask.",
      blocks: [
        {
          id: "pr-1",
          type: "text",
          body: `Putting it together:\n\n**Docs pipeline:**\n\n- Write Google/NumPy-style docstrings on public functions — they're the API contract\n- Pick Sphinx (big API surface) or MkDocs (guides/smaller) — both autogenerate from docstrings\n- Build docs in CI on every PR — docstring syntax errors fail the build like test failures\n- Deploy to a docs host (Read the Docs, GitHub Pages) on merge\n\n**Framework decision:**\n\n- New JSON API / microservice → FastAPI (async, typed, auto-docs)\n- Full web app needing admin+auth+ORM → Django\n- Tiny service or explicit-control project → Flask\n- The Python typing knowledge (py-annotations, py-type-advanced, py-mypy) directly powers FastAPI — annotations aren't documentation there, they're the runtime contract\n\nThe through-line: modern Python tooling converges on 'declare it once, generate the rest' — types generate validation, docstrings generate docs, pyproject generates packaging. The skill is knowing which declarations each tool consumes.`,
        },
        {
          id: "q-practice",
          type: "question",
          ideaId: "docs-in-ci",
          kind: "choice",
          prompt: "Why build docs in CI rather than locally before release?",
          options: [
            { id: "drift", text: "Docstrings change every commit — CI catches broken docs on the PR that broke them" },
            { id: "speed", text: "It's faster" },
            { id: "hosting", text: "Required for hosting" },
          ],
          answerId: "drift",
          why: "Docs-as-code means docs break like code — CI gates them with the same rigor as tests.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Sphinx for large API references (autodoc + extensions)",
      "MkDocs + Material for guides, tutorials, smaller projects",
      "Docstrings as the single source — both tools consume them",
      "FastAPI for typed async JSON APIs and microservices",
      "Django for full-stack apps needing ORM/admin/auth",
      "Flask for minimal services where you want explicit control",
    ],
    avoid: [
      "Writing docs separately from docstrings — they drift",
      "Sphinx for small projects — complexity isn't worth it",
      "Choosing a framework by popularity — match it to the problem",
      "Skipping the docs CI build — broken docs ship silently",
    ],
  },

  explain: {
    prompt: "Compare Sphinx and MkDocs for Python documentation, and explain when FastAPI vs Django vs Flask is the right choice.",
    modelAnswer:
      "Sphinx is the heavyweight standard — reStructuredText sources, autodoc that pulls API docs from docstrings, and a deep extension ecosystem (it builds docs.python.org). MkDocs is the modern lightweight option — plain Markdown, the Material theme, simpler YAML config, with mkdocstrings providing similar autodoc. Both consume docstrings as source, so the docstrings are the real asset; choose Sphinx for large API surfaces and MkDocs for guides and smaller projects. For web frameworks: FastAPI is the modern choice for typed async JSON APIs — type hints and Pydantic models generate request validation, serialization, and OpenAPI docs automatically. Django is batteries-included for full-stack apps (ORM, admin, auth, templating). Flask is the minimal WSGI core for services where you want explicit control over every piece. The common thread across modern Python tooling: declare once (types, docstrings, pyproject metadata), generate the rest (validation, docs, packaging).",
  },

  reviewQuestions: [
    {
      id: "r-sphinx",
      ideaId: "sphinx",
      kind: "choice",
      prompt: "Sphinx's distinguishing strengths:",
      options: [
        { id: "power", text: "reST format + autodoc + deep extension ecosystem" },
        { id: "simple", text: "Simplicity and speed" },
        { id: "markdown", text: "Markdown sources" },
      ],
      answerId: "power",
      why: "Sphinx trades simplicity for power — reST, autodoc, extensions like intersphinx.",
      difficulty: 1,
    },
    {
      id: "r-fastapi",
      ideaId: "fastapi",
      kind: "choice",
      prompt: "FastAPI generates request validation and API docs from:",
      options: [
        { id: "hints", text: "Type annotations and Pydantic models in signatures" },
        { id: "yaml", text: "A separate YAML spec" },
        { id: "decorators", text: "Manual route decorators only" },
      ],
      answerId: "hints",
      why: "The signature IS the schema — Item(BaseModel) becomes validation + OpenAPI automatically.",
      difficulty: 2,
    },
    {
      id: "r-django",
      ideaId: "django-flask",
      kind: "choice",
      prompt: "Django's 'batteries included' means it ships with:",
      options: [
        { id: "all", text: "ORM, admin, auth, forms, templating — a complete app framework" },
        { id: "minimal", text: "Just routing" },
        { id: "async", text: "Only async support" },
      ],
      answerId: "all",
      why: "Django bundles the full stack; Flask is the minimal core you extend.",
      difficulty: 1,
    },
    {
      id: "r-docs-ci",
      ideaId: "docs-in-ci",
      kind: "choice",
      prompt: "Docstrings-as-source + CI doc builds gives you:",
      options: [
        { id: "honest", text: "Docs that can't silently drift — broken docstrings fail the build" },
        { id: "pretty", text: "Prettier docs" },
        { id: "fast", text: "Faster writing" },
      ],
      answerId: "honest",
      why: "Treating docs like code means they break visibly, not silently.",
      difficulty: 2,
    },
  ],

  summary: [
    "Sphinx: reST + autodoc + extensions — the API-reference standard",
    "MkDocs: Markdown + Material — the lightweight modern choice",
    "Docstrings are the source both consume — keep them current",
    "FastAPI: typed async APIs, validation+docs from type hints",
    "Django: full-stack batteries; Flask: minimal core",
  ],

  sources: [
    { label: "Sphinx documentation", url: "https://www.sphinx-doc.org/" },
    { label: "MkDocs documentation", url: "https://www.mkdocs.org/" },
    { label: "FastAPI documentation", url: "https://fastapi.tiangolo.com/" },
    { label: "Django documentation", url: "https://docs.djangoproject.com/" },
    { label: "Flask documentation", url: "https://flask.palletsprojects.com/" },
  ],
};
