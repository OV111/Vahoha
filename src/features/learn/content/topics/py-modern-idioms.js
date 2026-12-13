// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-modern-idioms",
  title: "match/case and the walrus operator",
  mystery: "A parser had nine nested if/elif branches checking event['type'] — each branch re-testing the same dict lookups. A refactor replaced the whole ladder with one statement and made it exhaustive-checked. What did the replacement actually guarantee that the if-chain didn't?",
  minutes: 25,
  lang: "python",
  requires: ["py-types-truthiness"],

  shortAnswer:
    "match/case (3.10+) is structural pattern matching — match on shape AND value with literals, sequences, mappings, classes, and guards; it can be exhaustive. The walrus := assigns inside expressions — useful for 'check-then-use' without a temp variable.",

  ideas: [
    { id: "match-basics", text: "match subject: + case patterns — literals, wildcards, sequences, mappings, class patterns, guards" },
    { id: "match-exhaustive", text: "case _ catches everything — without it, unmatched subjects fall through silently" },
    { id: "match-or", text: "| combines alternatives; `case [Point(x=0, y=0) | Point(x=0, y=1)]` matches either" },
    { id: "match-guard", text: "if <expr> after a pattern adds a condition — falls through to next case if false" },
    { id: "walrus", text: ":= assigns AND yields the value — `if (n := len(items)) > 0` uses n in the body" },
    { id: "walrus-scope", text: "Walrus binds in the enclosing function scope — leaks outside comprehensions' own scope" },
  ],

  misconceptions: [
    {
      id: "match-is-switch",
      belief: "match/case is just a prettier switch statement",
      correction: "match destructures structure — `case {\"type\": \"click\", \"x\": x}` binds x from the dict. It's pattern matching, not value comparison.",
    },
    {
      id: "match-fallthrough",
      belief: "case branches fall through like C switch",
      correction: "Only the FIRST matching case runs — no fallthrough. Order matters: specific patterns before `case _`.",
    },
    {
      id: "walrus-temp",
      belief: ":= creates a temporary scoped to the expression",
      correction: "The walrus binds in the enclosing scope — `if (n := f()):` leaves n usable afterward. It's assignment, not a temp.",
    },
  ],

  sections: [
    {
      id: "match",
      title: "match/case: structural pattern matching",
      simpler:
        "match/case (Python 3.10+) matches on structure, not just equality — it can destructure dicts, lists, and objects while binding values, with guards for extra conditions.",
      blocks: [
        {
          id: "m-1",
          type: "text",
          body: `Basics:\n\n\`\`\`python\ncommand = input().split()\nmatch command:\n    case ["quit"]:\n        print("bye")\n    case ["move", direction]:\n        print(f"moving {direction}")\n    case ["move", direction, steps] if steps.isdigit():\n        print(f"moving {direction} {steps}")\n    case _:\n        print("unknown")\n\`\`\`\n\nPattern vocabulary:\n\n- **Literals**: \`case 404:\`, \`case "quit":\`, \`case None:\`\n- **Capture**: \`case x:\` binds anything to x (like walrus in patterns)\n- **Wildcard**: \`case _:\` matches everything, binds nothing\n- **Sequences**: \`case [a, b]:\`, \`case (a, *rest):\` — lists/tuples, length matters unless \`*rest\`\n- **Mappings**: \`case {"type": kind, "x": x}:\` — binds values for present keys\n- **Class patterns**: \`case Point(x=0, y=y):\` — matches by attributes, positional allowed\n- **OR**: \`case "up" | "down":\`\n- **Guard**: \`case [cmd] if cmd in VALID:\` — extra condition, falls through if false\n\nRules that surprise people:\n\n- First match wins — order cases specific → general\n- No fallthrough — exactly one case body runs\n- \`match\` is NOT a switch: it inspects structure. \`case ["a", "b"]\` won't match the string "ab"\n- Subject evaluated once; patterns can't have side effects\n- Exhaustiveness isn't enforced by the language — \`case _\` is your safety net\n\nWhen match earns its place: parsing nested structures (ASTs, JSON events, protocol messages), dispatching on object shape. For simple value dispatch, if/elif is clearer.`,
        },
        {
          id: "m-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def handle(event):\n    match event:\n        case {"type": "click", "x": x, "y": y}:\n            return f"click at {x},{y}"\n        case {"type": "key", "key": k}:\n            return f"key {k}"\n        case {"type": t}:\n            return f"unknown type {t}"\n        case _:\n            return "malformed event"\n\nhandle({"type": "click", "x": 10, "y": 20})\n# 'click at 10,20' — x and y were BOUND by the pattern\n\nhandle({"type": "click", "x": 1})\n# 'malformed event' — missing 'y' fails the mapping pattern`,
        },
        {
          id: "q-match",
          type: "question",
          ideaId: "match-basics",
          kind: "choice",
          prompt: "case {\"type\": \"click\", \"x\": x}: — what does it require of the subject?",
          options: [
            { id: "shape", text: "A mapping with 'type'=='click' and an 'x' key — x gets bound to its value" },
            { id: "class", text: "An object with .type and .x attributes" },
            { id: "equal", text: "Equality with that exact dict" },
          ],
          answerId: "shape",
          why: "Mapping patterns match dict structure and bind values — extra keys are allowed, missing required keys fail.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "walrus",
      title: "The walrus operator :=",
      simpler:
        ":= assigns a value and yields it in the same expression — perfect for 'check the length, then use it' without a separate temp variable line.",
      blocks: [
        {
          id: "w-1",
          type: "text",
          body: `Walrus (3.8+) assigns inside an expression:\n\n\`\`\`python\nif (n := len(items)) > 0:\n    print(f"processing {n} items")\n\`\`\`\n\nOne line does what took three:\n\n\`\`\`python\n# before\nn = len(items)\nif n > 0:\n    process(items, n)\n\n# after\nif (n := len(items)) > 0:\n    process(items, n)\n\`\`\`\n\nCommon uses:\n\n- **while loops reading lines**: \`while (line := f.readline()):\`\n- **Comprehension filters**: \`[y for x in data if (y := transform(x))]\` — y bound in the expression\n- **Regex matches**: \`if m := pattern.search(text):\n    m.group(1)\` — avoids calling search twice\n- **Avoiding repeated calls**: \`if (result := expensive_call()) is not None:\`\n\nScope rules:\n\n- Binds in the ENCLOSING function scope — persists after the if/while\n- Inside comprehensions it binds in the containing function, NOT the comprehension's implicit scope — \`[y for x in xs if (y := f(x))]\` leaves y usable after\n- Can't rebind the loop variable in comprehensions: \`[i := x for x in xs]\` is a SyntaxError\n- Needs parens in many contexts: \`if (n := 5)\`, \`while (c := next(it, None))\` — bare \`x := 5\` at statement level is just assignment anyway\n\nStyle note: walrus shines for check-then-use. Don't use it to cram logic — \`if (x := compute()) and x.valid():\` is fine; nested walruses in one expression are a readability trap.`,
        },
        {
          id: "w-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import re\n\ntext = "order 12345 shipped"\nif m := re.search(r"order (\\d+)", text):\n    print(m.group(1))   # '12345' — search ran ONCE\n\n# while loop idiom:\nwith open("data.txt") as f:\n    while (line := f.readline()):\n        process(line)\n\n# comprehension filter: keep transformed values, drop falsy\nresults = [cleaned for raw in inputs if (cleaned := clean(raw))]`,
        },
        {
          id: "q-walrus",
          type: "question",
          ideaId: "walrus",
          kind: "find-bug",
          prompt: "matches = [m for line in lines if (m := pattern.search(line))]. Then code does `if m:` outside the comprehension — what's true?",
          options: [
            { id: "leaked", text: "m holds the LAST match found — walrus binds in function scope, not comprehension scope" },
            { id: "unbound", text: "NameError — m doesn't exist outside" },
            { id: "first", text: "m holds the first match" },
          ],
          answerId: "leaked",
          why: "Walrus in a comprehension binds in the enclosing function scope — m survives with the last truthy value.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "practice",
      title: "Parsing a config file: match + walrus together",
      simpler:
        "Real parsers combine both: match destructures each line's shape, walrus captures regex groups inline.",
      blocks: [
        {
          id: "p-1",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import re\n\ndef parse_line(line: str) -> dict | None:\n    match line.strip().split(None, 1):\n        case []:\n            return None\n        case ["#", *_]:\n            return None                     # comment\n        case ["set", rest] if (m := re.match(r"(\\w+)=(.+)", rest)):\n            return {"op": "set", "key": m.group(1), "val": m.group(2)}\n        case ["get", key]:\n            return {"op": "get", "key": key}\n        case _:\n            return {"op": "unknown", "raw": line}\n\nfor line in open("config.txt"):\n    if cfg := parse_line(line):\n        dispatch(cfg)`,
        },
        {
          id: "p-anatomy",
          type: "text",
          body: `Why this reads well:\n\n- \`match ... split()\` — destructures tokens by position; \`*_\` swallows comment text\n- \`case ["set", rest] if (m := ...)\` — pattern matches shape, guard validates format AND binds the regex match for the body\n- \`case _\` — unknown lines become data instead of crashing\n- \`if cfg := parse_line(line)\` — skips None results without a temp\n\nThe if-chain version needed nested conditions re-checking \`parts[0] == "set"\` then re-matching the regex — match binds once, guard filters once.`,
        },
        {
          id: "q-practice",
          type: "question",
          ideaId: "match-guard",
          kind: "choice",
          prompt: "In `case [\"set\", rest] if (m := re.match(...)):` — when the regex fails to match, what happens?",
          options: [
            { id: "fallthrough", text: "Guard is False → falls through to the next case (eventually case _)" },
            { id: "error", text: "MatchError raised" },
            { id: "none", text: "Returns None automatically" },
          ],
          answerId: "fallthrough",
          why: "A failed guard moves to the next case — that's how 'shape matches but content invalid' is handled.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "match/case for structural dispatch: parsed input, event handling, AST walking",
      "Guards for 'shape matches AND condition holds' in one case",
      "Walrus for check-then-use: regex matches, readline loops, computed conditions",
      "case _ as the explicit fallback — makes exhaustiveness visible",
    ],
    avoid: [
      "match for simple value equality — if/elif is clearer",
      "Walrus to hide multi-step logic in one expression",
      "Relying on match for exhaustiveness — the language doesn't enforce it",
      "Walrus rebinding comprehension loop variables — SyntaxError",
    ],
  },

  explain: {
    prompt: "Explain what makes match/case different from a switch statement, the walrus operator's scope rules, and when each idiom earns its place.",
    modelAnswer:
      "match/case (3.10+) is structural pattern matching, not a switch: patterns destructure the subject — literals match values, sequences match lists/tuples by shape, mappings bind dict values to names, class patterns match by attributes — and `if` guards add conditions. First match wins, there's no fallthrough, and unmatched subjects fall through silently unless `case _` catches them. The walrus := (3.8+) assigns inside an expression and yields the value, perfect for check-then-use: `while (line := f.readline()):`, `if m := pattern.search(text):`, comprehension filters. Crucially, walrus binds in the enclosing function scope — inside a comprehension it leaks out with the last value. Use match when dispatching on data shape (parsers, events); use walrus when a value is needed for both a condition and the body; keep if/elif for plain value comparisons.",
  },

  reviewQuestions: [
    {
      id: "r-match",
      ideaId: "match-basics",
      kind: "choice",
      prompt: "match/case differs from switch because it:",
      options: [
        { id: "structural", text: "Matches structure and binds values — destructures dicts/sequences/objects" },
        { id: "faster", text: "Runs faster" },
        { id: "safer", text: "Is enforced exhaustive" },
      ],
      answerId: "structural",
      why: "Patterns inspect shape, not just equality — and exhaustiveness isn't enforced.",
      difficulty: 2,
    },
    {
      id: "r-walrus",
      ideaId: "walrus",
      kind: "choice",
      prompt: "`if (n := len(items)) > 0:` — after the if, n is:",
      options: [
        { id: "bound", text: "Bound in function scope — usable afterward" },
        { id: "temp", text: "A temporary that disappears" },
        { id: "error", text: "A syntax error without parens elsewhere" },
      ],
      answerId: "bound",
      why: "Walrus is real assignment in enclosing scope — parens are just grouping.",
      difficulty: 1,
    },
    {
      id: "r-guard",
      ideaId: "match-guard",
      kind: "choice",
      prompt: "A case pattern matches but its `if` guard is False:",
      options: [
        { id: "next", text: "Evaluation continues to the next case" },
        { id: "body", text: "The body still runs" },
        { id: "error", text: "MatchError raised" },
      ],
      answerId: "next",
      why: "Guards filter — a False guard means 'try the next pattern'.",
      difficulty: 2,
    },
    {
      id: "r-fallthrough",
      ideaId: "match-exhaustive",
      kind: "choice",
      prompt: "Unlike C switch, Python match/case:",
      options: [
        { id: "nofall", text: "Runs only the first matching case — no fallthrough" },
        { id: "fall", text: "Falls through by default" },
        { id: "enforced", text: "Requires case _ always" },
      ],
      answerId: "nofall",
      why: "One case body executes; case _ is a convention for the fallback, not a requirement.",
      difficulty: 1,
    },
  ],

  summary: [
    "match/case = structural pattern matching — binds values while matching shape",
    "First match wins, no fallthrough, guards filter further",
    "case _ is the explicit fallback — exhaustiveness is on you",
    ":= assigns inside expressions — check-then-use without temp lines",
    "Walrus binds in enclosing function scope — even inside comprehensions",
  ],

  sources: [
    { label: "Python docs: match statement", url: "https://docs.python.org/3/reference/compound_stmts.html#the-match-statement" },
    { label: "Python docs: assignment expressions (walrus)", url: "https://docs.python.org/3/reference/expressions.html#assignment-expressions" },
    { label: "PEP 634 — Structural Pattern Matching", url: "https://peps.python.org/pep-0634/" },
    { label: "Real Python: Structural Pattern Matching", url: "https://realpython.com/structural-pattern-matching/" },
  ],
};
