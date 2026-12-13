// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-strings",
  title: "Strings and f-strings",
  mystery: "A welcome email greeted every user as \"Hi {'name'}\". The braces shipped to production. What did the template engine actually receive?",
  minutes: 25,
  lang: "python",
  requires: ["py-core-collections"],

  shortAnswer:
    "Strings are immutable sequences of characters. Build dynamic text with f-strings: prefix f and put expressions in {curly braces}. Format numbers and padding with the spec after a colon, and escape literal braces by doubling them.",

  ideas: [
    { id: "fstring-basic", text: "f\"...{expr}...\" embeds any expression's value directly into the string" },
    { id: "format-spec", text: "{expr:spec} controls width, alignment, precision and thousands separators" },
    { id: "braces-escape", text: "Literal braces need doubling: {{ and }}; single braces always start an expression" },
    { id: "conversion-flags", text: "{expr!r}, {expr!s}, {expr!a} choose repr, str or ascii conversion" },
    { id: "methods-not-format", text: "split, join, strip, replace, startswith and friends transform strings; they return new strings" },
  ],

  misconceptions: [
    {
      id: "percent-format",
      belief: "the old % and .format() styles are equally good",
      correction: "f-strings are faster, shorter and show the expression inline. Use % or .format() only when interfacing with code that requires them (e.g. logging lazy args).",
    },
    {
      id: "braces-literal",
      belief: "{name} in a plain string prints the name's value",
      correction: "Without the f prefix, braces are literal characters. f\"{name}\" interpolates; \"{name}\" prints the braces.",
    },
    {
      id: "join-plus",
      belief: "building strings with + in a loop is fine",
      correction: "Each + creates a new string, so a loop is O(n²). Use ''.join(parts), which copies once.",
    },
  ],

  sections: [
    {
      id: "fstring",
      title: "f-strings: expressions inside text",
      simpler:
        "A mail merge: the template has blanks, and each {name} gets filled with the person's actual name before the letter goes out.",
      blocks: [
        {
          id: "fstring-1",
          type: "text",
          body: `An **f-string** is a normal string with an \`f\` in front: \`f"Hello, {name}!"\`. Everything inside \`{...}\` is a Python expression evaluated at runtime and converted with \`str()\`. You can put any expression there, including method calls and arithmetic.

The \`f\` is the whole trick. \`"{name}"\` without it prints the literal braces — which is exactly the production bug in the mystery. Triple-quoted f-strings (\`f"""..."""\`) work for multi-line templates, and you can reuse the same quote style inside the braces: \`f"{d['key']}".`,
        },
        {
          id: "fstring-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `name = "Ada"
age = 36

print(f"Hello, {name}!")                 # prints: Hello, Ada!
print(f"Next year: {age + 1}")           # prints: Next year: 37
print(f"{'no f prefix'}")                # prints: no f prefix
print("{name}")                          # prints: {name}  (literal!)`,
        },
        {
          id: "fstring-debug",
          type: "code",
          lang: "python",
          runnable: false,
          source: `x = 42
y = [1, 2]

print(f"{x=}")    # prints: x=42
print(f"{y=}")    # prints: y=[1, 2]
# the = suffix shows the expression text next to its value`,
        },
        {
          id: "q-fstring",
          type: "question",
          ideaId: "fstring-basic",
          kind: "predict",
          prompt: "What does this print?",
          code: `total = 9
print(f"Total: {total:.2f} USD")`,
          options: [
            { id: "two", text: "Total: 9.00 USD" },
            { id: "nine", text: "Total: 9 USD" },
            { id: "err", text: "ValueError" },
          ],
          answerId: "two",
          why: "`:.2f` formats the value with two decimals. total is an int, and int supports float formatting specs.",
          difficulty: 1,
        },
        {
          id: "q-no-f",
          type: "question",
          ideaId: "braces-escape",
          kind: "find-bug",
          prompt: "AI generated this email template. What reaches the user?",
          code: `name = "Ada"
msg = "Hi {name}, welcome!"
print(msg)`,
          options: [
            { id: "literal", text: "Hi {name}, welcome!" },
            { id: "ada", text: "Hi Ada, welcome!", misconceptionId: "braces-literal" },
            { id: "err", text: "NameError", misconceptionId: "braces-literal" },
          ],
          answerId: "literal",
          why: "Without the f prefix the braces are literal text. Fix: msg = f\"Hi {name}, welcome!\".",
          difficulty: 1,
        },
      ],
    },
    {
      id: "format",
      title: "Format specs: width, precision, separators",
      simpler:
        "The part after the colon is a stencil: how wide, which side, how many decimals, thousands commas.",
      blocks: [
        {
          id: "format-1",
          type: "text",
          body: `After the colon inside the braces you write a **format spec**: \`{value:spec}\`. The mini-language covers:

- fill/align: \`{x:>10}\` right-align in 10 chars, \`{x:<10}\` left, \`{x:^10}\` center, \`{x:0>5}\` pad with zeros
- precision: \`{x:.2f}\` two decimals, \`{x:.3}\` three significant digits
- thousands: \`{x:,}\` → \`1,234,567\`
- type: \`f\` float, \`d\` int, \`s\` string, \`%\` percentage, \`x\` hex
- dates: \`{d:%Y-%m-%d}\` via \`datetime\` objects

Specs compose: \`{price:>12,.2f}\` gives a right-aligned, comma-separated, two-decimal number.`,
        },
        {
          id: "format-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `price = 1234567.891
pct = 0.256
name = "Ada"

print(f"{price:,.2f}")        # prints: 1,234,567.89
print(f"{pct:.1%}")           # prints: 25.6%
print(f"|{name:<8}|")         # prints: |Ada     |
print(f"|{name:>8}|")         # prints: |     Ada|
print(f"{255:#x}")            # prints: 0xff`,
        },
        {
          id: "format-flags",
          type: "code",
          lang: "python",
          runnable: false,
          source: `s = "hi"
obj = {"a": 1}

print(f"{s!r}")     # prints: 'hi'   (repr: quotes visible)
print(f"{s!s}")     # prints: hi     (str, the default)
print(f"{obj!a}")   # prints: {'a': 1} (ascii-safe repr)
# !r is the debugging favorite: it shows exactly what the object is`,
        },
        {
          id: "q-spec",
          type: "question",
          ideaId: "format-spec",
          kind: "predict",
          prompt: "What does this print?",
          code: `n = 7
print(f"{n:03d} {n:#06x}")`,
          options: [
            { id: "ok", text: "007 0x0007" },
            { id: "plain", text: "007 7" },
            { id: "err", text: "ValueError" },
          ],
          answerId: "ok",
          why: "03d pads the int to width 3 with zeros → 007. #06x gives hex with 0x prefix padded to width 6 → 0x0007.",
          difficulty: 2,
        },
        {
          id: "q-braces",
          type: "question",
          ideaId: "braces-escape",
          kind: "predict",
          prompt: "What does this print?",
          code: `print(f"{{literal}} {1+1}")`,
          options: [
            { id: "ok", text: "{literal} 2" },
            { id: "err", text: "SyntaxError" },
            { id: "dbl", text: "{{literal}} 2" },
          ],
          answerId: "ok",
          why: "Doubled braces {{ }} emit one literal brace. Single braces still evaluate expressions.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "methods",
      title: "String methods and building strings",
      simpler:
        "Strings are immutable, so every method hands back a new string. To build many pieces, collect them in a list and join once.",
      blocks: [
        {
          id: "methods-1",
          type: "text",
          body: `The workhorse methods: \`s.split(sep)\` → list, \`sep.join(parts)\` → string, \`s.strip()/lstrip()/rstrip()\` → trimmed copy, \`s.replace(old, new)\`, \`s.startswith()/endswith()\`, \`s.lower()/upper()/title()/capitalize()\`, \`s.find(sub)\` (-1 if missing) vs \`s.index(sub)\` (raises), \`s.count(sub)\`, \`s.zfill(n)\`, \`s.isdigit()/isalpha()/isspace()\`.

Two rules: methods never modify in place (strings are immutable), and \`+\` in a loop is O(n²) — accumulate in a list and \`''.join(parts)\` once.`,
        },
        {
          id: "methods-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `csv = "a,b,,c"
print(csv.split(","))                 # prints: ['a', 'b', '', 'c']
print(",".join(["x", "y", "z"]))      # prints: x,y,z

s = "  Hi There  "
print(s.strip().lower())           # prints: hi there
print("file.txt".endswith(".txt"))    # prints: True
print("abc".find("b"), "abc".find("z"))  # prints: 1 -1
print("007".zfill(5))                 # prints: 00007`,
        },
        {
          id: "methods-join",
          type: "code",
          lang: "python",
          runnable: false,
          source: `parts = []
for i in range(5):
    parts.append(f"item-{i}")

result = " ".join(parts)
print(result)   # prints: item-0 item-1 item-2 item-3 item-4

# vs the quadratic way:
# out = ""
# for p in parts: out += p + " "   # new string every iteration`,
        },
        {
          id: "methods-case",
          type: "realCase",
          title: "The CSV exporter that took a minute",
          situation: "An export job built each row with `row = row + ',' + field` inside nested loops over 200k cells.",
          problem: "Export time grew quadratically: 50k rows took 8 seconds, 200k rows took over a minute.",
          cause: "Strings are immutable; every += copied the whole row built so far. Total work was proportional to the square of the row length.",
          fix: "Accumulate fields in a list per row and ','.join(fields) once. Same output, linear time.",
        },
        {
          id: "q-join",
          type: "question",
          ideaId: "methods-not-format",
          kind: "choice",
          prompt: "Why is ''.join(parts) faster than s += p in a loop?",
          options: [
            { id: "once", text: "join allocates the result once; += copies the growing string every iteration" },
            { id: "builtin", text: "join is written in C so it is always faster", misconceptionId: "join-plus" },
            { id: "same", text: "There is no difference for short strings", misconceptionId: "join-plus" },
          ],
          answerId: "once",
          why: "Immutability means each += creates a new string and copies everything. join measures once and copies once, making it O(total size) instead of O(n²).",
          difficulty: 2,
        },
        {
          id: "q-strip",
          type: "question",
          ideaId: "methods-not-format",
          kind: "predict",
          prompt: "What does this print?",
          code: `s = "a,b,c"
print(s.split(","), len(s.split(",")))`,
          options: [
            { id: "ok", text: "['a', 'b', 'c'] 3" },
            { id: "chars", text: "['a', ',', 'b', ',', 'c'] 5" },
            { id: "str", text: "a,b,c 5" },
          ],
          answerId: "ok",
          why: "split(',') breaks on the separator and drops it, returning the fields.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "f-strings for all interpolated text; {x=}, {x:>10}, {x:,.2f}, {x!r} cover most needs",
      "str.format or % only for API compatibility (e.g. logging)",
      "''.join(list) to assemble strings in loops",
      "Explicit methods (split, strip, replace) instead of regex for simple cases",
    ],
    avoid: [
      "Plain \"...{name}...\" strings that print literal braces",
      "String concatenation with + inside loops",
      "f-strings inside logging calls where lazy % args matter",
    ],
  },

  explain: {
    prompt: "Users saw 'Hi {name}' in emails. Explain the bug and the modern way to build the message.",
    modelAnswer:
      "The template was a plain string, so {name} was literal text — interpolation only happens in f-strings (or str.format / %). The fix is msg = f\"Hi {name}, welcome!\". Inside the braces any expression works, and a colon adds a format spec like {price:,.2f} or {pct:.1%}; {x=} prints the expression and value for debugging, and {{ }} emits literal braces. For assembling text in loops, collect pieces in a list and use ''.join(parts) once — repeated += copies the whole string each time and turns linear work quadratic.",
  },

  reviewQuestions: [
    {
      id: "r-fstring-expr",
      ideaId: "fstring-basic",
      kind: "predict",
      prompt: "What does this print?",
      code: `a = 2
b = 3
print(f"{a*b} {'ok' if a < b else 'no'}")`,
      options: [
        { id: "ok", text: "6 ok" },
        { id: "raw", text: "{a*b} ok", misconceptionId: "braces-literal" },
        { id: "err", text: "SyntaxError" },
      ],
      answerId: "ok",
      why: "Braces hold arbitrary expressions, including arithmetic and conditional expressions.",
      difficulty: 1,
    },
    {
      id: "r-pad",
      ideaId: "format-spec",
      kind: "predict",
      prompt: "What does this print?",
      code: `print(f"{'ab':^6}|")`,
      options: [
        { id: "ok", text: "  ab  |" },
        { id: "left", text: "ab    |" },
        { id: "err", text: "ValueError" },
      ],
      answerId: "ok",
      why: "^ centers in width 6: two spaces, 'ab', two spaces.",
      difficulty: 2,
    },
    {
      id: "r-repr",
      ideaId: "conversion-flags",
      kind: "choice",
      prompt: "You are debugging and want to see exactly what type and quotes a value has. Which conversion?",
      options: [
        { id: "repr", text: "{value!r}" },
        { id: "str", text: "{value!s}" },
        { id: "ascii", text: "{value!a}" },
      ],
      answerId: "repr",
      why: "!r uses repr(), which shows quotes and the exact type-ish form; !s is plain str(); !a is ascii-safe repr.",
      difficulty: 1,
    },
    {
      id: "r-find-vs-index",
      ideaId: "methods-not-format",
      kind: "choice",
      prompt: "You need the position of a substring that might be absent, and -1 is fine. Which method?",
      options: [
        { id: "find", text: "s.find(sub)" },
        { id: "index", text: "s.index(sub)" },
        { id: "count", text: "s.count(sub)" },
      ],
      answerId: "find",
      why: "find returns -1 when missing; index raises ValueError; count returns occurrences.",
      difficulty: 1,
    },
  ],

  summary: [
    "f-strings embed expressions in {} — the f prefix is what makes interpolation happen",
    "{x:spec} formats: width/alignment, precision, thousands separators, type codes",
    "{{ }} emits literal braces; {x=} prints expression and value for debugging",
    "String methods return new strings; strings are immutable",
    "Build strings in loops with a list + ''.join(), never +=",
  ],

  sources: [
    { label: "Python docs: f-strings (Formatted string literals)", url: "https://docs.python.org/3/reference/lexical_analysis.html#f-strings" },
    { label: "Python docs: Format String Syntax", url: "https://docs.python.org/3/library/string.html#format-string-syntax" },
    { label: "Python docs: String methods", url: "https://docs.python.org/3/library/stdtypes.html#string-methods" },
    { label: "Real Python: F-strings", url: "https://realpython.com/python-f-strings/" },
  ],
};
