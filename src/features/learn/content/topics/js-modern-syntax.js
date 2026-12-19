// Same shape as react-code-splitting.js (learn_topics).
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "js-modern-syntax",
  title: "Modern syntax: ?., ??, at() and friends",
  mystery: "A settings page kept resetting the user's volume to 50 — even when they had deliberately set it to 0. The fallback looked correct. Which operator lied, and what value did it treat as missing?",
  minutes: 30,
  lang: "js",
  requires: ["js-coercion-equality", "js-array-methods"],

  shortAnswer:
    "?. reads a property only when the base isn't null or undefined, and skips the rest of the chain. ?? falls back only on null or undefined, unlike || which also catches 0, \"\" and false. at() indexes from the end with negatives, Object.hasOwn checks own keys safely, toSorted/toReversed/toSpliced/with copy instead of mutating, and Object.groupBy/Map.groupBy group items by a key.",

  ideas: [
    { id: "optional-chain", text: "?. short-circuits the whole chain only on null or undefined; each level needs its own ?. to stay safe" },
    { id: "nullish-vs-or", text: "?? falls back only on null/undefined; || also treats 0, \"\", false and NaN as missing" },
    { id: "at-negative", text: "at() takes negative indexes, so arr.at(-1) is the last element; it works on arrays and strings" },
    { id: "hasown", text: "Object.hasOwn checks own properties only, immune to the prototype chain and to a shadowed hasOwnProperty" },
    { id: "non-mutating", text: "toSorted, toReversed, toSpliced and with return a new array instead of changing the original" },
    { id: "groupby", text: "Object.groupBy and Map.groupBy group items by a callback's key; check Baseline before shipping" },
  ],

  misconceptions: [
    {
      id: "chain-all-falsy",
      belief: "?. protects against every falsy value",
      correction: "It only short-circuits on null and undefined. If the base is 0, \"\" or false, the chain continues and reading a property can still throw.",
    },
    {
      id: "qq-same-as-or",
      belief: "?? and || do the same job",
      correction: "|| falls back on any falsy value, so it swallows legitimate 0, \"\" and false. ?? only falls back on null and undefined — usually what you mean for 'missing'.",
    },
    {
      id: "at-only-end",
      belief: "at() only exists to replace arr[arr.length - 1]",
      correction: "at() takes any index, positive or negative: at(-2) is the second-to-last, at(0) the first. It's a cleaner indexer, not just a last-element helper.",
    },
    {
      id: "tosorted-mutates",
      belief: "toSorted sorts the array in place, like sort",
      correction: "It's the non-mutating twin: it returns a new sorted array and leaves the original order untouched. Same for toReversed, toSpliced and with.",
    },
    {
      id: "in-is-own",
      belief: "the in operator and hasOwnProperty check only the object's own keys",
      correction: "in walks the prototype chain, and hasOwnProperty can itself be shadowed by a data key. Object.hasOwn(obj, key) is the safe own-key check.",
    },
  ],

  sections: [
    {
      id: "optional",
      title: "?. — optional chaining",
      simpler:
        "Instead of checking 'does the door exist?' before every step down a hallway, you tap the wall once. If there's no wall, the whole walk stops quietly instead of crashing.",
      blocks: [
        text(
          "optional-1",
          `Reading \`user.address.city\` throws when \`user\` or \`user.address\` is \`null\`/\`undefined\`. The pre-2020 fix was a guard chain: \`user && user.address && user.address.city\`. Optional chaining (ES2020, **Baseline** — safe in all modern browsers and Node) shortens it:

\`\`\`js
user?.address?.city
\`\`\`

Two rules matter:

- **\`?.\` only guards null and undefined.** If \`user\` is \`0\` or \`""\`, the chain does *not* stop — it keeps going and can still throw. It is not a truthiness check.
- **Short-circuiting skips the rest of the chain.** In \`a?.b.c.d\`, if \`a\` is nullish the whole expression is \`undefined\` — \`.c.d\` never evaluates. But each *level* needs its own \`?.\`: \`a?.b.c\` still throws if \`a.b\` is nullish, because only \`a\` was guarded.

It also works for calls (\`api.getUser?.(id)\` — calls only if the method exists) and bracket access (\`obj?.[key]\`).`,
        ),
        {
          id: "optional-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "One ?. per level you want guarded",
          source: `const a = { b: null };
const missing = null;

console.log("missing?.x.y:", missing?.x.y);
console.log("a?.b?.c:", a?.b?.c);

try {
  console.log(a?.b.c);
} catch (err) {
  console.log("a?.b.c throws:", err.constructor.name);
}

const api = {};
console.log("api.fetch?.():", api.fetch?.());`,
          output: ["missing?.x.y: undefined", "a?.b?.c: undefined", "a?.b.c throws: TypeError", "api.fetch?.(): undefined"],
        },
        question(
          "q-one-level",
          "optional-chain",
          "`const a = { b: null }; a?.b.c` — what happens?",
          {
            throw: "TypeError — only `a` was guarded; a.b is null and .c reads through it",
            undef: "undefined — the chain stops at the first null",
            zero: "0 — null becomes 0",
          },
          "throw",
          "?. guards the base it's attached to. a?.b stops if a is nullish, but a.b is null and .c has no guard — write a?.b?.c.",
          { kind: "predict", difficulty: 2 },
        ),
        question(
          "q-falsy",
          "optional-chain",
          "`const count = 0; count?.toFixed(2)` returns?",
          {
            str: "\"0.00\" — 0 is not nullish, so the call runs",
            undef: "undefined — 0 is falsy so the chain stops",
            err: "TypeError — numbers have no properties",
          },
          "str",
          "?. ignores falsy-but-defined values. Only null and undefined stop the chain — that's the whole point versus &&.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "nullish",
      title: "?? versus ||",
      simpler:
        "|| asks 'is this empty?' and treats 0, \"\" and false as empty. ?? asks only 'is this missing?' — null or undefined. For a default value, ?? is almost always the honest question.",
      blocks: [
        text(
          "nullish-1",
          `\`a ?? b\` returns \`a\` unless \`a\` is \`null\` or \`undefined\`, in which case it returns \`b\`. It's called **nullish coalescing** (ES2020, Baseline).

\`a || b\` returns \`b\` for *every falsy* \`a\`: \`null\`, \`undefined\`, \`0\`, \`-0\`, \`""\`, \`false\`, \`NaN\`. That difference is the bug factory:

- \`volume ?? 50\` keeps a user-set \`0\`; \`volume || 50\` resets it.
- \`name ?? "Anonymous"\` keeps \`""\`... actually no — \`""\` is not nullish, so it stays \`""\`. If you want empty string to count as missing, you need an explicit check.
- \`items.length || fallback\` turns a legitimate \`0\` into the fallback.

Two syntax rules: you **cannot** mix \`??\` with \`&&\` or \`||\` without parentheses — \`a ?? b || c\` is a SyntaxError, write \`a ?? (b || c)\` or ((a ?? b) || c\` to say which you mean. And \`??=\` assigns only when the left side is nullish: \`config.timeout ??= 5000\`.`,
        ),
        {
          id: "nullish-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Same fallback, different answers for 0 and \"\"",
          source: `const show = (label, v) => console.log(label, "=>", v);

for (const v of [null, undefined, 0, "", false, 42]) {
  show(\`\${JSON.stringify(v)} || 50\`, v || 50);
  show(\`\${JSON.stringify(v)} ?? 50\`, v ?? 50);
}

let timeout;
timeout ??= 5000;
console.log("timeout ??= 5000 gave:", timeout);`,
          output: [
            'null || 50 => 50',
            'null ?? 50 => 50',
            'undefined || 50 => 50',
            'undefined ?? 50 => 50',
            '0 || 50 => 50',
            '0 ?? 50 => 0',
            '"" || 50 => 50',
            '"" ?? 50 => ',
            'false || 50 => 50',
            'false ?? 50 => false',
            '42 || 50 => 42',
            '42 ?? 50 => 42',
            'timeout ??= 5000 gave: 5000',
          ],
        },
        question(
          "q-pick",
          "nullish-vs-or",
          "A slider stores `level` which can legitimately be 0. The display should fall back to 10 only when level was never set. Which expression?",
          {
            qq: "level ?? 10",
            or: "level || 10",
            tern: "level === undefined ? 10 : level || 10",
          },
          "qq",
          "level is null/undefined when unset; 0 is a real value. || would wrongly replace 0 with 10.",
        ),
        realCase(
          "nullish-case",
          "The mute button that couldn't stay muted",
          "A podcast player saved `muted: false` and `volume: 0` to localStorage, then restored with `muted || true` and `volume || 80`.",
          "Users who muted or set volume to 0 got sound back on every visit.",
          "false and 0 are falsy, so || treated 'deliberately off' and 'deliberately zero' as 'missing' and applied the defaults.",
          "The restore now uses ?? so only null/undefined fall back; explicit false and 0 survive.",
        ),
      ],
    },
    {
      id: "at",
      title: ".at() — indexing from either end",
      simpler:
        "at() is a door that counts rooms from either end: positive numbers from the front, negative numbers from the back. at(-1) is always the last room, no matter how big the building gets.",
      blocks: [
        text(
          "at-1",
          `\`arr.at(index)\` returns the element at \`index\`, and — the part that matters — **negative indexes count from the end**: \`at(-1)\` is the last element, \`at(-2)\` the second-to-last. It works on arrays, typed arrays and strings (\`"abc".at(-1)\` → \`"c"\`).

It's **ES2022, Baseline** — safe in modern browsers and Node 16.6+.

It replaces the awkward \`arr[arr.length - 1]\` pattern, which also breaks on empty arrays in a different way (\`arr[-1]\` is a property lookup, not an element — returns \`undefined\` either way, but \`.at\` says what you mean). Out-of-range indexes return \`undefined\`, same as normal indexing.`,
        ),
        {
          id: "at-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Negative indexes count from the end",
          source: `const queue = ["ana", "bo", "cy"];

console.log("first:", queue.at(0));
console.log("last:", queue.at(-1));
console.log("second-to-last:", queue.at(-2));
console.log("past end:", queue.at(10));
console.log("string last char:", "hello".at(-1));`,
          output: ["first: ana", "last: cy", "second-to-last: bo", "past end: undefined", "string last char: o"],
        },
        question(
          "q-at",
          "at-negative",
          "What does `[].at(-1)` return, and why is that better than `[][-1]`?",
          {
            undef: "undefined — at() is a real indexer; [](-1) reads a property named \"-1\"",
            err: "It throws — negative indexes are invalid",
            null: "null — empty arrays return null",
          },
          "undef",
          "Both give undefined here, but at(-1) expresses 'last element' and works uniformly; bracket -1 is just a property access that happens to miss.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "hasown",
      title: "Object.hasOwn — own keys only",
      simpler:
        "A guest list has names you wrote plus names the hotel gave everyone. hasOwn asks 'did *I* write this name?', while in asks 'does this name exist on the list at all?' — including the hotel's.",
      blocks: [
        text(
          "hasown-1",
          `\`Object.hasOwn(obj, key)\` (ES2022, Baseline) returns true only if \`key\` is an **own** property of \`obj\` — not inherited through the prototype chain.

It replaces two older traps:

- \`key in obj\` includes inherited properties: \`"toString" in {}\` is true.
- \`obj.hasOwnProperty(key)\` breaks when the object has its own \`hasOwnProperty\` data property, or was created with \`Object.create(null)\` (no methods at all). The safe old form was \`Object.prototype.hasOwnProperty.call(obj, key)\` — verbose enough that people got it wrong.

Reach for it whenever you check whether a key came from data — parsed JSON, user input, a config object — rather than from Object.prototype.\n\nNote \`Object.keys\`, \`Object.entries\` and \`for...in\` differ too: \`for...in\` walks the prototype chain (unless guarded by hasOwn), while \`Object.keys\` lists own enumerable keys only.`,
        ),
        {
          id: "hasown-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "in sees the prototype; hasOwn doesn't",
          source: `const prefs = JSON.parse('{"theme":"dark","hasOwnProperty":"user value"}');

console.log('"theme" in prefs:', "theme" in prefs);
console.log('"toString" in prefs:', "toString" in prefs);
console.log("Object.hasOwn theme:", Object.hasOwn(prefs, "theme"));
console.log("Object.hasOwn toString:", Object.hasOwn(prefs, "toString"));
console.log("prefs.hasOwnProperty:", typeof prefs.hasOwnProperty);`,
          output: [
            '"theme" in prefs: true',
            '"toString" in prefs: true',
            "Object.hasOwn theme: true",
            "Object.hasOwn toString: false",
            'prefs.hasOwnProperty: string',
          ],
        },
        question(
          "q-hasown",
          "hasown",
          "Why does `Object.hasOwn(prefs, \"hasOwnProperty\")` matter here?",
          {
            shadow: "prefs hasOwnProperty is user data (a string), so calling prefs.hasOwnProperty() would throw — Object.hasOwn doesn't rely on the method existing",
            fast: "It's faster than the in operator",
            proto: "It checks the prototype chain too",
          },
          "shadow",
          "hasOwnProperty is just a property name — data can shadow it. Object.hasOwn is a static function, immune to what's on the object.",
          { kind: "find-bug", difficulty: 3 },
        ),
      ],
    },
    {
      id: "nonmutating",
      title: "toSorted, toReversed, toSpliced, with",
      simpler:
        "sort() rearranges the furniture in your living room. toSorted() brings in a photocopy, arranges that, and hands it back — your room stays as it was.",
      blocks: [
        text(
          "nonmutating-1",
          `The classic array mutators — \`sort()\`, \`reverse()\`, \`splice()\` — change the array in place. That bites when the array is shared: props, state, a cached list. ES2023 (Baseline) added non-mutating twins that **return a new array**:

- \`toSorted(compareFn)\` — sorted copy
- \`toReversed()\` — reversed copy
- \`toSpliced(start, deleteCount, ...items)\` — copy with elements removed/inserted
- \`with(index, value)\` — copy with one index replaced (negative indexes allowed)

They compose like the other copy-methods (\`map\`, \`filter\`, \`slice\`): \`items.toSorted(cmp).slice(0, 10)\` never touches \`items\`.

When is mutation fine? Local arrays you own and won't reuse — \`draft.sort()\` before sending. The copy versions cost one array allocation; on huge hot paths that can matter, but correctness first.`,
        ),
        {
          id: "nonmutating-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The original keeps its order",
          source: `const scores = [30, 10, 20];

const sorted = scores.toSorted((a, b) => a - b);
const replaced = scores.with(-1, 99);
const spliced = scores.toSpliced(1, 1, 15, 16);

console.log("original:", scores.join(","));
console.log("sorted:", sorted.join(","));
console.log("with(-1, 99):", replaced.join(","));
console.log("toSpliced:", spliced.join(","));`,
          output: ["original: 30,10,20", "sorted: 10,20,30", "with(-1, 99): 30,10,99", "toSpliced: 30,15,16,20"],
        },
        question(
          "q-tosorted",
          "non-mutating",
          "A React component receives `items` as a prop and calls `items.sort()`. What's the problem and the fix?",
          {
            mut: "sort() mutates the prop's array — siblings and future renders see the new order; use [...items].sort() or items.toSorted()",
            none: "Nothing — sort always copies",
            key: "It needs a key prop on each item",
          },
          "mut",
          "Props aren't yours to mutate. toSorted (ES2023) or a spread copy keeps the original untouched.",
          { kind: "find-bug", difficulty: 2 },
        ),
        compare(
          "nonmutating-compare",
          `const draft = scores.slice();
draft.sort((a, b) => a - b);
draft.splice(0, 1);`,
          `const top = scores.toSorted((a, b) => a - b).toSpliced(0, 1);`,
          "The left makes one copy then mutates it twice — works, but reads as two destructive steps. The right chains the non-mutating twins: scores is never touched and each step returns a fresh array.",
        ),
      ],
    },
    {
      id: "groupby",
      title: "Object.groupBy and Map.groupBy",
      simpler:
        "Instead of writing a loop that pushes each item into a bucket, you hand the list and a 'which bucket?' function to a machine that returns the sorted buckets.",
      blocks: [
        text(
          "groupby-1",
          `\`Object.groupBy(items, callback)\` (ES2024) and \`Map.groupBy(items, callback)\` run the callback on each item and collect results into groups keyed by its return value. \`Object.groupBy\` returns a **null-prototype object** (so keys like \`"__proto__"\` are safe); \`Map.groupBy\` returns a **Map** (so keys can be any value, including objects).

\`\`\`js
const byRole = Object.groupBy(users, (u) => u.role);
// { admin: [...], member: [...] }
\`\`\`\n\nBoth are **ES2024** — newer than the ES2023 array methods, so check **Baseline** before relying on them in browsers. Node 21+ has them.

Pick \`Object.groupBy\` when keys are strings and you want plain-object ergonomics; \`Map.groupBy\` when keys are non-strings or you need guaranteed key types.`,
        ),
        {
          id: "groupby-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Grouping without a hand-written loop",
          source: `const events = [
  { type: "click", page: "home" },
  { type: "view", page: "home" },
  { type: "click", page: "docs" },
];

const byType = Object.groupBy(events, (e) => e.type);
console.log("types:", Object.keys(byType).join(","));
console.log("clicks:", byType.click.length);

const byPage = Map.groupBy(events, (e) => e.page);
console.log("map keys:", [...byPage.keys()].join(","));
console.log("docs events:", byPage.get("docs").length);`,
          output: ["types: click,view", "clicks: 2", "map keys: home,docs", "docs events: 1"],
        },
        question(
          "q-groupby",
          "groupby",
          "When do you need Map.groupBy instead of Object.groupBy?",
          {
            keys: "When group keys aren't strings — objects, numbers-as-identity, or you need Map methods on the result",
            speed: "Map.groupBy is always faster",
            null: "Object.groupBy can't handle null keys",
          },
          "keys",
          "Object.groupBy coerces keys to property keys (strings/symbols). Map.groupBy keeps keys as-is and returns a real Map.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "mistakes",
      title: "Common mistakes",
      simpler:
        "Three checks catch most modern-syntax bugs: is this value missing or just falsy? does this level have its own guard? and did I just mutate something shared?",
      blocks: [
        text(
          "mistakes-1",
          `**Using || for defaults.** It eats 0, \`""\` and false. If the value can legitimately be falsy-but-real, use \`??\`. Reserve \`||\` for 'pick the first truthy' — a different question.

**One ?. for a deep path.** \`a?.b.c.d\` guards only \`a\`. Each nullable level needs its own: \`a?.b?.c?.d\`.

**Mutating shared arrays.** \`sort()\`, \`reverse()\`, \`splice()\` on props, state or cached data corrupts every other reader. Use the \`to*\` twins or a copy.

**Checking Baseline once and forgetting.** ?. and ?? are old news (Baseline since 2021), but \`Object.groupBy\`, \`Array.prototype.with\` and iterator helpers are ES2024-2025 — check before shipping to older browsers.\n\n**\`in\` for data keys.** It sees the prototype chain; \`Object.hasOwn\` doesn't.`,
        ),
        question(
          "q-mix",
          "nullish-vs-or",
          "Why is `a ?? b || c` a SyntaxError?",
          {
            paren: "?? can't be mixed with && or || without parentheses — the grammar forbids the ambiguity; write (a ?? b) || c or a ?? (b || c)",
            types: "a and b have incompatible types",
            strict: "?? requires strict mode",
          },
          "paren",
          "The spec bans mixing ?? with &&/|| unparenthesized because && binds tighter and the intent would be unclear. Parenthesize to say which you mean.",
          { difficulty: 3 },
        ),
        question(
          "q-baseline",
          "groupby",
          "Which needs a Baseline check before you use it in a product supporting older browsers?",
          {
            group: "Object.groupBy — it's ES2024",
            chain: "?. — it's brand new",
            at: ".at() — it just shipped",
          },
          "group",
          "?. (2020), ?? (2020), .at() (2022) and the to* methods (2023) are Baseline already. groupBy and iterator helpers are ES2024-2025 — newest, most likely to need a check or fallback.",
        ),
        realCase(
          "mistakes-case",
          "The checkout that charged twice",
          "A discount form computed `price || couponPrice` where price could be 0 for a free item.",
          "Free orders showed the coupon price and got 'charged' a nonzero amount in the UI.",
          "|| treated the legitimate 0 price as missing and fell through to the coupon value.",
          "Switched to ?? — 0 is a real price; only null/undefined (unset) should fall back.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "?. for reading possibly-nullish nested data — one guard per nullable level",
      "?? for defaults and fallbacks where 0, \"\" and false are real values",
      ".at() for last-element and negative indexing on arrays and strings",
      "Object.hasOwn for checking keys that come from data, not the prototype",
      "toSorted/toReversed/toSpliced/with when the array is shared or reused",
      "Object.groupBy/Map.groupBy for bucketing lists by a key function",
    ],
    avoid: [
      "|| as a default when the value can be 0, \"\" or false",
      "A single ?. at the start of a deep path — each level needs its own",
      "sort/reverse/splice on arrays you don't own (props, state, caches)",
      "groupBy/iterator helpers without a Baseline check on older-browser targets",
    ],
  },

  explain: {
    prompt: "What's the difference between || and ??, when does ?. still throw, and which array methods copy instead of mutating?",
    modelAnswer:
      "|| falls back on any falsy value — null, undefined, 0, \"\", false, NaN — while ?? only falls back on null and undefined, which is almost always what 'missing' means for defaults; mixing ?? with && or || needs parentheses. ?. short-circuits the rest of the chain only when its base is null or undefined — it ignores other falsy values, and each level of a deep path needs its own ?. or a null in the middle still throws. .at() accepts negative indexes so at(-1) is the last element on arrays and strings. Object.hasOwn checks own properties only, avoiding both the prototype chain and a shadowed hasOwnProperty. toSorted, toReversed, toSpliced and with return new arrays instead of mutating — use them on shared data. Object.groupBy and Map.groupBy bucket items by a callback key; groupBy is ES2024 so it needs a Baseline check.",
  },

  reviewQuestions: [
    reviewQuestion("r-qq", "nullish-vs-or", "user.level can be 0 legitimately. Fallback should apply only when unset. Which?", { or: "level || 10", qq: "level ?? 10", eq: "level === 0 ? 10 : level" }, "qq", "0 is falsy but real; ?? only catches null/undefined."),
    reviewQuestion("r-chain", "optional-chain", "a = { b: null }. What does a?.b.c do?", { undef: "undefined", throw: "Throws TypeError — only a was guarded", zero: "Returns 0" }, "throw", "Each level needs its own ?.: a?.b?.c."),
    reviewQuestion("r-at", "at-negative", "arr.at(-2) returns?", { first: "The first element", secondlast: "The second-to-last element", err: "undefined always" }, "secondlast", "Negative indexes count back from the end."),
    reviewQuestion("r-own", "hasown", "Why prefer Object.hasOwn(obj, k) over k in obj?", { proto: "in includes inherited properties; hasOwn checks own keys only", speed: "It's faster", none: "They're identical" }, "proto", "in walks the prototype chain — 'toString' in {} is true."),
    reviewQuestion("r-copy", "non-mutating", "Which returns a new sorted array without touching the original?", { sort: "sort()", tosorted: "toSorted()", slice: "slice().sort() mutates the copy — also fine but two steps" }, "tosorted", "The to* methods are the non-mutating twins (ES2023)."),
    reviewQuestion("r-group", "groupby", "Object.groupBy returns what kind of object?", { null: "A null-prototype object — safe for keys like __proto__", map: "A Map", arr: "An array of pairs" }, "null", "The null prototype keeps data keys from colliding with Object.prototype."),
  ],

  summary: [
    "?. guards only null/undefined, one level at a time — a?.b?.c",
    "?? falls back only on null/undefined; || also eats 0, \"\" and false",
    ".at() takes negative indexes — at(-1) is the last element",
    "Object.hasOwn checks own keys, safe against prototype and shadowing",
    "toSorted/toReversed/toSpliced/with copy instead of mutating (ES2023)",
    "Object.groupBy/Map.groupBy bucket by a key callback (ES2024 — check Baseline)",
  ],

  sources: [
    { label: "MDN: Optional chaining (?.)", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Optional_chaining" },
    { label: "MDN: Nullish coalescing (??)", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing" },
    { label: "MDN: Array.prototype.at()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/at" },
    { label: "MDN: Object.hasOwn()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn" },
    { label: "MDN: toSorted() and friends", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted" },
    { label: "MDN: Object.groupBy()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/groupBy" },
    { label: "web.dev: Baseline", url: "https://web.dev/baseline" },
  ],
};
