// Same shape as cpp-syntax.js (learn_topics).
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-memory",
  title: "C++ pointers, references and memory",
  mystery: "A function took an int* , the caller passed &n , everything compiled — and the change was gone. The pointer type was right, the address was right, and the value still didn't move. What does a pointer actually hand over?",
  minutes: 50,
  lang: "cpp",
  requires: ["cpp-syntax"],

  shortAnswer:
    "A pointer stores an address; copying it copies the address, so every copy aliases the same object. A reference is a non-null alias bound once at initialization — it can't reseat. & takes an address, * dereferences, -> is member access through a pointer, and nullptr is the only 'no address' value. The stack gives automatic lifetime; the heap is manual — new/delete or leak. Raw pointers carry no ownership, which is why modern C++ wraps them in RAII objects and containers.",

  ideas: [
    { id: "ptr-address", text: "A pointer stores an address — copies of it alias the same object, writes through any copy are visible through all" },
    { id: "ref-alias", text: "A reference is an alias bound once at initialization: non-null, can't reseat, needs no dereference" },
    { id: "ops", text: "& takes an address, * dereferences, -> is (*p).member, and nullptr is the 'no address' value" },
    { id: "stack-heap", text: "Stack objects die at scope end automatically; heap objects live until delete — forgetting leaks, freeing twice corrupts" },
    { id: "dangling", text: "Pointers don't track lifetime — a pointer to a dead object dangles and reading it is undefined behavior" },
    { id: "ownership", text: "Raw pointers carry no ownership rule; RAII objects and containers make exactly one destructor free each allocation" },
  ],

  misconceptions: [
    {
      id: "ptr-copies-value",
      belief: "Assigning a pointer to another variable copies the object it points to",
      correction: "It copies only the address. Both pointers name the same object — writes through either are visible through the other.",
    },
    {
      id: "ref-can-reseat",
      belief: "A reference can later be made to point at a different object",
      correction: "No. A reference binds to one object at initialization and aliases it forever. What looks like reseating is assignment through the reference to the object it already names.",
    },
    {
      id: "stack-slow",
      belief: "Stack memory is the slow 'managed' region and the heap is the fast raw one",
      correction: "Reversed. The stack is the fast automatic region — allocation is a pointer bump and cleanup is free. The heap is the slow manual region needing allocator calls and explicit freeing.",
    },
    {
      id: "null-deref-crash",
      belief: "Dereferencing nullptr always crashes with a segfault",
      correction: "It is undefined behavior — it may crash, return garbage, or appear to work. The only guarantee is that nothing good comes of it.",
    },
    {
      id: "malloc-is-cpp",
      belief: "malloc/free are the normal C++ way to allocate",
      correction: "malloc returns void* and skips constructors; new runs the constructor and returns a typed pointer. Modern C++ avoids both — smart pointers and containers own memory for you.",
    },
  ],

  sections: [
    {
      id: "addresses",
      title: "Pointers are addresses",
      simpler:
        "A pointer is a house address written on a sticky note. The note doesn't contain the house — it contains directions to it. Two notes with the same address reach the same house.",
      blocks: [
        text(
          "addr-1",
          `A pointer variable stores an address — a number that says where an object lives. \`int *p\` declares a pointer to an int, \`&x\` produces the address of x, and \`*p\` dereferences: it reads or writes the int at that address.

Assigning \`p = q\` copies the **address**, not the object. Both pointers now name the same memory, so writes through either are visible through the other. There is no copy-on-write, no hidden duplication — one object, many names.`,
        ),
        {
          id: "addr-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `int x = 10;
int *p = &x;   // p holds the address of x
*p = 42;       // writes through p -> x is now 42
int *q = p;    // q copies the address, not the value
*q = 99;       // x, *p and *q all read 99`,
        },
        question(
          "q-shared",
          "ptr-address",
          "Two pointers hold the same address. What does `*p = 7` do to `*q`?",
          {
            aliases: "*q becomes 7 — they name the same object",
            copy: "*q stays unchanged — the write copies",
            crash: "It crashes — two pointers can't write one object",
          },
          "aliases",
          "Both names reach the same memory. There is no copy — pointers alias.",
          { difficulty: 1 },
        ),
        text(
          "addr-2",
          `Pointers don't know their object's lifetime. When a local goes out of scope the object dies, but the pointer still holds the old address — now **dangling**. Reading it is undefined behavior even though the address looks perfectly valid. Every pointer that outlives its pointee is a dangling-pointer bug waiting to happen.`,
        ),
      ],
    },
    {
      id: "references",
      title: "References alias, pointers address",
      simpler:
        "A pointer is an address you can change. A reference is a second name for the same person — the name never changes, but everything done through it happens to that person.",
      blocks: [
        text(
          "ref-1",
          `A reference is an alias bound to one object at initialization. \`int &r = x\` makes r another name for x — no copy, no new storage. Three differences from pointers matter:

- A reference **can't be null** — it always names a real object.
- It **can't be reseated** — \`r = y\` writes y's value into x, it does not make r name y.
- It needs **no dereference** — \`r\` is the object.

\`const T &\` is the standard 'read-only view' for parameters you shouldn't copy.`,
        ),
        {
          id: "ref-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `void swap(int &a, int &b) {
  int t = a; a = b; b = t;   // writes reach the callers' objects
}

int main() {
  int x = 1, y = 2;
  swap(x, y);               // x is 2, y is 1

  const std::string &name = getName();
  // safe: a const ref binds to the temporary for the call
}`,
        },
        question(
          "q-ref",
          "ref-alias",
          "What does this print?\n\nint a = 1, b = 2;\nint &r = a;\nr = b;\nstd::cout << a;",
          {
            two: "2 — assignment through r wrote to a",
            one: "1 — r copied b's value",
            error: "Compile error — references can't assign",
          },
          "two",
          "r aliases a, so r = b writes b's value into a. b itself is unchanged.",
          { kind: "predict", difficulty: 2 },
        ),
        text(
          "ref-2",
          `The one exception that matters: a const reference can bind to a **temporary** and extends its lifetime to the reference's scope. That's why \`const T&\` parameters accept temporaries safely — \`f({1,2,3})\` works even though the braces make a temporary vector.`,
        ),
      ],
    },
    {
      id: "operators",
      title: "& * -> and nullptr",
      simpler:
        "& asks 'where does this live?', * asks 'what lives there?', -> is 'open the box and find the member'. nullptr is the address 'nowhere' — the only invalid pointer the language gives you.",
      blocks: [
        text(
          "ops-1",
          `Three operators carry all pointer traffic. \`&x\` takes the address of x. \`*p\` dereferences — the object at p's address. \`p->member\` is shorthand for \`(*p).member\`, common with pointers to structs. \`nullptr\` (since C++11) is the dedicated 'no address' value — comparing a pointer to it is how you ask 'is this valid?' before dereferencing.`,
        ),
        {
          id: "ops-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `struct Point { int x, y; };

Point p{3, 4};
Point *ptr = &p;
int x = ptr->x;      // (*ptr).x  ->  3
*ptr = Point{0,0};   // overwrites p entirely

int *nothing = nullptr;
if (nothing != nullptr) {
  *nothing = 1;      // guarded: never reached
}`,
        },
        question(
          "q-arrow",
          "ops",
          "`p->x` is exactly equivalent to...",
          {
            deref: "(*p).x — dereference, then member access",
            addr: "&(p.x) — address of the member",
            ref: "p.x — just member access",
          },
          "deref",
          "-> combines * and . into one operator for pointer-to-struct access.",
          { difficulty: 1 },
        ),
        question(
          "q-null",
          "ops",
          "Why is nullptr better than 0 or NULL for 'no pointer'?",
          {
            type: "nullptr has its own type — it can't silently convert to an int or match overloads accidentally",
            fast: "It's faster at runtime",
            pretty: "It prints nicer",
          },
          "type",
          "nullptr_t converts only to pointer types. NULL was often 0, which matches int overloads by accident.",
          { difficulty: 2 },
        ),
        text(
          "ops-2",
          `The rule of thumb: pass \`const T&\` for read-only objects, \`T&\` when the caller must see mutation, and \`T*\` only when null is meaningful or reseating is required. A \`T*\` that can be null is a different contract from a \`T&\` that can't — the type itself says which you got.`,
        ),
      ],
    },
    {
      id: "stack-heap",
      title: "Stack vs heap",
      simpler:
        "The stack is your desk — grab a spot, work, clear it when you stand up. The heap is a warehouse — you rent space and must return the key yourself or lose it forever.",
      blocks: [
        text(
          "mem-1",
          `**Automatic storage** (the stack) ties every local object's lifetime to its scope: constructed at declaration, destroyed at \`}\`. It's fast — allocation is a pointer bump, cleanup is free.

**Dynamic storage** (the heap) is manual: \`new\` asks the allocator for bytes and returns a pointer; \`delete\` returns them. Forget delete and you leak; delete twice and you corrupt the heap; delete and keep using the pointer and you read freed memory.`,
        ),
        {
          id: "mem-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `void demo() {
  int local = 5;           // stack — dies at '}'
  int *heap = new int(5);  // heap — survives '}'
  use(heap);
  delete heap;             // you must return it yourself
}

int *leak = new int[100];  // 100 ints stay allocated if never deleted`,
        },
        compare(
          "stack-vs-heap",
          `int *p = new int(5);   // heap: manual
// ... never deleted -> leak`,
          `int x = 5;              // stack: automatic
// dies at '}', nothing to free`,
          "The left rents heap memory and must return it — forget delete and it leaks forever. The right lives on the stack and is freed automatically when the scope ends. Prefer stack and containers; reach for heap only when lifetime must escape the scope.",
        ),
        question(
          "q-leak",
          "stack-heap",
          "A function does `int *p = new int(1);` and returns p. What must the caller do?",
          {
            delete: "Eventually delete p — the object outlived the function",
            nothing: "Nothing — it dies with the function like a local",
            stack: "Move it to the stack first",
          },
          "delete",
          "Heap objects ignore scope. Whoever ends the lifetime owns the delete.",
          { difficulty: 1 },
        ),
        realCase(
          "dangling-case",
          "The config that worked until it didn't",
          "A parser returned a pointer to a Config built inside parse(). Callers used it happily — until a later refactor moved the Config into a different scope.",
          "Intermittent crashes and garbage values, only under certain call paths. Release builds 'optimized' differently and the bug moved around.",
          "The pointer dangled: the Config died at the end of its scope, but callers kept reading the stale address. Undefined behavior means any behavior, including 'works by accident'.",
          "Return the Config by value or through an owning smart pointer — never a pointer to a local.",
        ),
      ],
    },
    {
      id: "pointer-arith",
      title: "Pointer arithmetic and memory tools",
      simpler:
        "Pointer arithmetic walks memory in steps of the pointed-to type's size — p+1 is 'the next int', not 'one byte later'. And when you can't see the bug, tools like Valgrind and AddressSanitizer watch every allocation for you.",
      blocks: [
        text(
          "arith-1",
          `Pointer arithmetic scales by the **pointee's size**: for \`int *p\`, \`p + 1\` advances \`sizeof(int)\` bytes, not one. This is how raw buffers and C APIs iterate — and how they walk off the end. \`p[i]\` is exactly \`*(p + i)\`. The moment arithmetic leaves the array's bounds, you've entered undefined behavior.

Two debuggers matter for memory bugs. **Valgrind memcheck** runs the program under a virtual CPU and reports invalid reads/writes, leaks and use-after-free — slow but thorough. **AddressSanitizer** (\`-fsanitize=address\`) instruments allocations at compile time and catches the same bugs with less slowdown. Both turn invisible UB into a report with a stack trace.`,
        ),
        {
          id: "arith-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `int arr[5] = {1,2,3,4,5};
int *p = arr;

int a = *(p + 2);   // arr[2] = 3 — step is sizeof(int)
int b = p[4];       // same as *(p + 4) = 5
// *(p + 5) is out of bounds — UB, not 'the next element'

// Build with sanitizers to catch it:
// g++ -fsanitize=address -g main.cpp -o main`,
        },
        question(
          "q-arith",
          "ptr-address",
          "For `char *c` and `int *p` pointing at the same address, how far does `c + 1` move vs `p + 1`?",
          {
            sizes: "c+1 moves 1 byte; p+1 moves sizeof(int) — usually 4",
            same: "Both move the same distance",
            ptr: "c+1 moves sizeof(char*); p+1 moves sizeof(int*)",
          },
          "sizes",
          "Arithmetic scales by the pointee type's size — that's why it must stay in bounds.",
          { difficulty: 2 },
        ),
        text(
          "arith-2",
          `**Undefined behavior is a license, not just a crash.** The compiler may assume UB never happens and optimize accordingly — a dangling-pointer read 'can't' occur, so the compiler is free to reorder, eliminate, or produce code that 'works' until it doesn't. Debug builds often mask bugs that release builds expose. Sanitizers exist precisely because UB that 'looks fine' is still a bug.`,
        ),
        realCase(
          "asan-case",
          "The bug that only shipped in release",
          "A service passed all tests and debug runs, but release builds intermittently returned corrupt records. Valgrind on the debug build showed nothing — the heap layout differed.",
          "A buffer overflow wrote one byte past an allocation. In debug builds the padding absorbed it; in release the byte landed on live data. The compiler had also reordered code around the UB, moving the symptom.",
          "Out-of-bounds write was undefined behavior — the compiler was allowed to assume it never happened, so 'working' debug builds proved nothing.",
          "Built with -fsanitize=address in CI; the overflow was caught on the first run with a precise stack trace.",
        ),
      ],
    },
    {
      id: "ownership",
      title: "Why raw pointers don't own",
      simpler:
        "Handing someone a key to your house doesn't make them responsible for it — they might lose it, copy it, or use it after you've changed the locks. Ownership needs rules, not just addresses.",
      blocks: [
        text(
          "own-1",
          `Raw pointers carry **no ownership**: nothing stops two pointers 'owning' the same object, and nothing runs cleanup when they go out of scope. Every leak and double-free in C++ history traces back to raw ownership.

The fix is **RAII** — wrap the pointer in an object whose destructor frees it. \`std::unique_ptr\` owns alone, \`std::shared_ptr\` owns jointly, and containers like \`std::vector\` own their elements. If you're writing \`delete\` in modern code, you're probably doing it wrong.`,
        ),
        {
          id: "own-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// Dangerous: who owns what?
void process(int *data, size_t n) {
  int *copy = new int[n];
  std::copy(data, data + n, copy);
  // who deletes copy? who deletes data?
}

// Modern: no manual memory at all
#include <vector>
void process(const std::vector<int> &data) {
  std::vector<int> copy = data;  // RAII frees it at '}'
}`,
        },
        question(
          "q-own",
          "ownership",
          "In modern C++, where should a `delete` appear?",
          {
            inside: "Inside the destructor of the owning object — or nowhere, because you use RAII types",
            caller: "In every function that receives a pointer",
            main: "Only in main, at the very end",
          },
          "inside",
          "Ownership lives in exactly one place — the object's destructor — or in library types you never write delete for.",
          { difficulty: 2 },
        ),
        realCase(
          "double-free-case",
          "The importer that corrupted its own heap",
          "A C importer kept raw buffers and passed them between parse and convert stages. Under production memory pressure the convert stage freed a buffer the parser still held — then the parser freed it again.",
          "Heap corruption and intermittent crashes only under load. Double-free is undefined behavior: glibc aborts, or worse, silently hands the same memory to two owners.",
          "Two raw pointers believed they owned the same buffer. No rule said who freed it, so both did.",
          "Replaced raw buffers with std::vector and std::unique_ptr — exactly one object owns each allocation and frees it once.",
        ),
        text(
          "own-2",
          `When raw pointers are still right: inside smart-pointer implementations, at ABI boundaries, and in performance-critical code that has proven it needs them. Everywhere else, express ownership with types — \`std::unique_ptr<T>\` says 'I own this alone', \`std::vector<T>\` says 'I own these', and the destructor does the rest.`,
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "const T& for read-only parameters — no copy, can't be null, can't reseat",
      "T& for out-params and mutation the caller must see",
      "T* only when null is meaningful or reseating is required",
      "std::unique_ptr for sole ownership; shared_ptr only for genuinely shared",
      "Containers and RAII objects over new/delete almost everywhere",
      "A nullptr check before every pointer dereference that isn't provably safe",
    ],
    avoid: [
      "Returning pointers or references to locals — they dangle the moment you do",
      "new/delete in modern code — use smart pointers or containers",
      "Storing raw pointers to objects whose lifetime you don't control",
      "malloc/free in C++ — skips constructors and returns void*",
      "C-style casts to silence pointer warnings",
      "Assuming a non-null pointer stays valid — objects move, die, reallocate",
    ],
  },

  explain: {
    prompt:
      "Explain pointers vs references vs stack/heap in C++, the & * -> operators and nullptr, and why raw pointers don't model ownership.",
    modelAnswer:
      "A pointer stores an address; copying it copies the address, so all copies alias the same object. A reference is a non-null alias bound once at initialization — it can't reseat. & takes an address, * dereferences, -> is (*p).member, and nullptr is the only 'no address' value. The stack gives automatic lifetime: locals construct and destruct with scope, fast as a pointer bump. The heap is manual: new allocates, delete frees, and forgetting either leaks or corrupts. Raw pointers carry no ownership — nothing knows who frees, so double-free and leaks are easy. Modern C++ replaces them: pass const T& for reads, T& for mutation, unique_ptr/shared_ptr at ownership boundaries, and containers/RAII everywhere else.",
  },

  reviewQuestions: [
    reviewQuestion("r-shared", "ptr-address", "Two pointers hold the same address. Writing through one...", {
      aliases: "Is visible through the other — same object",
      copies: "Copies the object first",
      crashes: "Crashes",
    }, "aliases", "Pointers name memory; all names to one address reach one object.", { difficulty: 1 }),
    reviewQuestion("r-reseat", "ref-alias", "Can a reference be made to alias a different object later?", {
      no: "No — bound once at initialization",
      yes: "Yes — assign a new object",
      null: "Yes — assign nullptr",
    }, "no", "References can't reseat or be null; that is the difference from pointers.", { difficulty: 1 }),
    reviewQuestion("r-arrow", "ops", "`p->x` means...", {
      deref: "(*p).x",
      addr: "&(p.x)",
      ref: "p.x",
    }, "deref", "-> combines dereference and member access.", { difficulty: 1 }),
    reviewQuestion("r-leak", "stack-heap", "`new` without `delete`...", {
      leaks: "Leaks — heap ignores scope",
      stack: "Dies with scope",
      error: "Compile error",
    }, "leaks", "Only stack lifetime is automatic; heap needs explicit delete.", { difficulty: 1 }),
    reviewQuestion("r-dangle", "dangling", "A pointer to a local that returned...", {
      dangles: "Dangles — stale address, UB if read",
      fine: "Still valid",
      nulls: "Becomes nullptr",
    }, "dangles", "Pointers don't track lifetime; the object died, the address didn't.", { difficulty: 2 }),
    reviewQuestion("r-own", "ownership", "Modern C++ prefers...", {
      raii: "RAII objects/smart pointers — destructor frees once",
      raw: "Raw new/delete everywhere",
      malloc: "malloc/free",
    }, "raii", "Exactly one owner, freed by its destructor — no leaks, no double-free.", { difficulty: 1 }),
  ],

  summary: [
    "Pointers store addresses; copies alias, they don't duplicate",
    "References are non-null aliases bound once — no reseating",
    "& addresses, * dereferences, -> is member access through a pointer, nullptr is 'no address'",
    "Stack = automatic fast lifetime; heap = manual lifetime you must end",
    "Raw pointers carry no ownership — the root of leaks and double-frees",
    "Pass const T&, use smart pointers at boundaries, let containers own the rest",
  ],

  sources: [
    { label: "cppreference: Pointers", url: "https://en.cppreference.com/w/cpp/language/pointer" },
    { label: "cppreference: References", url: "https://en.cppreference.com/w/cpp/language/reference" },
    { label: "cppreference: new and delete", url: "https://en.cppreference.com/w/cpp/language/new" },
    { label: "cppreference: nullptr", url: "https://en.cppreference.com/w/cpp/language/nullptr" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
    { label: "cppreference: Memory management", url: "https://en.cppreference.com/w/cpp/memory" },
  ],
};
