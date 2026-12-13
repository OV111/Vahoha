// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-packaging",
  title: "Python packaging: pyproject.toml, wheels, and uv",
  mystery: "A teammate cloned the repo, ran pip install -e ., and got 'error: Multiple top-level packages discovered'. setup.py had worked for years — until someone deleted it 'because it's legacy'. What file actually defines a modern Python package?",
  minutes: 35,
  lang: "python",
  requires: ["py-environments"],

  shortAnswer:
    "pyproject.toml (PEP 621/518) is the single source of truth — project metadata, dependencies, and build config in one TOML file. Packages distribute as wheels (pre-built, install instantly) or sdists (source, needs building). uv manages projects, locks exact versions in uv.lock, and builds/installs without pip.",

  ideas: [
    { id: "pyproject", text: "pyproject.toml holds [project] metadata + [build-system] + [tool.*] config — setup.py is legacy" },
    { id: "pep518", text: "PEP 518: [build-system] requires declares build deps (e.g. hatchling) before metadata is read" },
    { id: "pep621", text: "PEP 621: [project] table — name, version, dependencies, requires-python in standard format" },
    { id: "wheel-vs-sdist", text: "Wheel = pre-built, installs by unzipping; sdist = source tarball, must build on the target" },
    { id: "uv-project", text: "uv init/add/sync manage pyproject + .venv + uv.lock — lockfile pins exact versions for reproducibility" },
    { id: "src-layout", text: "src/ layout (src/mypackage/) prevents importing the source dir instead of the installed package" },
  ],

  misconceptions: [
    {
      id: "setup-py-needed",
      belief: "A package needs setup.py to be installable",
      correction: "Modern packaging uses pyproject.toml + a build backend (hatchling, setuptools, flit). setup.py/setup.cfg are the legacy path — still supported but no longer required.",
    },
    {
      id: "pip-install-e",
      belief: "pip install -e . always works on any repo",
      correction: "Editable installs need a declared build backend — repos without pyproject.toml [build-system] or with broken config fail with cryptic 'Multiple top-level packages' errors.",
    },
    {
      id: "lock-is-optional",
      belief: "Lockfiles are only for applications, not libraries",
      correction: "uv.lock matters most for applications/services (reproducible deploys). Libraries often ship without one since consumers resolve their own deps — but committing it is harmless.",
    },
  ],

  sections: [
    {
      id: "pyproject",
      title: "pyproject.toml: one file to rule them all",
      simpler:
        "pyproject.toml replaced the setup.py + requirements.txt + .cfg sprawl. PEP 621 standardizes [project] metadata; PEP 518 declares build dependencies; [tool.*] sections hold per-tool config.",
      blocks: [
        {
          id: "pp-1",
          type: "text",
          body: `Minimal modern package:\n\n  [project]\n  name = "mypackage"\n  version = "0.1.0"\n  requires-python = ">=3.12"\n  dependencies = ["httpx>=0.27"]\n\n  [project.optional-dependencies]\n  dev = ["pytest", "mypy"]\n\n  [build-system]\n  requires = ["hatchling"]\n  build-backend = "hatchling.build"\n\nWhat each section does:\n\n- **[project]** (PEP 621) — name, version, description, dependencies, requires-python. THE metadata standard\n- **[project.optional-dependencies]** — extras: \`pip install mypackage[dev]\`\n- **[build-system]** (PEP 518) — what the build tool needs BEFORE it can read metadata; \`build-backend\` is the entry point\n- **[tool.*]** — tool config: ruff, mypy, pytest, coverage all read their own tables here\n\nBuild backends: hatchling (modern default), setuptools (legacy-compatible), flit_core (simple), pdm-backend. The backend turns your source tree into a wheel/sdist — you pick one, configure via [tool.hatch.*] etc.\n\nsrc/ layout prevents a classic bug:\n\n  src/mypackage/__init__.py   # correct — only installed pkg importable\n  mypackage/__init__.py       # WRONG — \`import mypackage\` grabs source dir,\n                              # tests pass but the package isn't really installed`,
        },
        {
          id: "pp-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# pyproject.toml — real example shape\n[project]\nname = "urlshortener"\nversion = "2.1.0"\ndescription = "Shrink URLs, track clicks"\nrequires-python = ">=3.12"\ndependencies = [\n    "fastapi>=0.110",\n    "uvicorn[standard]",\n    "sqlalchemy>=2.0",\n]\n\n[project.optional-dependencies]\ntest = ["pytest", "httpx"]\n\n[build-system]\nrequires = ["hatchling"]\nbuild-backend = "hatchling.build"\n\n[tool.hatch.build.targets.wheel]\npackages = ["src/urlshortener"]`,
        },
        {
          id: "q-pyproject",
          type: "question",
          ideaId: "pyproject",
          kind: "choice",
          prompt: "What does [build-system] requires = [\"hatchling\"] actually do?",
          options: [
            { id: "bootstrap", text: "Installs hatchling in an isolated env BEFORE reading project metadata — the bootstrap problem PEP 518 solved" },
            { id: "runtime", text: "Adds hatchling as a runtime dependency" },
            { id: "nothing", text: "Documentation only" },
          ],
          answerId: "bootstrap",
          why: "The build backend must exist before it can parse [project] — PEP 518 declares those bootstrap deps.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "distributions",
      title: "Wheel vs sdist",
      simpler:
        "Two distribution formats: a wheel is a pre-built zip that installs instantly; an sdist is a source tarball that must be built on the user's machine — slower and requires a compiler for C extensions.",
      blocks: [
        {
          id: "wd-1",
          type: "text",
          body: `When you \`python -m build\` or \`uv build\`, you get both in dist/:\n\n- **mypackage-1.0-py3-none-any.whl** — wheel: pure-Python, platform-independent (\`py3-none-any\` = any Python 3, no platform tag)\n- **mypackage-1.0.tar.gz** — sdist: full source + pyproject, builds on install\n\nWheel filename anatomy: \`{distribution}-{version}-{python tag}-{abi tag}-{platform tag}.whl\`\n\n- \`py3-none-any\` — pure Python, works everywhere\n- \`cp312-cp312-manylinux_x86_64\` — CPython 3.12, compiled, Linux x86_64 only\n\nWhy wheels matter:\n\n- Install = unzip + write .dist-info — no compilation, no setup.py execution\n- pip prefers wheels automatically; sdists only used when no compatible wheel exists\n- C extensions (numpy, pydantic-core, cryptography) ship per-platform wheels — that's why \`pip install\` is fast on supported platforms and slow/fails on exotic ones\n- sdists still needed: source distributions for packagers (Linux distros build from source), platforms without wheels\n\n\`pip install\` resolution order: wheel for your platform+Python → sdist fallback. \`pip download\` / \`uv pip compile\` respect the same rules.`,
        },
        {
          id: "wd-terminal",
          type: "terminal",
          title: "Build both formats",
          steps: [
            "uv build",
            "unzip -l dist/mypackage-0.1.0-py3-none-any.whl | head",
          ],
          expect: "uv build prints 'Building source distribution...' then 'Building wheel...' and lists dist/mypackage-0.1.0.tar.gz + dist/mypackage-0.1.0-py3-none-any.whl. unzip lists the wheel contents: mypackage/*.py plus mypackage-0.1.0.dist-info/METADATA.",
        },
        {
          id: "q-wheel",
          type: "question",
          ideaId: "wheel-vs-sdist",
          kind: "choice",
          prompt: "pip install on an unsupported platform (e.g. musl Linux) fails for a package with only wheels. Why?",
          options: [
            { id: "platform", text: "Wheels are platform-tagged — no matching tag means pip must build from sdist, which may not exist or may need a compiler" },
            { id: "python", text: "The Python version is wrong" },
            { id: "network", text: "Network issue" },
          ],
          answerId: "platform",
          why: "Wheel tags encode platform+Python — incompatible tags are skipped; sdist is the only fallback.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "uv",
      title: "uv projects and uv.lock",
      simpler:
        "uv replaces pip+venv+pip-tools with one tool: uv init scaffolds, uv add resolves and pins, uv sync creates the exact locked environment. uv.lock records every transitive dep's exact version+hash.",
      blocks: [
        {
          id: "uv-1",
          type: "text",
          body: `The uv project workflow:\n\n  uv init myproject     # scaffold: pyproject.toml, .python-version, src/\n  cd myproject\n  uv add httpx             # adds dep to pyproject + installs into .venv\n  uv add --dev pytest      # dev dependency group\n  uv sync                  # recreate .venv EXACTLY from uv.lock\n  uv run pytest            # run in the project env without activating\n\nKey files:\n\n- **pyproject.toml** — declared deps (human-edited or via uv add)\n- **uv.lock** — resolved graph: every package, exact version, wheel/sdist URL, hash. Commit it for apps\n- **.venv/** — the environment uv sync builds (gitignored)\n- **.python-version** — pins the interpreter uv uses\n\nuv vs pip workflow:\n\n- \`pip install requests\` → resolves fresh every time, no lockfile\n- \`uv add requests\` → resolves once, writes lock, syncs env — same env every machine\n- \`uv lock --check\` in CI verifies the lockfile is current\n- \`uv export --format requirements-txt\` for tools that need requirements.txt\n\nuv is written in Rust — 10-100x faster than pip for resolution/install. It manages Python versions too (\`uv python install 3.13\`).`,
        },
        {
          id: "uv-terminal",
          type: "terminal",
          title: "uv project lifecycle",
          steps: [
            "uv init --package mylib",
            "cd mylib && uv add httpx",
            "uv sync --frozen",
          ],
          expect: "uv init scaffolds the project. uv add resolves and installs deps, printing '+ httpx==...' lines. uv sync --frozen audits the locked env in milliseconds without changing it.",
        },
        {
          id: "q-uvlock",
          type: "question",
          ideaId: "uv-project",
          kind: "choice",
          prompt: "Why commit uv.lock for an application but a library may skip it?",
          options: [
            { id: "app-lib", text: "Apps need reproducible deploys — the lockfile IS the environment. Libraries declare ranges; each consumer resolves their own" },
            { id: "size", text: "Lockfiles are too big for libraries" },
            { id: "required", text: "Libraries forbid lockfiles" },
          ],
          answerId: "app-lib",
          why: "Applications pin the full graph for reproducibility; libraries declare compatible ranges so consumers' resolvers pick versions.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "practice",
      title: "From zero to installable package",
      simpler:
        "The full path: uv init → write code in src/ → uv add deps → uv build → the dist/ artifacts are what PyPI (or a private index) distributes.",
      blocks: [
        {
          id: "pr-1",
          type: "text",
          body: `End-to-end checklist:\n\n1. \`uv init --package mylib\` — src layout + pyproject scaffold\n2. Write code under \`src/mylib/\` — the importable package\n3. \`uv add httpx\` — runtime deps; \`uv add --dev pytest\` — dev deps\n4. Configure tools in pyproject: [tool.ruff], [tool.pytest.ini_options], [tool.mypy]\n5. \`uv build\` → dist/*.whl + dist/*.tar.gz\n6. \`uvx twine check dist/*\` — validate metadata before upload\n7. Publish (see py-publishing) or \`uv pip install dist/mylib-*.whl\` to test locally\n\nVersioning: use semver-ish — bump \`version\` in [project] per release; tools like \`uv version --bump minor\` or hatch-vcs (derive version from git tags) automate it.\n\nThe src/ layout matters most for correctness: without it, \`import mylib\` during development picks up the source directory — tests pass against source, but the built wheel may package differently. src/ forces the installed-artifact path to be the tested path.`,
        },
        {
          id: "pr-case",
          type: "realCase",
          title: "The package that only worked on the author's machine",
          situation: "A library worked perfectly for its author for months. First external user ran pip install . and got ImportError: cannot import name 'helpers' — the module existed, in a subdirectory the build never included.",
          problem: "The package had no explicit build config — setuptools auto-discovery guessed the layout wrong and silently omitted modules.",
          cause: "Flat layout + no [tool.*] packages declaration — setuptools found multiple candidate packages and either errored or picked wrong.",
          fix: "Moved to src/ layout + explicit [tool.hatch.build.targets.wheel] packages = [\"src/mylib\"] — the build now packages exactly what's declared.",
        },
        {
          id: "q-src",
          type: "question",
          ideaId: "src-layout",
          kind: "choice",
          prompt: "Why does src/ layout prevent 'import works but package is broken' bugs?",
          options: [
            { id: "isolation", text: "Source dir isn't on sys.path — only the installed artifact is importable, so tests exercise the real package" },
            { id: "speed", text: "It's faster" },
            { id: "required", text: "PyPI requires it" },
          ],
          answerId: "isolation",
          why: "src/ keeps the source out of import path — you must install/editable-install to import, matching production.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "pyproject.toml [project] for ALL package metadata — never setup.py for new projects",
      "uv for project management — init/add/sync/lock in one tool",
      "src/ layout for any package you intend to distribute",
      "uv build for wheel+sdist; commit uv.lock for applications",
      "Optional-dependencies extras for dev/test/docs dependency groups",
    ],
    avoid: [
      "setup.py/setup.cfg for new projects — legacy path, more files to keep in sync",
      "Flat layout for distributable packages — import-shadowing bugs",
      "requirements.txt as the only dep source in uv projects — pyproject is canonical",
      "Hand-editing uv.lock — regenerate via uv lock",
    ],
  },

  explain: {
    prompt: "Explain the roles of pyproject.toml sections, the wheel/sdist distinction, and how uv changes the Python project workflow.",
    modelAnswer:
      "pyproject.toml is the single packaging manifest: [project] (PEP 621) holds name/version/dependencies/requires-python, [project.optional-dependencies] defines extras, [build-system] (PEP 518) declares the build backend and its bootstrap requirements, and [tool.*] sections configure ruff/mypy/pytest/etc. Distribution comes in two formats: wheels are pre-built archives tagged by Python version and platform (py3-none-any for pure Python) that install by unzipping; sdists are source tarballs requiring a build on the target machine — pip prefers wheels and falls back to sdists. uv consolidates the workflow: uv init scaffolds a src-layout project, uv add resolves and records deps in pyproject.toml while writing uv.lock (exact versions+hashes of the full transitive graph), and uv sync recreates .venv deterministically. Commit uv.lock for applications; libraries may ship without it since consumers resolve their own dependency ranges.",
  },

  reviewQuestions: [
    {
      id: "r-pyproject",
      ideaId: "pyproject",
      kind: "choice",
      prompt: "pyproject.toml [project] table is defined by:",
      options: [
        { id: "pep621", text: "PEP 621 — the standardized project metadata format" },
        { id: "pep518", text: "PEP 518 — that's build-system" },
        { id: "pep440", text: "PEP 440 — version specifiers" },
      ],
      answerId: "pep621",
      why: "PEP 621 standardized [project] metadata; PEP 518 covers [build-system].",
      difficulty: 2,
    },
    {
      id: "r-wheel",
      ideaId: "wheel-vs-sdist",
      kind: "choice",
      prompt: "A wheel tagged cp312-cp312-manylinux_x86_64 installs on:",
      options: [
        { id: "linux312", text: "CPython 3.12 on 64-bit Linux only" },
        { id: "everywhere", text: "Any Python 3 anywhere" },
        { id: "win", text: "Windows primarily" },
      ],
      answerId: "linux312",
      why: "Tags encode interpreter+ABI+platform — this wheel is compiled for one specific combo.",
      difficulty: 2,
    },
    {
      id: "r-uvlock",
      ideaId: "uv-project",
      kind: "choice",
      prompt: "uv.lock's main value:",
      options: [
        { id: "repro", text: "Reproducible environments — exact versions+hashes of every transitive dep" },
        { id: "speed", text: "Faster installs only" },
        { id: "metadata", text: "Package metadata" },
      ],
      answerId: "repro",
      why: "The lockfile pins the resolved graph — same env on every machine, every time.",
      difficulty: 2,
    },
    {
      id: "r-src",
      ideaId: "src-layout",
      kind: "choice",
      prompt: "src/mypackage/ layout prevents:",
      options: [
        { id: "shadow", text: "Importing the source dir instead of the installed package during development" },
        { id: "slow", text: "Slow imports" },
        { id: "errors", text: "Syntax errors" },
      ],
      answerId: "shadow",
      why: "Source stays off sys.path — only the installed/editable-installed artifact is importable.",
      difficulty: 2,
    },
  ],

  summary: [
    "pyproject.toml is the manifest: [project] metadata, [build-system] backend, [tool.*] config",
    "PEP 621 = project metadata; PEP 518 = build bootstrap deps",
    "Wheel = pre-built+tagged; sdist = source, builds on target — pip prefers wheels",
    "uv init/add/sync/lock = one tool for project+env+lockfile",
    "src/ layout keeps source off the import path — test what you ship",
  ],

  sources: [
    { label: "Python docs: pyproject.toml", url: "https://packaging.python.org/en/latest/specifications/pyproject-toml/" },
    { label: "PEP 621 — Storing project metadata", url: "https://peps.python.org/pep-0621/" },
    { label: "uv documentation", url: "https://docs.astral.sh/uv/" },
    { label: "Python Packaging User Guide", url: "https://packaging.python.org/en/latest/" },
  ],
};
