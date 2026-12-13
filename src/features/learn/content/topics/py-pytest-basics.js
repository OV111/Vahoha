// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-pytest-basics",
  title: "pytest basics: AAA, isolation and TDD",
  mystery: "A suite of 400 tests passed locally and failed in CI — same code, same commit. The difference: test order. One test mutated a shared list and the next one tripped over the leftovers. What rule did it break?",
  minutes: 30,
  lang: "python",
  requires: ["py-function-args"],

  shortAnswer:
    "pytest discovers test_*.py files and test_* functions, runs plain asserts, and gives rich failure output. Structure tests as Arrange-Act-Assert, keep each test independent (no shared mutable state), and write them test-first: red, green, refactor.",

  ideas: [
    { id: "discovery", text: "pytest collects test_*.py / *_test.py files and test_* functions — no classes or boilerplate required" },
    { id: "plain-assert", text: "assert x == y is enough — pytest rewrites it to show both sides on failure" },
    { id: "aaa", text: "Arrange (setup), Act (one call), Assert (check) — one behavior per test, readable top to bottom" },
    { id: "isolation", text: "Each test must own its state: fresh fixtures, temp files, no reliance on execution order" },
    { id: "tdd-cycle", text: "Red (failing test) → Green (minimal code) → Refactor — the test defines the contract first" },
    { id: "one-assert-focus", text: "Assert one behavior per test; multiple asserts are fine if they verify the same outcome" },
  ],

  misconceptions: [
    {
      id: "tests-share-state",
      belief: "Tests can share setup done once for the whole module",
      correction: "Module-level mutable state leaks between tests — order-dependent failures that only show in CI. Each test builds what it needs (fixtures make this cheap).",
    },
    {
      id: "assert-needs-framework",
      belief: "You need assertEqual-style methods or a TestCase class",
      correction: "pytest uses plain assert — it rewrites assertions at import to show detailed diffs. unittest-style classes work but aren't required.",
    },
    {
      id: "coverage-means-tested",
      belief: "A test that runs the code proves it works",
      correction: "A test with no assert (or a weak one) executes code without verifying anything — it inflates coverage and catches nothing.",
    },
  ],

  sections: [
    {
      id: "pytest-basics",
      title: "How pytest discovers and runs tests",
      simpler:
        "Drop a file named test_something.py with functions named test_something in it, run pytest, and it finds them. Plain assert statements — pytest makes them informative on failure.",
      blocks: [
        {
          id: "basics-1",
          type: "text",
          body: `pytest's conventions:\n\n- Files: \`test_*.py\` or \`*_test.py\`\n- Functions: \`test_*\`\n- Classes: \`Test*\` (no \`__init__\`)\n- Run: \`pytest\` or \`pytest tests/test_foo.py::test_name\`\n\nNo imports from a framework needed for simple tests — \`assert\` is a keyword, and pytest **rewrites assertions** at collection so failures show expanded comparisons:\n\n\`\`\`python\ndef test_add():\n    assert add(2, 3) == 5     # on failure: shows '5 == 4' style detail\n\`\`\`\n\nUseful flags: \`-v\` verbose, \`-x\` stop at first failure, \`-k expr\` filter by name, \`--tb=short\` compact tracebacks, \`-s\` show print output.`,
        },
        {
          id: "basics-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# tests/test_calc.py
from calc import add, divide

def test_add_positive():
    assert add(2, 3) == 5

def test_add_negative():
    assert add(-1, 1) == 0

def test_divide_by_zero():
    import pytest
    with pytest.raises(ZeroDivisionError):
        divide(1, 0)

# run: pytest tests/test_calc.py -v`,
        },
        {
          id: "basics-raises",
          type: "text",
          body: `Testing exceptions: \`pytest.raises\` is a context manager — the test passes only if the block raises the expected type:\n\n\`\`\`python\nwith pytest.raises(ValueError, match="positive"):\n    parse_age("-3")\n\`\`\`\n\n\`match\` is a regex searched in the exception message. For 'must NOT raise', just call the code — an unexpected exception fails the test naturally.\n\nAssertions on collections: \`assert result == [1, 2, 3]\` gives full diffs; \`assert item in result\`, \`assert len(x) == 3\`, \`assert x is None\` all work plainly.`,
        },
        {
          id: "q-discovery",
          type: "question",
          ideaId: "discovery",
          kind: "choice",
          prompt: "Which file will pytest collect by default?",
          options: [
            { id: "testfile", text: "tests/test_login.py with def test_valid()" },
            { id: "plain", text: "login_checks.py with def check_valid()" },
            { id: "class", text: "test_login.py with class LoginTest: def check()" },
          ],
          answerId: "testfile",
          why: "File must match test_*.py and function test_* — class methods also need the Test* class prefix and test_ method names.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "aaa-isolation",
      title: "AAA structure and test isolation",
      simpler:
        "Every test reads top-to-bottom: set up inputs, call the code once, check the outcome. And each test builds its own world — shared mutable fixtures are how suites become order-dependent.",
      blocks: [
        {
          id: "aaa-1",
          type: "text",
          body: `**AAA** — Arrange, Act, Assert:\n\n\`\`\`python\ndef test_discount():\n    # Arrange\n    order = Order(total=100, coupon="SAVE10")\n\n    # Act\n    result = apply_discount(order)\n\n    # Assert\n    assert result.total == 90\n\`\`\`\n\nOne Act per test keeps failures diagnosable — if two things are called, you don't know which broke. Comments marking the phases are optional once the shape is consistent.\n\n**Isolation** means: no test depends on another test's side effects, on module-level mutable state, or on execution order. pytest runs files in directory order but you should never rely on it — CI shuffles and parallelizes (pytest-xdist).`,
        },
        {
          id: "iso-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# BAD: shared mutable state
USERS = []

def test_add_user():
    USERS.append(make_user("a"))
    assert len(USERS) == 1   # passes alone, fails after other tests

# GOOD: each test owns its data
def test_add_user():
    users = []
    users.append(make_user("a"))
    assert len(users) == 1`,
        },
        {
          id: "iso-case",
          type: "realCase",
          title: "The test that only failed on Tuesdays",
          situation: "test_report used a module-level CACHE dict; a morning test populated it and the report test read warm-cache timing.",
          problem: "Failed only when run after the cache test — green solo, red in suite, 'flaky' forever.",
          cause: "Shared mutable state + hidden dependency on execution order.",
          fix: "Each test constructs its own cache (or a fixture returns a fresh one). Isolation makes order irrelevant — and flakes diagnosable.",
        },
        {
          id: "q-isolation",
          type: "question",
          ideaId: "isolation",
          kind: "find-bug",
          prompt: "Two tests share a module-level DB connection. Test B fails only when run after test A commits a transaction. Root cause?",
          options: [
            { id: "shared", text: "Shared mutable state — tests aren't isolated" },
            { id: "order", text: "pytest runs them alphabetically" },
            { id: "db", text: "The database is broken" },
          ],
          answerId: "shared",
          why: "A's commit changed state B depended on. Each test needs its own transaction/connection — isolation, not ordering luck.",
          difficulty: 2,
        },
        {
          id: "q-aaa",
          type: "question",
          ideaId: "aaa",
          kind: "choice",
          prompt: "A test sets up data, calls TWO functions, asserts on both results. What's the issue?",
          options: [
            { id: "two-acts", text: "Two Acts — a failure won't say which call broke" },
            { id: "fine", text: "Nothing — more coverage" },
            { id: "slow", text: "It's just slower" },
          ],
          answerId: "two-acts",
          why: "AAA keeps one behavior per test. Split into two tests or accept ambiguity in failures.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "tdd",
      title: "Red-Green-Refactor: test-first design",
      simpler:
        "Write the test before the code: watch it fail (red), write the smallest thing that passes (green), then clean up (refactor) with the test as your safety net.",
      blocks: [
        {
          id: "tdd-1",
          type: "text",
          body: `The cycle:\n\n1. **Red** — write a test for behavior that doesn't exist; run it, watch it FAIL for the right reason (not a typo)\n2. **Green** — write the minimum code to pass; nothing more\n3. **Refactor** — improve the code while tests stay green\n\nWhy it works: the test defines the contract BEFORE implementation biases you. You can't 'test what you wrote' — you test what was asked. It also forces small steps: each red→green is one behavior.\n\nTest-first ≠ no design — you still sketch interfaces first; the tests just pin them down immediately.`,
        },
        {
          id: "tdd-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# RED: test doesn't exist yet -> ImportError/AssertionError
def test_slugify():
    assert slugify("Hello World!") == "hello-world"

# GREEN: minimum implementation
def slugify(text):
    return text.lower().replace(" ", "-")

# REFACTOR: handle punctuation, keep tests green
def slugify(text):
    import re
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")`,
        },
        {
          id: "tdd-mock",
          type: "realCase",
          title: "The 3,000-line module with no tests",
          situation: "A payments module grew for two years; every change required manual QA across 4 environments.",
          problem: "Regressions shipped constantly; 'just add tests' was always deferred.",
          cause: "Tests written after the fact test implementation details, not behavior — and feel like overhead with no contract to check against.",
          fix: "New features went TDD: failing test first, minimal code, refactor. Old module got characterization tests (pin current behavior) before any change.",
        },
        {
          id: "q-tdd-order",
          type: "question",
          ideaId: "tdd-cycle",
          kind: "choice",
          prompt: "In Red-Green-Refactor, the refactor step happens:",
          options: [
            { id: "green", text: "After the test passes, while it stays green" },
            { id: "red", text: "Before writing the test" },
            { id: "never", text: "Only at the end of the project" },
          ],
          answerId: "green",
          why: "Refactoring is safe precisely because the green test catches regressions — that's the net's whole purpose.",
          difficulty: 1,
        },
        {
          id: "q-red-reason",
          type: "question",
          ideaId: "tdd-cycle",
          kind: "choice",
          prompt: "Your new test fails with SyntaxError in the test file itself. Is this a valid Red?",
          options: [
            { id: "no", text: "No — Red must fail because the behavior is missing, not because the test is broken" },
            { id: "yes", text: "Yes — any failure counts" },
            { id: "skip", text: "Skip it" },
          ],
          answerId: "no",
          why: "A test that can't run proves nothing. Fix the test until it fails on the missing behavior (assertion or ImportError of the feature).",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "pytest for new Python projects — plain asserts, fixtures, parametrize",
      "AAA shape for readability; one Act per test",
      "Fresh state per test — fixtures and tmp_path, never shared mutables",
      "TDD for new behavior where the contract is clear",
      "pytest.raises for exception paths",
    ],
    avoid: [
      "Tests depending on order, timing, or external services without mocks",
      "Asserting implementation details (private attrs) over outcomes",
      "Tests with no assert — they verify nothing",
      "Sharing module-level mutable fixtures across tests",
    ],
  },

  explain: {
    prompt: "Explain pytest's discovery rules, why plain assert works, what AAA and isolation mean, and the TDD cycle.",
    modelAnswer:
      "pytest collects test_*.py/*_test.py files and test_* functions (or Test* classes) with no framework imports; plain assert works because pytest rewrites assertions to show detailed failure diffs, and pytest.raises checks exception paths. AAA (Arrange-Act-Assert) structures each test as setup → one call → verification so failures are diagnosable. Isolation means every test owns its state — shared mutable module state causes order-dependent flakes, especially under pytest-xdist. TDD runs red (failing test for missing behavior) → green (minimal implementation) → refactor (cleanup with tests as the safety net); the test defines the contract before implementation biases it.",
  },

  reviewQuestions: [
    {
      id: "r-discovery",
      ideaId: "discovery",
      kind: "choice",
      prompt: "pytest collects by default:",
      options: [
        { id: "patterns", text: "test_*.py files and test_* functions" },
        { id: "all", text: "Every .py file" },
        { id: "classes", text: "Only TestCase subclasses" },
      ],
      answerId: "patterns",
      why: "Naming conventions drive collection — test_ prefix on files and functions.",
      difficulty: 1,
    },
    {
      id: "r-assert-rewrite",
      ideaId: "plain-assert",
      kind: "choice",
      prompt: "Why does `assert add(2,2) == 5` show useful output without assertEqual?",
      options: [
        { id: "rewrite", text: "pytest rewrites asserts at import to introspect both sides" },
        { id: "builtin", text: "assert is a pytest function" },
        { id: "magic", text: "Python prints locals automatically" },
      ],
      answerId: "rewrite",
      why: "Assertion rewriting inspects the comparison and renders expanded values on failure.",
      difficulty: 2,
    },
    {
      id: "r-isolation",
      ideaId: "isolation",
      kind: "choice",
      prompt: "A test passes alone but fails in the full suite. Most likely cause:",
      options: [
        { id: "shared", text: "Shared state left by an earlier test" },
        { id: "random", text: "pytest is random" },
        { id: "slow", text: "The suite is too slow" },
      ],
      answerId: "shared",
      why: "Order dependence = isolation violation. Find what earlier test mutated.",
      difficulty: 1,
    },
    {
      id: "r-tdd",
      ideaId: "tdd-cycle",
      kind: "choice",
      prompt: "TDD's red step requires the test to fail because:",
      options: [
        { id: "missing", text: "The behavior doesn't exist yet" },
        { id: "any", text: "Anything — failure is failure" },
        { id: "syntax", text: "The syntax is wrong" },
      ],
      answerId: "missing",
      why: "Red proves the test detects the missing behavior; a broken test proves nothing.",
      difficulty: 1,
    },
  ],

  summary: [
    "pytest collects test_*.py + test_* functions; plain assert with rewriting",
    "AAA: Arrange, one Act, Assert — one behavior per test",
    "Isolate every test: no shared mutable state, no order dependence",
    "pytest.raises for exceptions; -k/-x/--tb for control",
    "TDD: red → green → refactor; the test is the contract",
  ],

  sources: [
    { label: "pytest docs: Getting started", url: "https://docs.pytest.org/en/stable/getting-started.html" },
    { label: "pytest docs: How to use fixtures", url: "https://docs.pytest.org/en/stable/how-to/fixtures.html" },
    { label: "Real Python: pytest — Effective Python Testing", url: "https://realpython.com/pytest-python-testing/" },
    { label: "Martin Fowler: Test-Driven Development", url: "https://martinfowler.com/bliki/TestDrivenDevelopment.html" },
  ],
};
