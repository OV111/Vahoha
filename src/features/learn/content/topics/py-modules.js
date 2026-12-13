// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-modules",
  title: "Modules, packages and the standard library",
  mystery: "Two files were both named utils.py — one in the project, one in site-packages. `import utils` silently loaded the wrong one, and a helper 'disappeared'. Where does Python actually look?",
  minutes: 30,
  lang: "python",
  requires: ["py-environments"],

  shortAnswer:
    "A module is any .py file; a package is a directory of modules with an __init__.py. `import` searches sys.path in order — the script's directory first, then the environment's site-packages. The standard library ships with Python and covers most everyday needs before you reach for a third-party package.",

  ideas: [
    { id: "module-is-file", text: "Any .py file is a module; importing it runs its top-level code once and caches the result in sys.modules" },
    { id: "sys-path-order", text: "Imports search sys.path in order: script dir, PYTHONPATH, then site-packages; the first match wins" },
    { id: "import-forms", text: "import x, from x import y, import x as y and from x import * differ in what names they bind" },
    { id: "package-init", text: "A package is a directory with __init__.py; it can re-export names so `from pkg import thing` works" },
    { id: "main-guard", text: "if __name__ == '__main__' keeps module-level demo/test code from running on import" },
    { id: "stdlib-first", text: "The standard library (os, sys, json, re, pathlib, collections, itertools) covers most needs with zero dependencies" },
  ],

  misconceptions: [
    {
      id: "import-copies",
      belief: "importing a module copies its code into the importer",
      correction: "The module executes once, its namespace lives in sys.modules, and every importer gets a reference to the same module object. Two importers share its state.",
    },
    {
      id: "star-import-ok",
      belief: "from x import * is a convenient way to get everything",
      correction: "It dumps every public name into your namespace, hides where names came from, and can silently shadow your own. Import the names you need.",
    },
    {
      id: "main-always-runs",
      belief: "Top-level code in a module runs whenever the module is imported — that's just how Python works",
      correction: "Top-level code runs on import, which is why the `if __name__ == '__main__':` guard exists: it runs only when the file is executed directly.",
    },
  ],

  sections: [
    {
      id: "what-module",
      title: "What a module really is",
      simpler:
        "A .py file is a module. When you import it, Python runs the whole file top to bottom once, then hands you its namespace — its variables, functions and classes — like a toolbox you borrow.",
      blocks: [
        {
          id: "module-1",
          type: "text",
          body: `A **module** is any file ending in \`.py\`. Its top-level code runs once, on first import, and the result — a module object holding every top-level name — is cached in \`sys.modules\`. Later imports of the same name return the cached object instantly; the file does not run again.

That has two consequences people trip on:

- Module-level code has side effects. \`print("loaded")\` at the top of a module prints once per process, on first import — including when a test suite imports it.
- Module state is shared. If two files both \`import config\`, they get the SAME object; mutating \`config.DEBUG = True\` is visible everywhere.`,
        },
        {
          id: "module-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# helpers.py
VALUE = 10

def double(x):
    return x * 2

print("helpers imported")   # runs ONCE, on first import

# main.py
import helpers
import helpers as h       # same cached module object

print(helpers is h)       # prints: True
print(helpers.double(4))  # prints: 8
# 'helpers imported' printed only once, before all this`,
        },
        {
          id: "module-main-guard",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# script.py
import helpers   # prints "helpers imported" — side effect!

def main():
    print("running script")

if __name__ == "__main__":
    main()        # runs only when you do: python script.py

# When helpers.py is imported, its own __name__ is "helpers",
# not "__main__", so guarded demo code stays quiet.`,
        },
        {
          id: "q-once",
          type: "question",
          ideaId: "module-is-file",
          kind: "predict",
          prompt: "Two modules both do `import helpers`. How many times does helpers.py's top-level code run?",
          options: [
            { id: "once", text: "Once — sys.modules caches the module object" },
            { id: "twice", text: "Twice, once per importer" },
            { id: "never", text: "Never; imports only read function bodies" },
          ],
          answerId: "once",
          why: "The first import executes the file and caches the module in sys.modules; every later import returns the same object.",
          difficulty: 1,
        },
        {
          id: "q-main-guard",
          type: "question",
          ideaId: "main-guard",
          kind: "choice",
          prompt: "Why does `python script.py` print 'running script' but `import script` does not?",
          options: [
            { id: "guard", text: "main() sits under `if __name__ == '__main__'`, which is false on import" },
            { id: "detect", text: "Python detects import statements and skips the file" },
            { id: "order", text: "main() is defined after the import, so it never runs" },
          ],
          answerId: "guard",
          why: "__name__ is '__main__' only for the file you ran directly. On import it is the module's name, so the guarded block is skipped.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "imports",
      title: "Import forms and where Python looks",
      simpler:
        "import x gives you the whole toolbox; from x import y hands you one tool; as renames it. And Python searches a fixed list of folders — sys.path — top to bottom.",
      blocks: [
        {
          id: "imports-1",
          type: "text",
          body: `The four import forms bind different things:

- \`import json\` binds the name \`json\`; use \`json.loads(...)\`
- \`import json as js\` binds \`js\` instead
- \`from json import loads\` binds \`loads\` directly
- \`from json import *\` binds every public name — avoid it

To find a module, Python walks **sys.path** in order and takes the FIRST match:

1. The directory of the script you ran (or '' for the REPL)
2. PYTHONPATH entries
3. The standard library directory
4. site-packages of the active environment

That order is why a local \`utils.py\` silently beats an installed \`utils\` package — and why a stray \`.py\` file in your project root can shadow a real dependency.`,
        },
        {
          id: "imports-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import json
import os.path as p
from collections import Counter, defaultdict
from pathlib import Path

print(json.dumps({"a": 1}))        # prints: {"a": 1}
print(Counter("aab").most_common(1))  # prints: [('a', 2)]
print(p.join("a", "b"))           # prints: a/b`,
        },
        {
          id: "imports-path",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import sys

for entry in sys.path[:4]:
    print(entry)
# prints something like:
# ''            (or the script's directory)
# /usr/lib/python312.zip
# /usr/lib/python3.12
# .../site-packages`,
        },
        {
          id: "imports-case",
          type: "realCase",
          title: "The utils.py that shadowed a package",
          situation: "A project had its own utils.py for helpers. Someone ran `uv add requests-utils`, and later `import utils` started returning the INSTALLED package instead of the local file — or vice versa depending on cwd.",
          problem: "The same command gave different results on different machines and in CI.",
          cause: "sys.path order puts the script directory first, so the outcome depends on where you run Python from. Two modules with the same top-level name are a collision waiting to happen.",
          fix: "Rename the local module to something specific (project_utils.py) or make it a proper package under src/. Never name a local module the same as a PyPI package you might install.",
        },
        {
          id: "q-from-import",
          type: "question",
          ideaId: "import-forms",
          kind: "predict",
          prompt: "After `from json import loads`, what is `loads`?",
          options: [
            { id: "func", text: "The loads function object from the json module" },
            { id: "module", text: "The whole json module" },
            { id: "copy", text: "A copy of the json source code" },
          ],
          answerId: "func",
          why: "from-imports bind the named attribute of the module — here the function. `import json` would bind the module itself.",
          difficulty: 1,
        },
        {
          id: "q-path-order",
          type: "question",
          ideaId: "sys-path-order",
          kind: "choice",
          prompt: "You have ./json.py in your project root and run `python main.py` from that directory. What does `import json` get?",
          options: [
            { id: "local", text: "Your json.py — the script's directory is searched first" },
            { id: "stdlib", text: "The standard library json module" },
            { id: "err", text: "ImportError: ambiguous module" },
          ],
          answerId: "local",
          why: "sys.path[0] is the script's directory, searched before the standard library. A file named json.py shadows the stdlib module for that run.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "packages",
      title: "Packages and __init__.py",
      simpler:
        "A package is a folder of modules. The __init__.py file is the folder's front door: it runs on `import pkg`, and it can hand out the package's contents so users write `from pkg import thing`.",
      blocks: [
        {
          id: "packages-1",
          type: "text",
          body: `A **package** is a directory containing an \`__init__.py\` (regular packages) — Python 3.3+ also supports namespace packages without it, but \`__init__.py\` is still the convention for a real, installable package.

Inside the package you get dotted names: \`pkg/core.py\` imports as \`pkg.core\`, and \`pkg/sub/deep.py\` as \`pkg.sub.deep\`. The \`__init__.py\` runs first and can:

- re-export names: \`from .core import Engine\` lets users write \`from pkg import Engine\`
- define \`__all__\` to control \`from pkg import *\`
- hold shared package-level constants

Relative imports (\`from . import sibling\`, \`from ..pkg import x\`) work inside packages; absolute imports (\`from pkg.core import x\`) are preferred for clarity.`,
        },
        {
          id: "packages-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# mypkg/__init__.py
from .core import Engine, VERSION

# mypkg/core.py
VERSION = "1.0"
class Engine:
    pass

# user code
from mypkg import Engine, VERSION   # works via __init__ re-export
import mypkg.core                    # also works: the submodule directly`,
        },
        {
          id: "packages-src-layout",
          type: "text",
          body: `The modern layout keeps code under \`src/\`:

\`\`\`
myproject/
  pyproject.toml
  src/
    mypkg/
      __init__.py
      core.py
      cli.py
  tests/
\`\`\`

\`src/\` layout prevents the classic bug where tests import the unpackaged source tree instead of the installed wheel. \`uv init\` scaffolds this for you; \`uv add\` and \`uv sync\` keep \`.venv\` and \`uv.lock\` in step (covered in the environments topic).`,
        },
        {
          id: "q-init",
          type: "question",
          ideaId: "package-init",
          kind: "choice",
          prompt: "What makes `from mypkg import Engine` work when Engine lives in mypkg/core.py?",
          options: [
            { id: "reexport", text: "mypkg/__init__.py does `from .core import Engine`" },
            { id: "magic", text: "Python automatically re-exports every submodule" },
            { id: "initfile", text: "A file named __init__.py inside core.py" },
          ],
          answerId: "reexport",
          why: "__init__.py is a normal module that runs on package import; re-exporting there is the standard way to shape a package's public API.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "stdlib",
      title: "The standard library tour",
      simpler:
        "Before installing anything, check if Python already ships it: files and paths, JSON, dates, regular expressions, collections, random, HTTP — it's all in the box.",
      blocks: [
        {
          id: "stdlib-1",
          type: "text",
          body: `The standard library is part of every Python install — no \`uv add\` needed. The ones you will actually reach for:

- \`pathlib\` — filesystem paths as objects (\`Path('data') / 'x.csv'\`)
- \`json\` — parse and emit JSON (\`json.loads\`, \`json.dumps\`)
- \`csv\` — read and write CSV files
- \`re\` — regular expressions
- \`datetime\`, \`zoneinfo\` — dates, times and timezones
- \`collections\` — \`Counter\`, \`defaultdict\`, \`deque\`, \`namedtuple\`
- \`itertools\`, \`functools\` — iterator tools and function helpers
- \`os\`, \`sys\`, \`subprocess\` — environment, interpreter and processes
- \`argparse\` — command-line argument parsing
- \`unittest\`, \`doctest\` — testing in the box; \`pytest\` is the usual upgrade
- \`venv\`, \`ensurepip\` — environment management (uv wraps these)

Rule of thumb: if a task is 'parse this format', 'walk this directory' or 'call this API', the stdlib probably already does it.`,
        },
        {
          id: "stdlib-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import json
from pathlib import Path
from collections import Counter
from datetime import datetime, timezone

# JSON in and out
data = json.loads('{"n": 3}')
print(json.dumps(data, sort_keys=True))   # prints: {"n": 3}

# paths without string surgery
p = Path("data") / "reports" / "q4.csv"
print(p.suffix, p.name)                   # prints: .csv q4.csv

# counting without a loop
print(Counter("mississippi").most_common(2))  # prints: [('s', 4), ('i', 4)]

print(datetime.now(timezone.utc).year)    # prints: 2026`,
        },
        {
          id: "stdlib-case",
          type: "realCase",
          title: "The dependency added for one function",
          situation: "A script needed to read CSV files and parse ISO dates. Someone added two packages: python-csv-utils and dateparser.",
          problem: "The project now carried ~40 transitive dependencies for two stdlib features, and every supply-chain audit flagged them.",
          cause: "Nobody checked the standard library first. csv.DictReader and datetime.fromisoformat already do both jobs.",
          fix: "Use the stdlib: `csv.DictReader(f)` for rows-as-dicts, `datetime.fromisoformat(s)` for ISO-8601 strings. Add dependencies only for what Python genuinely lacks.",
        },
        {
          id: "q-stdlib",
          type: "question",
          ideaId: "stdlib-first",
          kind: "choice",
          prompt: "You need to turn the string '2026-03-14T10:30:00' into a datetime. Best first choice?",
          options: [
            { id: "stdlib", text: "datetime.fromisoformat(s)" },
            { id: "dep", text: "Install python-dateutil" },
            { id: "strptime", text: "datetime.strptime with a guessed format" },
          ],
          answerId: "stdlib",
          why: "fromisoformat parses ISO-8601 (what fromisoformat produced and what most APIs emit) with zero dependencies. dateutil is the fallback for messier formats.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "`import pkg.sub` or `from pkg import name` for names you use a lot",
      "from x import specific names; star imports hide provenance",
      "__name__ == '__main__' guards on anything runnable as a script",
      "src/ layout + pyproject.toml for anything you will install or test",
      "Standard library first; add a dependency only when it earns its place",
    ],
    avoid: [
      "from x import * in application code",
      "Top-level side effects (prints, network calls, file writes) in modules",
      "Local modules named the same as PyPI packages (utils.py vs utils)",
      "Editing sys.path by hand; fix the project layout instead",
    ],
  },

  explain: {
    prompt: "Explain what happens when Python runs `import mypkg` and why two importers share module state.",
    modelAnswer:
      "Python walks sys.path in order — script directory, PYTHONPATH, stdlib, site-packages — finds mypkg (a directory with __init__.py), executes __init__.py once, then caches the package object in sys.modules. Every later `import mypkg` returns that same cached object, so all importers share one module namespace: mutating a module-level dict or variable is visible to every importer. That is why `from x import *` is discouraged (it floods your namespace and hides origins), why the `if __name__ == '__main__'` guard keeps demo code from running on import, and why top-level prints fire once per process on first import.",
  },

  reviewQuestions: [
    {
      id: "r-sys-modules",
      ideaId: "module-is-file",
      kind: "choice",
      prompt: "Where does Python cache an imported module so later imports are instant?",
      options: [
        { id: "sysmodules", text: "sys.modules" },
        { id: "syspath", text: "sys.path" },
        { id: "builtins", text: "builtins" },
      ],
      answerId: "sysmodules",
      why: "sys.modules maps module names to module objects; sys.path is the search path for finding them.",
      difficulty: 1,
    },
    {
      id: "r-shadow",
      ideaId: "sys-path-order",
      kind: "predict",
      prompt: "Your project has ./json.py and you run `python main.py`. What does `import json; json.__file__` most likely show?",
      options: [
        { id: "local", text: "The path to your ./json.py" },
        { id: "stdlib", text: "The standard library json/__init__.py" },
        { id: "none", text: "None — ambiguous import" },
      ],
      answerId: "local",
      why: "sys.path[0] is the script's directory, searched before the standard library — local files shadow stdlib names.",
      difficulty: 2,
    },
    {
      id: "r-init",
      ideaId: "package-init",
      kind: "choice",
      prompt: "What is the cleanest way to let users write `from mypkg import Engine` when Engine is defined in mypkg/core.py?",
      options: [
        { id: "reexport", text: "Add `from .core import Engine` to mypkg/__init__.py" },
        { id: "move", text: "Rename core.py to __init__.py" },
        { id: "star", text: "Tell users to use `from mypkg.core import *`" },
      ],
      answerId: "reexport",
      why: "Re-exporting in __init__.py shapes the package's public API; moving the file or star-importing are worse options.",
      difficulty: 1,
    },
    {
      id: "r-stdlib",
      ideaId: "stdlib-first",
      kind: "choice",
      prompt: "Which of these is NOT in the standard library?",
      options: [
        { id: "requests", text: "requests (HTTP client)" },
        { id: "pathlib", text: "pathlib (paths)" },
        { id: "json", text: "json (JSON)" },
      ],
      answerId: "requests",
      why: "requests is third-party (installed via uv/pip). pathlib and json ship with Python.",
      difficulty: 1,
    },
  ],

  summary: [
    "A module is a .py file; first import executes it once and caches it in sys.modules",
    "Import searches sys.path in order — script dir first, site-packages last; first match wins",
    "import x binds the module; from x import y binds the name; avoid import *",
    "Packages are directories with __init__.py; re-export names there to shape the API",
    "Guard runnable code with `if __name__ == '__main__'`; check the stdlib before adding deps",
  ],

  sources: [
    { label: "Python docs: Modules", url: "https://docs.python.org/3/tutorial/modules.html" },
    { label: "Python docs: sys.path and the import system", url: "https://docs.python.org/3/library/sys.path.html" },
    { label: "Python docs: Standard library", url: "https://docs.python.org/3/library/index.html" },
    { label: "Real Python: Python Modules: A Primer and Tutorial", url: "https://realpython.com/python-modules/" },
  ],
};
