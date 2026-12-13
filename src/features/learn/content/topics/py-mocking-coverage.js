// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-mocking-coverage",
  title: "Mocking with unittest.mock and coverage with pytest-cov",
  mystery: "A test 'passed' while the payment API was down — it never touched the network. The mock made the test fast and meaningless at once. What should the mock have replaced, and what should it never replace?",
  minutes: 35,
  lang: "python",
  requires: ["py-pytest-fixtures", "py-unittest-doctest"],

  shortAnswer:
    "unittest.mock.patch replaces a name in a module's namespace with a Mock — configure return_value/side_effect to simulate the dependency, then assert it was called correctly. pytest-cov measures which lines tests execute; coverage shows gaps, not correctness.",

  ideas: [
    { id: "patch-namespace", text: "patch('module.name') replaces the name where it's LOOKED UP — patch where it's used, not where it's defined" },
    { id: "mock-config", text: "Mock(return_value=...), side_effect=list/exception, assert_called_with — control and verify the double" },
    { id: "mock-scope", text: "with patch(...) as m: or @patch decorator — the patch is active only inside the block/function" },
    { id: "mock-boundaries", text: "Mock at system boundaries (HTTP, DB, filesystem, time) — not your own logic" },
    { id: "coverage-lines", text: "pytest-cov reports line/branch coverage — it measures execution, not assertion quality" },
    { id: "coverage-limits", text: "100% coverage ≠ tested: uncovered lines are gaps, covered lines can still be wrong" },
  ],

  misconceptions: [
    {
      id: "mock-everything",
      belief: "Mock everything external AND internal for 'isolation'",
      correction: "Mocking your own code tests the mock, not the system — integration bugs hide. Mock only true boundaries: network, DB, clock, filesystem you don't own.",
    },
    {
      id: "patch-definition-site",
      belief: "patch('mypackage.api.Client') works wherever Client is imported",
      correction: "Names bind at import time — patch the name in the module that USES it (mypackage.service.Client), or the real object still gets called.",
    },
    {
      id: "coverage-goal",
      belief: "The goal is 100% coverage",
      correction: "Coverage is a gap-finder, not a quality score. 100% with weak asserts proves nothing; 80% with strong tests beats it. Chase meaningful paths, not the percentage.",
    },
  ],

  sections: [
    {
      id: "mock-basics",
      title: "unittest.mock: replacing dependencies",
      simpler:
        "patch swaps a name in a module for a Mock object you control — set what it returns, let the code run, then check it was called the way you expected. The real dependency never runs.",
      blocks: [
        {
          id: "mock-1",
          type: "text",
          body: `\`unittest.mock.patch\` (also available as \`pytest-mock\`'s \`mocker\`) replaces a name during a test:\n\n\`\`\`python\nfrom unittest.mock import patch\n\ndef test_fetch():\n    with patch("service.requests.get") as mock_get:\n        mock_get.return_value.json.return_value = {"id": 1}\n        result = fetch_user(1)\n    assert result["id"] == 1\n    mock_get.assert_called_once_with("https://api/users/1")\n\`\`\`\n\nKey mechanics:\n\n- \`patch("module.attr")\` — patches the attribute **in the module's namespace**. If \`service.py\` did \`import requests\`, patch \`service.requests.get\`; if it did \`from requests import get\`, patch \`service.get\`. Patch where it's looked up.\n- \`return_value\` — what the mock returns; chain \`.json.return_value\` for method chains\n- \`side_effect\` — a list (returns each in turn), an exception class (raises it), or a function\n- \`assert_called_with\` / \`assert_called_once\` / \`call_args\` — verify interactions\n- \`@patch\` decorator form for whole test functions`,
        },
        {
          id: "mock-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from unittest.mock import patch, Mock\n\ndef test_retry_on_failure():\n    with patch("worker.call_api") as api:\n        api.side_effect = [TimeoutError, {"ok": True}]\n        result = worker.fetch_with_retry()\n    assert result == {"ok": True}\n    assert api.call_count == 2     # failed once, retried`,
        },
        {
          id: "mock-where",
          type: "compare",
          wrong: `# service.py: from api import Client\n# test patches the wrong namespace:\nwith patch("api.Client") as C:   # service still holds the real one\n    service.get_user(1)`,
          right: `# patch where service.py looks the name up:\nwith patch("service.Client") as C:\n    service.get_user(1)`,
          why: "import binds the name into service's namespace at import time. Patching api.Client doesn't touch service.Client — patch the consumer's namespace.",
        },
        {
          id: "q-patch-site",
          type: "question",
          ideaId: "patch-namespace",
          kind: "find-bug",
          prompt: "service.py has `from db import connect`. Test patches 'db.connect' but the real DB still gets hit. Why?",
          options: [
            { id: "namespace", text: "service.connect is a separate binding — patch 'service.connect'" },
            { id: "lazy", text: "patch needs @patch decorator" },
            { id: "order", text: "Patch after the import in the test" },
          ],
          answerId: "namespace",
          why: "from-import copies the reference into service's namespace. patch must target the name where it's used.",
          difficulty: 2,
        },
        {
          id: "q-side-effect",
          type: "question",
          ideaId: "mock-config",
          kind: "predict",
          prompt: "mock.side_effect = [ValueError, {\"ok\": 1}] — two calls return?",
          options: [
            { id: "raise-ok", text: "First raises ValueError, second returns {'ok': 1}" },
            { id: "list", text: "Returns the list itself" },
            { id: "both-raise", text: "Both raise" },
          ],
          answerId: "raise-ok",
          why: "side_effect iterates: exception instances/classes are raised, other values are returned in order.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "mock-boundaries",
      title: "What to mock — and what never to",
      simpler:
        "Mock the edges of your system: HTTP calls, databases, clocks, randomness, the filesystem you don't own. Never mock your own functions — a test where everything is fake tests nothing.",
      blocks: [
        {
          id: "bnd-1",
          type: "text",
          body: `Good mock targets — true external boundaries:\n\n- **Network**: requests/httpx/HTTP clients — slow, flaky, rate-limited\n- **Database**: real DB in unit tests is slow; use a test DB or mock the query layer for unit tests, real DB for integration tests\n- **Time**: \`datetime.now()\`, \`time.time()\` — freeze with freezegun or patch\n- **Randomness**: \`random.*\`, \`secrets\` — deterministic tests need seeded/fixed values\n- **Environment**: env vars, files outside tmp_path\n\nBad mock targets:\n\n- Your own helper functions — you're testing the mock's behavior, not yours\n- The thing you're trying to verify — mocking the subject under test proves nothing\n- Everything 'just in case' — each mock is a place real behavior can diverge silently`,
        },
        {
          id: "bnd-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# GOOD: mock the HTTP boundary, test OUR logic\n@patch("billing.stripe.Charge.create")\ndef test_charge(mock_create):\n    mock_create.return_value = Mock(id="ch_123", status="succeeded")\n    receipt = billing.charge_card(amount=1000)\n    assert receipt.id == "ch_123"\n    mock_create.assert_called_once()\n\n# BAD: mock the function under test\n@patch("billing.charge_card")\ndef test_charge2(mock_charge):\n    mock_charge.return_value = "ch_123"\n    assert billing.charge_card() == "ch_123"   # tautology!`,
        },
        {
          id: "bnd-case",
          type: "realCase",
          title: "The suite that couldn't catch a real outage",
          situation: "Service tests mocked the DB layer AND the HTTP client AND the serializer — 600 tests, all green, while production 500'd on a schema change.",
          problem: "Every boundary was fake; nothing verified the seams where real bugs live.",
          cause: "Mock everything = test nothing. The mocks encoded assumptions that diverged from reality.",
          fix: "Unit tests mock only true externals; added a thin integration suite hitting a real test DB and a recorded HTTP fixture (VCR/respx) for the seams.",
        },
        {
          id: "q-mock-scope",
          type: "question",
          ideaId: "mock-boundaries",
          kind: "choice",
          prompt: "Which is the right thing to mock in a unit test for process_payment()?",
          options: [
            { id: "stripe", text: "The Stripe API client" },
            { id: "validate", text: "process_payment's own validation helper" },
            { id: "all", text: "Both, plus the database" },
          ],
          answerId: "stripe",
          why: "Stripe is an external boundary — mock it. Your own validation is part of what you're testing; mocking it tests nothing.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "coverage",
      title: "pytest-cov: measuring what tests touch",
      simpler:
        "pytest-cov runs coverage.py under pytest and reports which lines executed — the gaps show what's untested. It's a map of blind spots, not a grade.",
      blocks: [
        {
          id: "cov-1",
          type: "text",
          body: `Install \`pytest-cov\`, run \`pytest --cov=src --cov-report=term-missing\`:\n\n\`\`\`\nsrc/billing.py     45   3    93%   12, 88-89\nsrc/format.py     20   8    60%   5-9, 22\n\`\`\`\n\n- **Line coverage** — which statements ran; the default\n- **Branch coverage** (\`--cov-branch\`) — which if/else paths ran; catches 'the else never tested'\n- Missing lines listed per file — your to-test list\n\nHTML report: \`--cov-report=html\` opens a browsable annotated source.\n\nPractical use: run it, look at the missing lines, ask 'is this path reachable and untested?' — not 'how do I hit 100%'. Exclude genuinely unreachable code via \`# pragma: no cover\` rather than gaming the metric.`,
        },
        {
          id: "cov-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def grade(score):\n    if score >= 90: return "A"\n    if score >= 80: return "B"\n    return "C"\n\n# tests only check 95 -> "A"\n# coverage: lines for B and C paths show as missed branches`,
        },
        {
          id: "cov-case",
          type: "realCase",
          title: "The 98% that shipped a crash",
          situation: "A module reported 98% coverage. The uncovered 2% was the discount-expiry branch — the one customers hit on renewal day.",
          problem: "Coverage looked excellent; the crash path was in the missing 2%.",
          cause: "Percentage-worship: the team chased the number instead of asking which BEHAVIORS lack tests.",
          fix: "Switched to branch coverage + a checklist of business-critical paths (expiry, refunds, errors) that must be tested regardless of percentage.",
        },
        {
          id: "q-coverage-meaning",
          type: "question",
          ideaId: "coverage-limits",
          kind: "choice",
          prompt: "100% line coverage guarantees:",
          options: [
            { id: "nothing", text: "Nothing about correctness — only that lines executed" },
            { id: "correct", text: "The code is correct" },
            { id: "safe", text: "No bugs remain" },
          ],
          answerId: "nothing",
          why: "Coverage measures execution, not assertion quality. Wrong asserts on executed lines still pass.",
          difficulty: 1,
        },
        {
          id: "q-branch",
          type: "question",
          ideaId: "coverage-lines",
          kind: "choice",
          prompt: "Line coverage says 100% but an if/else never took the else path. What's missing?",
          options: [
            { id: "branch", text: "Branch coverage (--cov-branch) — line coverage can miss untaken paths" },
            { id: "more", text: "More tests of the same lines" },
            { id: "impossible", text: "Nothing — 100% is 100%" },
          ],
          answerId: "branch",
          why: "Line coverage counts statements, not paths — a one-line if/else can show 100% while a branch never runs.",
          difficulty: 3,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "patch at the boundary: HTTP clients, DB drivers, clocks, random, env",
      "side_effect lists for sequences (retry, fail-then-succeed)",
      "assert_called_with to verify the mock received correct arguments",
      "pytest --cov with --cov-branch for realistic gap detection",
      "Real test DB / recorded fixtures for integration-level confidence",
    ],
    avoid: [
      "Mocking your own functions or the subject under test",
      "Patching where the object is defined instead of where it's used",
      "Chasing 100% coverage over meaningful assertions",
      "Mocking so much that no real code path is exercised",
    ],
  },

  explain: {
    prompt: "Explain where patch must target, how to configure a Mock, what belongs at a mock boundary, and what coverage does and doesn't prove.",
    modelAnswer:
      "unittest.mock.patch('module.attr') replaces a name in the namespace where it's looked up — for `from x import y` in service.py you must patch 'service.y', not 'x.y', because the import already bound a local reference. Configure mocks with return_value (or chained .method.return_value), side_effect (list of results/exceptions, or callable), and verify with assert_called_with/call_count. Mock only external boundaries — network, DB, clock, randomness, env — never your own logic or the subject under test; mocking everything tests the mocks. pytest-cov reports line (and with --cov-branch, branch) coverage: which lines executed. It finds gaps but proves nothing about correctness — 100% coverage with weak asserts is still untested behavior.",
  },

  reviewQuestions: [
    {
      id: "r-patch-site",
      ideaId: "patch-namespace",
      kind: "choice",
      prompt: "app.py does `from utils import fetch`. To mock fetch in a test of app.run():",
      options: [
        { id: "app", text: "patch('app.fetch')" },
        { id: "utils", text: "patch('utils.fetch')" },
        { id: "both", text: "Both" },
      ],
      answerId: "app",
      why: "app.fetch is the binding the code uses — patching utils.fetch leaves app's reference untouched.",
      difficulty: 2,
    },
    {
      id: "r-side-effect",
      ideaId: "mock-config",
      kind: "choice",
      prompt: "mock.side_effect = TimeoutError — calling the mock:",
      options: [
        { id: "raise", text: "Raises TimeoutError every call" },
        { id: "return", text: "Returns a TimeoutError instance" },
        { id: "none", text: "Returns None" },
      ],
      answerId: "raise",
      why: "Exception classes/instances in side_effect are raised, not returned.",
      difficulty: 1,
    },
    {
      id: "r-boundary",
      ideaId: "mock-boundaries",
      kind: "choice",
      prompt: "Best mock candidate in a unit test:",
      options: [
        { id: "http", text: "The HTTP client" },
        { id: "helper", text: "A pure helper in the same module" },
        { id: "subject", text: "The function under test" },
      ],
      answerId: "http",
      why: "External boundaries only — own code stays real so the test verifies real behavior.",
      difficulty: 1,
    },
    {
      id: "r-coverage",
      ideaId: "coverage-limits",
      kind: "choice",
      prompt: "Coverage report shows a function at 100% but its error branch was never tested. Explanation?",
      options: [
        { id: "branch", text: "Line coverage counts statements, not paths — need --cov-branch" },
        { id: "bug", text: "Coverage tool is broken" },
        { id: "fine", text: "It was tested" },
      ],
      answerId: "branch",
      why: "Branch coverage tracks which conditional paths executed; line coverage alone misses untaken branches.",
      difficulty: 2,
    },
  ],

  summary: [
    "patch targets the name where it's USED — consumer's namespace, not the definition",
    "return_value/side_effect configure the double; assert_called_* verifies it",
    "Mock external boundaries only — never own code or the subject under test",
    "pytest-cov shows executed lines; --cov-branch adds untaken paths",
    "Coverage finds gaps; it doesn't prove correctness — assertions do",
  ],

  sources: [
    { label: "Python docs: unittest.mock — mock objects library", url: "https://docs.python.org/3/library/unittest.mock.html" },
    { label: "pytest-cov documentation", url: "https://pytest-cov.readthedocs.io/" },
    { label: "Real Python: Mocking in Python", url: "https://realpython.com/python-mock-library/" },
    { label: "Real Python: Python Code Testing Basics with pytest and Coverage", url: "https://realpython.com/python-code-quality-check/" },
  ],
};
