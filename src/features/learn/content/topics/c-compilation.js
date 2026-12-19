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

const terminal = (id, title, steps, expect) => ({ id, type: "terminal", title, steps, expect });

export default {
  topicId: "c-compilation",
  title: "C compilation: preprocessor, compiler, assembler, linker",
  mystery:
    "Your program calls printf() but you never defined it — it lives in libc. The compiler happily compiles your file and only fails much later with 'undefined reference to printf'. Which stage catches that, and why does it wait so long?",
  minutes: 30,
  lang: "c",
  requires: ["how-computers-work"],

  shortAnswer:
    "A C program is built in four stages: the preprocessor expands #include and #define, the compiler turns one translation unit into assembly, the assembler makes an object file, and the linker joins all object files and libraries into an executable, resolving every symbol. Each .c file is compiled alone; only the linker sees the whole program.",

  ideas: [
    { id: "pipeline", text: "Preprocessing, compiling, assembling and linking are four separate stages with separate tools" },
    { id: "translation-unit", text: "Each .c file is compiled by itself into an object file; the compiler never sees other .c files" },
    { id: "linkage", text: "File-scope names have external linkage by default; static gives them internal linkage" },
    { id: "declarations", text: "Headers declare functions and types; .c files define them once; declarations can repeat, definitions cannot" },
    { id: "symbols", text: "The linker resolves undefined symbols across object files and libraries; a missing one is a link error, not a runtime error" },
  ],

  misconceptions: [
    {
      id: "compiler-links",
      belief: "The compiler sees and links the whole program at once",
      correction: "The compiler handles one translation unit at a time. Linking is a separate stage run by a different tool on the .o files.",
    },
    {
      id: "static-const",
      belief: "static means the variable's value cannot change",
      correction: "At file scope, static controls linkage — the name is invisible to other translation units. The value can still change freely.",
    },
    {
      id: "include-c",
      belief: "#include pastes another .c file into yours",
      correction: "#include pastes whatever file you name, usually a header with declarations. You include .h files, not .c files.",
    },
    {
      id: "implicit-ok",
      belief: "Calling a function before defining it just works if it exists somewhere",
      correction: "C requires a declaration visible at the call site. Without one you get an implicit declaration warning, and in modern C it is an error.",
    },
  ],

  sections: [
    {
      id: "pipeline",
      title: "Four stages, one binary",
      simpler: "Like publishing a book: an editor prepares the manuscript (preprocessor), a typesetter lays out each chapter alone (compiler), a printer makes page proofs (assembler), and a binder joins the chapters into the final book (linker).",
      blocks: [
        text(
          "pipe-text",
          "A .c file goes through four tools before it runs. The preprocessor handles #include and #define — it produces one big text file. The compiler turns that into assembly for your CPU. The assembler turns assembly into an object file (.o) of machine code plus a symbol table. The linker then combines all the .o files and library code, fills in every call target, and writes the executable. You can stop after any stage to inspect it.",
        ),
        code(
          "pipe-code",
          "c",
          `#include <stdio.h>

int main(void) {
    printf("hello\\n");
    return 0;
}`,
          "hello.c — the only file you write",
        ),
        terminal(
          "pipe-terminal",
          "Watch each stage",
          [
            "gcc -E hello.c -o hello.i      # preprocessor output",
            "gcc -S hello.c -o hello.s      # compiler output (assembly)",
            "gcc -c hello.c -o hello.o      # assembler output (object file)",
            "gcc hello.o -o hello           # linker output (executable)",
            "./hello",
          ],
          "Each command stops at one stage; only the last two produce files the linker or OS can use",
        ),
        question(
          "q-pipe-stage",
          "symbols",
          "You compile main.c which calls a function defined in util.c, and get 'undefined reference to helper' at the end. Which stage reported it?",
          { compiler: "The compiler, while compiling main.c", linker: "The linker, when joining the object files", assembler: "The assembler, while making util.o", runtime: "The program, on startup" },
          "linker",
          "The compiler sees only one file at a time, so it cannot know helper is missing. The linker sees all object files and reports every symbol nobody defined.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-pipe-order",
          "pipeline",
          "You run `gcc -c main.c -o main.o`. Which stages ran?",
          { all: "Preprocess, compile and assemble — no linking", all4: "All four stages including linking", pre: "Only preprocessing", link: "Compile and link, skipping assembly" },
          "all",
          "-c stops after the assembler: you get an object file. Linking happens only when you compile without -c or pass .o files to the linker.",
          { kind: "predict", difficulty: 2 },
        ),
      ],
    },
    {
      id: "translation-unit",
      title: "Translation units",
      simpler: "Each .c file is like a separate exam paper — the compiler grades each one alone and never compares answers between papers. Only the invigilator (the linker) checks that names mentioned in one paper exist somewhere.",
      blocks: [
        text(
          "tu-text",
          "A translation unit is one .c file after preprocessing. The compiler loads it, compiles it to an object file, and forgets it. A function in util.c cannot call a static helper in main.c — the compiler never saw it. What crosses between units is only what the linker resolves: symbol names.",
        ),
        code(
          "tu-code",
          "c",
          `/* util.c — its own translation unit */
#include "util.h"

int helper(int x) {          /* external linkage: visible everywhere */
    return x * 2;
}

static int twice(int x) {    /* internal linkage: only this file */
    return x + x;
}`,
          "util.c — one translation unit",
        ),
        jsModel(
          "tu-model",
          "A tiny linker resolving symbols",
          `const objects = [
  { file: "main.o", defines: ["main"], needs: ["helper", "printf"] },
  { file: "util.o", defines: ["helper"], needs: ["twice"] },
  { file: "libc.a", defines: ["printf"], needs: [] },
];

// 'twice' is static in util.c, so it never reached util.o's symbol table.
const table = new Map();
for (const o of objects) for (const s of o.defines) table.set(s, o.file);

const missing = [];
for (const o of objects) for (const s of o.needs) {
  if (!table.has(s)) missing.push(o.file + " needs " + s);
}
console.log(["defined:", [...table.keys()].sort().join(", ")].join(" "));
console.log(["missing:", missing.length ? missing.join("; ") : "none"].join(" "));`,
          ["defined: helper, main, printf", "missing: util.o needs twice"],
        ),
        realCase(
          "tu-case",
          "The library that wouldn't link",
          "A team splits a parser into parse.c and lex.c. parse.c calls next_token() expecting it in lex.c.",
          "The link fails with 'undefined reference to next_token' even though lex.c clearly defines it.",
          "next_token was declared static in lex.c, or defined with a different signature — C has no name mangling, so int f() and int f(int) are different symbols and neither matches a mismatched call.",
          "Remove static, put the prototype in a shared header, and match signatures exactly; the linker then resolves the single symbol.",
        ),
        question(
          "q-tu-static",
          "translation-unit",
          "Two .c files each define static int count. How many independent count variables exist in the program?",
          { one: "One — static makes it shared", two: "Two — each translation unit gets its own", zero: "None — static variables are not stored", many: "One per function that uses it" },
          "two",
          "static gives internal linkage: each translation unit's count is a distinct object the linker never merges.",
          { kind: "predict", difficulty: 2 },
        ),
      ],
    },
    {
      id: "linkage",
      title: "Linkage: who can see a name",
      simpler: "External linkage is a name in the company directory — anyone can find it. Internal linkage (static) is a name on your desk — only your own file can use it.",
      blocks: [
        text(
          "link-text",
          "Every file-scope function and variable has a linkage. Default is external: the symbol goes into the object file's table and any other unit can reference it. static at file scope gives internal linkage: the symbol stays private to that translation unit. The same word on a local variable is unrelated — it means the variable keeps its value between calls.",
        ),
        code(
          "link-code",
          "c",
          `/* cache.c */
static int hits = 0;              /* private to cache.c */

int cache_lookup(int key) {
    hits++;                       /* each call sees the same hits */
    return key;
}

/* main.c could NOT do: extern int hits; — it isn't in the table */`,
          "File-scope static vs external",
        ),
        jsModel(
          "link-model",
          "Two units, one private name",
          `const units = [
  { file: "cache.c", symbols: [{ name: "hits", isStatic: true }, { name: "cache_lookup", isStatic: false }] },
  { file: "main.c", symbols: [{ name: "main", isStatic: false }, { name: "cache_lookup", isStatic: false }] },
];

// A static symbol never enters the object file's table.
const table = new Map();
let collisions = 0;
for (const u of units) {
  for (const s of u.symbols) {
    if (s.isStatic) continue;
    if (table.has(s.name)) { collisions++; continue; } // linker would error here
    table.set(s.name, u.file);
  }
}
console.log(["table:", [...table.entries()].map(([n, f]) => n + "@" + f).sort().join(", ")].join(" "));
console.log(["duplicate externals:", collisions].join(" "));
console.log(["hits visible outside cache.c:", table.has("hits") ? "yes" : "no"].join(" "));`,
          ["table: cache_lookup@cache.c, main@main.c", "duplicate externals: 1", "hits visible outside cache.c: no"],
        ),
        compare(
          "link-compare",
          `static int count = 0;   // at file scope
void bump(void) { count++; }`,
          `int count = 0;          // at file scope
void bump(void) { count++; }`,
          "Same code inside bump, different meaning: static hides count from other files (internal linkage); without it every unit shares the one symbol.",
        ),
        realCase(
          "link-case",
          "The duplicate symbol at 3 a.m.",
          "Two developers each add a helper named format_time to their own .c files. Both compile fine alone.",
          "The final link fails: 'multiple definition of format_time'.",
          "Both definitions have external linkage, so the linker sees two symbols with one name and refuses to guess.",
          "Mark the helper static in each file (they were never meant to be shared), or rename one and declare it in a header if it should be shared.",
        ),
        question(
          "q-link-static",
          "linkage",
          "What does static on a file-scope function actually control?",
          { value: "The function's return value", shared: "Whether other translation units can link to it", speed: "How fast the compiler optimizes it", storage: "Where the function's code is stored" },
          "shared",
          "static at file scope gives internal linkage — the symbol stays in that object file's private namespace.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "declarations",
      title: "Declarations, definitions, headers",
      simpler: "A declaration is a business card — it tells callers the name and shape. A definition is the actual employee — there can be many cards but only one employee.",
      blocks: [
        text(
          "decl-text",
          "A function declaration (prototype) says 'this exists, with this signature'. A definition says 'here is the body'. You may repeat declarations freely; a second definition of the same external symbol is a link error. Headers exist to share declarations: every .c that calls a function includes the header, and exactly one .c defines it.",
        ),
        code(
          "decl-code",
          "c",
          `/* util.h — declarations only, safe to include anywhere */
#ifndef UTIL_H
#define UTIL_H

int helper(int x);
void helper_init(void);

#endif

/* util.c — the one definition */
#include "util.h"
int helper(int x) { return x * 2; }

/* main.c — sees only the header */
#include "util.h"
int main(void) { return helper(21); }`,
          "Header declares, source defines",
        ),
        question(
          "q-decl-call",
          "declarations",
          "main.c calls helper(21) but only includes stdio.h. What does modern C (C99 and later) do?",
          { ok: "It links fine — the compiler finds helper later", warn: "It warns about implicit declaration and may miscompile", err: "It is a constraint violation — a hard error", slow: "It compiles but runs slower" },
          "err",
          "Since C99 an implicit function declaration is a constraint violation; GCC treats it as an error by default in recent versions.",
          { kind: "find-bug", difficulty: 2 },
        ),
        question(
          "q-decl-where",
          "declarations",
          "Where should the prototype for a shared function live?",
          { cpp: "In every .c file that uses it, copied by hand", header: "In a header included by callers and the defining file", nowhere: "Nowhere — C finds functions automatically", main: "Only in main.c" },
          "header",
          "One header is the single source of truth for the signature; every caller and the definition include it, so mismatches fail at compile time.",
          { kind: "choice", difficulty: 1 },
        ),
        realCase(
          "decl-case",
          "The silent int return",
          "On a 64-bit Linux build, a caller treats a function's return value as int while the definition returns a pointer-sized value.",
          "The program crashes intermittently — the upper half of the return register is garbage.",
          "No prototype was visible at the call site, so the compiler assumed int helper() and truncated the pointer.",
          "Include the header with the real prototype everywhere; the compiler then checks every call against the true signature.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Any time you touch a Makefile, a build script, or a 'works on my machine' link failure",
      "When adding a function that several .c files share",
      "When deciding whether a helper should be static or declared in a header",
    ],
    avoid: [
      "Day-to-day coding inside one file — you rarely think about stages until something fails",
      "Choosing algorithms or data structures — that is later in the track",
    ],
  },

  explain: {
    prompt: "Explain why C compiles each .c file separately and what the linker does that the compiler cannot.",
    modelAnswer:
      "Each .c file is a translation unit: after preprocessing it is compiled alone into an object file with machine code and a symbol table. The compiler cannot see other .c files, so it cannot resolve calls to functions defined elsewhere. The linker runs later on all object files and libraries: it matches every undefined symbol to a definition, lays out the code in memory, and produces the executable. That split is why 'undefined reference' is a link error — the compiler succeeded; only the linker had the whole picture.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-pipe",
      "pipeline",
      "Which tool turns assembly into an object file?",
      { compiler: "The compiler", assembler: "The assembler", linker: "The linker", preprocessor: "The preprocessor" },
      "assembler",
      "The assembler translates .s files into .o files containing machine code and symbols.",
    ),
    reviewQuestion(
      "rq-tu",
      "translation-unit",
      "A .c file can call a function defined in another .c file only if…",
      { nothing: "Nothing — all files are always visible", declared: "A declaration is visible at the call site and the linker finds the definition", static: "The other function is marked static", include: "The other .c file is #included" },
      "declared",
      "The call site needs a declaration (usually via a header); the linker then resolves the symbol to the one definition.",
    ),
    reviewQuestion(
      "rq-static",
      "linkage",
      "static at file scope means…",
      { const: "The value can never change", internal: "Internal linkage — other translation units cannot reference it", fast: "The compiler always inlines it", heap: "It is stored on the heap" },
      "internal",
      "static controls linkage, not mutability. The variable stays private to its translation unit but can change.",
    ),
    reviewQuestion(
      "rq-header",
      "declarations",
      "A function is used by three .c files. Where do its prototype and definition go?",
      { proto3: "Copy the prototype into all three files", header: "Prototype in a shared header, one definition in one .c", proto0: "No prototype needed", def3: "Define it in all three files" },
      "header",
      "The header shares the declaration; exactly one .c file holds the definition.",
    ),
    reviewQuestion(
      "rq-linkerr",
      "symbols",
      "'Undefined reference to foo' means…",
      { compile: "The compiler rejected foo's syntax", link: "Some object file needs foo but no object file or library defines it", run: "foo crashed at runtime", pre: "The preprocessor dropped foo" },
      "link",
      "It is a linker error: a needed symbol has no definition anywhere in the link.",
    ),
  ],

  summary: [
    "Four stages: preprocess, compile, assemble, link — each a separate tool",
    "Each .c file is one translation unit, compiled alone into an object file",
    "File-scope names default to external linkage; static makes them private",
    "Headers carry declarations; exactly one .c file holds each definition",
    "The linker resolves symbols across object files — 'undefined reference' is its error",
  ],

  sources: [
    { label: "cppreference: C compilation model", url: "https://en.cppreference.com/w/c/language/translation_phases" },
    { label: "cppreference: C declarations and linkage", url: "https://en.cppreference.com/w/c/language/linkage" },
    { label: "GCC manual: overall options", url: "https://gcc.gnu.org/onlinedocs/gcc/Overall-Options.html" },
    { label: "Beej's Guide: build systems", url: "https://beej.us/guide/bgnet/html/" },
  ],
};
