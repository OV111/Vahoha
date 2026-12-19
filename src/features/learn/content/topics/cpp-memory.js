// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-memory",
  title: "C++ memory: stack, heap, pointers and RAII",
  mystery: "A function took an int* and the caller passed &n — everything compiled, yet the change was gone. The pointer type was right, the address was right, and the value still didn't move. What does a pointer actually hand over?",
  minutes: 45,
  lang: "cpp",
  requires: ["cpp-basics", "how-computers-work"],

  shortAnswer:
    "Pointers store addresses — copies alias the same object. References are non-null aliases bound once. The stack gives automatic lifetime (locals die at scope end); the heap is manual (new/delete or leak). Pointer arithmetic scales by pointee size. Storage duration rules decide when objects live; RAII binds resource lifetime to object lifetime so destructors clean up on every path.",

  ideas: [
    { id: "ptr-alias", text: "A pointer stores an address — copies alias the same object; writes through any copy are visible through all" },
    { id: "stack-heap", text: "Stack = automatic fast lifetime tied to scope; heap = manual lifetime you must end with delete or it leaks" },
    { id: "ptr-arith", text: "Pointer arithmetic scales by pointee size — p+1 advances sizeof(T), p[i] is *(p+i)" },
    { id: "storage-duration", text: "Automatic (stack), static (program lifetime), dynamic (heap) — lifetime rules differ per duration" },
    { id: "rai-intro", text: "RAII pairs acquisition with release in ctor/dtor — cleanup runs on every exit path including exceptions" },
  ],

  misconceptions: [
    {
      id: "ptr-copies",
      belief: "Assigning a pointer copies the object it points to",
      correction: "It copies only the address — both pointers name the same object.",
    },
    {
      id: "stack-slow",
      belief: "Stack memory is the slow managed region",
      correction: "Reversed — the stack is the fast automatic region (pointer bump + free cleanup); the heap is the slow manual one.",
    },
    {
      id: "malloc-cpp",
      belief: "malloc/free are the normal C++ way to allocate",
      correction: "malloc returns void* and skips constructors; new runs the constructor. Modern C++ prefers smart pointers and containers.",
    },
  ],

  sections: [
    {
      id: "pointers",
      title: "Pointers and references",
      simpler: "A pointer is a house address on a sticky note — the note doesn't contain the house, just directions to it. Two notes with the same address reach the same house.",
      blocks: [
        text("ptr-1", `A pointer stores an address. \`int *p\` points to an int, \`&x\` takes x's address, \`*p\` dereferences. Assigning \`p = q\` copies the address — both name the same object. A **reference** (\`int &r = x\`) is a non-null alias bound once — it can't reseat and needs no dereference.`),
        { id: "ptr-code", type: "code", lang: "cpp", runnable: false, source: `int x = 10;
int *p = &x;
*p = 42;          // x is now 42
int *q = p;       // same address — *q aliases x
*q = 99;          // x, *p, *q all read 99

void swap(int &a, int &b) {  // references — no pointers needed
  int t = a; a = b; b = t;
}` },
        question("q-alias", "ptr-alias", "Two pointers hold the same address. What does `*p = 7` do to `*q`?", {
          aliases: "*q becomes 7 — same object",
          copy: "*q unchanged — write copies",
          crash: "Crashes",
        }, "aliases", "Pointers name memory — all names to one address reach one object.", { difficulty: 1 }),
      ],
    },
    {
      id: "stack-heap",
      title: "Stack vs heap",
      simpler: "The stack is your desk — grab a spot, work, clear it when you stand up. The heap is a warehouse — you rent space and must return the key yourself.",
      blocks: [
        text("mem-1", `**Automatic storage** (stack) ties lifetime to scope — constructed at declaration, destroyed at \`}\`. Fast: allocation is a pointer bump. **Dynamic storage** (heap): \`new\` allocates, \`delete\` frees — forget delete and you leak; delete twice and you corrupt.`),
        { id: "mem-code", type: "code", lang: "cpp", runnable: false, source: `void demo() {
  int local = 5;            // stack — dies at '}'
  int *heap = new int(5);   // heap — survives '}'
  use(heap);
  delete heap;              // you must return it
}
int *leak = new int[100];   // leaks if never deleted` },
        question("q-leak", "stack-heap", "A function does `new int(1)` and returns the pointer. What must the caller do?", {
          delete: "Eventually delete it — heap ignores scope",
          nothing: "Nothing — dies with function",
          stack: "Move to stack",
        }, "delete", "Heap objects outlive their scope — whoever ends the lifetime owns the delete.", { difficulty: 1 }),
        realCase("dangling-case", "The config that worked until it didn't", "A parser returned a pointer to a Config built inside parse(). Callers used it happily — until a refactor moved the Config into a different scope.", "Intermittent crashes and garbage values under certain call paths — the pointer dangled.", "The Config died at scope end but callers kept the stale address — undefined behavior that 'worked by accident'.", "Return by value or owning smart pointer — never a pointer to a local."),
      ],
    },
    {
      id: "ptr-arith",
      title: "Pointer arithmetic and storage duration",
      simpler: "Pointer arithmetic walks memory in steps of the pointed-to type's size — p+1 is 'the next int', not 'one byte'. Storage duration decides how long objects live: automatic (scope), static (program), dynamic (heap).",
      blocks: [
        text("arith-1", `For \`int *p\`, \`p + 1\` advances \`sizeof(int)\` bytes — arithmetic scales by pointee size. \`p[i]\` is \`*(p+i)\`. Leaving the array's bounds is undefined behavior.\n\n**Storage durations**: automatic (locals — die at scope end), static (globals/\`static\` — live for program duration), dynamic (heap — until delete). \`static\` locals initialize once, thread-safe since C++11.`),
        { id: "arith-code", type: "code", lang: "cpp", runnable: false, source: `int arr[5] = {1,2,3,4,5};
int *p = arr;
int a = *(p + 2);   // arr[2] = 3
int b = p[4];       // arr[4] = 5
// *(p+5) is out of bounds — UB

static int counter = 0;  // static — lives for program duration
void f() {
  static int calls = 0;  // initialized once, persists
  ++calls;
}` },
        question("q-arith", "ptr-arith", "For `char *c` and `int *p` at the same address, how far does `p + 1` move?", {
          sizeof: "sizeof(int) bytes — usually 4",
          one: "1 byte",
          ptr: "sizeof(int*) bytes",
        }, "sizeof", "Arithmetic scales by pointee size — that's why bounds matter.", { difficulty: 2 }),
      ],
    },
    {
      id: "rai",
      title: "RAII intro",
      simpler: "RAII is 'the destructor is the cleanup crew' — whatever you acquire in the constructor gets released in the destructor, on every exit path including exceptions.",
      blocks: [
        text("rai-1", `**RAII** (Resource Acquisition Is Initialization) binds resource lifetime to object lifetime: acquire in ctor, release in dtor. The destructor runs on every exit — return, break, exception — so cleanup can't be skipped. This is why C++ has almost no manual cleanup: file streams close themselves, vectors free themselves, locks unlock themselves.`),
        { id: "rai-code", type: "code", lang: "cpp", runnable: false, source: `class File {
public:
  explicit File(const std::string &path) : f_(path) {}
  ~File() = default;   // f_'s dtor closes the file
private:
  std::ofstream f_;    // RAII member does the work
};

void work() {
  File f("data.txt");
  if (boom()) return;    // f_ still closes
  // exception? same — unwinding destroys f
}` },
        question("q-raii", "rai-intro", "What makes RAII reliable where manual cleanup fails?", {
          always: "Destructor runs on every exit path — return, exception, scope end",
          fast: "It's faster",
          optional: "Call it early",
        }, "always", "Scope-bound destruction covers every path — manual cleanup only covers remembered ones.", { difficulty: 1 }),
        realCase("lock-case", "The deadlock from a missing unlock", "A cache layer locked a mutex then called a function that could throw. On the error path the unlock was skipped — the next reader blocked forever.", "Rare deadlocks under error conditions — manual unlock has no 'always'.", "Manual lock/unlock misses exception paths — every exit must remember it.", "Wrapped in std::lock_guard — destructor unlocks on every path including unwinding."),
      ],
    },
  ],

  whenToUse: {
    use: [
      "const T& for read-only params; T& for mutation the caller must see",
      "T* only when null is meaningful or reseating required",
      "Stack objects by default; heap only when lifetime must escape scope",
      "RAII types (fstream, vector, smart pointers) over new/delete",
      "std::make_unique/make_shared for heap ownership",
    ],
    avoid: [
      "Returning pointers/references to locals — they dangle",
      "new/delete in modern code — use smart pointers/containers",
      "malloc/free — skips constructors, returns void*",
      "Holding pointers across mutations that may reallocate",
      "Pointer arithmetic past array bounds — UB",
    ],
  },

  explain: {
    prompt: "Explain pointers vs references, stack vs heap, pointer arithmetic, storage durations, and RAII in C++.",
    modelAnswer: "A pointer stores an address — copies alias the same object, writes through any copy are visible through all. A reference is a non-null alias bound once at initialization. The stack gives automatic lifetime: locals construct/destruct with scope, fast as a pointer bump. The heap is manual: new allocates, delete frees — forget and leak, double-free and corrupt. Pointer arithmetic scales by pointee size — p+1 advances sizeof(T). Storage durations: automatic (scope), static (program), dynamic (heap). RAII binds resource lifetime to object lifetime — ctor acquires, dtor releases on every exit path including exceptions, which is why modern C++ has almost no manual cleanup.",
  },

  reviewQuestions: [
    reviewQuestion("r-alias", "ptr-alias", "Two pointers, same address — writing through one...", { aliases: "Visible through the other", copies: "Copies object", crashes: "Crashes" }, "aliases", "Pointers name memory — all names reach one object."),
    reviewQuestion("r-leak", "stack-heap", "new without delete...", { leaks: "Leaks — heap ignores scope", stack: "Dies with scope", error: "Compile error" }, "leaks", "Only stack lifetime is automatic."),
    reviewQuestion("r-arith", "ptr-arith", "p+1 on int* advances...", { sizeof: "sizeof(int) bytes", one: "1 byte", ptr: "sizeof(int*)" }, "sizeof", "Arithmetic scales by pointee size."),
    reviewQuestion("r-static", "storage-duration", "static locals...", { once: "Initialize once, persist for program duration", scope: "Die at scope end", thread: "Per-thread" }, "once", "Static storage duration = program lifetime, thread-safe init since C++11."),
    reviewQuestion("r-raii", "rai-intro", "RAII guarantees cleanup because...", { dtor: "Destructor runs on every exit path", ctor: "Constructor runs first", heap: "Uses heap", }, "dtor", "Scope-bound destruction can't be skipped — including exceptions."),
  ],

  summary: [
    "Pointers store addresses — copies alias, don't duplicate",
    "References are non-null aliases bound once — no reseating",
    "Stack = automatic fast lifetime; heap = manual, delete or leak",
    "Pointer arithmetic scales by pointee size — bounds are UB",
    "Storage durations: automatic, static, dynamic",
    "RAII = ctor acquires, dtor releases on every path",
  ],

  sources: [
    { label: "cppreference: Pointers", url: "https://en.cppreference.com/w/cpp/language/pointer" },
    { label: "cppreference: References", url: "https://en.cppreference.com/w/cpp/language/reference" },
    { label: "cppreference: Storage duration", url: "https://en.cppreference.com/w/cpp/language/storage_duration" },
    { label: "cppreference: new and delete", url: "https://en.cppreference.com/w/cpp/language/new" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
