// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-regex",
  title: "Regular expressions with re",
  mystery: "A validator accepted 'user@' as an email because the regex was r'@' — it matched any string containing an @ anywhere. The 'fix' made it longer and still wrong. What does a real pattern actually specify?",
  minutes: 35,
  lang: "python",
  requires: ["py-strings"],

  shortAnswer:
    "re.search finds a pattern anywhere, re.match anchors at the start, re.fullmatch requires the whole string, re.sub replaces, re.findall extracts all matches. Patterns combine literals, classes (\\d \\w \\s), quantifiers (* + ? {m,n}), groups (...) for capture and alternation |. re.compile caches the pattern for reuse.",

  ideas: [
    { id: "search-vs-match", text: "search scans anywhere; match anchors at start; fullmatch requires the entire string — pick deliberately" },
    { id: "classes-quantifiers", text: "\\d \\w \\s . cover character classes; * + ? {m,n} repeat them" },
    { id: "groups-capture", text: "(...) captures for extraction and backreference; (?:...) groups without capturing" },
    { id: "sub-findall", text: "re.sub(pattern, repl, s) replaces; findall returns all matches; finditer yields match objects" },
    { id: "compile-reuse", text: "re.compile(pattern) builds a Pattern once — use flags and reuse for loops or hot paths" },
    { id: "regex-limits", text: "Regex matches patterns, not structure — nested HTML/JSON need real parsers; nested quantifiers cause catastrophic backtracking" },
  ],

  misconceptions: [
    {
      id: "match-is-search",
      belief: "re.match finds the pattern anywhere like search",
      correction: "match anchors at position 0 — re.match(r'\\d+', 'abc123') returns None. Use search for 'contains', fullmatch for 'is exactly'.",
    },
    {
      id: "dot-matches-newline",
      belief: ". matches any character including newlines",
      correction: ". matches any char EXCEPT newline by default — use re.DOTALL for truly-any. That's why multi-line matches mysteriously fail.",
    },
    {
      id: "greedy-is-bug",
      belief: "Greedy quantifiers are always wrong",
      correction: "* + are greedy by default but backtrack to satisfy the rest of the pattern. Non-greedy *? +? exist for cases like <.+?> vs <.+> — know both, don't fear greed.",
    },
    {
      id: "regex-for-html",
      belief: "Regex can parse HTML/JSON reliably",
      correction: "Regex matches patterns, not structure — nested tags break it. Use an HTML parser (BeautifulSoup, html.parser) or a JSON parser for structured data.",
    },
  ],

  sections: [
    {
      id: "basics",
      title: "The pattern language",
      simpler:
        "A regex is a mini-language for describing text shapes: literals match themselves, classes match character kinds, quantifiers say how many, groups capture parts.",
      blocks: [
        {
          id: "pat-1",
          type: "text",
          body: `The core syntax:

- **Literals**: \`cat\` matches 'cat'
- **Classes**: \`\\d\` digit, \`\\w\` word char [a-zA-Z0-9_], \`\\s\` whitespace, \`.\` any char except newline, \`[^...]\` negated class
- **Quantifiers**: \`*\` 0+, \`+\` 1+, \`?\` 0-1, \`{m}\` exactly m, \`{m,n}\` m to n, \`{m,}\` m or more — all greedy; add \`?\` for lazy
- **Anchors**: \`^\` start, \`$\` end, \`\\b\` word boundary
- **Groups**: \`(...)\` capture, \`(?:...)\` non-capturing, \`(...)\` alternation with \`|\`
- **Escapes**: \`\\.\` literal dot, \`\\\\\` backslash — always use raw strings r'...'`,
        },
        {
          id: "pat-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import re

# phone-like pattern: 3 digits, dash, 4 digits
pat = re.compile(r"\\d{3}-\\d{4}")

print(bool(pat.search("call 555-1234 now")))   # prints: True
print(pat.findall("555-1234 and 800-9999"))    # prints: ['555-1234', '800-9999']
print(pat.fullmatch("555-1234"))               # prints: <Match ...>
print(pat.fullmatch("x555-1234"))              # prints: None — not the WHOLE string`,
        },
        {
          id: "pat-classes",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import re

s = "Order #12345 total: $99.99"
m = re.search(r"#(\\d+).*\\$(\\d+\\.\\d+)", s)
print(m.group(1), m.group(2))   # prints: 12345 99.99 — captured groups
print(m.groups())               # prints: ('12345', '99.99')
print(m.group(0))               # prints: #12345 total: $99.99 — whole match`,
        },
        {
          id: "q-search-match",
          type: "question",
          ideaId: "search-vs-match",
          kind: "predict",
          prompt: "re.match(r'\\d+', 'abc123') returns?",
          options: [
            { id: "none", text: "None — match anchors at position 0" },
            { id: "match", text: "A match for '123'" },
            { id: "err", text: "ValueError" },
          ],
          answerId: "none",
          why: "match() requires the pattern at the START. 'abc123' starts with 'a' — search() would find '123'.",
          difficulty: 1,
        },
        {
          id: "q-dot-newline",
          type: "question",
          ideaId: "classes-quantifiers",
          kind: "find-bug",
          prompt: "AI wrote r'<.+>' to extract a tag from multi-line HTML. What goes wrong?",
          options: [
            { id: "dotnl", text: ". doesn't match newlines — the tag spans lines and fails" },
            { id: "greedy", text: "Nothing — .+ is correct" },
            { id: "err", text: "SyntaxError" },
          ],
          answerId: "dotnl",
          why: ". excludes \\n by default. re.DOTALL makes . match newlines — but for HTML you should use a parser anyway.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "groups",
      title: "Groups, alternation and substitution",
      simpler:
        "Parentheses capture the parts you care about — m.group(1) pulls them out. | means 'or'. re.sub replaces matches; a function as replacement gets the match object for computed replacements.",
      blocks: [
        {
          id: "grp-1",
          type: "text",
          body: `Groups do three jobs:

- **Capture**: \`(\\d+)-(\\d+)\` on '12-34' → groups ('12', '34') via \`m.groups()\` or \`m.group(1)\`
- **Scope quantifiers**: \`(ab)+\` repeats the whole group, not just 'b'
- **Backreference**: \`(\\w+) \\1\` matches 'hello hello' — same text twice

\`(?:...)\` groups WITHOUT capturing — for alternation scope or quantifier grouping where you don't need the value.

Alternation: \`cat|dog|bird\` matches any. Order matters for overlapping alternatives — put longer/more specific first.

\`re.sub(pattern, repl, string)\` replaces every match; \`repl\` can be a string (with \\1 backrefs) or a FUNCTION receiving the match — the flexible way to transform.`,
        },
        {
          id: "grp-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import re

# swap date format DD/MM/YYYY -> YYYY-MM-DD
date = "14/03/2026"
out = re.sub(r"(\\d{2})/(\\d{2})/(\\d{4})",
             r"\\3-\\2-\\1", date)
print(out)   # prints: 2026-03-14

# function replacement — uppercase every matched word
def shout(m):
    return m.group(0).upper()

print(re.sub(r"\\b\\w+\\b", shout, "hi there"))   # prints: HI THERE`,
        },
        {
          id: "grp-verify",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import re

# fullmatch for strict validation — the WHOLE string must match
emailish = re.compile(r"[\\w.]+@[\\w.]+\\.[a-z]{2,}")

print(bool(emailish.fullmatch("a@b.co")))      # prints: True
print(bool(emailish.fullmatch("a@b.co extra"))) # prints: False
# fullmatch is what validators want — search would pass 'x a@b.co y'`,
        },
        {
          id: "q-backref",
          type: "question",
          ideaId: "groups-capture",
          kind: "predict",
          prompt: "re.sub(r'(\\d+)', r'<\\1>', 'a1b22') returns?",
          options: [
            { id: "ok", text: "a<1>b<22>" },
            { id: "raw", text: "a<\\1>b<\\1>" },
            { id: "err", text: "error: nothing to repeat" },
          ],
          answerId: "ok",
          why: "\\1 in the replacement inserts group 1's captured text — each match substitutes its own digits.",
          difficulty: 2,
        },
        {
          id: "q-fullmatch",
          type: "question",
          ideaId: "search-vs-match",
          kind: "choice",
          prompt: "For validating that a whole string is an email, use:",
          options: [
            { id: "fullmatch", text: "pattern.fullmatch(s)" },
            { id: "search", text: "pattern.search(s)" },
            { id: "match", text: "pattern.match(s)" },
          ],
          answerId: "fullmatch",
          why: "fullmatch requires the entire string to match — search/match allow extra text around the match.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "compile-flags",
      title: "compile, flags and performance",
      simpler:
        "re.compile builds the pattern once — in a loop or hot path that's the difference between parsing the regex once and thousands of times. Flags like IGNORECASE, MULTILINE, DOTALL change matching globally.",
      blocks: [
        {
          id: "comp-1",
          type: "text",
          body: `\`re.compile(pattern, flags)\` returns a Pattern object you reuse: \`pat.search(s)\`, \`pat.sub(...)\`, \`pat.findall(...)\`. In a loop over 10k lines, compiling once vs per-call matters — the module-level cache helps but explicit compile is clearer.

Flags (pass to compile or inline (?i) etc.):

- \`re.IGNORECASE\` / \`(?i)\` — case-insensitive
- \`re.MULTILINE\` / \`(?m)\` — ^ and $ match line boundaries, not just string ends
- \`re.DOTALL\` / \`(?s)\` — . matches newlines too
- \`re.VERBOSE\` / \`(?x)\` — ignore whitespace and # comments in the pattern (for readable complex regexes)

Inline flags like \`(?i)cat\` apply from that point; scoped groups \`(?i:cat)\` limit scope.`,
        },
        {
          id: "comp-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import re

WORD = re.compile(r"\\b\\w+\\b", re.IGNORECASE)
print(WORD.findall("Hello World"))   # prints: ['Hello', 'World']

# verbose mode: readable complex pattern
log_pat = re.compile(r"""
    ^(?P<level>\\w+)       # INFO/WARN/ERROR
    \\s+(?P<msg>.+)$        # the message
""", re.VERBOSE | re.MULTILINE)

m = log_pat.search("ERROR disk full")
print(m.group("level"), m.group("msg"))   # prints: ERROR disk full
# named groups (?P<name>...) — m.group('name') or m['name']`,
        },
        {
          id: "comp-perf",
          type: "realCase",
          title: "The regex compiled 40,000 times",
          situation: "A log processor called re.findall(pattern, line) inside a loop over 40k lines — pattern as a string literal each call.",
          problem: "Profiling showed ~15% of total runtime in regex compilation.",
          cause: "re caches compiled patterns (512 entries) but the per-call overhead of cache lookup + the uncached-flag path added up; explicit compile removes it entirely.",
          fix: "PAT = re.compile(...) at module level; PAT.findall(line) in the loop. Same matches, no repeated compilation.",
        },
        {
          id: "q-flags",
          type: "question",
          ideaId: "compile-reuse",
          kind: "choice",
          prompt: "You need ^ and $ to match line starts/ends in multi-line text. Which flag?",
          options: [
            { id: "multiline", text: "re.MULTILINE" },
            { id: "dotall", text: "re.DOTALL" },
            { id: "ignorecase", text: "re.IGNORECASE" },
          ],
          answerId: "multiline",
          why: "MULTILINE makes ^/$ match at line boundaries; DOTALL affects ., IGNORECASE affects case.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "limits",
      title: "When regex is the wrong tool",
      simpler:
        "Regex matches patterns in text; it doesn't parse structure. Nested HTML, JSON, balanced brackets — use the parser built for that format instead of a pattern that almost works.",
      blocks: [
        {
          id: "lim-1",
          type: "text",
          body: `Regex fails on anything with **nesting or recursion**:

- HTML/XML: \`<div><div>x</div></div>\` — matching the outer close needs counting depth, which regex can't do
- JSON: nested objects/arrays — same problem; use \`json.loads\`
- Balanced brackets/parens in code
- Anything where 'the last X before Y' depends on structure, not position

The rule: regex for flat patterns (emails-ish, log lines, IDs, formats). Parsers for structure. When a regex 'almost works' on HTML, it's already wrong — the fix is BeautifulSoup/html.parser, not a longer pattern.`,
        },
        {
          id: "lim-case",
          type: "realCase",
          title: "The tag stripper that ate the page",
          situation: "A sanitizer used re.sub(r'<[^>]+>', '', html) to strip tags from user content.",
          problem: "Input like `<scr<script>ipt>` produced `<script>` after stripping — the regex removed inner tags first, leaving a valid malicious tag.",
          cause: "Regex processes left-to-right without understanding nesting; removing '<scr' + 'ipt>' pieces left '<script>' assembled.",
          fix: "Parse then serialize: html.parser or BeautifulSoup decompose() script/style nodes, or bleach for sanitization. Never regex-strip HTML.",
        },
        {
          id: "lim-also",
          type: "text",
          body: `Other regex traps:

- **Catastrophic backtracking**: patterns like \`(a+)+$\` on 'aaaa...b' can hang for exponential time — nested quantifiers over overlapping classes are the classic cause. If a match takes seconds, suspect the pattern.
- **Over-validation**: trying to fully validate emails/URLs with regex — the specs are famously unruly; validate format loosely and verify by sending.
- **Readability**: a 200-char pattern is unmaintainable — use re.VERBOSE, named groups, or just write code.`,
        },
        {
          id: "q-html-regex",
          type: "question",
          ideaId: "regex-limits",
          kind: "choice",
          prompt: "What's the right tool to extract all links from an HTML page?",
          options: [
            { id: "parser", text: "An HTML parser (BeautifulSoup/html.parser)" },
            { id: "regex", text: "re.findall(r'href=\"([^\"]+)\"', html)" },
            { id: "split", text: "Split on '<a'" },
          ],
          answerId: "parser",
          why: "HTML is structured — parsers handle quoting, nesting and malformed input; regex on HTML breaks on real pages.",
          difficulty: 1,
        },
        {
          id: "q-backtracking",
          type: "question",
          ideaId: "regex-limits",
          kind: "choice",
          prompt: "A regex takes 30 seconds on a 40-char input. Likely cause?",
          options: [
            { id: "backtrack", text: "Catastrophic backtracking from nested quantifiers like (a+)+" },
            { id: "slow", text: "re is always slow" },
            { id: "size", text: "The input is too large" },
          ],
          answerId: "backtrack",
          why: "Nested quantifiers over overlapping character classes cause exponential backtracking — restructure the pattern or use possessive-style logic.",
          difficulty: 3,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "re.search for 'contains', fullmatch for strict validation, match for start-anchored",
      "r'...' raw strings always — backslashes are regex syntax",
      "re.compile at module level for patterns used in loops",
      "Groups + re.sub for extraction and transformation",
      "re.VERBOSE for complex patterns — whitespace/comments allowed",
    ],
    avoid: [
      "Regex for HTML/JSON/nested structures — use a parser",
      "Nested quantifiers ((a+)+) — catastrophic backtracking",
      "Trying to fully validate emails/URLs — validate loosely, verify by use",
      "Patterns nobody can read — prefer code when regex gets cryptic",
    ],
  },

  explain: {
    prompt: "Explain search vs match vs fullmatch, what groups capture, and why regex fails on nested HTML.",
    modelAnswer:
      "re.search scans the whole string for a match anywhere; re.match anchors at position 0; re.fullmatch requires the entire string to match — validators want fullmatch. Groups (...) capture substrings retrievable via m.group(n)/m.groups() and enable backreferences (\\1) and scoped quantifiers; (?:...) groups without capturing. re.sub replaces matches with strings or a function of the match. Regex fails on nested structures because it matches patterns, not structure — it can't count depth, so <div><div>x</div></div> defeats tag-matching patterns; HTML needs a real parser. Nested quantifiers like (a+)+ can also cause catastrophic backtracking.",
  },

  reviewQuestions: [
    {
      id: "r-fullmatch",
      ideaId: "search-vs-match",
      kind: "choice",
      prompt: "Validating that input is EXACTLY an IP-ish pattern needs:",
      options: [
        { id: "full", text: "pattern.fullmatch(s)" },
        { id: "search", text: "pattern.search(s)" },
        { id: "findall", text: "pattern.findall(s)" },
      ],
      answerId: "full",
      why: "fullmatch anchors both ends implicitly — the whole string must conform.",
      difficulty: 1,
    },
    {
      id: "r-groups",
      ideaId: "groups-capture",
      kind: "predict",
      prompt: "m = re.search(r'(\\d+)-(\\d+)', '12-34'); m.groups() =",
      options: [
        { id: "tuple", text: "('12', '34')" },
        { id: "whole", text: "'12-34'" },
        { id: "list", text: "['12-34']" },
      ],
      answerId: "tuple",
      why: "groups() returns captured groups as a tuple; group(0) is the whole match.",
      difficulty: 1,
    },
    {
      id: "r-sub-backref",
      ideaId: "groups-capture",
      kind: "predict",
      prompt: "re.sub(r'(\\w+)@', r'\\1 at ', 'bob@x.com') =",
      options: [
        { id: "ok", text: "bob at x.com" },
        { id: "raw", text: "bob@ at x.com" },
        { id: "err", text: "re.error" },
      ],
      answerId: "ok",
      why: "\\1 in the replacement inserts group 1's text.",
      difficulty: 2,
    },
    {
      id: "r-html",
      ideaId: "regex-limits",
      kind: "choice",
      prompt: "Extracting <a href> links from arbitrary HTML is best done with:",
      options: [
        { id: "parser", text: "An HTML parser" },
        { id: "regex", text: "A clever regex" },
        { id: "split", text: "String splitting" },
      ],
      answerId: "parser",
      why: "HTML is nested/structured — regex can't handle it reliably.",
      difficulty: 1,
    },
  ],

  summary: [
    "search=anywhere, match=start, fullmatch=entire string — choose deliberately",
    "Classes \\d \\w \\s ., quantifiers * + ? {m,n}, anchors ^ $ \\b",
    "(...) captures; (?:...) groups without capture; \\1 backreferences",
    "re.sub for replacement (string or function); findall/finditer for extraction",
    "re.compile once for reuse; flags IGNORECASE/MULTILINE/DOTALL/VERBOSE",
    "Regex can't parse nested structure — HTML/JSON need real parsers",
  ],

  sources: [
    { label: "Python docs: re — Regular expression operations", url: "https://docs.python.org/3/library/re.html" },
    { label: "Python docs: 6.3. re — Regular expression examples", url: "https://docs.python.org/3/howto/regex.html" },
    { label: "Regular-Expressions.info: Python tutorial", url: "https://www.regular-expressions.info/python.html" },
    { label: "Real Python: Regular Expressions in Python", url: "https://realpython.com/regex-python/" },
  ],
};
