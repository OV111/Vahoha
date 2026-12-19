import { text, question, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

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
  topicId: "c-optimization",
  title: "C optimization: -O0 to -O3 and LTO",
  mystery:
    "The same source at -O0 runs far slower than -O2 — and -O2 isn't just 'faster instructions'. The compiler restructures your code: inlines functions, deletes dead code, vectorizes loops. Those transforms are only legal because C says certain things never happen. What can it assume?",
  minutes: 30,
  lang: "c",
  requires: ["c-tooling", "c-compilation"],

  shortAnswer:
    "-O0 disables optimization for debugging; -O1/-O2/-O3 increase optimization aggressiveness — inlining, dead-code elimination, loop unrolling, vectorization, constant folding. -O2 is the usual release level. Link-time optimization (-flto) lets the linker optimize across object files, enabling cross-module inlining. Optimizations are only legal under the 'no UB' assumption — code with undefined behavior can be 'optimized' into anything.",

  ideas: [
    { id: "o-levels", text: "-O0 debugs, -O1 basic, -O2 standard release, -O3 aggressive (size/speed tradeoffs), -Os size" },
    { id: "what-o2-does", text: "Inlining, dead code elimination, constant propagation, loop transforms, auto-vectorization" },
    { id: "lto", text: "-flto optimizes across object files at link time — cross-module inlining and dead-code removal" },
    { id: "ub-optimization", text: "Optimizations exploit the no-UB assumption — signed overflow, strict aliasing violations get 'optimized' into garbage" },
    { id: "measure", text: "Optimization effects are workload-dependent — measure with perf/gprof, not intuition" },
  ],

  misconceptions: [
    {
      id: "o3-best",
      belief: "-O3 is always faster than -O2",
      correction: "-O3 can produce larger, sometimes slower code — aggressive unrolling/vectorization isn't always a win. -O2 is the safe default.",
    },
    {
      id: "opt-safe",
      belief: "Optimizations preserve exact program behavior",
      correction: "Optimizations are only valid under the no-UB assumption — code with UB can be transformed into anything, including 'working' code that breaks.",
    },
    {
      id: "opt-line-by-line",
      belief: "The compiler optimizes each line independently",
      correction: "It optimizes whole functions/programs — inlining, reordering and eliminating across statements is the whole point.",
    },
    {
      id: "volatile-opt",
      belief: "volatile variables get optimized like normal ones",
      correction: "volatile forces every access — the compiler can't cache, reorder or eliminate volatile reads/writes (hardware registers, MMIO).",
    },
  ],

  sections: [
    {
      id: "levels",
      title: "What the -O levels do",
      simpler: "-O levels are how hard the compiler works to make your code fast. -O0 is 'do exactly what I wrote, slowly'. -O2 is 'be smart but reasonable'. -O3 is 'be aggressive even if the code gets bigger'.",
      blocks: [
        text(
          "lvl-text",
          "-O0 disables optimization — every statement compiles literally, essential for debugging (gdb line mapping stays accurate). -O1 enables basic optimizations: dead code removal, constant folding, simple inlining. -O2 adds the standard release set: more inlining, loop optimizations, instruction scheduling, auto-vectorization where profitable. -O3 enables everything plus aggressive unrolling and vectorization — sometimes larger/slower. -Os optimizes for size. Each level is a superset of the previous, roughly.",
        ),
        code(
          "lvl-code",
          "c",
          `int add(int a, int b) { return a + b; }

int main(void) {
    int x = 2, y = 3;
    int z = add(x, y);      /* -O2 inlines: z = 5 */
    printf("%d\\n", z);
    return 0;
}
/* -O0: calls add() at runtime
   -O2: inlines add, folds to constant 5, may print directly */`,
          "What -O2 does to a simple call",
        ),
        terminal(
          "lvl-terminal",
          "Compare the levels",
          [
            "gcc -O0 main.c -o app_O0 && ./app_O0",
            "gcc -O2 main.c -o app_O2 && ./app_O2",
            "time ./app_O0; time ./app_O2   # on a compute loop",
          ],
          "Same output, different speed — the optimization is invisible until you measure",
        ),
        jsModel(
          "lvl-model",
          "Inlining as a transform",
          `// Model: -O2 inlines small functions and folds constants.
function add(a, b) { return a + b; }
function slow(x, y) { return add(x, y); }        // -O0: calls add
function fast(x, y) { return x + y; }           // -O2: inlined
console.log(["-O0 result:", slow(2, 3)].join(" "));
console.log(["-O2 result:", fast(2, 3)].join(" "));
// constant folding: add(2,3) → 5 at compile time
const folded = 2 + 3;
console.log(["folded constant:", folded].join(" "));
// dead code: result unused → eliminated entirely`,
          ["-O0 result: 5", "-O2 result: 5", "folded constant: 5"],
        ),
        question(
          "q-o0-debug",
          "o-levels",
          "Why use -O0 for debugging?",
          { fast: "It's faster", map: "It keeps the code mapping 1:1 to source lines — gdb breakpoints and stepping stay accurate", size: "Smaller binary", std: "Required" },
          "map",
          "-O0 preserves the source-to-assembly mapping; optimized code moves, merges and deletes lines making debugging confusing.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-o2-default",
          "o-levels",
          "The usual release optimization level is…",
          { o0: "-O0", o2: "-O2", o3: "-O3 always", os: "-Os" },
          "o2",
          "-O2 is the standard release choice — good speed without -O3's occasional regressions.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "transforms",
      title: "What the compiler actually does",
      simpler: "The optimizer is a code rearranger: it inlines your tiny functions, deletes code that can't run, precomputes constants, unrolls loops, and turns scalar math into SIMD vector ops — all while promising the result is 'the same' (if there's no UB).",
      blocks: [
        text(
          "tr-text",
          "Key transforms at -O2+: inlining (small functions copied into callers), dead code elimination (unreachable/unused code removed), constant propagation/folding (2+3 → 5 at compile time), loop unrolling (fewer branch checks), auto-vectorization (scalar loops → SIMD), common subexpression elimination, and instruction scheduling. These are why 'it compiled differently' isn't a bug — it's the optimizer doing its job.",
        ),
        code(
          "tr-code",
          "c",
          `/* what -O2 sees vs what you wrote */
int sum(int *a, int n) {
    int s = 0;
    for (int i = 0; i < n; i++) s += a[i];
    return s;
}
/* -O2 may: unroll the loop, vectorize with SIMD,
   keep s in a register, eliminate the i<n check */

/* dead code you wrote but compiler removes */
int f(int x) {
    if (x < 0) return -1;
    return x * x;    /* negative path handled above */
}`,
          "Source vs optimized reality",
        ),
        jsModel(
          "tr-model",
          "Loop unrolling as a transform",
          `// Model: unrolling does 4 iterations per loop check.
function sumUnrolled(a) {
  let s = 0, i = 0;
  for (; i + 4 <= a.length; i += 4) {
    s += a[i] + a[i+1] + a[i+2] + a[i+3];  // 4 per check
  }
  for (; i < a.length; i++) s += a[i];    // remainder
  return s;
}
const arr = [1,2,3,4,5,6,7,8,9];
console.log(["unrolled sum:", sumUnrolled(arr)].join(" "));
console.log(["iterations of outer loop:", Math.ceil(arr.length / 4), "vs", arr.length, "scalar"].join(" "));
// vectorization model: process 4 lanes at once (SIMD)
function sumVec(a) {
  let lanes = [0,0,0,0];
  for (let i = 0; i < a.length; i++) lanes[i % 4] += a[i];
  return lanes.reduce((x,y)=>x+y,0);
}
console.log(["vector-style sum:", sumVec(arr)].join(" "));`,
          ["unrolled sum: 45", "iterations of outer loop: 3 vs 9 scalar", "vector-style sum: 45"],
        ),
        realCase(
          "tr-case",
          "The loop that got faster for free",
          "A DSP inner loop runs on ARM; nobody changed the code but a compiler upgrade made it 3x faster.",
          "Nobody knew why — the new compiler's auto-vectorizer finally handled the loop the old one couldn't.",
          "Compiler improvements, not code changes, enabled SIMD vectorization the previous version missed.",
          "Check the assembly (Compiler Explorer) to confirm vectorization; don't assume your code is the bottleneck.",
        ),
        question(
          "q-inline",
          "what-o2-does",
          "Inlining means…",
          { call: "Keeping the function call", copy: "Copying the function body into the caller to remove call overhead", remove: "Deleting the function", slow: "Slowing calls" },
          "copy",
          "Small functions get their body copied into callers — removes call overhead and enables further optimization.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-vectorize",
          "what-o2-does",
          "Auto-vectorization turns…",
          { calls: "Function calls into jumps", simd: "Scalar loops into SIMD instructions processing multiple values per instruction", none: "Nothing", math: "Math into lookup tables" },
          "simd",
          "The compiler rewrites loops to use vector registers — 4/8/16 values per instruction instead of 1.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "lto-ub",
      title: "LTO and the UB assumption",
      simpler: "LTO lets the linker optimize across files — inlining a function from util.c into main.c. The catch: all optimizations assume your code has no undefined behavior. One UB and the compiler can 'prove' impossible things and delete your checks.",
      blocks: [
        text(
          "lto-text",
          "-flto (link-time optimization) keeps intermediate representation in object files so the linker can optimize across translation units — cross-module inlining, dead-code elimination of unused functions, better constant propagation. The cost: slower builds, harder debugging, occasional ABI issues. The deeper point: ALL optimization assumes no UB — signed overflow, strict-aliasing violations, null derefs. The compiler reasons 'this can't happen' and removes 'impossible' code; with UB present, 'impossible' is wrong.",
        ),
        code(
          "lto-code",
          "c",
          `/* strict aliasing violation — UB the optimizer exploits */
float f = 1.0f;
int *p = (int *)&f;    /* int* can't alias float — UB */
int i = *p;            /* 'works' until -O2 reorders it */

/* signed overflow — compiler assumes it can't happen */
int x = INT_MAX;
x = x + 1;             /* UB — optimizer may do anything */
if (x < 0) { /* 'impossible' check — may be deleted */ }`,
          "UB the optimizer exploits",
        ),
        terminal(
          "lto-terminal",
          "Building with LTO",
          [
            "gcc -O2 -flto -c *.c        # objects keep IR",
            "gcc -O2 -flto *.o -o app    # linker optimizes across files",
            "gcc -O2 -flto -ffat-lto-objects *.c -o app  # fallback objects too",
          ],
          "-ffat-lto-objects keeps normal .o files too — plugins/debuggers still work",
        ),
        jsModel(
          "lto-model",
          "UB lets the optimizer 'prove' false things",
          `// Model: the optimizer assumes no UB and removes 'impossible' code.
function demo(x) {
  const y = x + 1;            // if x could be INT_MAX this is UB
  // optimizer 'knows' y > x always (no signed overflow)
  if (y < x) return "wrapped"; // deemed impossible → deleted at -O2
  return "normal";
}
console.log(["demo(INT_MAX-1):", demo(2147483646)].join(" "));
console.log("the 'impossible' branch was optimized away — with UB it could've been real");
// strict aliasing model: two views of same bytes
const buf = new ArrayBuffer(4);
const f = new Float32Array(buf);
const i = new Int32Array(buf);
f[0] = 1.5;
console.log(["same bytes as int:", i[0], "— but C says int* can't alias float*"].join(" "));`,
          ["demo(INT_MAX-1): normal", "the 'impossible' branch was optimized away — with UB it could've been real", "same bytes as int: 1069547520 — but C says int* can't alias float*"],
        ),
        realCase(
          "lto-case",
          "The check that -O2 deleted",
          "A bounds check 'can't fail' per the compiler's reasoning — but a signed overflow earlier made the index computation UB.",
          "Release builds crash; debug builds (-O0) work fine — the optimizer removed the 'impossible' check.",
          "Signed overflow upstream was UB; the compiler used that assumption to delete the bounds check as dead code.",
          "Fix the overflow (use unsigned or int64), compile with -fsanitize=undefined to catch it, and don't rely on 'impossible' checks.",
        ),
        question(
          "q-lto",
          "lto",
          "Link-time optimization (-flto) enables…",
          { same: "Same-file optimization only", cross: "Optimization across object files — cross-module inlining and dead-code removal", none: "Nothing", debug: "Better debugging" },
          "cross",
          "LTO keeps IR in objects so the linker optimizes across translation units — functions from different .c files can inline.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-strict-alias",
          "ub-optimization",
          "Strict aliasing says…",
          { any: "Any pointer type can alias any other", rules: "An object should only be accessed through its own type or compatible types — violations are UB", char: "Only char* aliases", none: "No rules" },
          "rules",
          "Accessing an object through an incompatible pointer type is UB — the optimizer assumes it doesn't happen and reorders accordingly.",
          { kind: "choice", difficulty: 3 },
        ),
      ],
    },
    {
      id: "measure",
      title: "Measure, don't guess",
      simpler: "Optimization is workload-specific — -O3 might help your math loop and hurt your branchy parser. The only way to know is to measure: perf for where time goes, gprof for function-level, timing loops for micro-decisions.",
      blocks: [
        text(
          "meas-text",
          "Compiler flags interact with your specific code: -O3's aggressive vectorization helps numeric loops but can bloat branch-heavy code. The workflow: profile first (perf record / gprof), identify the hot spot, try flag/code changes, measure again. Never 'optimize' without a measurement — you can't tell if it helped. volatile and atomic accesses can't be optimized away; function multiversioning and __builtin_expect let you guide the optimizer for hot paths.",
        ),
        code(
          "meas-code",
          "c",
          `/* likely/unlikely hints for branch prediction */
if (__builtin_expect(error != 0, 0)) {  /* cold path */
    handle_error();
}

/* volatile: must access every time — can't optimize away */
volatile int *hw_reg = (volatile int *)0x40000000;
int status = *hw_reg;   /* always reads hardware, never cached */`,
          "Hints the optimizer respects",
        ),
        jsModel(
          "meas-model",
          "Measure before optimizing",
          `// Model: comparing implementations needs real timing — show the pattern.
function timeIt(fn, n) {
  const t = Date.now();
  fn(n);
  return Date.now() - t;
}
function implA(n) { let s = 0; for (let i = 0; i < n; i++) s += i; return s; }
function implB(n) { let s = 0; for (let i = 0; i < n; i += 2) s += i + (i + 1); return s; }
timeIt(implA, 5000000);   // run both — real timings, machine-dependent
timeIt(implB, 5000000);
console.log("implA and implB timed on this machine — numbers vary by CPU");
console.log("the point: only a real measurement tells you if a change helped");
console.log("intuition about 'faster' algorithms is often wrong");`,
          ["implA and implB timed on this machine — numbers vary by CPU", "the point: only a real measurement tells you if a change helped", "intuition about 'faster' algorithms is often wrong"],
        ),
        realCase(
          "meas-case",
          "The optimization that made it slower",
          "A developer switches a hot loop to a 'faster' algorithm based on Big-O intuition.",
          "Performance regresses 20% — the new algorithm has worse cache behavior despite better asymptotics.",
          "Big-O ignores constants and cache effects; the 'better' algorithm does more memory traffic.",
          "Profile with perf before and after; measure wall time on realistic data, not synthetic best cases.",
        ),
        question(
          "q-measure",
          "measure",
          "The right way to choose optimization flags is…",
          { guess: "Guess based on the level number", measure: "Measure on your workload — effects are code-specific", always: "Always use -O3", never: "Never optimize" },
          "measure",
          "Optimization effects depend on your code — profile and measure, don't assume higher is better.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-volatile",
          "measure",
          "volatile prevents the compiler from…",
          { speed: "Speeding up", caching: "Caching, reordering, or eliminating accesses — every read/write happens", opt: "Optimizing", none: "Nothing" },
          "caching",
          "volatile forces every access — used for hardware registers and memory-mapped I/O where reads have side effects.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Release builds — -O2 standard, -O3 after measuring",
      "Debugging — -O0 keeps source mapping for gdb",
      "Cross-module performance — -flto for final optimization",
    ],
    avoid: [
      "Assuming -O3 is always better — measure first",
      "Optimizing code with UB — the compiler exploits it unpredictably",
      "Optimizing without profiling — you can't tell if it helped",
    ],
  },

  explain: {
    prompt: "Explain optimization levels, what -O2 does, LTO, and why UB matters to the optimizer.",
    modelAnswer:
      "-O0 disables optimization for accurate debugging; -O1/-O2/-O3 increase aggressiveness — inlining, dead-code elimination, constant folding, loop unrolling, auto-vectorization. -O2 is the standard release level; -O3 is aggressive and occasionally counterproductive. -flto (link-time optimization) lets the linker optimize across object files for cross-module inlining. All optimization assumes no undefined behavior: signed overflow, strict-aliasing violations and null derefs let the compiler 'prove' impossible things and delete checks — code with UB can be transformed into anything. Measure with perf/gprof rather than guessing; volatile prevents optimization of accesses that must happen.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-o0",
      "o-levels",
      "-O0 is used for…",
      { release: "Release builds", debug: "Debugging — preserves source line mapping", speed: "Maximum speed", size: "Smallest size" },
      "debug",
      "-O0 keeps code mapping 1:1 to source for gdb breakpoints and stepping.",
    ),
    reviewQuestion(
      "rq-o2",
      "o-levels",
      "The usual release level is…",
      { o0: "-O0", o2: "-O2", o3: "-O3", os: "-Os" },
      "o2",
      "-O2 balances speed and code quality; -O3 needs measurement.",
    ),
    reviewQuestion(
      "rq-inline",
      "what-o2-does",
      "Inlining does…",
      { call: "Keeps calls", copy: "Copies function bodies into callers to remove call overhead", del: "Deletes functions", none: "Nothing" },
      "copy",
      "Small functions get inlined — removing call overhead enables further optimization.",
    ),
    reviewQuestion(
      "rq-vector",
      "what-o2-does",
      "Auto-vectorization produces…",
      { scalar: "Scalar code", simd: "SIMD instructions processing multiple values per instruction", none: "Nothing", calls: "Function calls" },
      "simd",
      "Loops get rewritten to use vector registers for parallelism.",
    ),
    reviewQuestion(
      "rq-lto",
      "lto",
      "-flto optimizes…",
      { file: "One file at a time", cross: "Across object files at link time", none: "Nothing", debug: "Debug info" },
      "cross",
      "LTO keeps IR in objects so the linker optimizes across translation units.",
    ),
    reviewQuestion(
      "rq-ub",
      "ub-optimization",
      "Optimizations assume…",
      { any: "Any code works", noub: "No undefined behavior — UB can be 'optimized' into anything", safe: "All code is safe", none: "Nothing" },
      "noub",
      "The compiler reasons under the no-UB assumption; violations break its proofs.",
    ),
    reviewQuestion(
      "rq-measure",
      "measure",
      "Choose optimization flags by…",
      { guess: "Guessing", measure: "Measuring on your workload", level: "Highest -O number", always: "Always -O3" },
      "measure",
      "Effects are code-specific — profile and measure, don't assume.",
    ),
  ],

  summary: [
    "-O0 for debugging, -O2 for release, -O3 after measuring",
    "-O2 does inlining, dead-code elim, constant folding, vectorization",
    "-flto optimizes across object files at link time",
    "All optimization assumes no UB — violations get 'optimized' unpredictably",
    "volatile forces every access (hardware registers, MMIO)",
    "Measure with perf/gprof — optimization effects are workload-specific",
  ],

  sources: [
    { label: "GCC: optimize options", url: "https://gcc.gnu.org/onlinedocs/gcc/Optimize-Options.html" },
    { label: "GCC: LTO", url: "https://gcc.gnu.org/onlinedocs/gcc/Optimize-Options.html" },
    { label: "cppreference: undefined behavior", url: "https://en.cppreference.com/w/c/language/behavior" },
    { label: "Clang: optimizer remarks", url: "https://clang.llvm.org/docs/UsersManual.html" },
  ],
};
