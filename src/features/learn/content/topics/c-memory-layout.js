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
  topicId: "c-memory-layout",
  title: "C memory layout: stack, heap, BSS, data",
  mystery:
    "Two pointers in the same program live at wildly different addresses — one near the top of memory, one somewhere in the middle. One is a local variable, one came from malloc. Why does the language give you two completely different kinds of memory, and what breaks if you confuse them?",
  minutes: 30,
  lang: "c",
  requires: ["how-computers-work", "c-compilation"],

  shortAnswer:
    "A C process's memory is divided into segments: the text segment holds code, data holds initialized globals, BSS holds zero-initialized globals, the heap grows up for malloc, and the stack grows down for function calls and locals. Pointers are just addresses — sizeof(pointer) is the address size (8 on 64-bit). The stack is fast and automatic; the heap is manual and persists until free.",

  ideas: [
    { id: "segments", text: "Text, data, BSS, heap and stack are distinct memory regions with different lifetimes" },
    { id: "stack-auto", text: "Local variables live on the stack and die when the function returns" },
    { id: "heap-manual", text: "malloc'd memory lives on the heap until free; it outlives the function that created it" },
    { id: "bss-zero", text: "BSS holds globals with no initializer — the loader zeroes them, so they cost no file space" },
    { id: "pointer-size", text: "A pointer is an address; its size equals the address width (8 bytes on 64-bit), independent of what it points to" },
  ],

  misconceptions: [
    {
      id: "stack-is-heap",
      belief: "Local variables and malloc'd memory are the same thing",
      correction: "Locals live on the stack and vanish at return; malloc uses the heap and persists until free. Returning a pointer to a local is a classic bug.",
    },
    {
      id: "bss-random",
      belief: "Uninitialized globals contain garbage",
      correction: "BSS is guaranteed zero-initialized by the loader. 'Uninitialized' only applies to locals and malloc'd memory.",
    },
    {
      id: "pointer-size-type",
      belief: "A pointer to int is bigger than a pointer to char",
      correction: "All pointers on a platform have the same size — they store addresses, not the data. sizeof(any pointer) is identical.",
    },
    {
      id: "stack-infinite",
      belief: "The stack can grow forever",
      correction: "The stack has a fixed limit (ulimit -s, typically 8MB). Unbounded recursion or large local arrays overflow it — a segfault.",
    },
  ],

  sections: [
    {
      id: "segments",
      title: "The memory map",
      simpler: "A process's memory is like an office building: the code is the printed manuals (text), initialized files sit in the filing cabinets (data), empty cabinets are BSS, the warehouse expands upward for new boxes (heap), and each worker's desk space appears and disappears with their shift (stack).",
      blocks: [
        text(
          "seg-text",
          "When the OS loads your program it creates address space divided into regions. The text segment holds read-only machine code. The data segment holds initialized globals — values stored in the file. BSS holds globals declared without an initializer; the loader zero-fills them, which is why big static arrays cost no disk space. The heap starts small and grows upward as malloc asks for memory. The stack starts large at the top and grows downward with each function call.",
        ),
        jsModel(
          "seg-model",
          "A process's memory as a map",
          `// Addresses grow upward in this simplified model (stack really grows down).
const regions = [
  ["text", 0x400000, 0x401000, "code, read-only"],
  ["data", 0x601000, 0x602000, "initialized globals"],
  ["bss", 0x602000, 0x604000, "zero-init globals"],
  ["heap", 0x604000, 0x700000, "malloc grows up"],
  ["stack", 0x7fff0000, 0x80000000, "locals grow down"],
];
for (const [name, lo, hi, note] of regions) {
  console.log(name.padEnd(6) + " 0x" + lo.toString(16) + "-0x" + hi.toString(16) + "  " + note);
}
console.log("gap between heap top and stack bottom is unused");`,
          [
            "text   0x400000-0x401000  code, read-only",
            "data   0x601000-0x602000  initialized globals",
            "bss    0x602000-0x604000  zero-init globals",
            "heap   0x604000-0x700000  malloc grows up",
            "stack  0x7fff0000-0x80000000  locals grow down",
            "gap between heap top and stack bottom is unused",
          ],
        ),
        question(
          "q-segments",
          "segments",
          "Where does a global declared as 'int table[1000000];' (no initializer) live?",
          { data: "The data segment", bss: "The BSS segment — zero-filled at load", heap: "The heap", stack: "The stack" },
          "bss",
          "No initializer means BSS: the loader zeroes it. It costs address space but no bytes in the file.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "stack-heap",
      title: "Stack vs heap",
      simpler: "The stack is like a cafeteria tray — appears when you sit down, cleared when you leave. The heap is like renting a storage unit — you must return the key (free) yourself, and it stays until you do.",
      blocks: [
        text(
          "sh-text",
          "Function calls push a stack frame holding parameters, return address, saved registers and local variables. When the function returns the frame is popped — all locals die at once. malloc instead asks the OS/allocator for heap memory that survives until free. Stack allocation is just pointer arithmetic — nearly free. Heap allocation involves bookkeeping and fragmentation.",
        ),
        code(
          "sh-code",
          "c",
          `int *make(void) {
    int local = 42;
    return &local;      /* BUG: local dies at return — dangling */
}

int *make_ok(void) {
    int *p = malloc(sizeof(int));
    *p = 42;
    return p;           /* OK: heap memory outlives the function */
}`,
          "The classic lifetime bug",
        ),
        jsModel(
          "sh-model",
          "Stack frames appearing and disappearing",
          `// Model the stack as an array with a pointer that moves.
const stack = [];
let sp = 0;
function call(fn, ...args) {
  const frameStart = sp;
  for (const a of args) stack[sp++] = a;
  const ret = fn();
  sp = frameStart; // frame popped — locals gone
  return ret;
}
function badMake() {
  const local = 42;
  return stack[sp - 1]; // 'address' that will be reused
}
console.log(["during call, stack has", call(() => stack.length), "slots"].join(" "));
console.log(["after return, sp back to", sp, "— locals invalid"].join(" "));
// heap model
const heap = new Map();
let heapTop = 0x1000;
function malloc(size) { const a = heapTop; heapTop += size; heap.set(a, new Array(size).fill(0)); return a; }
function free(a) { heap.delete(a); }
const p = malloc(16);
console.log(["malloc returned 0x" + p.toString(16), "— survives free of frame"].join(" "));
free(p);
console.log(["after free, heap entries:", heap.size].join(" "));`,
          [
            "during call, stack has 0 slots",
            "after return, sp back to 0 — locals invalid",
            "malloc returned 0x1000 — survives free of frame",
            "after free, heap entries: 0",
          ],
        ),
        realCase(
          "sh-case",
          "The pointer that worked until it didn't",
          "A function returns a pointer to a local buffer. It works in testing because the stack memory hasn't been reused yet.",
          "In production, a later call overwrites the frame and the 'returned' data is garbage.",
          "The pointer referenced stack memory whose lifetime ended at return — undefined behavior that often appears to work.",
          "Return by value, write into a caller-provided buffer, or malloc and document who frees it.",
        ),
        question(
          "q-stack-life",
          "stack-auto",
          "When does a local variable's lifetime end?",
          { block: "At the closing brace of its block", return: "When the function returns", program: "At program exit", never: "It persists like a global" },
          "return",
          "Locals live in the stack frame; the whole frame is destroyed when the function returns.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-heap-free",
          "heap-manual",
          "malloc'd memory must be released by…",
          { gc: "The garbage collector", free: "An explicit call to free()", scope: "Going out of scope", return: "Returning from main" },
          "free",
          "C has no garbage collector — every malloc needs a matching free or the memory leaks.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "pointers",
      title: "What a pointer really is",
      simpler: "A pointer is a piece of paper with an address written on it. It doesn't contain the house — just directions to find it. Every pointer on the machine is the same size because addresses are the same size.",
      blocks: [
        text(
          "ptr-text",
          "A pointer variable stores an address. sizeof(int*) == sizeof(char*) == sizeof(void*) == the address width. The type after the * tells the compiler how to interpret the bytes at that address — int* reads 4 bytes as int, char* reads bytes. Dereferencing follows the address; pointer arithmetic steps by the pointed-to type's size, which is why char* + 1 moves 1 byte but int* + 1 moves 4.",
        ),
        code(
          "ptr-code",
          "c",
          `int arr[3] = {10, 20, 30};
int *p = arr;        /* points at arr[0] */
p + 1;               /* points at arr[1] — stepped by sizeof(int)=4 */
*(p + 1) = 99;       /* arr[1] = 99 */

char *s = "hi";      /* pointer to first char, not the string itself */
s + 1;               /* points at 'i' — stepped by sizeof(char)=1 */`,
          "Pointer arithmetic steps by type size",
        ),
        jsModel(
          "ptr-model",
          "Pointer arithmetic as index math",
          `// Model: a pointer is an index into a typed array; +1 steps by element size.
const mem = new Uint8Array(16);
const view = new DataView(mem.buffer);
view.setInt32(0, 111, true);   // arr[0] at byte 0
view.setInt32(4, 222, true);   // arr[1] at byte 4
view.setInt32(8, 333, true);   // arr[2] at byte 8

// int* p = base; p+1 moves 4 bytes, *(p+1) reads int32
const p = 0; // byte offset of arr[0]
function readInt32(byteOffset) { return view.getInt32(byteOffset, true); }
console.log(["*(p+0) =", readInt32(p)].join(" "));
console.log(["*(p+1) =", readInt32(p + 4)].join(" ")); // +1 int = +4 bytes
console.log(["*(p+2) =", readInt32(p + 8)].join(" "));
// char* +1 would move 1 byte instead:
console.log(["char* +1 reads byte:", mem[1]].join(" ")); // second byte of 111`,
          ["*(p+0) = 111", "*(p+1) = 222", "*(p+2) = 333", "char* +1 reads byte: 0"],
        ),
        question(
          "q-ptr-size",
          "pointer-size",
          "On 64-bit Linux, what is sizeof(int*)?",
          { four: "4 — same as int", eight: "8 — the address width", two: "2", type: "Depends on int's size" },
          "eight",
          "Pointers store addresses; on 64-bit every pointer is 8 bytes regardless of the type it points to.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-ptr-arith",
          "pointer-size",
          "int *p points into an array. p + 1 advances the address by…",
          { one: "1 byte", four: "sizeof(int) = 4 bytes", eight: "8 bytes", zero: "Nothing — p+1 is invalid" },
          "four",
          "Pointer arithmetic scales by the pointed-to type's size so p+1 lands on the next int.",
          { kind: "predict", difficulty: 2 },
        ),
      ],
    },
    {
      id: "bss-data",
      title: "Initialized vs zero globals",
      simpler: "The data segment is like a form you fill in before filing — values are stored in the program file. BSS is like a blank form the office prints on demand — it takes space but stores nothing until you write in it.",
      blocks: [
        text(
          "bd-text",
          "A global with an initializer (int x = 5; or int arr[3] = {1,2,3};) goes in data — its bytes are in the executable file and copied at load. A global without an initializer goes in BSS — the file stores only its size, and the loader zero-fills it. static globals work the same way but with internal linkage.",
        ),
        code(
          "bd-code",
          "c",
          `int initialized = 42;          /* data segment */
int zeroed;                        /* bss — loader writes 0 */
static int hidden[1000];           /* bss, internal linkage */
const char *msg = "hi";            /* data: pointer stored; "hi" in text/rodata */

/* check with: size -A ./a.out | grep -E 'data|bss' */`,
          "Where globals land",
        ),
        compare(
          "bd-compare",
          `int big[1000000] = {0};   /* explicit zeros — still data? */`,
          `int big[1000000];        /* no initializer — BSS */`,
          "An all-zero initializer may still place it in data on some compilers; omitting the initializer guarantees BSS. The difference is file size and load behavior, not the value — both read as zero.",
        ),
        realCase(
          "bd-case",
          "The binary that doubled overnight",
          "A service's executable grew from 2MB to 60MB after someone added a lookup table.",
          "The table was declared with an initializer, so all 58MB of mostly-zero values were stored in the file's data section.",
          "Initialized globals live in data and are stored in the file; only truly needed initial values belong there.",
          "Drop the initializer so the table lands in BSS, or generate the values at startup into malloc'd memory.",
        ),
        question(
          "q-bss",
          "bss-zero",
          "int table[50000]; at file scope — what is guaranteed about its contents at program start?",
          { garbage: "Whatever was in memory before", zeros: "All zeros — BSS is zero-filled", undef: "Undefined values", junk: "Random data" },
          "zeros",
          "BSS exists precisely so zero-initialized globals don't bloat the file; the loader guarantees zeros.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Debugging crashes that smell like memory (segfaults, garbage values)",
      "Deciding where a buffer or struct should live: stack vs heap",
      "Reading a memory map in gdb or /proc/pid/maps",
    ],
    avoid: [
      "Assuming specific addresses — ASLR randomizes them every run",
      "Micro-optimizing placement before measuring",
    ],
  },

  explain: {
    prompt: "Explain the difference between stack and heap memory in C, including lifetime and who manages each.",
    modelAnswer:
      "The stack holds function frames — parameters, return addresses and locals — created on call and destroyed on return automatically. It's fast (just pointer arithmetic) but limited (~8MB) and temporary. The heap holds malloc'd blocks that persist until free() is called; C has no garbage collector, so every allocation needs a matching free or it leaks. Globals live in data (initialized) or BSS (zero-filled). Pointers are addresses — same size regardless of type — and pointer arithmetic steps by the pointed-to type's size.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-bss",
      "bss-zero",
      "Globals without initializers are stored in…",
      { data: "The data segment", bss: "BSS, zero-filled by the loader", heap: "The heap", text: "The text segment" },
      "bss",
      "No initializer means BSS — the file stores only the size.",
    ),
    reviewQuestion(
      "rq-return-local",
      "stack-auto",
      "Returning &local from a function is…",
      { ok: "Fine — the value persists", bug: "A bug — the stack frame dies at return", slow: "Slow but correct", heap: "Automatically moved to heap" },
      "bug",
      "The pointer dangles once the frame is popped; the memory gets reused by later calls.",
    ),
    reviewQuestion(
      "rq-ptr-size",
      "pointer-size",
      "sizeof(char*) and sizeof(int*) on the same platform are…",
      { diff: "Different — char* is smaller", same: "The same — all pointers hold addresses", ptr2: "Pointer size plus type size", zero: "0" },
      "same",
      "Pointers store addresses, not data; the type only affects how bytes are interpreted.",
    ),
    reviewQuestion(
      "rq-arith",
      "pointer-size",
      "char *s; s + 1 advances by…",
      { one: "1 byte", four: "4 bytes", eight: "8 bytes", type: "sizeof(char*) bytes" },
      "one",
      "Arithmetic scales by the pointee's size: char is 1 byte, so s+1 moves one byte.",
    ),
    reviewQuestion(
      "rq-malloc",
      "heap-manual",
      "malloc'd memory is released by…",
      { gc: "Automatic garbage collection", free: "Calling free()", scope: "Leaving the function", exit: "Program exit only" },
      "free",
      "C has manual memory management; missing free leaks memory.",
    ),
  ],

  summary: [
    "Memory regions: text, data, BSS, heap (grows up), stack (grows down)",
    "Locals die at return; malloc'd memory lives until free",
    "BSS globals are guaranteed zero — no file space cost",
    "Pointers are addresses: same size for all types on a platform",
    "Pointer arithmetic steps by the pointed-to type's size",
    "Returning pointers to locals is undefined behavior",
  ],

  sources: [
    { label: "cppreference: C storage classes and lifetime", url: "https://en.cppreference.com/w/c/language/storage_duration" },
    { label: "cppreference: pointers", url: "https://en.cppreference.com/w/c/language/pointer" },
    { label: "Beej's Guide: pointers", url: "https://beej.us/guide/bgnet/html/" },
    { label: "man7.org: malloc(3)", url: "https://man7.org/linux/man-pages/man3/malloc.3.html" },
  ],
};
