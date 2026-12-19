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
  topicId: "c-pointer-types",
  title: "C pointers: pointer-to-pointer and function pointers",
  mystery:
    "A function takes an int** and the caller passes &count where count is an int. It compiles and corrupts a random stack slot. int** and int* are both 'just pointers' to the compiler — but they point at different things. What does the extra * buy you?",
  minutes: 30,
  lang: "c",
  requires: ["c-memory-layout", "c-pointer-bugs"],

  shortAnswer:
    "A pointer-to-pointer (int**) points at a pointer — used for out-parameters, arrays of pointers, and strings of strings. A function pointer stores the address of a function, letting you choose behavior at runtime: callbacks, dispatch tables, qsort comparators. Both are just addresses; the type tells the compiler how many dereferences to perform and what the final type is.",

  ideas: [
    { id: "ptr-ptr", text: "int** points at an int* — one dereference gives you a pointer you can read or change" },
    { id: "out-param", text: "Passing &local lets a function write back a value — C's substitute for return-by-reference" },
    { id: "fn-ptr", text: "A function pointer holds a function's address; calling through it runs whichever function was stored" },
    { id: "fn-ptr-syntax", text: "Declare with (*name)(args) inside the type; call like a normal function" },
    { id: "dispatch", text: "Function pointers enable callbacks, qsort/bsearch comparators, and state-machine dispatch tables" },
  ],

  misconceptions: [
    {
      id: "ptr-ptr-same",
      belief: "int* and int** are interchangeable — they're both pointers",
      correction: "They point at different types: int* points at an int, int** points at an int*. Swapping them type-puns and corrupts memory.",
    },
    {
      id: "fn-ptr-call",
      belief: "You call a function pointer with extra syntax like (*fp)() only",
      correction: "fp() and (*fp)() are equivalent for function pointers — the parentheses in the declaration are what matter, not the call.",
    },
    {
      id: "fn-ptr-null-safe",
      belief: "A function pointer is always valid once declared",
      correction: "Like any pointer it can be NULL or garbage — always check before calling or you get a jump to nowhere.",
    },
    {
      id: "out-param-ret",
      belief: "You need pointer-to-pointer to return a value",
      correction: "Return values cover most cases; &out is for when a function must produce several values or a pointer it allocated.",
    },
  ],

  sections: [
    {
      id: "ptr-ptr",
      title: "Pointer to pointer",
      simpler: "If a pointer is a note saying 'the answer is at address X', a pointer-to-pointer is a note saying 'the note with the answer is at address Y'. You need it when the thing you're pointing at can itself move or be replaced.",
      blocks: [
        text(
          "pp-text",
          "int **pp points at an int * — dereferencing once gives you a pointer, twice gives you the int. The classic uses: out-parameters (pass &p so the function can change which object p refers to), arrays of pointers (char **argv — each element is a char*), and multi-level structures like a list of strings. Each * in the type adds one dereference.",
        ),
        code(
          "pp-code",
          "c",
          `void make_buffer(char **out, size_t n) {
    *out = malloc(n);        /* writes through ** to set caller's pointer */
    if (*out) (*out)[0] = '\\0';
}

int main(void) {
    char *buf = NULL;
    make_buffer(&buf, 64);   /* pass address of the pointer */
    /* buf now points at 64 bytes; caller frees it */
    free(buf);
    return 0;
}`,
          "Out-parameter via pointer-to-pointer",
        ),
        jsModel(
          "pp-model",
          "Double indirection as a cell containing a reference",
          `// Model: a pointer is a box holding an address; ** lets you swap the address.
function makeBuffer(out) {
  out.addr = 0x2000;        // *out = malloc(...) writes the pointer itself
  return out.addr;
}
const caller = { addr: null };  // char *buf = NULL
makeBuffer(caller);            // &buf
console.log("after call, buf points at 0x" + caller.addr.toString(16));
caller.addr = null;            // free(buf); buf = NULL
console.log(["after free+NULL, buf.addr =", String(caller.addr)].join(" "));`,
          ["after call, buf points at 0x2000", "after free+NULL, buf.addr = null"],
        ),
        question(
          "q-pp-deref",
          "ptr-ptr",
          "int x = 5; int *p = &x; int **pp = &p; What is **pp?",
          { five: "5", addr: "The address of x", ptr: "The address of p", err: "Compile error" },
          "five",
          "*pp gives p (an int*), **pp gives *p which is x = 5. Each * peels one level.",
          { kind: "predict", difficulty: 2 },
        ),
        question(
          "q-out-param",
          "out-param",
          "Why does make_buffer take char ** instead of char *?",
          { speed: "It's faster", change: "So it can change the caller's pointer itself, not just the pointed-to data", size: "char** is bigger", req: "C requires it" },
          "change",
          "A char* parameter copies the pointer — the function can't redirect the caller's variable. char** lets it write a new address into the caller's pointer.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "fn-ptrs",
      title: "Function pointers",
      simpler: "A function pointer is a saved phone number for a function — store it, pass it around, and 'call' it later to reach whoever's number you saved.",
      blocks: [
        text(
          "fp-text",
          "Functions in C are not first-class values, but their addresses are. A function pointer has type 'pointer to function returning T taking args'. Declare it as int (*fp)(int) — the parentheses matter. Assign a function name (which decays to its address), store it in structs or arrays, pass it as a callback. Calling fp(x) jumps to whatever function was stored.",
        ),
        code(
          "fp-code",
          "c",
          `int add(int a, int b) { return a + b; }
int sub(int a, int b) { return a - b; }

int apply(int (*op)(int, int), int x, int y) {
    return op(x, y);      /* call through the pointer */
}

int main(void) {
    int (*ops[2])(int, int) = { add, sub };  /* dispatch table */
    printf("%d %d\\n", apply(add, 5, 3), apply(ops[1], 5, 3));
    return 0;
}
// prints: 8 2`,
          "Callbacks and dispatch tables",
        ),
        jsModel(
          "fp-model",
          "A function pointer as a stored reference",
          `// In JS functions are already values; the C idea maps directly.
const ops = { add: (a, b) => a + b, sub: (a, b) => a - b };
function apply(op, x, y) { return op(x, y); }   // like op(x,y) in C
console.log(["add:", apply(ops.add, 5, 3)].join(" "));
console.log(["sub:", apply(ops.sub, 5, 3)].join(" "));
// NULL check before calling, like C:
const maybe = null;
console.log(["call guarded:", maybe ? maybe(1, 2) : "skipped — NULL check"].join(" "));`,
          ["add: 8", "sub: 2", "call guarded: skipped — NULL check"],
        ),
        compare(
          "fp-compare",
          `int (*fp)(int);        /* pointer to function */
fp = add;               // OK: add decays to &add
(*fp)(3);               // calls add(3)

int *fp2(int);          /* WRONG: declares a function returning int* */`,
          `int (*fp)(int);       /* correct: fp is a pointer to a function */`,
          "The parentheses bind *fp as a unit — without them you declare a function, not a pointer. This is the #1 function-pointer syntax trap.",
        ),
        question(
          "q-fp-decl",
          "fn-ptr-syntax",
          "Which declares fp as a pointer to a function taking int and returning int?",
          { a: "int *fp(int)", b: "int (*fp)(int)", c: "int (fp*)(int)", d: "int *(fp)(int)" },
          "b",
          "The (*fp) grouping makes fp the pointer; int *fp(int) declares a function returning int*.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-fp-callback",
          "dispatch",
          "qsort's second argument is a function pointer because…",
          { speed: "It's faster", generic: "qsort doesn't know your element type — you supply the comparison rule at runtime", size: "It saves memory", req: "C requires callbacks" },
          "generic",
          "qsort is type-agnostic: the comparator pointer tells it how to order your specific elements.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-fp-what",
          "fn-ptr",
          "What does a function pointer actually store?",
          { code: "A copy of the function's machine code", addr: "The function's address in memory", name: "The function's name as text", stack: "A pointer to the stack" },
          "addr",
          "It stores the entry-point address; calling it jumps there with your arguments.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "uses",
      title: "Where they show up",
      simpler: "Callbacks in event loops, comparators in qsort, state machines in parsers, and vtables in every C++ object — function pointers are how C does 'choose the behavior later'.",
      blocks: [
        text(
          "use-text",
          "Real uses: qsort/bsearch take a comparator function pointer; signal handlers are function pointers; structs hold them for callbacks (a 'close' method on a file abstraction); parsers use them for state dispatch; and C++ virtual functions compile down to vtable function pointers. The signature must match exactly — wrong arg types are UB even if it 'calls something'.",
        ),
        code(
          "use-code",
          "c",
          `struct handler {
    void (*on_data)(const char *buf, size_t n);
    void (*on_error)(int code);
};

void log_data(const char *buf, size_t n) {
    fwrite(buf, 1, n, stdout);
}

int main(void) {
    struct handler h = { log_data, NULL };
    if (h.on_data) h.on_data("hi\\n", 3);  /* always NULL-check fn ptrs */
    return 0;
}`,
          "Callbacks stored in structs",
        ),
        realCase(
          "use-case",
          "The comparator that sorted wrong",
          "A qsort call passes a comparator declared int cmp(const void*, const void*) but defined with int args by mistake.",
          "Elements sort incorrectly or the program crashes — the function pointer signature didn't match.",
          "Function pointers don't check signatures; calling through a mismatched pointer is UB.",
          "Match the exact prototype qsort expects, and cast inside the comparator to your element type.",
        ),
        jsModel(
          "use-model",
          "Dispatch table indexed by state",
          `// Parser state machine via function pointers (JS analog).
const states = {
  start: (ch) => ch === "(" ? "expr" : "start",
  expr: (ch) => ch === ")" ? "end" : "expr",
  end: () => "end",
};
let state = "start";
for (const ch of "(a+b)") state = states[state](ch);
console.log(["final state:", state].join(" "));`,
          ["final state: end"],
        ),
        question(
          "q-fp-match",
          "fn-ptr-syntax",
          "Why must a function pointer's signature match exactly?",
          { conv: "The compiler converts types", ub: "Calling through a mismatched pointer is undefined behavior — args/return won't line up", warn: "It only warns", slow: "It's slower" },
          "ub",
          "The caller sets up registers/stack per the declared signature; a mismatch corrupts the call — no runtime check exists.",
          { kind: "find-bug", difficulty: 2 },
        ),
        question(
          "q-fp-null",
          "dispatch",
          "Before calling a possibly-NULL function pointer you should…",
          { try: "Wrap in try/catch", check: "Test it for NULL first", init: "Always initialize structs", cast: "Cast to int" },
          "check",
          "A NULL function pointer call jumps to address 0 — check `if (fp)` first, like any pointer.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Callbacks: event handlers, hooks, comparators for qsort/bsearch",
      "Out-parameters when a function must return several values or a new pointer",
      "Dispatch tables for state machines and plugin-style design",
    ],
    avoid: [
      "When a struct return or a simple out-param (int*) suffices — ** is rarely needed",
      "Storing function pointers long-term across library boundaries without stable signatures",
    ],
  },

  explain: {
    prompt: "Explain what a function pointer is in C and why its declaration syntax confuses everyone.",
    modelAnswer:
      "A function pointer stores the address of a function so you can choose which function runs at runtime — callbacks, qsort comparators, dispatch tables. The syntax int (*fp)(int) declares fp as a pointer to a function because the parentheses group *fp; without them int *fp(int) declares a function returning int*. The signature must match the stored function exactly — calls go through raw addresses with no type checking, so a mismatch is undefined behavior.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-pp",
      "ptr-ptr",
      "int **pp points at…",
      { int: "An int", intptr: "An int*", pp: "An int**", char: "A char" },
      "intptr",
      "Each * is one level: pp → int* → int.",
    ),
    reviewQuestion(
      "rq-out",
      "out-param",
      "To let a function change the caller's pointer, pass…",
      { p: "The pointer itself", pp: "A pointer to the pointer (&p)", val: "The value", null: "NULL" },
      "pp",
      "&p gives the function write access to the caller's pointer variable.",
    ),
    reviewQuestion(
      "rq-decl",
      "fn-ptr-syntax",
      "int (*fp)(int) declares…",
      { func: "A function returning int*", ptr: "A pointer to a function int(int)", var: "A pointer to int", arr: "An array of functions" },
      "ptr",
      "The (*fp) grouping makes fp the pointer to a function.",
    ),
    reviewQuestion(
      "rq-call",
      "dispatch",
      "qsort needs a function pointer because…",
      { fast: "Speed", generic: "It's type-agnostic — you supply the comparison rule", req: "Required by POSIX", mem: "Memory layout" },
      "generic",
      "The comparator pointer provides the ordering rule for whatever element type you pass.",
    ),
    reviewQuestion(
      "rq-match",
      "fn-ptr-syntax",
      "A function pointer call with the wrong signature is…",
      { warn: "A warning", ub: "Undefined behavior", ok: "Safe", err: "Compile error" },
      "ub",
      "No runtime signature check exists; mismatched calls corrupt the stack/registers.",
    ),
  ],

  summary: [
    "int** points at an int* — each * adds a dereference level",
    "&local as an argument lets functions write back pointers (out-params)",
    "Function pointers store a function's address for runtime dispatch",
    "Declare as int (*fp)(args) — parentheses are essential",
    "Signatures must match exactly; mismatched calls are UB",
    "Always NULL-check function pointers before calling",
  ],

  sources: [
    { label: "cppreference: pointers", url: "https://en.cppreference.com/w/c/language/pointer" },
    { label: "cppreference: function declaration", url: "https://en.cppreference.com/w/c/language/function_declaration" },
    { label: "man7.org: qsort(3)", url: "https://man7.org/linux/man-pages/man3/qsort.3.html" },
    { label: "Beej's Guide: pointers", url: "https://beej.us/guide/bgnet/html/" },
  ],
};
