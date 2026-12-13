// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-unittest-doctest",
  title: "unittest and doctest: the standard library's testers",
  mystery: "An old codebase's tests all live in classes ending in Test, methods starting with test_, and a main block calling unittest.main(). No pytest anywhere — yet CI runs them fine. What does unittest actually require?",
  minutes: 30,
  lang: "python",
  requires: ["py-modules", "py-pytest-basics"],

  shortAnswer:
    "unittest is the stdlib framework: TestCase classes with test_* methods, setUp/tearDown hooks, assert* helpers, and a runner (python -m unittest or pytest can run them too). doctest embeds expected output in docstrings as >>> examples and verifies it — tests that double as documentation.",

  ideas: [
    { id: "unittest-shape", text: "unittest.TestCase subclass + test_* methods + assertions; run with python -m unittest" },
    { id: "setup-teardown", text: "setUp runs before each test, tearDown after — the unittest fixture equivalent" },
    { id: "assert-methods", text: "self.assertEqual/ assertTrue/ assertRaises etc. — unittest predates plain assert rewriting" },
    { id: "pytest-runs-unittest", text: "pytest collects unittest.TestCase classes natively — migrate incrementally" },
    { id: "doctest-format", text: "doctest looks for >>> in docstrings and compares printed output exactly" },
    { id: "doctest-run", text: "python -m doctest file.py or pytest --doctest-modules runs them" },
  ],

  misconceptions: [
    {
      id: "unittest-needs-main",
      belief: "Every test file needs if __name__ == '__main__': unittest.main()",
      correction: "That's only for running the file directly. python -m unittest discovers and runs tests without it — the main block is optional convenience.",
    },
    {
      id: "doctest-is-docs-only",
      belief: "Docstring examples are just documentation",
      correction: "doctest EXECUTES them — a wrong >>> example fails the suite. They're runnable specs that keep docs honest.",
    },
    {
      id: "unittest-assert-equal",
      belief: "assert x == y doesn't work in unittest tests",
      correction: "Plain assert works fine — unittest's assert* methods predate pytest's assertion rewriting and give slightly less detail, but both are valid.",
    },
  ],

  sections: [
    {
      id: "unittest-basics",
      title: "unittest: the classic shape",
      simpler:
        "A TestCase class groups related tests; each test_* method is one test; setUp/tearDown bracket every test; assert* methods check results. Run with python -m unittest.",
      blocks: [
        {
          id: "uu-1",
          type: "text",
          body: `The unittest structure:\n\n\`\`\`python\nimport unittest\n\nclass TestCalc(unittest.TestCase):\n    def setUp(self):\n        self.calc = Calculator()      # fresh per test\n\n    def tearDown(self):\n        self.calc.close()\n\n    def test_add(self):\n        self.assertEqual(self.calc.add(2, 3), 5)\n\n    def test_divide_by_zero(self):\n        with self.assertRaises(ZeroDivisionError):\n            self.calc.divide(1, 0)\n\nif __name__ == "__main__":\n    unittest.main()\n\`\`\`\n\nRun: \`python -m unittest tests.test_calc -v\` or \`python -m unittest discover\`. The \`if __name__\` block is optional — the runner works without it.\n\nAssertion helpers: \`assertEqual\`, \`assertTrue\`, \`assertIs\`, \`assertIn\`, \`assertRaises\` (context manager), \`assertAlmostEqual\` for floats. Plain \`assert\` also works.`,
        },
        {
          id: "uu-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import unittest\nfrom user import User\n\nclass TestUser(unittest.TestCase):\n    def test_full_name(self):\n        u = User(first="Ada", last="L")\n        self.assertEqual(u.full_name(), "Ada L")\n\n    def test_is_adult(self):\n        u = User(birth_year=1990)\n        self.assertTrue(u.is_adult())\n\n    def test_missing_email_raises(self):\n        u = User(email=None)\n        with self.assertRaises(ValueError):\n            u.send_newsletter()`,
        },
        {
          id: "uu-pytest",
          type: "text",
          body: `**pytest runs unittest.TestCase classes unchanged** — same discovery, plus pytest's nicer output. This matters for legacy codebases: you don't have to rewrite tests to use pytest fixtures on new code; both styles coexist.\n\nDifferences worth knowing:\n\n- unittest: explicit \`self.assert*\` methods, class-based grouping, setUp/tearDown\n- pytest: plain \`assert\`, function-style tests, fixtures, parametrize\n- unittest has \`setUpClass\`/\`tearDownClass\` for class-level setup (≈ module-scope fixture)\n- \`subTest\` lets one test method check multiple cases with isolated failures`,
        },
        {
          id: "q-unittest-run",
          type: "question",
          ideaId: "unittest-shape",
          kind: "choice",
          prompt: "How do you run a unittest suite?",
          options: [
            { id: "module", text: "python -m unittest discover (or pytest)" },
            { id: "direct", text: "python tests/test_foo.py" },
            { id: "import", text: "import unittest; unittest.run()" },
          ],
          answerId: "module",
          why: "python -m unittest discover finds Test* classes; pytest also collects them. Running the file directly needs the __main__ block.",
          difficulty: 1,
        },
        {
          id: "q-setup",
          type: "question",
          ideaId: "setup-teardown",
          kind: "choice",
          prompt: "In unittest, fresh-per-test setup goes in:",
          options: [
            { id: "setup", text: "setUp (and cleanup in tearDown)" },
            { id: "init", text: "__init__" },
            { id: "main", text: "The __main__ block" },
          ],
          answerId: "setup",
          why: "setUp/tearDown run around EVERY test method — the per-test fixture equivalent.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "doctest",
      title: "doctest: examples that are tests",
      simpler:
        "Put >>> examples in a docstring showing input and expected output — doctest runs them and fails if reality differs. The docs can't drift from the code because the code checks them.",
      blocks: [
        {
          id: "doc-1",
          type: "text",
          body: `doctest scans docstrings (and .txt files) for \`>>>\` interactive-style examples and verifies the printed output matches EXACTLY:\n\n\`\`\`python\ndef add(a, b):\n    """Add two numbers.\n\n    >>> add(2, 3)\n    5\n    >>> add(-1, 1)\n    0\n    """\n    return a + b\n\`\`\`\n\nRun with \`python -m doctest module.py -v\`, or let pytest collect them via \`--doctest-modules\`.\n\nRules: output must match character-for-character (whitespace included); use \`...\` for elided output or ELLIPSIS flag; exceptions shown as traceback tail (\`ValueError: msg\`). Dict ordering and float repr matter — doctest is strict.\n\nGreat for: pure functions, formatters, CLI examples, teaching modules. Weak for: anything with randomness, timing, or unordered output (sort it first).`,
        },
        {
          id: "doc-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def slugify(text):\n    """Convert text to a URL slug.\n\n    >>> slugify("Hello World!")\n    'hello-world'\n    >>> slugify("  spaced   out  ")\n    'spaced-out'\n    >>> slugify("")\n    ''\n    """\n    import re\n    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")`,
        },
        {
          id: "doc-run",
          type: "terminal",
          title: "Run doctests",
          steps: [
            "Add examples to docstrings with >>> prompts",
            "Run python -m doctest your_module.py -v",
          ],
          command: "python -m doctest src/slugify.py -v",
          expect: "Each >>> example executes; mismatched output reports as a failure with expected vs got.",
        },
        {
          id: "doc-case",
          type: "realCase",
          title: "The README example that lied",
          situation: "A CLI tool's README showed `tool parse --format json` output that no longer matched the code after a flag rename.",
          problem: "Users copied the example and got errors — docs were wrong, code was right.",
          cause: "Examples lived in markdown, disconnected from the code they described.",
          fix: "Moved examples into the function's docstring as doctests — pytest --doctest-modules now fails CI if the example and behavior drift apart.",
        },
        {
          id: "q-doctest-strict",
          type: "question",
          ideaId: "doctest-format",
          kind: "choice",
          prompt: "A doctest expects `{'a': 1, 'b': 2}` but the function returns `{'b': 2, 'a': 1}`. Result?",
          options: [
            { id: "fail", text: "Failure — doctest compares output text exactly" },
            { id: "pass", text: "Pass — dicts are equal" },
            { id: "warn", text: "Warning only" },
          ],
          answerId: "fail",
          why: "doctest compares the printed representation as text — dict order (insertion order pre-3.7 concerns aside) and formatting must match exactly.",
          difficulty: 2,
        },
        {
          id: "q-doctest-run",
          type: "question",
          ideaId: "doctest-run",
          kind: "choice",
          prompt: "To run doctests through pytest:",
          options: [
            { id: "flag", text: "pytest --doctest-modules" },
            { id: "plain", text: "pytest (automatic)" },
            { id: "cmd", text: "python -m pytest --doctest" },
          ],
          answerId: "flag",
          why: "--doctest-modules collects >>> examples from docstrings; plain pytest ignores them by default.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "unittest when maintaining legacy codebases or in environments without pytest",
      "pytest to run unittest.TestCase classes during incremental migration",
      "doctest for pure functions, formatters, CLI examples — living documentation",
      "subTest for multiple assertions in one unittest method",
      "pytest --doctest-modules to enforce docstring examples in CI",
    ],
    avoid: [
      "doctest for nondeterministic output (time, random, unordered sets) without sorting",
      "unittest-style tests in new projects — pytest's fixtures are more flexible",
    ],
  },

  explain: {
    prompt: "Explain unittest's TestCase/setUp structure, how pytest interoperates with it, and how doctest verifies docstring examples.",
    modelAnswer:
      "unittest uses TestCase subclasses with test_* methods, self.assert* helpers (or plain assert), setUp/tearDown per-test hooks and setUpClass for class-level setup; run via python -m unittest discover. The __main__+unittest.main() block is optional — only needed to run the file directly. pytest collects unittest.TestCase classes natively, so legacy suites run under pytest unchanged while new tests can use pytest style. doctest scans docstrings for >>> prompts and compares actual printed output to the expected text character-for-character; run via python -m doctest or pytest --doctest-modules. It's strict about whitespace and ordering — great for pure functions and examples that double as docs.",
  },

  reviewQuestions: [
    {
      id: "r-unittest-pytest",
      ideaId: "pytest-runs-unittest",
      kind: "choice",
      prompt: "A codebase has unittest.TestCase tests. To use pytest fixtures in NEW tests:",
      options: [
        { id: "coexist", text: "Keep old TestCase tests — pytest runs them alongside new pytest-style tests" },
        { id: "rewrite", text: "Must rewrite all old tests first" },
        { id: "separate", text: "Run them in separate CI jobs" },
      ],
      answerId: "coexist",
      why: "pytest's unittest integration means both styles work in one suite — migrate incrementally.",
      difficulty: 2,
    },
    {
      id: "r-doctest-match",
      ideaId: "doctest-format",
      kind: "choice",
      prompt: "doctest expected output must match:",
      options: [
        { id: "exact", text: "Exactly — whitespace and ordering included" },
        { id: "semantic", text: "Semantically — values compared" },
        { id: "partial", text: "Just the first line" },
      ],
      answerId: "exact",
      why: "doctest is a text comparison of stdout — deterministic output only.",
      difficulty: 1,
    },
    {
      id: "r-setup-class",
      ideaId: "setup-teardown",
      kind: "choice",
      prompt: "unittest equivalent of a module-scoped fixture is:",
      options: [
        { id: "setupclass", text: "setUpClass / tearDownClass" },
        { id: "setup", text: "setUp" },
        { id: "classmethod", text: "A @classmethod" },
      ],
      answerId: "setupclass",
      why: "setUpClass runs once per class — the class/module-scope analog.",
      difficulty: 2,
    },
    {
      id: "r-doctest-flag",
      ideaId: "doctest-run",
      kind: "choice",
      prompt: "pytest ignores docstring examples unless you pass:",
      options: [
        { id: "doctest-modules", text: "--doctest-modules" },
        { id: "doctest", text: "--doctest" },
        { id: "docs", text: "--docs" },
      ],
      answerId: "doctest-modules",
      why: "The flag opts modules' docstrings into doctest collection.",
      difficulty: 2,
    },
  ],

  summary: [
    "unittest: TestCase + test_* methods + setUp/tearDown; run via python -m unittest",
    "pytest runs unittest.TestCase classes natively — coexist during migration",
    "doctest executes >>> examples in docstrings with exact output matching",
    "python -m doctest file.py or pytest --doctest-modules to run them",
    "doctest needs deterministic output — sort, avoid time/random",
  ],

  sources: [
    { label: "Python docs: unittest — Unit testing framework", url: "https://docs.python.org/3/library/unittest.html" },
    { label: "Python docs: doctest — Test interactive Python examples", url: "https://docs.python.org/3/library/doctest.html" },
    { label: "pytest docs: unittest integration", url: "https://docs.pytest.org/en/stable/how-to/unittest.html" },
    { label: "Real Python: pytest vs unittest", url: "https://realpython.com/python-testing/#unittest-vs-pytest" },
  ],
};
