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
  topicId: "c-struct-patterns",
  title: "C struct patterns: flexible arrays, opaque pointers, designated initializers",
  mystery:
    "A function returns 'struct Buffer*' but you can never see inside it — the header only shows the pointer. Callers can't touch the fields, yet the library updates them freely. How does hiding the struct definition give you encapsulation in a language with no classes?",
  minutes: 30,
  lang: "c",
  requires: ["c-struct-layout", "c-stdlib"],

  shortAnswer:
    "Three struct idioms cover most C design: flexible array members (T data[] as the last member) allocate variable-length records in one malloc; opaque pointers (struct Foo* in headers, struct Foo defined only in the .c) hide implementation for real encapsulation; designated initializers (.field = value) initialize structs by name so field order and omissions stay correct as the struct evolves.",

  ideas: [
    { id: "flexible-array", text: "A struct ending in T data[] is a variable-length record — allocate sizeof(struct)+n*sizeof(T) in one block" },
    { id: "opaque-ptr", text: "Declare 'struct Foo;' in the header and 'struct Foo {...}' only in the .c — callers get encapsulation through pointers" },
    { id: "designated-init", text: ".field = value initializes by name — order-independent, omissions zero-filled, robust to field additions" },
    { id: "alloc-size", text: "Flexible-array allocation needs sizeof(struct) + count*sizeof(T) with overflow checks — not sizeof(struct)*count" },
    { id: "incomplete-type", text: "An incomplete 'struct Foo;' can be pointed to and passed around but not dereferenced or sizeof'd" },
  ],

  misconceptions: [
    {
      id: "flex-is-array",
      belief: "A flexible array member is a normal array you can sizeof",
      correction: "T data[] has no size — sizeof(struct) excludes it. You must track the element count yourself and allocate the extra bytes.",
    },
    {
      id: "opaque-copy",
      belief: "You can copy an opaque struct by value",
      correction: "An incomplete type has unknown size — you can only pass pointers to it. That's exactly what makes it opaque.",
    },
    {
      id: "designated-order",
      belief: "Designated initializers must match declaration order",
      correction: "They can appear in any order; each .field = value names its target. Omitted fields are zero-initialized.",
    },
    {
      id: "flex-safe-math",
      belief: "sizeof(struct)+n*sizeof(T) can't overflow",
      correction: "n*sizeof(T) can overflow size_t for huge n — check n <= (SIZE_MAX - sizeof(struct)) / sizeof(T) first.",
    },
  ],

  sections: [
    {
      id: "flexible",
      title: "Flexible array members",
      simpler: "A flexible array is a suitcase with an expandable bottom — the struct holds the fixed header, and you buy extra room for however many items you need, all in one purchase.",
      blocks: [
        text(
          "flex-text",
          "C99 allows a struct's last member to be an unsized array: struct Buf { int len; char data[]; }. sizeof(struct Buf) gives only the header — data contributes 0. To use it you allocate sizeof(struct Buf) + n bytes in ONE malloc, set len, and treat data as a char array of n. This packs header+payload contiguously — one allocation, one free, better cache locality than a separate buffer. It's how variable-length records and 'struct with trailing data' patterns work in real C.",
        ),
        code(
          "flex-code",
          "c",
          `struct Packet {
    uint16_t type;
    uint16_t len;
    unsigned char payload[];   /* flexible array member */
};

struct Packet *make_packet(const void *data, size_t n) {
    /* one allocation: header + payload */
    struct Packet *p = malloc(sizeof(*p) + n);
    if (!p) return NULL;
    p->type = 1;
    p->len = n;
    memcpy(p->payload, data, n);
    return p;
}
/* free(p) releases header AND payload together */`,
          "One allocation for header + data",
        ),
        jsModel(
          "flex-model",
          "Header + variable payload in one block",
          `// Model: one ArrayBuffer holds header bytes then payload.
function makePacket(type, payload) {
  const headerSize = 4; // type(2) + len(2)
  const buf = new ArrayBuffer(headerSize + payload.length);
  const view = new DataView(buf);
  view.setUint16(0, type, true);
  view.setUint16(2, payload.length, true);
  new Uint8Array(buf, headerSize).set(payload);
  return { buf, len: () => view.getUint16(2, true), payload: () => new Uint8Array(buf, headerSize) };
}
const p = makePacket(7, [1, 2, 3, 4]);
console.log(["packet len:", p.len()].join(" "));
console.log(["payload:", [...p.payload()].join(",")].join(" "));
console.log(["total bytes:", p.buf.byteLength, "= header", 4, "+ payload", 4].join(" "));`,
          ["packet len: 4", "payload: 1,2,3,4", "total bytes: 8 = header 4 + payload 4"],
        ),
        question(
          "q-flex-sizeof",
          "flexible-array",
          "struct { int n; char data[]; } — sizeof gives…",
          { all: "Header + all possible data", header: "Just the header — data[] contributes 0", err: "compile error", ptr: "A pointer size" },
          "header",
          "The unsized member adds nothing to sizeof — you allocate the payload bytes separately in the same malloc.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-flex-alloc",
          "alloc-size",
          "To allocate a flexible-array struct with n payload bytes you need…",
          { header: "sizeof(struct) only", sum: "sizeof(struct) + n * sizeof(T) in one malloc", two: "Two mallocs", ptr: "sizeof(struct*) + n" },
          "sum",
          "One block holds header + payload: malloc(sizeof(*p) + n * sizeof(*p->data)) — and check for overflow.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "opaque",
      title: "Opaque pointers",
      simpler: "An opaque type is a locked door with a mail slot — callers can hand you pointers and ask you to do things, but they can't see inside or build one themselves. Only your .c file has the key.",
      blocks: [
        text(
          "opq-text",
          "Declare 'struct Foo;' in the header — an incomplete type. Callers can declare 'struct Foo *f', pass it to functions, and store pointers, but cannot dereference it, sizeof it, or declare it by value (size unknown). The full 'struct Foo { ... }' definition lives only in the .c file. This gives real encapsulation: the implementation can change without breaking callers, and callers can't depend on internals. It's how C libraries hide state — FILE* is the classic example.",
        ),
        code(
          "opq-code",
          "c",
          `/* widget.h — opaque */
#ifndef WIDGET_H
#define WIDGET_H
struct Widget;                      /* incomplete type */
struct Widget *widget_create(int x);
void widget_destroy(struct Widget *w);
int widget_get(struct Widget *w);
#endif

/* widget.c — the only file that sees inside */
#include "widget.h"
struct Widget {                     /* full definition, private */
    int x;
    int *cache;
};
struct Widget *widget_create(int x) {
    struct Widget *w = malloc(sizeof(*w));
    if (w) { w->x = x; w->cache = NULL; }
    return w;
}`,
          "Encapsulation via incomplete types",
        ),
        jsModel(
          "opq-model",
          "Opaque object: interface over hidden state",
          `// Model: callers see only functions; state is closured away.
function makeWidget(x) {
  const state = { x, cache: null };   // 'private' — not exported
  return {
    get: () => state.x,
    set: (v) => { state.x = v; },
    destroy: () => { state.cache = null; },
  };
}
// 'struct Widget*' — you hold a handle, can't see state
const w = makeWidget(42);
console.log(["widget_get:", w.get()].join(" "));
w.set(7);
console.log(["after set:", w.get()].join(" "));
console.log("state fields are not accessible — only methods");`,
          ["widget_get: 42", "after set: 7", "state fields are not accessible — only methods"],
        ),
        realCase(
          "opq-case",
          "The struct that couldn't change",
          "A library exposes struct Config { int a; int b; } in its header; users allocate it on the stack and set fields directly.",
          "Adding a field breaks every user's code — they all depend on the exact layout.",
          "The full definition was public, so callers baked the layout into their binaries.",
          "Move the definition to the .c file, expose only 'struct Config*' and accessor functions — layout becomes an implementation detail.",
        ),
        question(
          "q-incomplete",
          "incomplete-type",
          "With only 'struct Foo;' declared, callers can…",
          { deref: "Access Foo's fields", ptr: "Declare Foo* and pass it to functions — but not dereference or sizeof", stack: "Allocate it on the stack", copy: "Copy it by value" },
          "ptr",
          "Incomplete types have unknown size — pointers and function params are fine, dereference and by-value use are not.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-opaque-why",
          "opaque-ptr",
          "Opaque pointers give encapsulation because…",
          { fast: "They're faster", hide: "The layout is hidden — implementation can change without breaking callers", safe: "They're safer", std: "The standard requires it" },
          "hide",
          "Callers depend only on the interface; the .c file can change fields, add caching, or switch implementations freely.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "designated",
      title: "Designated initializers",
      simpler: "Designated initializers are filling out a form by field name instead of by position — .x = 1, .y = 2. Skip fields you don't care about and they come back zeroed; reorder freely and nothing breaks.",
      blocks: [
        text(
          "des-text",
          "C99 designated initializers name each field: struct Point p = { .y = 2, .x = 1 }; — order doesn't matter, omitted fields are zero-initialized, and static/const aggregates can use them too. This is far more robust than positional init: adding a field to the struct doesn't silently shift every initializer, and readers see exactly which field gets which value. Range designators ([0 ... 4] = 0) can fill arrays.",
        ),
        code(
          "des-code",
          "c",
          `struct Config {
    int port;
    const char *host;
    int timeout;
    int retries;
};

struct Config cfg = {
    .port = 8080,
    .host = "localhost",
    /* .timeout and .retries omitted → 0 */
};

/* positional init is fragile — adding a field shifts everything */
struct Config old = { 8080, "localhost", 30, 3 };

/* array range designator */
int zeros[10] = { [0 ... 9] = 0 };`,
          "Named initialization",
        ),
        jsModel(
          "des-model",
          "Named fields vs positional order",
          `// Positional: adding a field in the middle shifts every value.
// Designated: names pin values to fields; omissions default to 0.
const cfg = { port: 8080, host: "localhost" };
console.log(["port:", cfg.port, "host:", cfg.host].join(" "));
console.log(["timeout:", cfg.timeout ?? 0, "— omitted fields zero-init"].join(" "));
// reorder safely:
const cfg2 = { retries: 3, port: 8080 };
console.log(["order-independent:", cfg2.port === 8080 && cfg2.retries === 3].join(" "));`,
          ["port: 8080 host: localhost", "timeout: 0 — omitted fields zero-init", "order-independent: true"],
        ),
        compare(
          "des-compare",
          `struct Config c = { 8080, "localhost" };
/* someone adds 'int tls' as field 2 —
   now 8080 goes to tls? No: types differ →
   compile error or silent misassignment */`,
          `struct Config c = { .port = 8080, .host = "localhost" };
/* adding fields never breaks this — names pin values */`,
          "Designated initializers survive struct evolution; positional ones break silently or noisily when fields are inserted.",
        ),
        question(
          "q-des-order",
          "designated-init",
          "In { .b = 2, .a = 1 } the field order…",
          { matter: "Must match declaration order", any: "Can be any order — names pin the values", sorted: "Must be alphabetical", reverse: "Must be reverse" },
          "any",
          "Designated initializers name their targets — declaration order is irrelevant.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-des-omit",
          "designated-init",
          "Fields left out of a designated initializer are…",
          { garbage: "Uninitialized garbage", zero: "Zero-initialized", null: "NULL only for pointers", keep: "Keep previous values" },
          "zero",
          "Omitted fields are zero-initialized — the whole object is value-initialized first, then named fields are set.",
          { kind: "choice", difficulty: 1 },
        ),
        realCase(
          "des-case",
          "The config that silently broke",
          "A struct gains a new field in the middle; every positional initializer in the codebase now assigns values to wrong fields.",
          "Ports connect to wrong hosts, timeouts become retry counts — subtle production misconfigurations.",
          "Positional initializers depend on field order; inserting a field shifts every subsequent position.",
          "Convert all initializers to designated form (.field = value) — new fields can't break them.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Variable-length records — flexible arrays for header+payload in one alloc",
      "Library APIs — opaque pointers for encapsulation without classes",
      "Any struct literal — designated initializers are the robust default",
    ],
    avoid: [
      "Flexible arrays when elements need individual lifetimes (use pointer arrays)",
      "Opaque types when callers genuinely need the layout (rare — that's the point)",
      "Positional initializers in evolving structs — they break silently",
    ],
  },

  explain: {
    prompt: "Describe three C struct patterns — flexible array members, opaque pointers, designated initializers — and when each applies.",
    modelAnswer:
      "Flexible array members (T data[] as last member) create variable-length records: allocate sizeof(struct)+n*sizeof(T) in one malloc for header+payload contiguously. Opaque pointers ('struct Foo;' in headers, full definition only in .c) hide implementation — callers pass pointers but can't see or allocate the struct, giving class-like encapsulation. Designated initializers (.field = value) initialize by name — order-independent, omissions zero-filled, robust when structs gain fields. Together they cover most struct design in C without classes.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-flex",
      "flexible-array",
      "A flexible array member…",
      { normal: "Is a normal fixed array", var: "Lets the struct hold a variable-length payload after a fixed header", ptr: "Is a pointer", stack: "Lives on the stack" },
      "var",
      "T data[] as the last member makes sizeof exclude it — you allocate extra bytes in the same malloc.",
    ),
    reviewQuestion(
      "rq-flexalloc",
      "alloc-size",
      "Allocating a flexible-array struct needs…",
      { header: "sizeof(struct)", sum: "sizeof(struct) + n*sizeof(T) in one block", two: "Two allocations", ptr: "A pointer" },
      "sum",
      "Header and payload share one allocation sized header + payload bytes.",
    ),
    reviewQuestion(
      "rq-opaque",
      "opaque-ptr",
      "An opaque struct is declared as…",
      { full: "Full definition in header", inc: "'struct Foo;' incomplete type in header, definition only in .c", union: "A union", typedef: "A typedef" },
      "inc",
      "The incomplete type hides the layout; only pointers can be used outside the .c file.",
    ),
    reviewQuestion(
      "rq-incomplete",
      "incomplete-type",
      "Callers of an opaque type CAN…",
      { deref: "Access its fields", ptr: "Hold pointers and pass them to functions", size: "sizeof it", stack: "Allocate it on stack" },
      "ptr",
      "Unknown size means pointers work but dereference and by-value use don't.",
    ),
    reviewQuestion(
      "rq-desig",
      "designated-init",
      "Designated initializers…",
      { order: "Must match declaration order", name: "Initialize fields by name, any order, omissions zeroed", pos: "Are positional", slow: "Are slower" },
      "name",
      ".field = value pins values to names — robust against struct changes.",
    ),
    reviewQuestion(
      "rq-desig2",
      "designated-init",
      "Omitted fields in a designated initializer are…",
      { garbage: "Uninitialized", zero: "Zero-initialized", null: "NULL", keep: "Unchanged" },
      "zero",
      "The object is value-initialized first; named fields then override.",
    ),
  ],

  summary: [
    "Flexible array member: variable-length record in one allocation",
    "sizeof excludes the flexible member — track count yourself",
    "Opaque pointers hide struct layout for real encapsulation",
    "Incomplete types: pointers OK, dereference/sizeof/by-value not",
    "Designated initializers: named, order-free, omissions zeroed",
    "Prefer .field = value over positional init in evolving structs",
  ],

  sources: [
    { label: "cppreference: struct declaration", url: "https://en.cppreference.com/w/c/language/struct" },
    { label: "cppreference: initialization", url: "https://en.cppreference.com/w/c/language/initializer_list" },
    { label: "Beej's Guide: structs", url: "https://beej.us/guide/bgnet/html/" },
    { label: "man7.org: malloc(3)", url: "https://man7.org/linux/man-pages/man3/malloc.3.html" },
  ],
};
