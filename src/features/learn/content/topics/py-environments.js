// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-environments",
  title: "Environments: venvs, pip and uv",
  mystery: "The script worked on my machine and crashed on the server: `ModuleNotFoundError: No module named 'requests'`. Both ran Python 3.11.",
  minutes: 25,
  lang: "python",
  requires: [],

  shortAnswer:
    "A virtual environment is a private folder with its own Python and its own installed packages, so each project gets exactly the versions it needs. `pip` installs into the active environment; `uv` does the same job faster and also manages the Python interpreter itself, driven by `pyproject.toml` and `uv.lock`.",

  ideas: [
    { id: "venv-private", text: "A venv is an isolated folder: its own interpreter copy and its own site-packages" },
    { id: "which-python", text: "Commands run against whichever environment is activated; there is no global 'the' Python" },
    { id: "pyproject-source", text: "pyproject.toml declares what the project needs; a lock file pins exact versions" },
    { id: "uv-does-all", text: "uv installs Python versions, creates venvs, resolves and installs deps, and runs commands" },
    { id: "reproduce", text: "A lock file plus a pinned Python version is what makes 'works on my machine' stop happening" },
  ],

  misconceptions: [
    {
      id: "system-python",
      belief: "pip install adds the package to Python itself, for every project",
      correction: "pip installs into whichever environment is active. Without a venv that is often the system Python, and every project then shares (and fights over) the same packages.",
    },
    {
      id: "venv-contains-python",
      belief: "A virtual environment contains a full copy of the Python interpreter",
      correction: "On most systems it contains small launcher files that point at a real interpreter, plus the site-packages folder. Either way it is isolated, not a second Python install.",
    },
    {
      id: "requirements-enough",
      belief: "requirements.txt alone is enough to reproduce an environment",
      correction: "It lists packages but not always exact versions or the Python version. A lock file (uv.lock, poetry.lock, pip-tools) pins everything that was actually resolved.",
    },
  ],

  sections: [
    {
      id: "problem",
      title: "Why environments exist",
      simpler:
        "Ten roommates share one kitchen. One wants spicy food, one wants none. Give each roommate their own kitchen and nobody argues.",
      blocks: [
        {
          id: "problem-1",
          type: "text",
          body: `Python projects disagree about dependencies. Project A needs \`numpy 1.26\`; project B needs \`numpy 2.x\`. Install both globally and the second install silently breaks the first.

A **virtual environment** solves this by giving each project its own private space: its own view of installed packages, separate from every other project and from the system Python. Inside the venv, \`import numpy\` finds that project's version, not someone else's.`,
        },
        {
          id: "problem-2",
          type: "text",
          body: `A venv is just a folder, conventionally named \`.venv\`. It holds:

- a \`pyvenv.cfg\` file pointing at the base interpreter,
- a Scripts/bin folder with \`python\` and \`pip\` launchers,
- a \`site-packages\` folder where that environment's packages live.

You create one with \`python -m venv .venv\` and **activate** it. On Windows that is \`.venv\\Scripts\\activate\`; on macOS/Linux, \`source .venv/bin/activate\`. After that, \`python\` and \`pip\` refer to the venv's copies. Deactivate with \`deactivate\`.`,
        },
        {
          id: "problem-code",
          type: "code",
          lang: "bash",
          runnable: false,
          caption: "The classic venv + pip flow",
          source: `python -m venv .venv
.venv\\Scripts\\activate      # Windows
# source .venv/bin/activate  # macOS/Linux

pip install requests==2.32.3
python -c "import requests; print(requests.__version__)"`,
        },
        {
          id: "problem-case",
          type: "realCase",
          title: "The dependency that broke the deploy",
          situation: "A data job pinned `pandas==2.1` in requirements.txt. A teammate ran `pip install -U pandas` on the shared dev server to test something.",
          problem: "The next scheduled run crashed with an import error deep inside pandas. Production deploys had worked for months.",
          cause: "There was no venv on the server. Everyone's pip installs went into the same site-packages, and the upgrade broke the pinned job.",
          fix: "Each service got its own venv (or container). The job installs exactly `pandas==2.1` into its own environment; nothing else can touch it.",
        },
        {
          id: "q-venv-point",
          type: "question",
          ideaId: "venv-private",
          kind: "choice",
          prompt: "What does activating a venv actually change?",
          options: [
            { id: "path", text: "Which python and pip the shell commands resolve to" },
            { id: "version", text: "The Python language version", misconceptionId: "venv-contains-python" },
            { id: "global", text: "Nothing; packages are still shared globally", misconceptionId: "system-python" },
          ],
          answerId: "path",
          why: "Activation puts the venv's bin/Scripts folder first on PATH, so `python` and `pip` are the venv's copies. The interpreter version is whatever the venv was created from.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "uv",
      title: "uv: one tool for the whole job",
      simpler:
        "pip installs packages, python-build downloads interpreters, venv creates folders, pip-tools pins versions. uv does all four, in Rust, and remembers everything in two files.",
      blocks: [
        {
          id: "uv-1",
          type: "text",
          body: `**uv** (from Astral, the makers of Ruff) is a single fast tool that replaces the usual pile: it can install Python versions, create virtual environments, resolve dependencies, install them, and run commands inside the project.

The modern uv workflow starts a project once:

\`\`\`bash
uv init myproject
cd myproject
uv add requests
uv run python main.py
\`\`\`

\`uv init\` writes \`pyproject.toml\` (the project's manifest, where dependencies are declared) and \`.python-version\` (the interpreter version to use). \`uv add\` resolves the newest compatible version, writes it into \`pyproject.toml\`, and updates \`uv.lock\`. \`uv run\` creates or reuses the venv, syncs it to the lock file, and runs your command.`,
        },
        {
          id: "uv-code",
          type: "code",
          lang: "bash",
          runnable: false,
          caption: "A typical uv session",
          source: `uv init api
cd api
uv add fastapi uvicorn
uv add --dev pytest

uv run uvicorn main:app --reload   # runs inside the synced venv
uv sync --locked                    # reproduce exactly, fail if lock is stale`,
        },
        {
          id: "uv-pyproject",
          type: "code",
          lang: "toml",
          runnable: false,
          caption: "What pyproject.toml looks like (abridged)",
          source: `[project]
name = "api"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = [
    "fastapi>=0.115",
    "uvicorn>=0.30",
]

[dependency-groups]
dev = ["pytest>=8"]`,
        },
        {
          id: "q-uv-lock",
          type: "question",
          ideaId: "pyproject-source",
          kind: "choice",
          prompt: "A teammate clones your repo and runs `uv sync`. What does uv install?",
          options: [
            { id: "lock", text: "The exact versions recorded in uv.lock" },
            { id: "latest", text: "The newest versions allowed by pyproject.toml" },
            { id: "nothing", text: "Nothing; you must run uv add first" },
          ],
          answerId: "lock",
          why: "uv sync installs from the lock file, so everyone gets identical versions. pyproject.toml declares the ranges; the lock pins the resolution.",
          difficulty: 1,
        },
        {
          id: "q-pip-venv",
          type: "question",
          ideaId: "venv-private",
          kind: "choice",
          prompt: "Why do people still create a venv when using uv?",
          options: [
            { id: "iso", text: "uv sync creates and fills the project venv automatically; you just do not manage it by hand" },
            { id: "manual", text: "You must run `python -m venv` yourself before every uv command" },
            { id: "pip-only", text: "pip cannot work without one but uv can" },
          ],
          answerId: "iso",
          why: "uv manages the .venv for you: uv sync and uv run create it if missing and keep it in sync with uv.lock. The isolation is still there, just automated.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "versions",
      title: "Python versions and reproducing environments",
      simpler:
        "Two people can run 'Python 3.12' and get different patch releases. Pin the exact version and lock the packages, and the environment becomes boring.",
      blocks: [
        {
          id: "versions-1",
          type: "text",
          body: `The interpreter version matters as much as the packages. Code using 3.12-only syntax (like \`type\` statements) fails on 3.11. Code depending on a bug fix in 3.12.4 can behave differently on 3.12.0.

Two mechanisms keep everyone on the same one:

- **\`.python-version\`** (or \`requires-python\` in pyproject.toml) says which interpreter the project wants. uv reads it and downloads that exact version if needed.
- **The lock file** (\`uv.lock\`, \`poetry.lock\`, \`requirements.txt\` with hashes) pins every package version.

With both committed, \`uv sync\` on any machine produces the same environment.`,
        },
        {
          id: "versions-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import sys

print(sys.version)          # the exact interpreter, e.g. 3.12.8
print(sys.prefix)           # the environment's folder
print(sys.base_prefix)      # the interpreter it was built from`,
        },
        {
          id: "versions-case",
          type: "realCase",
          title: "It passed in CI, failed on my laptop",
          situation: "A library's tests used a typing feature added in Python 3.12. CI pinned 3.12; a developer's machine defaulted to 3.13, where the feature's behavior had changed.",
          problem: "The same commit was green in CI and red locally, and neither side could see why.",
          cause: "Nothing pinned the Python version for local runs. 'Python 3' on a laptop meant whatever was installed that day.",
          fix: "Add `.python-version` with `3.12` and a `requires-python` range in pyproject.toml. uv and CI both read it; the mismatch becomes impossible.",
        },
        {
          id: "q-pin",
          type: "question",
          ideaId: "reproduce",
          kind: "choice",
          prompt: "What two things should be committed so a teammate gets your exact environment?",
          options: [
            { id: "both", text: "pyproject.toml (or .python-version) and the lock file" },
            { id: "pyproject", text: "Only pyproject.toml", misconceptionId: "requirements-enough" },
            { id: "venv", text: "The .venv folder itself", misconceptionId: "venv-contains-python" },
          ],
          answerId: "both",
          why: "pyproject.toml declares intent and the Python range; the lock file pins what was actually resolved. The .venv is machine-specific and gitignored.",
          difficulty: 1,
        },
        {
          id: "q-which-env",
          type: "question",
          ideaId: "which-python",
          kind: "predict",
          prompt: "You run `pip install flask` without activating any venv. Where does it go?",
          options: [
            { id: "sys", text: "Into the environment that `python` currently resolves to, often the system/user site-packages" },
            { id: "venv", text: "Into a new .venv pip creates automatically" },
            { id: "nowhere", text: "pip refuses to install outside a venv", misconceptionId: "system-python" },
          ],
          answerId: "sys",
          why: "pip installs into the active environment. No venv means whatever interpreter `python` resolves to, shared by everything using it.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "One venv (or uv project) per project, never shared across projects",
      "uv for new projects: uv init, uv add, uv run, uv sync",
      "Commit pyproject.toml and the lock file; gitignore .venv",
      "Pin the Python version (.python-version or requires-python)",
    ],
    avoid: [
      "pip install --user or global installs for project dependencies",
      "Committing the .venv folder or machine-specific paths",
      "Installing without a lock file in production deploys",
    ],
  },

  explain: {
    prompt: "Explain to a teammate why 'it works on my machine' keeps happening and how uv prevents it.",
    modelAnswer:
      "Python resolves imports from the active environment's site-packages, and without isolation every project shares whatever was last pip-installed. 'Works on my machine' happens because the dev's environment has different package versions than the server. uv prevents it by making the environment a committed artifact: pyproject.toml declares dependencies and the Python range, uv.lock pins the exact resolved versions, and .python-version picks the interpreter. Anyone running uv sync gets byte-for-byte the same environment, and CI runs the same command, so the two cannot drift.",
  },

  reviewQuestions: [
    {
      id: "r-venv-folder",
      ideaId: "venv-private",
      kind: "choice",
      prompt: "Which folder should never be committed to git?",
      options: [
        { id: "venv", text: ".venv, because it is machine-specific and huge" },
        { id: "lock", text: "uv.lock, because it changes every install" },
        { id: "pyproject", text: "pyproject.toml, because it is generated" },
      ],
      answerId: "venv",
      why: "The lock file is the reproducibility artifact and must be committed. pyproject.toml is authored by hand. .venv is recreated by uv sync on each machine.",
      difficulty: 1,
    },
    {
      id: "r-activate",
      ideaId: "which-python",
      kind: "choice",
      prompt: "After activating a venv, what does `python --version` show?",
      options: [
        { id: "venv-py", text: "The interpreter version the venv was created from" },
        { id: "latest", text: "Always the newest Python installed", misconceptionId: "venv-contains-python" },
        { id: "system", text: "The system Python, since venvs share the interpreter" },
      ],
      answerId: "venv-py",
      why: "A venv wraps one base interpreter; activation changes which python binary runs, not which version that binary is.",
      difficulty: 2,
    },
    {
      id: "r-requirements",
      ideaId: "reproduce",
      kind: "choice",
      prompt: "requirements.txt says `flask>=2.0`. Six months later a fresh install gets Flask 3.x and breaks. What was missing?",
      options: [
        { id: "lock", text: "A lock file pinning the exact resolved version" },
        { id: "venv", text: "A bigger venv", misconceptionId: "system-python" },
        { id: "nothing", text: "Nothing; >= means any version is fine" },
      ],
      answerId: "lock",
      why: "Ranges allow drift. A lock file (uv.lock or pip-compile output) freezes what was tested.",
      difficulty: 1,
    },
    {
      id: "r-uv-run",
      ideaId: "uv-does-all",
      kind: "choice",
      prompt: "What does `uv run pytest` do before running pytest?",
      options: [
        { id: "sync", text: "Ensures the project venv exists and matches uv.lock" },
        { id: "install-global", text: "Installs pytest into the system Python", misconceptionId: "system-python" },
        { id: "nothing", text: "Nothing; it just runs pytest" },
      ],
      answerId: "sync",
      why: "uv run syncs the environment to the lock file first, then executes the command inside it. That is why teammates never need to activate anything.",
      difficulty: 2,
    },
  ],

  summary: [
    "A venv is a private folder with its own packages; activation decides which python and pip run",
    "Projects must never share site-packages; that is the root of 'works on my machine'",
    "pyproject.toml declares dependencies and the Python range; the lock file pins exact versions",
    "uv handles interpreters, venvs, resolution, install and run in one tool",
    "Commit pyproject.toml + lock + .python-version; gitignore .venv",
  ],

  sources: [
    { label: "Python docs: Creating virtual environments", url: "https://docs.python.org/3/library/venv.html" },
    { label: "uv documentation", url: "https://docs.astral.sh/uv/" },
    { label: "uv: projects", url: "https://docs.astral.sh/uv/concepts/projects/" },
    { label: "packaging.python.org: Application dependencies", url: "https://packaging.python.org/en/latest/tutorials/installing-packages/" },
  ],
};
