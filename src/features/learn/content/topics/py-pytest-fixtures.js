// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-pytest-fixtures",
  title: "pytest fixtures and parametrize",
  mystery: "Forty tests each opened a database connection, inserted a user, and closed it — 120 lines of identical setup copied into every test. One decorator and one conftest.py file deleted all of it. What did the fixture actually provide?",
  minutes: 35,
  lang: "python",
  requires: ["py-pytest-basics"],

  shortAnswer:
    "A fixture is a function pytest calls to produce a value (or resource) a test asks for by parameter name. Scope controls how often it's built (function/class/module/session), yield fixtures run teardown after the test, conftest.py shares fixtures across files, and @pytest.mark.parametrize runs one test body over many inputs.",

  ideas: [
    { id: "fixture-by-name", text: "A test parameter matching a fixture name gets the fixture's return value injected — no call needed" },
    { id: "fixture-scope", text: "scope=function/module/session controls setup cost: function = per test, session = once per run" },
    { id: "yield-teardown", text: "yield in a fixture splits setup (before) from teardown (after the test, even on failure)" },
    { id: "conftest", text: "conftest.py fixtures are auto-available to every test below its directory — the shared-fixture home" },
    { id: "parametrize", text: "@pytest.mark.parametrize('name', [...]) runs the test once per value — ids name the cases" },
    { id: "fixture-deps", text: "Fixtures can request other fixtures as parameters — pytest resolves the dependency graph" },
  ],

  misconceptions: [
    {
      id: "fixture-is-called",
      belief: "You must call the fixture inside the test",
      correction: "Fixtures are injected by parameter name — pytest calls them. Calling fixture() directly inside a test bypasses setup/teardown and often errors on the FixtureFunctionDefinition.",
    },
    {
      id: "scope-is-speed-only",
      belief: "scope only affects performance",
      correction: "Scope also changes ISOLATION: a session-scoped fixture shares one object across all tests — mutations leak between them. Widen scope only for read-only or carefully reset resources.",
    },
    {
      id: "parametrize-is-loop",
      belief: "parametrize is just a for-loop inside one test",
      correction: "Each parameter set is a SEPARATE test with its own pass/fail and id — one bad value doesn't hide behind the others, and -k can select cases.",
    },
  ],

  sections: [
    {
      id: "fixture-basics",
      title: "Fixtures: setup by parameter name",
      simpler:
        "Write a function that returns what a test needs, mark it @pytest.fixture, and name a test parameter after it — pytest calls the fixture and hands the result to the test.",
      blocks: [
        {
          id: "fix-1",
          type: "text",
          body: `A fixture is a normal function decorated with \`@pytest.fixture\`. Any test that lists its name as a parameter receives its return value — pytest handles the call:\n\n\`\`\`python\nimport pytest\n\n@pytest.fixture\ndef user():\n    return make_user(name="ada")\n\ndef test_greeting(user):       # 'user' is the fixture's return\n    assert greet(user) == "hi ada"\n\`\`\`\n\nThe test never calls \`user()\` — pytest sees the parameter, finds the fixture, calls it, injects the result. Fixture functions can take OTHER fixtures as parameters and pytest resolves the chain.\n\nFixtures can live in the test file, in \`conftest.py\` (shared with sibling test files), or in plugins.`,
        },
        {
          id: "fix-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# tests/test_orders.py
import pytest
from store import OrderStore

@pytest.fixture
def store(tmp_path):              # depends on built-in tmp_path fixture
    return OrderStore(db_path=tmp_path / "orders.db")

def test_add_order(store):
    store.add({"id": 1, "total": 10})
    assert store.count() == 1

def test_empty_store(store):       # fresh store per test (function scope)
    assert store.count() == 0`,
        },
        {
          id: "fix-yield",
          type: "text",
          body: `For resources needing cleanup, \`yield\` splits the fixture into setup and teardown — teardown runs after EVERY test using it, even on failure:\n\n\`\`\`python\n@pytest.fixture\ndef db_conn():\n    conn = connect()\n    yield conn          # test receives this\n    conn.close()        # teardown — always runs\n\`\`\`\n\nThis is the context-manager pattern applied to tests (same guarantee as \`with\`). Under the hood pytest treats yield fixtures like context managers.\n\nBuilt-in fixtures you'll meet constantly: \`tmp_path\` (per-test temp dir), \`monkeypatch\` (safe attribute/env patching), \`capsys\`/\`capfd\` (capture stdout/stderr), \`mocker\` (pytest-mock).`,
        },
        {
          id: "q-inject",
          type: "question",
          ideaId: "fixture-by-name",
          kind: "choice",
          prompt: "How does a test receive a fixture's value?",
          options: [
            { id: "param", text: "By naming it as a test function parameter" },
            { id: "call", text: "By calling the fixture function directly" },
            { id: "import", text: "By importing it" },
          ],
          answerId: "param",
          why: "Parameter name matching is the injection mechanism — pytest calls the fixture and passes the result.",
          difficulty: 1,
        },
        {
          id: "q-yield",
          type: "question",
          ideaId: "yield-teardown",
          kind: "predict",
          prompt: "A yield fixture opens a file. The test raises AssertionError. What happens to the file?",
          options: [
            { id: "closed", text: "Teardown still runs — code after yield executes on failure too" },
            { id: "leak", text: "The file stays open — teardown skipped" },
            { id: "gc", text: "Garbage collection eventually closes it" },
          ],
          answerId: "closed",
          why: "Yield fixtures guarantee teardown like context managers — pytest resumes the fixture with the exception, running post-yield code.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "scope-conftest",
      title: "Scope and conftest.py",
      simpler:
        "Function scope rebuilds per test (isolated, slower); session scope builds once (fast, shared). conftest.py holds fixtures every test in its directory tree can use — put shared setup there.",
      blocks: [
        {
          id: "sco-1",
          type: "text",
          body: `\`@pytest.fixture(scope=...)\`:\n\n- \`function\` (default) — fresh instance per test; maximum isolation\n- \`class\` — one per test class\n- \`module\` — one per test file\n- \`package\` — one per package\n- \`session\` — one per whole pytest run; for expensive read-only resources (a test DB container, a compiled model)\n\nWider scope = fewer setups but SHARED state — a session fixture that tests mutate leaks across the suite. Rule: expensive + read-only → wide scope; mutable → function scope (or explicit reset).\n\n\`conftest.py\` files are special: pytest loads them automatically and their fixtures are available to all tests in that directory and below — no import needed. Nested conftest.py files layer: a deeper one can override a parent's fixture of the same name.`,
        },
        {
          id: "sco-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# tests/conftest.py — shared by every test under tests/
import pytest

@pytest.fixture(scope="session")
def api_client():
    with TestClient(app) as c:    # one client for the whole run
        yield c

@pytest.fixture
def auth_headers(api_client):       # function-scoped, depends on session one
    token = api_client.post("/login", ...).json()["token"]
    return {"Authorization": f"Bearer {token}"}`,
        },
        {
          id: "sco-compare",
          type: "compare",
          wrong: `@pytest.fixture(scope="session")
def cart():
    return []          # ALL tests share this one list
# test_a appends, test_b sees leftovers -> order-dependent`,
          right: `@pytest.fixture
def cart():
    return []          # fresh list per test
def test_x(cart): ...
def test_y(cart): ...`,
          why: "Session scope shares the object across every test — only safe for immutable/read-only resources or with explicit reset logic.",
        },
        {
          id: "q-scope",
          type: "question",
          ideaId: "fixture-scope",
          kind: "choice",
          prompt: "You need a test database migrated once per run, but each test gets a transaction rolled back. Best scopes?",
          options: [
            { id: "split", text: "session for the DB setup, function for the transaction" },
            { id: "session", text: "session for everything" },
            { id: "function", text: "function for everything" },
          ],
          answerId: "split",
          why: "Expensive one-time setup → session; per-test isolation → function. Compose via fixture dependencies.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "parametrize",
      title: "@pytest.mark.parametrize: one test, many cases",
      simpler:
        "Instead of copy-pasting test_valid_1, test_valid_2..., parametrize feeds a list of inputs to one test body — each becomes its own named test case with its own pass/fail.",
      blocks: [
        {
          id: "par-1",
          type: "text",
          body: `\`@pytest.mark.parametrize\` runs the test once per parameter set — pytest generates a separate test item per row:\n\n\`\`\`python\n@pytest.mark.parametrize("text,expected", [\n    ("hello", "hello"),\n    ("  hi  ", "hi"),\n    ("", ""),\n])\ndef test_trim(text, expected):\n    assert trim(text) == expected\n\`\`\`\n\nEach row runs as its own test (\`test_trim[hello-hello]\` etc.) — one failure doesn't mask the others, and you can select cases with \`-k\`.\n\nMultiple params: \`parametrize("a,b", [(1,2),(3,4)])\` — the names map positionally. For dict-heavy cases use \`pytest.param(..., id="name")\` to give readable test ids.\n\nIndirect parametrization: \`parametrize("fixture_name", [...], indirect=True)\` feeds values INTO a fixture instead of the test — useful for fixture-level variants.`,
        },
        {
          id: "par-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import pytest

@pytest.mark.parametrize("email", [
    "a@b.com",
    "x.y+tag@sub.domain.org",
    pytest.param("bad-email", marks=pytest.mark.xfail),  # known failure
])
def test_email_valid(email):
    assert is_valid_email(email)`,
        },
        {
          id: "par-ids",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# readable test ids via pytest.param
@pytest.mark.parametrize("inp,exp", [
    pytest.param("3+4", 7, id="plus"),
    pytest.param("2*5", 10, id="times"),
    pytest.param("10/2", 5.0, id="divide"),
])
def test_eval(inp, exp):
    assert safe_eval(inp) == exp
# tests appear as test_eval[plus], test_eval[times], ...`,
        },
        {
          id: "q-parametrize",
          type: "question",
          ideaId: "parametrize",
          kind: "choice",
          prompt: "@pytest.mark.parametrize over 5 rows produces:",
          options: [
            { id: "five", text: "5 separate test items, each pass/fail independently" },
            { id: "one", text: "One test that loops internally" },
            { id: "skip", text: "5 skipped tests" },
          ],
          answerId: "five",
          why: "Parametrize generates distinct test cases — failures are isolated and individually selectable.",
          difficulty: 1,
        },
        {
          id: "q-indirect",
          type: "question",
          ideaId: "fixture-deps",
          kind: "choice",
          prompt: "You want to test the same function against sqlite AND postgres. Cleanest pytest way?",
          options: [
            { id: "indirect", text: "parametrize a fixture name with indirect=True" },
            { id: "copy", text: "Copy the test file per DB" },
            { id: "if", text: "if statements inside the test" },
          ],
          answerId: "indirect",
          why: "indirect=True routes param values into the fixture — the fixture builds the DB-specific resource per case.",
          difficulty: 3,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "@pytest.fixture for any repeated setup — DB rows, clients, temp dirs",
      "yield fixtures for guaranteed teardown (connections, files, servers)",
      "conftest.py for fixtures shared across a test directory",
      "session scope only for expensive read-only resources",
      "parametrize for input/output tables — it's data-driven testing",
    ],
    avoid: [
      "Calling fixture functions directly in tests — bypasses pytest's lifecycle",
      "session-scoped mutable state — leaks between tests",
      "parametrize for unrelated scenarios — one behavior per test still applies",
      "Deep fixture chains (A needs B needs C needs D) — flatten or compose explicitly",
    ],
  },

  explain: {
    prompt: "Explain how pytest injects fixtures, what yield does in a fixture, the scope trade-off, and how parametrize differs from a loop.",
    modelAnswer:
      "A fixture is a @pytest.fixture-decorated function whose return value pytest injects into any test (or fixture) that names it as a parameter — pytest resolves dependencies between fixtures automatically. A yield inside the fixture splits it into setup (before yield) and guaranteed teardown (after, running even when the test fails), like a context manager. Scope controls lifecycle: function (default, fresh per test, max isolation) through session (once per run, shared — only for expensive read-only resources). conftest.py makes fixtures available to all tests below it without imports. @pytest.mark.parametrize generates one test item per row — separate pass/fail results, selectable via -k, unlike a loop inside a single test.",
  },

  reviewQuestions: [
    {
      id: "r-yield-teardown",
      ideaId: "yield-teardown",
      kind: "choice",
      prompt: "Code after `yield` in a fixture runs:",
      options: [
        { id: "always", text: "After every test that used the fixture, pass or fail" },
        { id: "pass", text: "Only when the test passes" },
        { id: "never", text: "Never — it's dead code" },
      ],
      answerId: "always",
      why: "Yield fixtures are context managers — teardown is guaranteed on every exit path.",
      difficulty: 1,
    },
    {
      id: "r-scope-trade",
      ideaId: "fixture-scope",
      kind: "choice",
      prompt: "session scope is appropriate for:",
      options: [
        { id: "readonly", text: "An expensive resource tests only read (e.g. a reference dataset)" },
        { id: "mutable", text: "A dict tests append to" },
        { id: "per-test", text: "Anything each test needs fresh" },
      ],
      answerId: "readonly",
      why: "Wide scope shares one instance across all tests — safe only when nothing mutates it.",
      difficulty: 2,
    },
    {
      id: "r-conftest",
      ideaId: "conftest",
      kind: "choice",
      prompt: "conftest.py is useful because it:",
      options: [
        { id: "auto", text: "Auto-loads fixtures for all tests in its directory tree" },
        { id: "import", text: "Must be imported by each test" },
        { id: "config", text: "Only holds pytest config" },
      ],
      answerId: "auto",
      why: "pytest discovers conftest.py automatically — fixtures defined there need no import.",
      difficulty: 1,
    },
    {
      id: "r-parametrize",
      ideaId: "parametrize",
      kind: "predict",
      prompt: "@pytest.mark.parametrize('x', [1,2,3]) on test_f — how many test items?",
      options: [
        { id: "three", text: "3" },
        { id: "one", text: "1" },
        { id: "six", text: "6" },
      ],
      answerId: "three",
      why: "One item per parameter value — the Cartesian product when multiple params are stacked.",
      difficulty: 1,
    },
  ],

  summary: [
    "Fixtures inject by parameter name — never call them directly",
    "yield = setup/teardown guaranteed per test, like a context manager",
    "Scope trades isolation for speed: function → session",
    "conftest.py shares fixtures down a directory tree",
    "parametrize = data-driven tests, one item per case",
  ],

  sources: [
    { label: "pytest docs: How to use fixtures", url: "https://docs.pytest.org/en/stable/how-to/fixtures.html" },
    { label: "pytest docs: Parametrizing fixtures and test functions", url: "https://docs.pytest.org/en/stable/how-to/parametrize.html" },
    { label: "pytest docs: conftest.py files", url: "https://docs.pytest.org/en/stable/reference/fixtures.html#conftest-py-sharing-fixtures-across-multiple-files" },
    { label: "Real Python: pytest fixtures", url: "https://realpython.com/pytest-python-testing/#sharing-fixtures-across-tests" },
  ],
};
