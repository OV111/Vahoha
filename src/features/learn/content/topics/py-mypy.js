// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-mypy",
  title: "Static analysis: mypy, strict mode, and pyright",
  mystery: "A refactor renamed a field from user_id to uid across 40 files. Tests passed — the app ran — and it crashed in production on a path no test covered. A type checker would have found every break in seconds. Why didn't anyone run one?",
  minutes: 30,
  lang: "python",
  requires: ["py-annotations", "py-type-advanced"],

  shortAnswer:
    "mypy and pyright check types WITHOUT running the code — they catch annotation mismatches, missing attributes, wrong argument counts before execution. --strict mode enables the full rule set; config files (mypy.ini/pyproject.toml) make it reproducible in CI. pyright (Pylance's engine) is faster and stricter by default.",

  ideas: [
    { id: "static-vs-runtime", text: "Static checkers analyze code without running it — catch type errors before execution" },
    { id: "mypy-basics", text: "mypy file.py / mypy . — checks annotated code; unannotated code is mostly skipped by default" },
    { id: "strict", text: "--strict enables all optional checks: disallow_untyped_defs, warn_return_any, strict_equality, etc." },
    { id: "config", text: "mypy.ini or [tool.mypy] in pyproject.toml — per-module overrides, python_version, ignore_missing_imports" },
    { id: "pyright", text: "pyright = Microsoft's checker (Pylance engine) — faster, stricter defaults, different rule names" },
    { id: "gradual", text: "Python typing is gradual — you can type 10% of the codebase and checkers still help where annotations exist" },
  ],

  misconceptions: [
    {
      id: "annotations-enough",
      belief: "Adding type annotations means the code is checked automatically",
      correction: "Annotations are inert metadata — nothing checks them unless you RUN mypy/pyright. Wire the checker into CI or pre-commit, or the annotations are documentation only.",
    },
    {
      id: "strict-day-one",
      belief: "Turn on --strict for the whole codebase immediately",
      correction: "Strict on legacy code produces thousands of errors — start untyped-permissive, type hot paths, tighten per-module in config as you go.",
    },
    {
      id: "checker-replaces-tests",
      belief: "A clean mypy run means the code is correct",
      correction: "Type checkers verify types, not logic — `if x > 0` where it should be `>=` passes mypy. Tests still own behavior.",
    },
  ],

  sections: [
    {
      id: "mypy",
      title: "mypy: checking types without running code",
      simpler:
        "mypy reads your annotations and reports mismatches — wrong argument types, missing attributes, unreachable code — as a separate pass, no execution needed.",
      blocks: [
        {
          id: "my-1",
          type: "text",
          body: `Install and run:\n\n  uv add --dev mypy\n  mypy src/            # check the package\n  mypy --strict src/   # full strictness\n\nmypy catches what runtime misses until the bad line executes:\n\n  def add(a: int, b: int) -> int:\n      return a + b\n\n  add(1, "2")        # mypy: Argument 2 has incompatible type "str"; expected "int"\n  add(1)              # mypy: Too few arguments\n\nWhat it checks (with annotations present):\n\n- Argument/return type mismatches\n- Attribute errors on typed objects\n- Wrong unpacking, bad indexing into typed containers\n- Missing return paths (-> int function falling off the end)\n- Unreachable code after return/raise\n- Import resolution — missing stubs flagged (error: Library stubs not installed)\n\nWhat it does NOT check:\n\n- Logic bugs — comparisons, off-by-one, wrong variable (all type-correct)\n- Untyped functions — bodies of def f(x): are unchecked unless you annotate\n- Runtime behavior — mypy never runs your code\n\nGradual typing is the point: annotate the boundary (public functions, data models) and mypy checks everything reachable from those annotations — even calling untyped code FROM typed code gets checked at the call site.`,
        },
        {
          id: "my-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from typing import Optional\n\ndef greet(name: str) -> str:\n    return f"hi {name}"\n\ndef main() -> None:\n    n: Optional[str] = None\n    print(greet(n))        # error: Argument 1 has incompatible type "Optional[str]"; expected "str"\n    print(n.upper())      # error: Item "None" has no attribute "upper"`,
        },
        {
          id: "q-mypy",
          type: "question",
          ideaId: "static-vs-runtime",
          kind: "choice",
          prompt: "mypy reports an error in code that never runs in production. What does that tell you?",
          options: [
            { id: "still-bug", text: "The annotation mismatch is real regardless of runtime reach — fix it; the path may execute someday" },
            { id: "ignore", text: "Ignore it — dead code doesn't matter" },
            { id: "runtime-only", text: "mypy only checks running code" },
          ],
          answerId: "still-bug",
          why: "Static checking covers ALL code paths including unreached ones — that's its advantage over tests.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "strict-config",
      title: "--strict and configuration",
      simpler:
        "--strict turns on every optional check — untyped defs banned, Any returns flagged, strict equality. Real projects configure it per-module in mypy.ini or pyproject.toml and tighten gradually.",
      blocks: [
        {
          id: "st-1",
          type: "text",
          body: `--strict enables (among others):\n\n- disallow_untyped_defs — every function needs annotations\n- disallow_incomplete_defs — partial annotations count as untyped\n- warn_return_any — returning Any from -> T is flagged\n- strict_equality — x == y on unrelated types is an error\n- no_implicit_optional — def f(x: int = None) must say int | None\n- warn_unused_ignores, disallow_any_generics, strict_concatenate...\n\nConfig in mypy.ini or pyproject.toml:\n\n  # mypy.ini\n  [mypy]\n  python_version = 3.12\n  strict = True\n  warn_return_any = True\n  ignore_missing_imports = True\n\n  [mypy-tests.*]\n  disallow_untyped_defs = False\n\n  # pyproject.toml\n  [tool.mypy]\n  python_version = "3.12"\n  strict = true\n\nPer-module overrides are the migration path: strict globally, relax for legacy modules ([mypy-legacy.*] ignore_errors = True), tighten as you annotate. CI runs mypy . — the config file makes local and CI identical.\n\nCommon first errors and fixes:\n\n- no-untyped-def → add annotations or per-module relax\n- Returning Any → annotate the callee's return, or cast deliberately\n- unused 'type: ignore' → remove stale ignores (strict flags them)\n- Missing stubs → uv add --dev types-<pkg> or ignore_missing_imports per-module`,
        },
        {
          id: "st-terminal",
          type: "terminal",
          title: "Run mypy yourself",
          steps: [
            "uv add --dev mypy",
            "mypy --strict src/",
            "mypy . --config-file mypy.ini",
          ],
          expect: "mypy prints one line per error — file:line: error: message [code]. A clean run prints 'Success: no issues found'.",
        },
        {
          id: "q-strict",
          type: "question",
          ideaId: "strict",
          kind: "choice",
          prompt: "Adopting mypy on a 50k-line legacy codebase. Best first step?",
          options: [
            { id: "gradual", text: "Config with strict=False globally, strict per-module on new/typed code — tighten over time" },
            { id: "all", text: "--strict everywhere day one" },
            { id: "skip", text: "Skip mypy — too noisy" },
          ],
          answerId: "gradual",
          why: "Gradual adoption: permissive baseline + strict on annotated modules beats an error wall nobody reads.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "pyright",
      title: "pyright: the other checker",
      simpler:
        "pyright is Microsoft's checker — the engine behind Pylance in VS Code. Faster than mypy, stricter defaults, same annotations. Most projects pick one and configure CI around it.",
      blocks: [
        {
          id: "py-1",
          type: "text",
          body: `pyright vs mypy — same annotations, different engines:\n\n- pyright: written in TypeScript, very fast, powers VS Code's Pylance — what you see in-editor IS pyright\n- mypy: the original, Python-implemented, huge plugin ecosystem, gradual-typing pioneer\n- Both read the same def f(x: int) -> str annotations — findings mostly overlap\n- Differences: pyright is stricter by default (flags more), has its own config (pyrightconfig.json or [tool.pyright]), reports different error codes\n- pyright's typeCheckingMode: off / basic / standard / strict\n- Node-based: uvx pyright or npm i -g pyright — no Python install needed for the checker itself\n\nChoosing:\n\n- VS Code/Pylance users already get pyright diagnostics free — CI with pyright matches editor behavior exactly\n- mypy if you need its plugin ecosystem or prefer Python-native tooling\n- Some projects run both — they disagree on edge cases; pick one as source of truth to avoid confusion\n\n  // pyrightconfig.json\n  {\n    "typeCheckingMode": "strict",\n    "pythonVersion": "3.12",\n    "include": ["src"]\n  }`,
        },
        {
          id: "py-compare",
          type: "compare",
          wrong: `# mypy.ini — only mypy reads this\n[mypy]\nstrict = True\n\n# pyright ignores it → runs with DEFAULTS (basic mode)\n# CI and editor now disagree silently`,
          right: `# pyrightconfig.json — pyright's own config\n{ "typeCheckingMode": "strict" }\n\n# or [tool.pyright] in pyproject.toml\n# One checker, one config, editor == CI`,
          why: "mypy and pyright don't share config files — running both without separate configs means silently different strictness.",
        },
        {
          id: "q-pyright",
          type: "question",
          ideaId: "pyright",
          kind: "choice",
          prompt: "Your team uses VS Code with Pylance. Which checker should CI run for consistency?",
          options: [
            { id: "pyright", text: "pyright — Pylance IS pyright, so editor diagnostics match CI exactly" },
            { id: "mypy", text: "mypy — it's more popular" },
            { id: "both", text: "Both, always" },
          ],
          answerId: "pyright",
          why: "Pylance's engine is pyright — running the same checker in CI eliminates editor-vs-CI drift.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "practice",
      title: "Wiring it into the project",
      simpler:
        "Annotations + config + CI = the type system actually enforced. The checker is only as good as its coverage — untyped paths are unchecked paths.",
      blocks: [
        {
          id: "pr-1",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# pyproject.toml — the modern home for both tools\n[project]\nname = "myapp"\nrequires-python = ">=3.12"\n\n[tool.mypy]\npython_version = "3.12"\nstrict = true\npackages = ["myapp"]\n\n[tool.pyright]\ntypeCheckingMode = "strict"\ninclude = ["myapp"]\n\n# .github/workflows/ci.yml (or pre-commit)\n# - run: uv run mypy .\n# - run: uvx pyright`,
        },
        {
          id: "pr-anatomy",
          type: "text",
          body: `The enforcement loop:\n\n1. Annotate the boundary — public functions, models, return types; internals can stay light\n2. Configure once — pyproject.toml holds python_version, strictness, per-module relaxations\n3. Run in CI — mypy . or pyright as a required check; local runs use the same config\n4. Fix forward — new code strict from day one; legacy modules relaxed until touched\n\nWhat checking buys that tests don't: coverage of paths tests never execute, rename safety across the whole codebase, and documentation that can't lie (annotations are checked against implementation). What it doesn't buy: logic correctness — >= vs > passes every checker. Tests and types are complementary, not substitutes.`,
        },
        {
          id: "q-ci",
          type: "question",
          ideaId: "gradual",
          kind: "choice",
          prompt: "Why run the checker in CI rather than relying on devs running it locally?",
          options: [
            { id: "enforce", text: "Local runs are optional — CI makes type errors a merge blocker regardless of who forgot" },
            { id: "speed", text: "CI is faster" },
            { id: "mypy", text: "mypy only works in CI" },
          ],
          answerId: "enforce",
          why: "Checks people must remember to run get skipped — CI enforcement is what makes annotations binding.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "mypy or pyright in CI for any codebase with annotations",
      "--strict / typeCheckingMode strict on new modules",
      "Per-module relaxations for legacy code during migration",
      "pyright when the team lives in VS Code/Pylance",
      "mypy when you need its plugin ecosystem",
    ],
    avoid: [
      "Annotations without a checker in CI — hints that lie",
      "--strict day-one on large legacy codebases — error walls get ignored",
      "Running both checkers with shared assumptions — they don't share config",
      "Expecting type checks to replace tests — they verify types, not logic",
    ],
  },

  explain: {
    prompt: "Explain what static type checking catches that runtime doesn't, the difference between mypy and pyright, and how to adopt strict checking on a legacy codebase.",
    modelAnswer:
      "Static checkers analyze annotated code without executing it — they catch type mismatches on paths tests never run, flag missing attributes and wrong arity at edit time, and make refactors rename-safe across the codebase. mypy is the original Python checker with a large plugin ecosystem; pyright is Microsoft's faster engine that powers VS Code's Pylance — same annotations, stricter defaults, separate config. They don't share config files, so pick one as source of truth. For legacy adoption: configure a permissive baseline with per-module strict overrides, annotate boundaries first (public functions, models), and tighten modules as they're touched — never enable strict globally on day one or the error volume gets the check ignored. The checker belongs in CI as a required check; annotations without enforcement are documentation that can silently drift from reality.",
  },

  reviewQuestions: [
    {
      id: "r-static",
      ideaId: "static-vs-runtime",
      kind: "choice",
      prompt: "What does a static type checker catch that tests don't?",
      options: [
        { id: "paths", text: "Type errors on code paths tests never execute" },
        { id: "logic", text: "Logic bugs" },
        { id: "runtime", text: "Runtime exceptions" },
      ],
      answerId: "paths",
      why: "Static analysis covers all paths including unreached ones; tests only cover what they run.",
      difficulty: 2,
    },
    {
      id: "r-strict",
      ideaId: "strict",
      kind: "choice",
      prompt: "--strict on mypy enables:",
      options: [
        { id: "all", text: "All optional checks — untyped defs banned, Any returns flagged, strict equality" },
        { id: "syntax", text: "Syntax checking only" },
        { id: "speed", text: "Faster checking" },
      ],
      answerId: "all",
      why: "--strict is the union of every optional strictness flag.",
      difficulty: 2,
    },
    {
      id: "r-pyright",
      ideaId: "pyright",
      kind: "choice",
      prompt: "pyright's relationship to VS Code Pylance:",
      options: [
        { id: "engine", text: "Pylance IS pyright — editor diagnostics are pyright's" },
        { id: "wrapper", text: "Pylance wraps mypy" },
        { id: "none", text: "Unrelated tools" },
      ],
      answerId: "engine",
      why: "Pylance is Microsoft's pyright extension — same engine, same findings.",
      difficulty: 2,
    },
    {
      id: "r-gradual",
      ideaId: "gradual",
      kind: "choice",
      prompt: "Python's 'gradual typing' means:",
      options: [
        { id: "partial", text: "You can annotate part of the codebase — checkers verify what's typed" },
        { id: "all", text: "Everything must be typed" },
        { id: "none", text: "Types are optional documentation only" },
      ],
      answerId: "partial",
      why: "Gradual = mix typed and untyped freely; checkers check the typed parts.",
      difficulty: 1,
    },
  ],

  summary: [
    "Static checkers verify types without running code — all paths, not just tested ones",
    "mypy: original, plugin ecosystem; pyright: faster, Pylance's engine",
    "--strict / typeCheckingMode strict for full checking — adopt gradually per-module",
    "Config lives in pyproject.toml / mypy.ini / pyrightconfig.json — keep CI and editor consistent",
    "Types complement tests — they don't replace them",
  ],

  sources: [
    { label: "mypy documentation", url: "https://mypy.readthedocs.io/" },
    { label: "pyright documentation", url: "https://microsoft.github.io/pyright/" },
    { label: "Python docs: Type hints", url: "https://docs.python.org/3/library/typing.html" },
    { label: "Real Python: Python Type Checking", url: "https://realpython.com/python-type-checking/" },
  ],
};
