import { text, question, compare, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, source, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable: false,
  ...(caption ? { caption } : {}),
});

const jsModel = (id, caption, source, output) => ({
  id,
  type: "code",
  lang: "js",
  runnable: true,
  caption,
  source,
  output,
});

export default {
  topicId: "c-integers",
  title: "C integers: types, conversions, and bitwise operators",
  mystery:
    "A loop counts down from 0 with an unsigned int and the condition i >= 0 is always true — the program hangs forever. The same code with int exits normally. One keyword decides whether the loop can ever end. Why?",
  minutes: 30,
  lang: "c",
  requires: ["how-computers-work"],

  shortAnswer:
    "C integer types have implementation-defined sizes — int is at least 16 bits, typically 32. Integer promotions and the usual arithmetic conversions silently change values when signed and unsigned mix. Unsigned arithmetic wraps modulo 2^N; signed overflow is undefined. Bitwise operators work on the raw bits, and their precedence differs from what most people expect.",

  ideas: [
    { id: "type-sizes", text: "sizeof gives bytes; int/long sizes are implementation-defined, char may be signed or unsigned" },
    { id: "promotions", text: "Types smaller than int promote to int in expressions; mixed signed/unsigned converts signed to unsigned" },
    { id: "unsigned-wrap", text: "Unsigned arithmetic wraps modulo 2^N; signed overflow is undefined behavior" },
    { id: "bitwise", text: "& | ^ ~ << >> operate on bits; ~x equals -x-1 in two's complement" },
    { id: "precedence", text: "Arithmetic binds tighter than shifts, which bind tighter than relational, which bind tighter than bitwise AND/OR" },
  ],

  misconceptions: [
    {
      id: "int-is-32",
      belief: "int is always 32 bits everywhere",
      correction: "Only on common desktops. The standard guarantees at least 16 bits; embedded and exotic platforms differ. Use int32_t when you need exactly 32.",
    },
    {
      id: "char-always-signed",
      belief: "char is always signed",
      correction: "Plain char's signedness is implementation-defined — signed on x86 Linux, unsigned on ARM. Use signed char or unsigned char when it matters.",
    },
    {
      id: "compare-safe",
      belief: "Comparing an int with an unsigned int compares their numeric values",
      correction: "The int is converted to unsigned first, so -1 becomes a huge number and -1 < 1u is false.",
    },
    {
      id: "shift-multiply",
      belief: "x << 1 is exactly the same as x * 2 in all cases",
      correction: "For unsigned it wraps the same way, but left-shifting a negative signed value or into the sign bit is undefined behavior.",
    },
  ],

  sections: [
    {
      id: "sizes",
      title: "Sizes are a promise, not a fact",
      simpler: "C integer types are like shoe sizes — 'medium' means different things at different stores. sizeof tells you the actual size on your platform, and the standard only sets minimums.",
      blocks: [
        text(
          "size-text",
          "sizeof(type) returns the size in bytes at compile time. The C standard fixes only minimums: char is always 1 byte, short at least 16 bits, int at least 16 bits, long at least 32. On typical 64-bit Linux (LP64) int is 4 bytes and long is 8 — a difference that bites when code assumes long and int are the same size.",
        ),
        code(
          "size-code",
          "c",
          `#include <stdio.h>

int main(void) {
    printf("char=%zu short=%zu int=%zu long=%zu ll=%zu ptr=%zu\\n",
           sizeof(char), sizeof(short), sizeof(int),
           sizeof(long), sizeof(long long), sizeof(int *));
    return 0;
}
// typical x86-64 Linux output: char=1 short=2 int=4 long=8 ll=8 ptr=8`,
          "sizeof on a common 64-bit platform",
        ),
        jsModel(
          "size-model",
          "Type sizes as data",
          `// These are the LP64 values a typical 64-bit Linux/gcc build produces.
const types = [
  ["char", 1], ["signed char", 1], ["short", 2],
  ["int", 4], ["long", 8], ["long long", 8],
];
for (const [name, bytes] of types) {
  console.log(name + ": " + bytes + " byte" + (bytes > 1 ? "s" : ""));
}
console.log("pointer: 8 bytes on 64-bit, 4 on 32-bit");
console.log("sizeof returns size_t — an unsigned type");`,
          [
            "char: 1 byte",
            "signed char: 1 byte",
            "short: 2 bytes",
            "int: 4 bytes",
            "long: 8 bytes",
            "long long: 8 bytes",
            "pointer: 8 bytes on 64-bit, 4 on 32-bit",
            "sizeof returns size_t — an unsigned type",
          ],
        ),
        question(
          "q-sizeof",
          "type-sizes",
          "On 64-bit Linux, which statement is true?",
          { same: "long and int are both 4 bytes", differ: "long is 8 bytes while int is 4", ptr: "pointers are 4 bytes", char2: "char is 2 bytes" },
          "differ",
          "LP64: int is 32 bits, long is 64 bits. Code that mixes them without casts is a classic portability bug.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "conversions",
      title: "Conversions that bite",
      simpler: "Mixed signed and unsigned numbers in C are like comparing temperatures in Celsius and Fahrenheit without converting — the comparison runs, but the answer is meaningless.",
      blocks: [
        text(
          "conv-text",
          "In every expression, operands are converted to a common type. Integer promotion lifts anything smaller than int to int. Then usual arithmetic conversions apply: if either operand is unsigned, the signed one converts to unsigned — and -1 becomes 4294967295 on 32-bit int platforms. Unsigned arithmetic wraps; signed overflow is undefined behavior the compiler may exploit.",
        ),
        code(
          "conv-code",
          "c",
          `int i = -1;
unsigned int u = 1;

if (i < u)          /* FALSE! i converts to unsigned: 4294967295 < 1 */
    printf("i < u\\n");
else
    printf("i >= u\\n");   /* prints i >= u */

unsigned int x = 0;
x = x - 1;          /* wraps to UINT_MAX, perfectly legal */
printf("%u\\n", x); /* 4294967295 */`,
          "The signed/unsigned trap",
        ),
        jsModel(
          "conv-model",
          "Simulating C's usual arithmetic conversions",
          `// JS bitwise ops work on int32; >>>0 gives the uint32 view.
const i = -1;
const u = 1;

// C: int i converts to unsigned int when compared with unsigned int.
console.log(["C says -1 < 1u:", (i >>> 0) < u].join(" "));
console.log(["C says -1 < 1 (both signed):", i < 1].join(" "));

// Unsigned wraparound: 0u - 1u = UINT_MAX
const wrapped = (0 - 1) >>> 0;
console.log(["0u - 1u wraps to:", wrapped].join(" "));

// Signed overflow would be UB in C; JS just wraps, so we avoid it.
console.log("INT_MAX + 1 is UB in C, not a number");`,
          ["C says -1 < 1u: false", "C says -1 < 1 (both signed): true", "0u - 1u wraps to: 4294967295", "INT_MAX + 1 is UB in C, not a number"],
        ),
        realCase(
          "conv-case",
          "The size that went negative",
          "A buffer-size check compares bytes_read (int) against capacity (unsigned int). A malformed input makes bytes_read negative.",
          "The check passes and memcpy writes gigabytes — a crash or worse.",
          "The negative int converted to a huge unsigned value in the comparison, but the real bug is upstream: the code never validated the read result before the comparison.",
          "Validate read results first, and compare in one signed domain — cast the unsigned side to int64_t or keep everything signed.",
        ),
        question(
          "q-conv-sign",
          "promotions",
          "int i = -1; unsigned int u = 1; What is i < u?",
          { yes: "true — -1 is less than 1", no: "false — i converts to unsigned and becomes huge", err: "compile error", zero: "0 — the comparison is meaningless" },
          "no",
          "Usual arithmetic conversions turn i into 4294967295u, so the comparison is false. This is the single most common C integer bug.",
          { kind: "predict", difficulty: 2 },
        ),
        question(
          "q-wrap",
          "unsigned-wrap",
          "unsigned int x = 0; x = x - 1; What is x?",
          { zero: "0 — it clamps", neg: "-1", max: "UINT_MAX (4294967295 on 32-bit int)", ub: "undefined behavior" },
          "max",
          "Unsigned arithmetic is defined to wrap modulo 2^N. Signed overflow, by contrast, is undefined.",
          { kind: "predict", difficulty: 1 },
        ),
      ],
    },
    {
      id: "bitwise",
      title: "Bitwise operators",
      simpler: "Bitwise ops are editing the binary digits directly — like flipping individual switches in a row of 32 light switches instead of changing the whole room's brightness.",
      blocks: [
        text(
          "bit-text",
          "& ANDs bits, | ORs them, ^ XORs them, ~ flips them all, << and >> shift. In two's complement ~x == -x - 1, which makes ~ a cheap negation-minus-one. Shifts on signed values can hit undefined behavior when they enter or overflow the sign bit — prefer unsigned for bit manipulation.",
        ),
        code(
          "bit-code",
          "c",
          `unsigned int flags = 0;
flags |= 1 << 2;    /* set bit 2 */
flags &= ~(1 << 2); /* clear bit 2 */
int mask = flags & 0x0F;
int flipped = ~0;   /* all bits set = -1 */

/* idioms */
int isPowerOf2 = (x > 0) && ((x & (x - 1)) == 0);
int lowByte = x & 0xFF;`,
          "Flags and masks in real C",
        ),
        compare(
          "bit-compare",
          `if (flags & FLAG_A)      /* BUG: nonzero is true, but... */
    if (flags & FLAG_A == 1)  /* == binds tighter: tests bit 0! */`,
          `if ((flags & FLAG_A) != 0)   /* correct: mask first, then compare */`,
          "== has higher precedence than &, so flags & FLAG_A == 1 parses as flags & (FLAG_A == 1). Always parenthesize bitwise results before comparing.",
        ),
        jsModel(
          "bit-model",
          "Bitwise ops in JS mirror C for 32-bit ints",
          `const x = 0b1010; // 10
console.log(["x & 0b1100 =", (x & 0b1100).toString(2)].join(" ")); // 1000
console.log(["x | 0b1100 =", (x | 0b1100).toString(2)].join(" ")); // 1110
console.log(["x ^ 0b1100 =", (x ^ 0b1100).toString(2)].join(" ")); // 0110
console.log(["~x =", ~x].join(" "));                              // -11
console.log(["x << 2 =", x << 2].join(" "));                      // 40
console.log(["x >> 1 =", x >> 1].join(" "));                      // 5
// C trap: == binds tighter than &
const flags = 0b1010, FLAG_A = 0b0010;
console.log(["flags & FLAG_A == FLAG_A:", flags & (FLAG_A == FLAG_A)].join(" "));
console.log(["(flags & FLAG_A) == FLAG_A:", (flags & FLAG_A) == FLAG_A].join(" "));`,
          [
            "x & 0b1100 = 1000",
            "x | 0b1100 = 1110",
            "x ^ 0b1100 = 110",
            "~x = -11",
            "x << 2 = 40",
            "x >> 1 = 5",
            "flags & FLAG_A == FLAG_A: 0",
            "(flags & FLAG_A) == FLAG_A: true",
          ],
        ),
        question(
          "q-bit-not",
          "bitwise",
          "In two's complement, ~5 equals…",
          { five: "5", neg5: "-5", neg6: "-6", zero: "0" },
          "neg6",
          "~x flips every bit, which equals -x - 1. So ~5 = -6.",
          { kind: "predict", difficulty: 2 },
        ),
      ],
    },
    {
      id: "precedence",
      title: "Precedence traps",
      simpler: "C precedence is like operator order in math but with more levels — and the bitwise operators sit lower than almost everything, so they need parentheses far more often than you expect.",
      blocks: [
        text(
          "prec-text",
          "Highest to lowest among the ones you use daily: unary, multiplicative, additive, shift, relational, equality, then bitwise & then ^ then |, then logical && then ||. The trap: == binds tighter than &, so flags & MASK == 0 tests the wrong thing. When in doubt, parenthesize.",
        ),
        code(
          "prec-code",
          "c",
          `int x = 1;
int a = x << 2 + 1;   /* + first: x << 3 = 8, not (x<<2)+1 = 5 */
int b = x & 3 | 4;    /* & first: (x&3)|4 = 1|4 = 5 */

/* the classic bug */
if (mode & MODE_MASK == MODE_READ)   /* WRONG */
    /* runs when bit pattern matches, not when masked equal */`,
          "Where the parentheses matter",
        ),
        jsModel(
          "prec-model",
          "Same precedence rules in JS",
          `const x = 1;
console.log(["x << 2 + 1 =", x << 2 + 1].join(" "));        // 8  (+ binds tighter)
console.log(["(x << 2) + 1 =", (x << 2) + 1].join(" "));    // 5
console.log(["x & 3 | 4 =", x & 3 | 4].join(" "));          // 5  (& binds tighter than |)
const flags = 0b1010, MASK = 0b0110, READ = 0b0010;
console.log(["flags & MASK == READ (bug):", flags & MASK == READ].join(" "));
console.log(["(flags & MASK) == READ (fix):", (flags & MASK) == READ].join(" "));`,
          ["x << 2 + 1 = 8", "(x << 2) + 1 = 5", "x & 3 | 4 = 5", "flags & MASK == READ (bug): 0", "(flags & MASK) == READ (fix): true"],
        ),
        realCase(
          "prec-case",
          "The permission check that always passed",
          "A file server checks user permissions with if (perms & NEED_WRITE == NEED_WRITE).",
          "Any user could write — the check evaluated perms & (NEED_WRITE == NEED_WRITE), i.e. perms & 1.",
          "== binds tighter than &, so the mask was never applied to perms; only bit 0 mattered.",
          "Rewrite as (perms & NEED_WRITE) == NEED_WRITE and add a test with a user lacking the permission bit.",
        ),
        question(
          "q-prec",
          "precedence",
          "What does flags & MASK == VALUE parse as?",
          { maskfirst: "(flags & MASK) == VALUE", eqfirst: "flags & (MASK == VALUE)", left: "(flags & MASK) == (VALUE & flags)", err: "syntax error" },
          "eqfirst",
          "Equality binds tighter than bitwise AND, so it parses as flags & (MASK == VALUE) — almost never what you meant.",
          { kind: "find-bug", difficulty: 2 },
        ),
        question(
          "q-shift-add",
          "precedence",
          "int x = 1; int y = x << 2 + 1; What is y?",
          { five: "5", eight: "8", three: "3", err: "compile error" },
          "eight",
          "Additive binds tighter than shift: x << (2 + 1) = 1 << 3 = 8.",
          { kind: "predict", difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Any arithmetic on sizes, counts, or buffer lengths",
      "Bit manipulation: flags, masks, packed fields, hashing",
      "Porting code between platforms with different integer sizes",
    ],
    avoid: [
      "When exact-width math matters — use int64_t/uint64_t and check overflow explicitly",
      "Floating point — different rules entirely",
    ],
  },

  explain: {
    prompt: "Explain why comparing a signed int with an unsigned int can give a surprising result, and how to avoid it.",
    modelAnswer:
      "C's usual arithmetic conversions say that when signed and unsigned integers meet in an expression, the signed operand is converted to the unsigned type. So int i = -1 compared with unsigned int u = 1 becomes 4294967295u < 1u, which is false. To avoid it: keep comparisons in one signedness domain, use int64_t/uint64_t deliberately, or cast explicitly — and remember unsigned wraparound is defined while signed overflow is undefined behavior.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-sizeof",
      "type-sizes",
      "What does sizeof(int) guarantee?",
      { exact: "Exactly 32 bits", min: "At least 16 bits — the real size is platform-defined", max: "At most 64 bits", ptr: "Same as a pointer" },
      "min",
      "The standard sets minimums only; sizeof reports the actual size on your platform.",
    ),
    reviewQuestion(
      "rq-usual",
      "promotions",
      "int i = -5; unsigned u = 3; i < u is…",
      { yes: "true", no: "false — i converts to unsigned first", err: "compile error", zero: "0" },
      "no",
      "i becomes a huge unsigned value, so the comparison is false.",
    ),
    reviewQuestion(
      "rq-wrap",
      "unsigned-wrap",
      "unsigned int x = UINT_MAX; x++ gives…",
      { max: "UINT_MAX", zero: "0 — wraps around", ub: "undefined behavior", err: "overflow error" },
      "zero",
      "Unsigned arithmetic wraps modulo 2^N; UINT_MAX + 1 = 0.",
    ),
    reviewQuestion(
      "rq-bitnot",
      "bitwise",
      "~0 in two's complement is…",
      { zero: "0", neg1: "-1 — all bits set", err: "undefined", pos: "INT_MAX" },
      "neg1",
      "Flipping all bits of 0 sets every bit, which is -1.",
    ),
    reviewQuestion(
      "rq-paren",
      "precedence",
      "To test bits safely you should write…",
      { bare: "if (flags & MASK == VALUE)", paren: "if ((flags & MASK) == VALUE)", cast: "if ((int)(flags & MASK) == VALUE)", shift: "if (flags << MASK == VALUE)" },
      "paren",
      "Parentheses force the mask before the comparison; == otherwise binds tighter than &.",
    ),
  ],

  summary: [
    "sizeof gives bytes; sizes are implementation-defined beyond minimums",
    "Integer promotion lifts small types to int; signed meets unsigned → signed converts to unsigned",
    "Unsigned wraps modulo 2^N; signed overflow is undefined",
    "Bitwise ops edit raw bits; ~x = -x - 1 in two's complement",
    "== binds tighter than & — parenthesize bitwise expressions before comparing",
  ],

  sources: [
    { label: "cppreference: C integer types", url: "https://en.cppreference.com/w/c/language/arithmetic_types" },
    { label: "cppreference: usual arithmetic conversions", url: "https://en.cppreference.com/w/c/language/conversion" },
    { label: "cppreference: bitwise operators", url: "https://en.cppreference.com/w/c/language/operator_bitwise" },
    { label: "cppreference: integer constants", url: "https://en.cppreference.com/w/c/language/integer_constant" },
  ],
};
