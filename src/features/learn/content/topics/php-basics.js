import { text, question, compare, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, source, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable: false,
  ...(caption ? { caption } : {}),
});

export default {
  topicId: "php-basics",
  title: "PHP basics: variables, types, strings, and match",
  mystery:
    "A PHP script checks if($count == '0') and it passes even when $count is the string 'abc' — because PHP silently converts types during comparison. The bug shipped to production. What rule of PHP's type system caused it?",
  minutes: 20,
  lang: "php",
  requires: [],

  shortAnswer:
    "PHP variables start with $, are loosely typed by default, and can change type mid-script — comparisons juggle types unless you use ===. Scalars (int, float, string, bool) plus array and null cover most data. match (PHP 8.0) is a strict expression switch; declare(strict_types=1) and type hints make types predictable.",

  ideas: [
    { id: "dollar-vars", text: "$ prefix on every variable; no declaration needed — assignment creates it" },
    { id: "scope", text: "Function scope only: variables inside a function don't see outer $vars; global keyword or parameters to share" },
    { id: "type-juggling", text: "== compares after type conversion; === compares value AND type — always prefer ===" },
    { id: "scalars", text: "int, float, string, bool, null are scalars; array and object are compound; PHP has no separate char type" },
    { id: "match", text: "match (PHP 8.0) is an expression returning a value, uses strict === comparison, no fallthrough" },
    { id: "strict-types", text: "declare(strict_types=1) makes scalar type hints strict; without it PHP coerces arguments" },
  ],

  misconceptions: [
    {
      id: "declare-vars",
      belief: "PHP variables must be declared with a type first",
      correction: "PHP creates a variable on first assignment — $x = 5 declares it. Types are checked at runtime, not compile time.",
    },
    {
      id: "eq-vs-eqeq",
      belief: "== and === are interchangeable",
      correction: "== converts types before comparing: 'abc' == 0 was true in PHP < 8 (string converted to 0). === never converts — always use it.",
    },
    {
      id: "match-switch",
      belief: "match is just a prettier switch",
      correction: "match is an expression (returns a value), compares with strict ===, and has no fallthrough or break.",
    },
    {
      id: "global-scope",
      belief: "Variables in functions can see outer variables",
      correction: "PHP functions have their own scope — outer $vars are invisible inside unless passed or declared global/static.",
    },
  ],

  sections: [
    {
      id: "variables-scope",
      title: "Variables, scope, and constants",
      simpler:
        "A PHP variable is a name tag starting with $ that you stick on any value. Inside a function, PHP builds a fresh room — the names outside are invisible unless you carry them in.",
      blocks: [
        text(
          "vars-1",
          `Every variable starts with \`$\` and needs no declaration:

\`\`\`php
<?php
$count = 42;          // int, created by assignment
$name = "Ada";        // string
$isAdmin = true;      // bool
$price = 9.99;        // float
$nothing = null;      // null
\`\`\`

**Scope**: functions (and methods) get their own variable space. Outer variables are NOT visible inside:

\`\`\`php
$tax = 0.2;

function total($price) {
    return $price * 1.2; // $tax not visible here — hardcoded instead
}

function totalWithTax($price, $tax) {  // pass it in
    return $price * (1 + $tax);
}
\`\`\`

\`global $tax;\` inside a function reaches the global — but it couples code; prefer parameters. \`static $count;\` inside a function keeps its value between calls.

**Constants**: \`const MAX = 100;\` or \`define('MAX', 100);\` — immutable, global. PHP 8.1+ allows \`final const\`.`,
        ),
        code(
          "scope-code",
          "php",
          `<?php
$rate = 0.2;

function withGlobal() {
    global $rate;            // reaches the global $rate
    return $rate;
}

function withParam(float $price, float $rate) {  // better: pass it
    return $price * (1 + $rate);
}

function counter() {
    static $n = 0;           // persists across calls
    return ++$n;
}

echo counter(); // 1
echo counter(); // 2 — $n remembered`,
          "global reaches outside scope; static persists between calls",
        ),
        question(
          "scope-q",
          "scope",
          "Inside a function, a $variable defined outside is…",
          {
            invisible: "Invisible — functions have their own scope; pass it or use global",
            visible: "Visible automatically",
            error: "A compile error",
          },
          "invisible",
          "PHP functions don't see outer variables — that's why global $x or parameters exist.",
        ),
        question(
          "const-q",
          "dollar-vars",
          "const MAX = 100 differs from $max = 100 because…",
          {
            immutable: "const is immutable and global; $max is a changeable local",
            same: "They're the same",
            faster: "const is faster",
          },
          "immutable",
          "Constants can't be reassigned and are always global; variables are mutable and scoped.",
        ),
        realCase(
          "tax-bug",
          "The tax that silently vanished",
          "A pricing function used $tax inside but forgot it was out of scope — returned price * 1.2 hardcoded.",
          "Tax rate change in config didn't affect totals — customers undercharged.",
          "Function scope hid $tax; the hardcoded 1.2 became stale.",
          "Passed $tax as a parameter — now the config value actually flows through.",
        ),
      ],
    },
    {
      id: "types",
      title: "Types and type juggling",
      simpler:
        "PHP is a shapeshifter — '5' + 2 becomes 7, 'abc' == 0 was once true. It guesses what you mean. === turns off the guessing and demands an exact match.",
      blocks: [
        text(
          "types-1",
          `**Scalar types**: \`int\`, \`float\`, \`string\`, \`bool\`, \`null\`. Compound: \`array\`, \`object\`. PHP has no char type — single chars are strings.

**Type juggling** — PHP converts types silently in loose contexts:

\`\`\`php
'5' + 2        // 7 — string converted to int
true + true    // 2 — bools to ints
'abc' == 0     // PHP < 8: TRUE (!); PHP 8+: false
0 == 'abc'     // PHP < 8: true — string → 0
\`\`\`

**The fix**: \`===\` compares type AND value with no conversion:

\`\`\`php
0 === '0'    // false — int vs string
0 == '0'     // true  — converted first
\`\`\`

**Type declarations**: \`function add(int $a, int $b): int\` — with \`declare(strict_types=1)\` at the top of the file, wrong types throw TypeError instead of coercing. Without it, PHP coerces '5' → 5 silently.`,
        ),
        code(
          "juggle-code",
          "php",
          `<?php
declare(strict_types=1); // file-level: strict type hints

function add(int $a, int $b): int {
    return $a + $b;
}

add(2, 3);        // 5
add('2', '3');    // TypeError! strict_types=1 rejects strings
// Without the declare, PHP coerces '2'→2 and returns 5 silently.

// Loose comparison traps:
var_dump(0 == 'abc');   // PHP 8+: false (was true before 8.0!)
var_dump('1e3' == '1000'); // juggling hell — use ===`,
          "strict_types makes hints strict; === stops silent conversion",
        ),
        compare(
          "loose-vs-strict",
          `if ($id == 0) { ... }   // 'abc' == 0, '' == 0 surprises`,
          `if ($id === 0) { ... }  // only real int 0 matches`,
          "== converts both sides to a common type before comparing — the source of classic PHP bugs. === compares without conversion.",
        ),
        question(
          "juggle-q",
          "type-juggling",
          "'5' + 2 in PHP evaluates to…",
          {
            seven: "7 — the string is converted to int",
            error: "TypeError",
            concat: "'52'",
          },
          "seven",
          "Arithmetic operators trigger type juggling — '5' becomes 5. String concatenation uses . not +.",
        ),
        question(
          "strict-q",
          "strict-types",
          "declare(strict_types=1) does what?",
          {
            strict: "Makes scalar type declarations reject coercible values with TypeError",
            readonly: "Makes variables immutable",
            types: "Enables types",
          },
          "strict",
          "Without it PHP coerces '5' to 5 for int params; with it, wrong types throw TypeError.",
        ),
        realCase(
          "loose-compare",
          "The admin check that let everyone in",
          "Code checked $role == 0 for 'not admin' — and $role came from a form as string '0'.",
          "Every user with role '0' string passed the check — including strings that juggled to 0.",
          "== compared after conversion; '0' and 0 matched, and '' == 0 too in older PHP.",
          "Switched to === and added strict_types=1 — type and value must match exactly now.",
        ),
      ],
    },
    {
      id: "strings-match",
      title: "Strings, output, and match",
      simpler:
        "Strings are byte sequences — PHP doesn't care about letters vs bytes unless you ask. match is a switch that returns a value and refuses to guess types.",
      blocks: [
        text(
          "strings-1",
          `**Strings**: PHP strings are byte arrays — \`strlen($s)\` counts BYTES, not characters. For UTF-8 text use \`mb_strlen($s, 'UTF-8')\`.

\`\`\`php
$name = "O'Brien";
echo "Hello, $name";          // interpolation
echo 'Hello, ' . $name;      // concatenation with .
printf("%s is %d years old", $name, $age);
\`\`\`

**Heredoc/nowdoc** for multi-line strings:

\`\`\`php
$sql = <<<SQL
SELECT * FROM users
WHERE active = 1
SQL;
\`\`\`

**match (PHP 8.0)** — an expression, not a statement:

\`\`\`php
$label = match ($status) {
    'active'   => 'Running',
    'paused'   => 'On hold',
    'archived' => 'Done',
    default    => 'Unknown',
};
echo $label; // 'Running' — match RETURNS a value
\`\`\`

Differences from switch: returns a value, compares with **===** (strict), **no fallthrough**, **no break**, throws \`UnhandledMatchError\` if nothing matches and no default.`,
        ),
        code(
          "match-code",
          "php",
          `<?php
function planPrice(string $plan): int {
    return match ($plan) {
        'free'  => 0,
        'pro'   => 999,
        'team'  => 2999,
        default => throw new InvalidArgumentException("bad plan"),
    };
}

// 'pro' returns 999 — an expression you can return directly.
// switch couldn't do this; it only executes statements.

// String gotchas:
$len = strlen("héllo");        // 6 bytes, not 5 chars!
$chars = mb_strlen("héllo");   // 5 — use mb_* for UTF-8
$first = $s[0];                 // byte access, not char`,
          "match returns values with strict ===; mb_* for real character counts",
        ),
        question(
          "match-q",
          "match",
          "match differs from switch because it…",
          {
            expr: "Is an expression returning a value, uses strict ===, no fallthrough/break",
            same: "Is identical to switch",
            loose: "Uses loose == comparison",
          },
          "expr",
          "match evaluates to a value (can return it, assign it), compares strictly, and has no fallthrough — missing a case throws UnhandledMatchError without default.",
        ),
        question(
          "strlen-q",
          "scalars",
          "strlen('héllo') returns 6 because…",
          {
            bytes: "PHP strings are byte arrays — é is 2 bytes in UTF-8; use mb_strlen for chars",
            bug: "It's a bug",
            chars: "It counts characters",
          },
          "bytes",
          "strlen counts bytes; é in UTF-8 is 2 bytes. mb_strlen($s, 'UTF-8') counts real characters.",
        ),
        realCase(
          "match-fallthrough",
          "The pricing bug switch couldn't prevent",
          "A switch on plan names had a missing break — 'pro' fell through to 'team' pricing.",
          "Pro customers got charged team prices for months.",
          "switch fallthrough: missing break executed the next case's code.",
          "Rewrote as match — expressions can't fall through, and strict === caught a case-sensitivity bug too.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Every PHP file starts here — $vars, scope, types",
      "=== for all comparisons — == juggling causes subtle bugs",
      "declare(strict_types=1) in files with type hints",
      "match for value-returning dispatch (PHP 8.0+)",
      "mb_* functions for UTF-8 text; plain strlen counts bytes",
    ],
    avoid: [
      "== or != in new code — always === / !==",
      "global $x to share state — pass parameters instead",
      "Relying on coercion — strict_types surfaces bugs early",
      "switch for value selection — use match",
    ],
  },

  explain: {
    prompt: "Explain PHP's variable scope, the difference between == and ===, and what match does that switch can't.",
    modelAnswer:
      "PHP variables start with $ and are created on assignment without declaration. Functions have isolated scope — outer variables are invisible inside unless passed as parameters, declared global, or static (which persists between calls). Constants via const are immutable and global. == compares after type juggling (converting both sides), which produces surprises like 'abc' == 0 in older PHP; === compares type and value exactly and should always be used. declare(strict_types=1) makes scalar type hints reject coercion with TypeError. match (PHP 8.0) is an expression that returns a value, compares strictly with ===, has no fallthrough or break, and throws UnhandledMatchError when nothing matches without a default.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-scope",
      "scope",
      "A variable defined outside a function is inside it…",
      {
        invisible: "Invisible — functions have their own scope",
        visible: "Visible",
        global: "Always global",
      },
      "invisible",
      "PHP functions isolate scope — outer $vars aren't visible; pass them or use global/static.",
    ),
    reviewQuestion(
      "rq-eqeqeq",
      "type-juggling",
      "0 === '0' evaluates to…",
      {
        false: "false — different types, === doesn't convert",
        true: "true — they look equal",
        error: "Error",
      },
      "false",
      "=== requires same type AND value. 0 == '0' is true because == converts first.",
    ),
    reviewQuestion(
      "rq-juggle",
      "type-juggling",
      "'5' + 2 in PHP gives…",
      {
        seven: "7 — string coerced to int",
        error: "TypeError",
        string: "'52'",
      },
      "seven",
      "Arithmetic triggers type juggling — '5' becomes 5.",
    ),
    reviewQuestion(
      "rq-strict",
      "strict-types",
      "declare(strict_types=1) makes type hints…",
      {
        strict: "Reject wrong types with TypeError instead of coercing",
        optional: "Optional",
        doc: "Documentation only",
      },
      "strict",
      "Without it PHP coerces '5'→5 for int params; strict_types throws TypeError.",
    ),
    reviewQuestion(
      "rq-match",
      "match",
      "match is different from switch because…",
      {
        expr: "It's an expression returning a value, strict ===, no fallthrough",
        same: "Same thing",
        loose: "Uses ==",
      },
      "expr",
      "match returns values, compares strictly, no fallthrough/break; missing case throws UnhandledMatchError.",
    ),
    reviewQuestion(
      "rq-mb",
      "scalars",
      "strlen vs mb_strlen on UTF-8 text…",
      {
        byteschars: "strlen counts bytes; mb_strlen counts characters",
        same: "Same",
        mbbug: "mb_strlen is buggy",
      },
      "byteschars",
      "PHP strings are bytes — é is 2 bytes. mb_* functions handle UTF-8 characters.",
    ),
  ],

  summary: [
    "$ prefix, no declaration — assignment creates variables.",
    "Functions have isolated scope — use params, global, or static.",
    "== juggles types; === compares strictly — always use ===.",
    "declare(strict_types=1) makes scalar hints reject coercion.",
    "match (8.0) is a strict expression with no fallthrough.",
    "Strings are byte arrays — mb_* for UTF-8 character counts.",
    "const is immutable and global; $vars are mutable and scoped.",
    "Type juggling caused classic bugs — 'abc' == 0 in PHP < 8.",
  ],

  sources: [
    { label: "PHP manual: Variables", url: "https://www.php.net/manual/en/language.variables.basics.php" },
    { label: "PHP manual: Type declarations", url: "https://www.php.net/manual/en/language.types.declarations.php" },
    { label: "PHP manual: match expression", url: "https://www.php.net/manual/en/control-structures.match.php" },
    { label: "PHP manual: String functions", url: "https://www.php.net/manual/en/ref.strings.php" },
    { label: "PHP.Watch: PHP 8 match", url: "https://php.watch/versions/8.0/match-expression" },
  ],
};
