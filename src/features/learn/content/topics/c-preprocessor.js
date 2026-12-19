import { text, question, compare, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, source, caption) => ({
  id, type: "code", lang, source, runnable: false, ...(caption ? { caption } : {}),
});
const jsModel = (id, caption, source, output) => ({
  id, type: "code", lang: "js", runnable: true, caption, source, output,
});

export default {
  topicId: "c-preprocessor",
  title: "C preprocessor: includes, guards, macros, conditional compilation",
  mystery:
    "You compile the same .c file twice and get different programs — once with logging, once without. The difference is a -D flag and an #ifdef: the preprocessor pastes text and selects code before the compiler ever runs. What is it really doing?",
  minutes: 30,
  lang: "c",
  requires: ["c-compilation", "c-tooling"],

  shortAnswer:
    "The preprocessor is a text transformer that runs before compilation: #include pastes files, #define creates object-like and function-like macros, #ifdef/#ifndef/#if select code at compile time, and #error/#pragma add directives. Include guards prevent double inclusion. Macros are textual substitution — no type checking, no evaluation order — which makes them powerful and dangerous.",

  ideas: [
    { id: "include-paste", text: "#include literally pastes the file's text — headers carry declarations, .c files carry definitions" },
    { id: "macro-subst", text: "#define is textual substitution — no types, no evaluation, surprising edge cases" },
    { id: "conditional", text: "#ifdef/#ifndef/#if/#elif/#else compile different code based on defined macros" },
    { id: "guards", text: "Include guards (#ifndef X / #define X / #endif) or #pragma once prevent double-inclusion" },
    { id: "defined-op", text: "defined(X) tests macro existence inside #if; -DNAME=value defines at compile time" },
  ],

  misconceptions: [
    {
      id: "include-scoped",
      belief: "#include shares code like an import statement",
      correction: "It's pure text pasting — no namespaces, no modules. Everything in the header lands in your translation unit.",
    },
    {
      id: "macro-safe",
      belief: "Macros are like functions — safe to use anywhere",
      correction: "Macros substitute text blindly: side effects run multiple times, types aren't checked, precedence bites. Prefer inline functions for anything non-trivial.",
    },
    {
      id: "ifdef-runtime",
      belief: "#ifdef checks values at runtime",
      correction: "#ifdef is compile-time only — it selects which code is compiled, not which runs. Runtime checks need real if statements.",
    },
    {
      id: "pragma-standard",
      belief: "#pragma once is standard C",
      correction: "It's a widely-supported extension, not ISO C — include guards are the portable standard.",
    },
  ],

  sections: [
    {
      id: "include",
      title: "#include is text pasting",
      simpler: "#include is a copy-paste machine: it literally inserts the file's contents where the directive sits. No import semantics, no namespaces — everything lands in your file.",
      blocks: [
        text(
          "inc-text",
          "#include <stdio.h> searches system paths; #include \"local.h\" searches the current directory first. The preprocessor pastes the file's tokens into your translation unit — declarations, macros, everything. This is why headers should contain only declarations: including a .c file duplicates all its definitions. The result is one big text file the compiler then parses.",
        ),
        code(
          "inc-code",
          "c",
          `#include <stdio.h>     /* system header — angle brackets */
#include "util.h"        /* local header — quotes */

/* after preprocessing, util.h's contents are pasted here */
int helper(int x);       /* whatever util.h declared */

int main(void) { return helper(1); }`,
          "Two include styles, one mechanism",
        ),
        jsModel(
          "inc-model",
          "Include as file concatenation",
          `// Model: #include pastes file contents inline.
const files = {
  "util.h": "int helper(int x);\\n#define MAX 10",
  "main.c": '#include "util.h"\\nint main(){return helper(MAX);}',
};
function preprocess(src, depth = 0) {
  if (depth > 10) return src;
  return src.replace(/#include\\s+"([^"]+)"/g, (m, f) => preprocess(files[f] || "", depth + 1));
}
console.log("--- preprocessed main.c ---");
console.log(preprocess(files["main.c"]));`,
          ["--- preprocessed main.c ---", "int helper(int x);", "#define MAX 10", "int main(){return helper(MAX);}"],
        ),
        question(
          "q-include-how",
          "include-paste",
          "#include \"util.h\" does what?",
          { import: "Imports the module", paste: "Pastes the file's text into your translation unit", link: "Links the object file", scope: "Creates a namespace" },
          "paste",
          "It's textual inclusion — the header's contents become part of your .c file before compilation.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-angle-quote",
          "include-paste",
          "The difference between <stdio.h> and \"util.h\" is…",
          { none: "Nothing", path: "Angle brackets search system paths; quotes search local directory first", speed: "Speed", std: "Standard vs extension" },
          "path",
          "<> searches compiler/system include paths; \"\" searches the current file's directory first, then system paths.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "macros",
      title: "Macros: object-like and function-like",
      simpler: "#define is find-and-replace at compile time — the preprocessor swaps the name for its text everywhere it appears, before the compiler ever sees it. No types, no checks, just text.",
      blocks: [
        text(
          "mac-text",
          "Object-like: #define MAX 100 replaces every MAX token with 100. Function-like: #define SQUARE(x) ((x)*(x)) — note the space before ( makes it function-like. Macros don't evaluate types or check arguments: SQUARE(i++) evaluates i++ twice! Always parenthesize arguments and the whole expression. #undef removes a macro. Multi-line macros use backslash-newline.",
        ),
        code(
          "mac-code",
          "c",
          `#define MAX 100
#define SQUARE(x) ((x) * (x))
#define ADD(a, b) ((a) + (b))

int x = MAX;              /* 100 */
int y = SQUARE(5);        /* ((5)*(5)) = 25 */
int z = ADD(i++, j);      /* i++ runs ONCE — parenthesized */

/* the classic trap */
#define BAD_SQ(x) (x * x)
int w = BAD_SQ(i++);      /* i++ TWICE — side effect duplicated! */`,
          "Macro pitfalls",
        ),
        compare(
          "mac-compare",
          `#define MAX(a,b) ((a) > (b) ? (a) : (b))
MAX(x++, y)   // x++ evaluated TWICE — once in compare, once in result`,
          `static inline int max(int a, int b) { return a > b ? a : b; }
max(x++, y)   // x++ evaluated ONCE — real function semantics`,
          "Macros substitute text — arguments appear multiple times in the expansion. Inline functions evaluate once and are type-checked.",
        ),
        jsModel(
          "mac-model",
          "Macro expansion as text substitution",
          `// Model: #define does literal text replacement.
const macros = { SQUARE: "((x) * (x))" };
function expand(src) {
  return src.replace(/SQUARE\\(([^)]+)\\)/g, (m, arg) => macros.SQUARE.replaceAll("x", arg));
}
console.log("SQUARE(5) ->", expand("SQUARE(5)"));
console.log("SQUARE(i++) ->", expand("SQUARE(i++)"), "— i++ appears twice!");
// the fix: parenthesized arg still duplicates the side effect
console.log("text substitution can't know i++ has side effects");`,
          ["SQUARE(5) -> ((5) * (5))", "SQUARE(i++) -> ((i++) * (i++)) — i++ appears twice!", "text substitution can't know i++ has side effects"],
        ),
        realCase(
          "mac-case",
          "The counter that jumped by two",
          "A logging macro LOG_CNT(i++) wraps the argument in two expansions for level-check and print.",
          "The counter increments twice per log call — metrics are double-counted.",
          "The macro substituted i++ into two places; each evaluation ran the increment.",
          "Evaluate the argument once into a temp before the macro, or use a static inline function instead.",
        ),
        question(
          "q-macro-side",
          "macro-subst",
          "#define INC(x) ((x) + (x)) with INC(i++) does…",
          { once: "Increments once", twice: "Increments twice — i++ appears twice in the expansion", err: "Compile error", once2: "Once but wrong value" },
          "twice",
          "Text substitution puts i++ in both spots — each evaluates the side effect. This is why function-like macros are dangerous with side-effect arguments.",
          { kind: "find-bug", difficulty: 2 },
        ),
        question(
          "q-inline-vs-macro",
          "macro-subst",
          "For a 'max' function, prefer…",
          { macro: "A macro — faster", inline: "static inline function — type-checked, single evaluation", define: "#define always", none: "Nothing" },
          "inline",
          "static inline gives function semantics (single arg evaluation, type checking) with macro-like speed.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "conditional",
      title: "Conditional compilation",
      simpler: "#ifdef is the compiler's own if statement — it picks which code to include at compile time based on whether a macro is defined. Different builds get different code without editing the source.",
      blocks: [
        text(
          "cond-text",
          "#ifdef X / #ifndef X test macro existence; #if expr evaluates a constant expression (can use defined(X)); #elif/#else chain alternatives; #endif closes. -DX=1 defines X at compile time; -DX=0 still leaves X defined (use #if X to test value). Common uses: feature flags, debug logging, platform selection, compile-time configuration. The selected code is what reaches the compiler — the rest never exists.",
        ),
        code(
          "cond-code",
          "c",
          `#ifdef DEBUG
    printf("debug: x=%d\\n", x);
#endif

#if defined(LINUX) && defined(64BIT)
    /* 64-bit Linux path */
#elif defined(WINDOWS)
    /* Windows path */
#else
    #error "unsupported platform"
#endif

/* -DDEBUG build: logging compiled in
   normal build: logging code doesn't exist at all */`,
          "Compile-time selection",
        ),
        jsModel(
          "cond-model",
          "ifdef as compile-time branch",
          `// Model: -D flags become defined macros; #ifdef picks branches.
const defines = new Set(["DEBUG"]);   // gcc -DDEBUG
function preprocess(src) {
  return src.replace(/#ifdef\\s+(\\w+)([\\s\\S]*?)#endif/g,
    (m, name, body) => defines.has(name) ? body : "");
}
const src = '#ifdef DEBUG\\nlog("x");\\n#endif\\nreturn 0;';
console.log("with -DDEBUG:", preprocess(src).trim().replace(/\\n/g, " | "));
defines.delete("DEBUG");
console.log("without:", preprocess(src).trim().replace(/\\n/g, " | ") || "(empty — code gone)");`,
          ["with -DDEBUG: log(\"x\"); |  | return 0;", "without: return 0;"],
        ),
        question(
          "q-ifdef-value",
          "conditional",
          "gcc -DDEBUG=0 leaves DEBUG…",
          { undef: "Undefined", defined: "Defined — #ifdef DEBUG is still true; use #if DEBUG to test the value", error: "Error", zero: "Zero only" },
          "defined",
          "#ifdef tests existence, not value — DEBUG=0 is still defined. #if DEBUG evaluates the value.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-defined-op",
          "conditional",
          "defined(X) inside #if lets you…",
          { value: "Test X's value", exists: "Test whether macro X is defined, even in complex expressions", call: "Call X", undef: "Undefine X" },
          "exists",
          "defined(X) yields 1 if X is a defined macro name, 0 otherwise — usable inside #if expressions.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-cond-runtime",
          "conditional",
          "#ifdef DEBUG ... #endif differs from if (debug) ... in that…",
          { same: "They're identical", compile: "#ifdef selects code at compile time — the branch doesn't exist in the binary", fast: "It's faster", std: "It's standard" },
          "compile",
          "Preprocessor conditionals remove code before compilation — no runtime check, no branch in the binary.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "guards",
      title: "Include guards and #pragma once",
      simpler: "Include guards are a 'already included?' sign on the header — the first inclusion defines a macro, later inclusions see it defined and skip the whole file. #pragma once asks the compiler to do the same thing automatically.",
      blocks: [
        text(
          "guard-text",
          "Every header included twice gets its declarations duplicated — legal for prototypes but fatal for struct definitions (redefinition error). The guard pattern: #ifndef HEADER_H / #define HEADER_H / ...contents... / #endif. First include defines HEADER_H; subsequent includes see it defined and skip everything. #pragma once is a one-line alternative the compiler handles internally — simpler but not ISO-standard (though universally supported).",
        ),
        code(
          "guard-code",
          "c",
          `/* util.h */
#ifndef UTIL_H
#define UTIL_H

struct Point { double x, y; };
double distance(struct Point a, struct Point b);

#endif /* UTIL_H */

/* or simply: */
#pragma once
struct Vec { double x, y, z; };`,
          "Two ways to prevent double inclusion",
        ),
        jsModel(
          "guard-model",
          "Include guard as a defined-check",
          `// Model: first include defines GUARD; later ones skip.
const defined = new Set();
const util_h = "#ifndef UTIL_H\\n#define UTIL_H\\nstruct Point{};\\n#endif";
function include(header) {
  // simulate: if GUARD already defined, whole file skipped
  if (defined.has("UTIL_H")) return "(skipped — already included)";
  // process: #ifndef checks, #define adds
  defined.add("UTIL_H");
  return "included contents";
}
console.log("first include:", include(util_h));
console.log("second include:", include(util_h));
console.log("defined macros:", [...defined].join(","));`,
          ["first include: included contents", "second include: (skipped — already included)", "defined macros: UTIL_H"],
        ),
        question(
          "q-guard-why",
          "guards",
          "Why do headers need include guards?",
          { speed: "Faster compile", dup: "Prevent duplicate definitions when a header is included multiple times", std: "Required by standard", warn: "Suppress warnings" },
          "dup",
          "Multiple inclusion would redefine structs/types — guards make the header idempotent.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-pragma-once",
          "guards",
          "#pragma once vs #ifndef guards…",
          { same: "Identical and both standard", pragma: "#pragma once is simpler but not ISO-standard; guards are portable", pragma2: "#pragma once is standard", guard: "Guards are faster" },
          "pragma",
          "#pragma once is a compiler extension (universally supported); #ifndef/#define/#endif is the ISO-standard mechanism.",
          { kind: "choice", difficulty: 2 },
        ),
        realCase(
          "guard-case",
          "The struct that defined itself twice",
          "Two headers both include config.h; config.h defines struct Config without a guard.",
          "Compile fails: 'redefinition of struct Config' — the header's contents were pasted twice.",
          "No include guard — the second inclusion redefined the struct in the same translation unit.",
          "Add #ifndef/#define/#endif guards (or #pragma once) to every header.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Every header — guards or #pragma once, always",
      "Feature flags and debug logging — #ifdef at compile time",
      "Constants and small utilities — #define sparingly, prefer enums/inline",
    ],
    avoid: [
      "Complex macros with side-effect arguments — use static inline",
      "#include of .c files — duplicates definitions",
      "Relying on #pragma once for portability — guards are standard",
    ],
  },

  explain: {
    prompt: "Explain the C preprocessor: what #include, #define, #ifdef and include guards actually do.",
    modelAnswer:
      "The preprocessor is a text transformer running before compilation. #include pastes a file's contents into the translation unit — system headers via <>, local via \"\". #define creates macros: object-like (#define MAX 100) substitute tokens, function-like (#define SQUARE(x) ...) substitute text with arguments — no type checking, arguments evaluate multiple times if used twice. #ifdef/#ifndef/#if select code at compile time based on defined macros or constant expressions; -D defines macros on the command line. Include guards (#ifndef X/#define X/#endif) or #pragma once prevent a header's contents being pasted twice, avoiding redefinition errors.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-include",
      "include-paste",
      "#include does…",
      { import: "Imports a module", paste: "Pastes file text into the translation unit", link: "Links objects", scope: "Creates namespace" },
      "paste",
      "It's textual inclusion before compilation — no module semantics.",
    ),
    reviewQuestion(
      "rq-macro",
      "macro-subst",
      "Macros are…",
      { func: "Real functions", text: "Textual substitution with no type checking", safe: "Always safe", typed: "Type-checked" },
      "text",
      "#define replaces tokens literally — side effects can duplicate, types aren't checked.",
    ),
    reviewQuestion(
      "rq-side",
      "macro-subst",
      "A function-like macro using its argument twice…",
      { once: "Evaluates arg once", twice: "Evaluates arg twice if it appears twice — side effects duplicate", err: "Errors", safe: "Is safe" },
      "twice",
      "Text substitution duplicates the argument text — i++ runs twice.",
    ),
    reviewQuestion(
      "rq-ifdef",
      "conditional",
      "#ifdef X is true when…",
      { value: "X is nonzero", defined: "Macro X is defined (regardless of value)", runtime: "At runtime", always: "Always" },
      "defined",
      "#ifdef tests existence, not value — -DX=0 still leaves X defined.",
    ),
    reviewQuestion(
      "rq-defined",
      "conditional",
      "defined(X) inside #if…",
      { value: "Tests value", exists: "Yields 1 if X is a defined macro", call: "Calls X", undef: "Removes X" },
      "exists",
      "defined() tests macro existence within #if expressions.",
    ),
    reviewQuestion(
      "rq-guard",
      "guards",
      "Include guards prevent…",
      { slow: "Slow compiles", dup: "Duplicate definitions from multiple inclusion", warn: "Warnings", err: "All errors" },
      "dup",
      "Guards make headers idempotent — contents pasted only once per translation unit.",
    ),
    reviewQuestion(
      "rq-pragma",
      "guards",
      "#pragma once is…",
      { std: "ISO standard", ext: "A widely-supported extension, not ISO C", slow: "Slower", same: "Identical to guards" },
      "ext",
      "Universally supported but not standard — #ifndef guards are the portable choice.",
    ),
  ],

  summary: [
    "#include pastes file text — headers declare, sources define",
    "#define is textual substitution — no types, args can duplicate",
    "Prefer static inline over function-like macros",
    "#ifdef/#if select code at compile time via -D flags",
    "Include guards / #pragma once prevent double inclusion",
  ],

  sources: [
    { label: "cppreference: preprocessor", url: "https://en.cppreference.com/w/c/preprocessor" },
    { label: "cppreference: macro replacement", url: "https://en.cppreference.com/w/c/preprocessor/replace" },
    { label: "GCC: preprocessor options", url: "https://gcc.gnu.org/onlinedocs/gcc/Preprocessor-Options.html" },
  ],
};
