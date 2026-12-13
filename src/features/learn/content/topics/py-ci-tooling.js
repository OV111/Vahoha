// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-ci-tooling",
  title: "CI pipelines and Ruff: matrix strategy and the fast linter",
  mystery: "A test suite passed on the maintainer's laptop and failed on a teammate's Windows machine — same commit, same Python version. CI ran only Ubuntu. The bug was os.path.join vs hardcoded '/' — invisible until CI tested the platform that broke. What does a matrix actually buy you?",
  minutes: 30,
  lang: "python",
  requires: ["py-pytest-basics", "py-mypy"],

  shortAnswer:
    "GitHub Actions matrix strategy runs the same job across OS × Python-version combinations in parallel — catching platform-specific bugs before users do. Ruff is a single Rust binary replacing Flake8+isort+pyupgrade+Black — lint and format in milliseconds, configured in pyproject.toml.",

  ideas: [
    { id: "matrix", text: "strategy.matrix runs job instances across os/python-version combos in parallel" },
    { id: "matrix-fail-fast", text: "fail-fast: false keeps all matrix legs running — you see every failure, not just the first" },
    { id: "ci-covers", text: "CI tests what dev machines don't: other OSes, clean envs, locked deps, fresh clones" },
    { id: "ruff", text: "Ruff = Rust linter+formatter replacing Flake8/isort/pyupgrade/Black — one tool, one config" },
    { id: "ruff-select", text: "ruff select/ignore rule codes in pyproject [tool.ruff] — e.g. select = [\"E\",\"F\",\"I\",\"UP\"]" },
    { id: "lint-vs-format", text: "ruff check = lint rules; ruff format = Black-compatible formatting — separate commands" },
  ],

  misconceptions: [
    {
      id: "matrix-slow",
      belief: "Testing 3 OSes × 4 Python versions takes 12x longer",
      correction: "Matrix legs run in PARALLEL — wall-clock time is roughly the slowest leg, not the sum. Cost is compute-minutes, not developer time.",
    },
    {
      id: "ruff-is-black",
      belief: "Ruff format is just Black rewritten",
      correction: "Ruff format aims for Black compatibility but isn't identical — and ruff check adds hundreds of lint rules Black never had. They're complementary, configured separately.",
    },
    {
      id: "lint-local-only",
      belief: "Linting locally is enough — CI can skip it",
      correction: "Local runs are optional and inconsistent — CI lint is the enforcement point. One ruff check in CI makes style violations merge-blockers.",
    },
  ],

  sections: [
    {
      id: "matrix",
      title: "Matrix strategy: test what you can't test locally",
      simpler:
        "A matrix fans one job definition across combinations — OS × Python version — running legs in parallel. It's how you catch 'works on my machine' bugs systematically.",
      blocks: [
        {
          id: "mx-1",
          type: "text",
          body: `GitHub Actions matrix:\n\n  jobs:\n    test:\n      strategy:\n        fail-fast: false\n        matrix:\n          os: [ubuntu-latest, windows-latest, macos-latest]\n          python: ["3.12", "3.13"]\n      runs-on: \${{ matrix.os }}\n      steps:\n        - uses: actions/checkout@v4\n        - uses: astral-sh/setup-uv@v5\n          with:\n            python-version: \${{ matrix.python }}\n        - run: uv sync --locked\n        - run: uv run pytest\n\nThis creates 6 parallel jobs (3 OS × 2 versions). Each leg gets ` + "`${{ matrix.os }}`" + ` and ` + "`${{ matrix.python }}`" + ` substituted.\n\nWhy it matters:\n\n- **Path separators** — os.path.join works everywhere; hardcoded '/' breaks on Windows\n- **Case sensitivity** — file imports fine on macOS/Windows, fails on Linux\n- **Version drift** — 3.12 vs 3.13: deprecated warnings become errors, new syntax availability\n- **Clean environments** — CI has no .venv baggage, no global packages, fresh clone every run\n\nfail-fast: false keeps all legs running after one fails — you see the FULL failure surface in one run instead of fixing whack-a-mole.\n\nCost math: 6 legs × 2 min = 12 compute-minutes, ~2 min wall-clock (parallel). GitHub gives free minutes for public repos; private repos bill per-minute but parallel legs don't serialize.`,
        },
        {
          id: "mx-code",
          type: "code",
          lang: "yaml",
          runnable: false,
          source: `name: test\non: [push, pull_request]\njobs:\n  test:\n    strategy:\n      fail-fast: false\n      matrix:\n        os: [ubuntu-latest, windows-latest]\n        python: ["3.12", "3.13"]\n    runs-on: \${{ matrix.os }}\n    steps:\n      - uses: actions/checkout@v4\n      - uses: astral-sh/setup-uv@v5\n        with:\n          python-version: \${{ matrix.python }}\n      - run: uv sync --locked\n      - run: uv run ruff check .\n      - run: uv run mypy .\n      - run: uv run pytest -q`,
        },
        {
          id: "q-matrix",
          type: "question",
          ideaId: "matrix",
          kind: "choice",
          prompt: "fail-fast: false in a matrix means:",
          options: [
            { id: "all-run", text: "All legs run even if one fails — you see every failure at once" },
            { id: "slow", text: "Jobs run sequentially" },
            { id: "retry", text: "Failed legs auto-retry" },
          ],
          answerId: "all-run",
          why: "Default fail-fast cancels siblings on first failure — false keeps them running for full visibility.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "ruff",
      title: "Ruff: one Rust binary for lint + format",
      simpler:
        "Ruff replaces Flake8, isort, pyupgrade, and Black with a single fast tool written in Rust. ruff check lints, ruff format formats — milliseconds instead of minutes, configured in pyproject.toml.",
      blocks: [
        {
          id: "rf-1",
          type: "text",
          body: `What Ruff replaces:\n\n- **Flake8** — style + pyflakes errors → ruff check (E, F rules)\n- **isort** — import sorting → ruff's I rules\n- **pyupgrade** — modernize syntax for new Pythons → UP rules\n- **Black** — formatting → ruff format (Black-compatible)\n- **pydocstyle, flake8-bugbear, comprehensions** — and ~700 more rule families\n\nSetup in pyproject.toml:\n\n  [tool.ruff]\n  target-version = "py312"\n  line-length = 100\n\n  [tool.ruff.lint]\n  select = ["E", "F", "I", "UP", "B", "SIM"]\n  ignore = ["E501"]\n\nCommands:\n\n  ruff check .          # lint everything\n  ruff check --fix .    # auto-fix what's fixable\n  ruff format .         # format (Black-style)\n  ruff format --check . # verify formatting in CI\n\nSpeed: ~10-100x faster than Flake8+isort+Black combined — a 100k-line codebase lints in under a second. That speed is what makes ` + "`ruff check --fix`" + ` and pre-commit hooks practical.\n\nRule codes worth knowing: E (pycodestyle errors), F (pyflakes real bugs), I (isort), UP (pyupgrade modernizations), B (bugbear — likely bugs), SIM (simplification suggestions), C4 (comprehension improvements).`,
        },
        {
          id: "rf-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# Before ruff — three tools, three configs, minutes of CI time\n# flake8 + isort + black + pyupgrade\n\n# After — one binary, one config section\n# ruff check --fix . && ruff format .\n\n# Example auto-fixes ruff applies:\nimport os, sys                    # I001 → split + sort imports\nx = list(map(str, range(10)))     # C4 → [str(i) for i in range(10)]\nif x is not None and len(x) > 0:  # SIM → if x:`
        },
        {
          id: "q-ruff",
          type: "question",
          ideaId: "ruff",
          kind: "choice",
          prompt: "ruff check vs ruff format — what's the split?",
          options: [
            { id: "lint-format", text: "check = lint rules (bugs/style); format = Black-compatible code layout" },
            { id: "same", text: "They're aliases" },
            { id: "check-only", text: "format is deprecated" },
          ],
          answerId: "lint-format",
          why: "Two jobs: linting finds problems (some auto-fixable), formatting normalizes layout.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "practice",
      title: "The complete CI gate",
      simpler:
        "A real Python CI pipeline: lint (ruff check) → format check → type check (mypy/pyright) → tests across matrix → coverage gate. Each step fails fast and cheap before the expensive ones.",
      blocks: [
        {
          id: "pr-1",
          type: "text",
          body: `Ordering matters — cheap checks first:\n\n1. **ruff check** — milliseconds; catches bugs AND style\n2. **ruff format --check** — verifies formatting; ` + "`ruff format .`" + ` locally fixes\n3. **mypy .** — seconds; type errors before runtime tests\n4. **pytest matrix** — the expensive step: OS × Python legs in parallel\n5. **coverage gate** — ` + "`pytest --cov --cov-fail-under=80`" + ` or a separate diff-cover step\n\nPre-commit mirrors CI locally — same ruff/mypy versions, same rules, catches issues before push:\n\n  [tool.ruff.lint]\n  select = ["E","F","I","UP","B","SIM"]\n\n  # .pre-commit-config.yaml\n  - repo: local\n    hooks:\n      - id: ruff\n        entry: uv run ruff check --fix\n      - id: ruff-format\n        entry: uv run ruff format\n\nThe payoff: CI failures become rare and meaningful — when the pipeline is green you trust it; when it's red you know exactly which gate caught what.`,
        },
        {
          id: "pr-case",
          type: "realCase",
          title: "The Windows-only crash that CI never saw",
          situation: "A file-processing tool worked for months. A Windows user reported crashes on paths with spaces — the code used 'data/' + filename instead of os.path.join. CI ran ubuntu-only, so the bug shipped silently.",
          problem: "Single-OS CI can't catch platform-specific path/encoding/permission bugs.",
          cause: "The team tested only on Linux/macOS locally and CI had no Windows leg.",
          fix: "Added windows-latest to the matrix + a path-handling test using tmp_path. The bug class is now covered permanently — any future '/' hardcoding fails CI on Windows.",
        },
        {
          id: "q-gate",
          type: "question",
          ideaId: "ci-covers",
          kind: "choice",
          prompt: "Why run cheap checks (ruff, mypy) BEFORE pytest in CI?",
          options: [
            { id: "failfast", text: "Fail fast — lint/type errors surface in seconds without burning test minutes" },
            { id: "order", text: "Alphabetical order" },
            { id: "required", text: "Pytest requires them first" },
          ],
          answerId: "failfast",
          why: "Cheap gates reject bad code before expensive test runs — saves compute and gives faster feedback.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Matrix strategy for OS × Python-version coverage on any multi-platform library",
      "fail-fast: false when you want the full failure picture per run",
      "Ruff for lint+format — one tool, one config, pre-commit compatible",
      "CI ordering: cheap static checks before expensive test matrices",
      "uv sync --locked in CI — tests run against the committed lockfile",
    ],
    avoid: [
      "Single-OS CI for code that touches paths, subprocesses, or encodings",
      "Multiple lint tools where Ruff covers the rules (Flake8+isort+Black+pyupgrade)",
      "Lint only locally — CI enforcement is what makes it stick",
      "Huge matrices without purpose — each leg costs compute-minutes",
    ],
  },

  explain: {
    prompt: "Explain what a CI matrix strategy does, why multi-OS testing matters for Python, and what Ruff consolidates.",
    modelAnswer:
      "A GitHub Actions matrix strategy fans one job across combinations — typically OS (ubuntu/windows/macos) × Python version — running legs in parallel, so wall-clock stays ~the slowest leg while coverage multiplies. fail-fast: false keeps siblings running so one run shows all failures. Multi-OS CI catches bugs invisible on a single platform: path separator assumptions, case-sensitivity differences, version-specific deprecations, and clean-environment issues (no stray .venv or global packages). Ruff is a Rust-implemented linter+formatter consolidating Flake8, isort, pyupgrade, Black, and ~700 rule families into one binary — ruff check lints (E/F/I/UP/B/SIM rules, many auto-fixable), ruff format handles Black-compatible layout, all configured in pyproject.toml. A typical CI gate orders cheap checks first (ruff check, format --check, mypy) before the expensive pytest matrix, with coverage as the final gate — failing fast on cheap problems and only spending test-minutes on code that passes static checks.",
  },

  reviewQuestions: [
    {
      id: "r-matrix",
      ideaId: "matrix",
      kind: "choice",
      prompt: "A matrix with 3 OSes × 2 Python versions creates:",
      options: [
        { id: "six", text: "6 parallel job legs" },
        { id: "three", text: "3 sequential jobs" },
        { id: "two", text: "2 jobs" },
      ],
      answerId: "six",
      why: "Cartesian product — every combination runs as its own parallel leg.",
      difficulty: 1,
    },
    {
      id: "r-ruff",
      ideaId: "ruff",
      kind: "choice",
      prompt: "Ruff replaces which combination of tools?",
      options: [
        { id: "many", text: "Flake8 + isort + pyupgrade + Black (and more)" },
        { id: "pytest", text: "pytest" },
        { id: "mypy", text: "mypy" },
      ],
      answerId: "many",
      why: "Ruff consolidates lint+format+modernization — mypy/pyright remain separate type checkers.",
      difficulty: 2,
    },
    {
      id: "r-order",
      ideaId: "ci-covers",
      kind: "choice",
      prompt: "Why does CI test on clean environments rather than dev machines?",
      options: [
        { id: "clean", text: "Dev machines accumulate state (.venv, global packages) that hides dependency/install bugs" },
        { id: "speed", text: "CI is faster" },
        { id: "same", text: "They're identical" },
      ],
      answerId: "clean",
      why: "Fresh clones + locked deps expose 'works on my machine' install and import issues.",
      difficulty: 2,
    },
    {
      id: "r-failfast",
      ideaId: "matrix-fail-fast",
      kind: "choice",
      prompt: "fail-fast: false gives you:",
      options: [
        { id: "all-failures", text: "Every matrix leg's result in one run — no whack-a-mole fixing" },
        { id: "faster", text: "Faster CI" },
        { id: "retry", text: "Automatic retries" },
      ],
      answerId: "all-failures",
      why: "Default cancels siblings on first failure; false keeps them running for full visibility.",
      difficulty: 2,
    },
  ],

  summary: [
    "Matrix = OS × version combos in parallel — catches platform bugs local testing misses",
    "fail-fast: false shows all failures per run",
    "CI envs are clean — no .venv baggage, locked deps, fresh clones",
    "Ruff = Flake8+isort+pyupgrade+Black in one Rust binary",
    "Order CI cheap→expensive: ruff → format → mypy → pytest matrix → coverage",
  ],

  sources: [
    { label: "GitHub Docs: Using a matrix for your jobs", url: "https://docs.github.com/en/actions/writing-workflows/choosing-what-your-workflow-does/running-variations-of-jobs-in-a-workflow" },
    { label: "Ruff documentation", url: "https://docs.astral.sh/ruff/" },
    { label: "uv documentation: CI integration", url: "https://docs.astral.sh/uv/guides/integration/github/" },
  ],
};
