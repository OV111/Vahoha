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
  topicId: "c-setjmp",
  title: "C non-local jumps: setjmp and longjmp",
  mystery:
    "An error five calls deep must abort the whole operation — but C only returns one level at a time. setjmp 'remembers' a point and longjmp jumps back to it, skipping every frame between. Powerful — and it skips their cleanup. What breaks?",
  minutes: 30,
  lang: "c",
  requires: ["c-error-handling", "c-memory-layout"],

  shortAnswer:
    "setjmp saves the CPU state (stack pointer, registers, return address) and returns 0 the first time; longjmp restores that state and makes setjmp return again with a nonzero value — jumping back across any number of frames. It's C's poor-man's exception: great for aborting deep error paths, but it skips destructors/cleanup in the frames it jumps over, clobbers non-volatile locals, and is not thread-safe across threads.",

  ideas: [
    { id: "setjmp-mech", text: "setjmp saves CPU state and returns 0; longjmp restores it and setjmp returns again with the longjmp value" },
    { id: "skip-frames", text: "longjmp abandons every frame between the jump and the setjmp — their cleanup never runs" },
    { id: "volatile-locals", text: "Non-volatile locals modified after setjmp have indeterminate values after longjmp — declare them volatile" },
    { id: "use-cases", text: "Good for aborting deep operations; bad for routine error handling — prefer return codes and goto" },
    { id: "thread-safety", text: "jmp_buf is per-thread — longjmp can only jump within the same thread's stack" },
  ],

  misconceptions: [
    {
      id: "exceptions",
      belief: "setjmp/longjmp are C's exceptions",
      correction: "They're non-local jumps, not exceptions — no error object, no type safety, and they skip cleanup. Use return codes for routine errors.",
    },
    {
      id: "cleanup-runs",
      belief: "longjmp runs cleanup in the frames it jumps over",
      correction: "It abandons those frames entirely — their local destructors (free, fclose) never run. Resources leak unless you clean up before jumping.",
    },
    {
      id: "locals-safe",
      belief: "Local variables keep their values across longjmp",
      correction: "Non-volatile locals modified between setjmp and longjmp are indeterminate — the CPU state is restored, not the C abstract machine's view.",
    },
    {
      id: "cross-thread",
      belief: "longjmp can jump between threads",
      correction: "jmp_buf is tied to the thread's stack — longjmp only works within the same thread.",
    },
    {
      id: "always-use",
      belief: "setjmp/longjmp is the right tool for error handling",
      correction: "For routine errors, return codes and goto cleanup are safer and clearer. Reserve setjmp for catastrophic aborts like parsers or REPLs.",
    },
  ],

  sections: [
    {
      id: "mechanism",
      title: "How the jump works",
      simpler: "setjmp takes a snapshot of 'where you are' — registers, stack pointer, return address. longjmp rewinds the CPU to that snapshot, as if the intervening calls never happened. The function containing setjmp runs twice: once normally, once when longjmp fires.",
      blocks: [
        text(
          "mech-text",
          "jmp_buf is an opaque array that setjmp fills with the CPU state. setjmp returns 0 on the direct path; when longjmp(env, val) runs later, it restores that state and setjmp returns AGAIN — this time with val (0 is converted to 1). The code after setjmp must handle both returns. Every frame between the longjmp call and the setjmp is abandoned — their locals vanish, their cleanup never runs.",
        ),
        code(
          "mech-code",
          "c",
          `#include <setjmp.h>

jmp_buf env;

int risky_deep(int level) {
    if (level == 5) longjmp(env, 42);   /* jump all the way back */
    return risky_deep(level + 1);       /* recursive descent */
}

int main(void) {
    if (setjmp(env) == 0) {
        risky_deep(0);   /* runs, eventually longjmps */
    } else {
        /* back here with val=42 — frames 0-4 abandoned */
        printf("caught jump\\n");
    }
    return 0;
}`,
          "The function runs twice",
        ),
        jsModel(
          "mech-model",
          "setjmp as a saved continuation",
          `// Model: setjmp saves state; longjmp restores it — function runs twice.
function makeEnv() { return { saved: null, calls: 0 }; }
function setjmp(env) { env.saved = { point: "after-setjmp" }; return 0; }
function longjmp(env, val) { env.jumpVal = val || 1; throw { longjmp: true }; }
const env = makeEnv();
let first = true;
try {
  // simulate: setjmp returns 0, then code runs, then longjmp fires
  const r = setjmp(env);
  console.log(["setjmp returned", r, "— running body"].join(" "));
  // ... deep call that longjmps ...
  longjmp(env, 42);
} catch (e) {
  if (e.longjmp) {
    console.log(["longjmp fired with", env.jumpVal].join(" "));
    console.log(["setjmp would now return", env.jumpVal, "instead of 0"].join(" "));
  }
}
console.log("frames between jump and setjmp were abandoned");`,
          ["setjmp returned 0 — running body", "longjmp fired with 42", "setjmp would now return 42 instead of 0", "frames between jump and setjmp were abandoned"],
        ),
        question(
          "q-setjmp-twice",
          "setjmp-mech",
          "How many times does the function containing setjmp effectively 'run' its post-setjmp code?",
          { once: "Once", twice: "Twice — once on the direct path, once when longjmp returns control", never: "Never after setjmp", loop: "In a loop" },
          "twice",
          "setjmp returns 0 first; longjmp makes it return again with a nonzero value — the code after it runs both times.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-longjmp-val",
          "setjmp-mech",
          "longjmp(env, 0) causes setjmp to return…",
          { zero: "0", one: "1 — 0 is converted to 1 so it's distinguishable", err: "An error", null: "NULL" },
          "one",
          "longjmp's value can't be 0 (that would look like the first return) — the standard converts 0 to 1.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "dangers",
      title: "What longjmp skips",
      simpler: "longjmp is a trapdoor — it drops you straight to the setjmp point, bypassing every floor in between. Whatever cleanup those floors had planned never happens: open files stay open, mallocs stay allocated.",
      blocks: [
        text(
          "danger-text",
          "The frames longjmp abandons never execute their remaining code — no fclose, no free, no finally-equivalent. If deep code opened resources before the jump, they leak. Non-volatile local variables modified after setjmp have indeterminate values when setjmp returns again (the CPU registers were restored, but the C abstract machine doesn't guarantee the values). And jmp_buf is not shareable across threads — a longjmp can only unwind the same thread's stack.",
        ),
        code(
          "danger-code",
          "c",
          `jmp_buf env;

void deep(void) {
    FILE *f = fopen("x", "r");
    char *buf = malloc(100);
    if (ferror(f)) longjmp(env, 1);   /* LEAKS f and buf! */
    /* cleanup here never runs on the jump path */
}

int main(void) {
    volatile int important = 0;   /* volatile survives longjmp */
    int fragile = 0;              /* modified after setjmp → indeterminate */
    if (setjmp(env) == 0) deep();
    /* f and buf leaked; fragile's value is unreliable */
    return 0;
}`,
          "Leaks and indeterminate locals",
        ),
        compare(
          "danger-compare",
          `/* WRONG: locals can be garbage after longjmp */
int count = 0;
if (setjmp(env) == 0) { count++; deep(); }
/* count may be 0 or 1 here — indeterminate */`,
          `/* RIGHT: volatile locals keep their values */
volatile int count = 0;
if (setjmp(env) == 0) { count++; deep(); }
/* count is reliable across the jump */`,
          "The C standard only guarantees volatile locals (and those not modified between setjmp and longjmp) keep their values — everything else is indeterminate.",
        ),
        realCase(
          "danger-case",
          "The parser that leaked on syntax errors",
          "A config parser uses setjmp/longjmp to abort on syntax errors, jumping back to retry.",
          "Every syntax error leaks the partially-built AST — file descriptors and nodes accumulate until OOM.",
          "longjmp skipped the cleanup code in every frame between the error and the setjmp — frees never ran.",
          "Before longjmp, run cleanup explicitly (free partial structures), or restructure so errors return codes that unwind normally.",
        ),
        question(
          "q-leak-jump",
          "skip-frames",
          "Resources allocated in frames that longjmp skips…",
          { freed: "Are freed automatically", leak: "Leak — their cleanup code never runs", safe: "Are safe", gc: "Are garbage collected" },
          "leak",
          "The abandoned frames never execute fclose/free — anything they held leaks unless cleaned before the jump.",
          { kind: "find-bug", difficulty: 1 },
        ),
        question(
          "q-volatile",
          "volatile-locals",
          "A local modified between setjmp and longjmp needs…",
          { static: "static storage", volatile: "volatile qualifier to keep its value reliably", const: "const", global: "Global scope" },
          "volatile",
          "Only volatile (or unmodified) locals are guaranteed to retain values across longjmp — others are indeterminate.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-thread",
          "thread-safety",
          "longjmp can jump…",
          { threads: "Between any threads", same: "Only within the same thread's stack", global: "To any thread", main: "Only to main" },
          "same",
          "jmp_buf captures one thread's stack state — jumping across threads would corrupt both stacks.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "usage",
      title: "When to use it",
      simpler: "setjmp/longjmp is the emergency brake, not the steering wheel — reach for it when an error deep in recursive or callback-heavy code must abort everything, not for everyday error handling.",
      blocks: [
        text(
          "use-text",
          "Legitimate uses: aborting a recursive-descent parser on syntax error, escaping a deeply nested callback, implementing a REPL that recovers from bad input, or longjmp-ing out of signal-handler-adjacent cleanup. The pattern: setjmp once at the operation's top level, deep code longjmps with an error code, the top cleans up and reports. For routine errors — file not found, bad argument — return codes and goto cleanup are clearer and safer.",
        ),
        code(
          "use-code",
          "c",
          `static jmp_buf parse_env;

void syntax_error(const char *msg) {
    fprintf(stderr, "parse error: %s\\n", msg);
    longjmp(parse_env, 1);   /* abandon the whole parse */
}

int parse_all(const char *src) {
    if (setjmp(parse_env) != 0) {
        return -1;           /* jumped here — top-level cleanup */
    }
    /* recursive descent calls syntax_error on bad tokens */
    return parse_expr(src);
}`,
          "Top-level setjmp, deep longjmp",
        ),
        jsModel(
          "use-model",
          "Exception-like abort via saved state",
          `// Model: top-level 'catch' via setjmp; deep code throws via longjmp.
let jumped = false, jumpCode = 0;
function setjmpTop() { jumped = false; jumpCode = 0; return 0; }
function longjmpDeep(code) { jumped = true; jumpCode = code; }
function deepParse(tokens) {
  for (const t of tokens) {
    if (t === "BAD") { longjmpDeep(1); return "unreachable"; }
  }
  return "parsed ok";
}
function repl(tokens) {
  setjmpTop();                    // snapshot at top level
  const r = deepParse(tokens);    // may "longjmp" deep inside
  if (jumped) return "error " + jumpCode + " — continuing REPL";
  return r;
}
console.log(repl(["(", "1", ")"]));
console.log(repl(["(", "BAD", ")"]));
console.log(repl(["(", "2", ")"]));   // recovers for next input`,
          ["parsed ok", "error 1 — continuing REPL", "parsed ok"],
        ),
        question(
          "q-when",
          "use-cases",
          "setjmp/longjmp is appropriate for…",
          { routine: "Routine error handling", abort: "Aborting deep recursive/callback operations on catastrophic errors", always: "Every error", never: "Never use it" },
          "abort",
          "It's for unwinding many frames on fatal errors — parsers, REPLs — not everyday return-code errors.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-vs-return",
          "use-cases",
          "For a simple 'file not found' error you should prefer…",
          { longjmp: "longjmp to top", return: "Return codes and goto cleanup — clearer and safer", setjmp: "setjmp everywhere", errno: "Only errno" },
          "return",
          "Routine errors belong in return values; setjmp/longjmp skips cleanup and is harder to reason about.",
          { kind: "choice", difficulty: 1 },
        ),
        realCase(
          "use-case",
          "The calculator that recovered",
          "An interactive calculator evaluates expressions recursively; a syntax error deep in the parse used to crash the whole program.",
          "Users lost all state on every typo — one bad expression killed the session.",
          "No error recovery — the parse just returned failure up the chain or crashed.",
          "setjmp at the REPL top level + longjmp on syntax error lets the calculator report the error and continue with the next input.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Aborting deeply nested operations — parsers, recursive evaluators, REPLs",
      "Escaping callback-heavy code where return codes can't reach the top",
      "Implementing non-local error recovery with explicit cleanup before jumping",
    ],
    avoid: [
      "Routine error handling — return codes and goto are clearer and safer",
      "When you need cleanup in skipped frames — longjmp bypasses it",
      "Multi-threaded jumps — jmp_buf is per-thread only",
    ],
  },

  explain: {
    prompt: "Explain setjmp/longjmp: the mechanism, what it skips, and when it's appropriate.",
    modelAnswer:
      "setjmp saves the CPU state (registers, stack pointer, return address) into a jmp_buf and returns 0; longjmp(env, val) restores that state so setjmp returns again with val (0 becomes 1) — the containing function effectively runs its post-setjmp code twice. longjmp abandons every frame between the jump and setjmp: their cleanup never runs, so resources leak unless freed before jumping, and non-volatile locals modified in between become indeterminate. jmp_buf is per-thread. It's appropriate for catastrophic aborts — parser errors, REPL recovery — not routine error handling, where return codes and goto cleanup are safer.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-twice",
      "setjmp-mech",
      "setjmp returns…",
      { once: "Once with 0", twice: "0 first, then longjmp's value on the jump return", never: "Never", loop: "In a loop" },
      "twice",
      "Direct path returns 0; longjmp makes it return again with the jump value.",
    ),
    reviewQuestion(
      "rq-val",
      "setjmp-mech",
      "longjmp(env, 0) results in setjmp returning…",
      { zero: "0", one: "1 — 0 is converted", err: "Error", null: "NULL" },
      "one",
      "0 would be indistinguishable from the first return, so it becomes 1.",
    ),
    reviewQuestion(
      "rq-skip",
      "skip-frames",
      "Frames skipped by longjmp…",
      { clean: "Run their cleanup", leak: "Never run cleanup — resources leak", safe: "Are safe", gc: "Are collected" },
      "leak",
      "Abandoned frames never execute fclose/free — leaks unless pre-cleaned.",
    ),
    reviewQuestion(
      "rq-volatile",
      "volatile-locals",
      "Locals modified after setjmp need…",
      { volatile: "volatile to keep values reliably", static: "static", const: "const", global: "global scope" },
      "volatile",
      "Only volatile or unmodified locals are guaranteed across longjmp.",
    ),
    reviewQuestion(
      "rq-thread",
      "thread-safety",
      "longjmp works…",
      { threads: "Across threads", same: "Only within the same thread", global: "Globally", main: "Only to main" },
      "same",
      "jmp_buf is bound to one thread's stack.",
    ),
    reviewQuestion(
      "rq-when",
      "use-cases",
      "setjmp/longjmp suits…",
      { routine: "Routine errors", abort: "Catastrophic aborts in deep recursion/callbacks", always: "All errors", never: "Never" },
      "abort",
      "Reserve it for unwinding many frames on fatal errors.",
    ),
  ],

  summary: [
    "setjmp saves CPU state; longjmp restores it — function runs post-setjmp code twice",
    "longjmp value can't be 0 (becomes 1)",
    "Skipped frames never clean up — resources leak unless freed before jumping",
    "Non-volatile locals modified after setjmp are indeterminate",
    "jmp_buf is per-thread — no cross-thread jumps",
    "Use for catastrophic aborts (parsers, REPLs), not routine errors",
  ],

  sources: [
    { label: "cppreference: setjmp", url: "https://en.cppreference.com/w/c/error/setjmp" },
    { label: "man7.org: setjmp(3)", url: "https://man7.org/linux/man-pages/man3/setjmp.3.html" },
    { label: "Beej's Guide: setjmp/longjmp", url: "https://beej.us/guide/bgnet/html/" },
  ],
};
