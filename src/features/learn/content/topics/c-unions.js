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
  topicId: "c-unions",
  title: "C unions: shared memory and tagged unions",
  mystery:
    "A union holds either an int or a double — they share the same bytes. Write the double, read the int, and you get the low 4 bytes reinterpreted. C lets you do this deliberately. It's also the classic way to 'type-pun' — and the classic way to corrupt memory if you read the wrong member.",
  minutes: 30,
  lang: "c",
  requires: ["c-struct-layout", "c-memory-layout"],

  shortAnswer:
    "A union's members all start at offset 0 and share storage — sizeof(union) is the largest member's size (plus padding). Reading a member other than the one last written is implementation-defined (or UB for non-common-initial-sequence types). The safe pattern is a tagged union: a struct pairing a type tag with the union, so you always know which member is active.",

  ideas: [
    { id: "shared-storage", text: "Union members overlap at offset 0 — writing one overwrites the others" },
    { id: "active-member", text: "Only the last-written member should be read; reading another is implementation-defined/UB" },
    { id: "tagged-union", text: "A struct { tag; union {...} } pairs a discriminator with the union for type-safe variant types" },
    { id: "union-size", text: "sizeof(union) = largest member + alignment padding, not the sum" },
    { id: "type-punning", text: "Unions can reinterpret bytes (endianness/word-size tricks) but that's non-portable and fragile" },
  ],

  misconceptions: [
    {
      id: "union-sum",
      belief: "sizeof(union) is the sum of member sizes",
      correction: "Members overlap — sizeof is the largest member's size (plus padding), like a struct holding only the biggest one.",
    },
    {
      id: "any-member",
      belief: "You can read any union member at any time",
      correction: "Reading a member other than the last-written one is implementation-defined or UB — the bytes may not form a valid value.",
    },
    {
      id: "union-safe-pun",
      belief: "Unions are a safe way to convert between types",
      correction: "Type-punning via unions is non-portable and often UB for non-common-initial-sequence types. Use memcpy for byte reinterpretation.",
    },
    {
      id: "tag-optional",
      belief: "A tagged union needs special compiler support",
      correction: "It's just a struct with an enum/int tag plus a union — plain C, you maintain the tag discipline yourself.",
    },
  ],

  sections: [
    {
      id: "layout",
      title: "Shared storage",
      simpler: "A union is one drawer that different-sized boxes share — only one box fits at a time, and whichever you put in last is the one you can take out. The drawer is as big as the largest box.",
      blocks: [
        text(
          "lay-text",
          "All union members begin at byte offset 0 and occupy the same storage. Writing one member overwrites the bytes the others would read. sizeof(union) equals the largest member's size rounded up to the union's alignment — not the sum. The C standard says reading a member other than the last one written is implementation-defined for types in a common initial sequence, and undefined behavior otherwise (e.g., reading an int after writing a double may give padding garbage or trap representations).",
        ),
        code(
          "lay-code",
          "c",
          `union U {
    int i;        /* offset 0, 4 bytes */
    float f;      /* offset 0, 4 bytes — same storage */
    double d;     /* offset 0, 8 bytes — largest */
    char bytes[8];
};
printf("%zu\\n", sizeof(union U));  /* 8 — largest member, not 4+4+8+8 */

union U u;
u.d = 3.14;
printf("%d\\n", u.i);   /* reads low bytes of the double — implementation-defined */`,
          "One storage, many interpretations",
        ),
        jsModel(
          "lay-model",
          "Union as overlapping views of one buffer",
          `// Model: one byte buffer; each member is a view at offset 0.
const buf = new ArrayBuffer(8);
const f64 = new Float64Array(buf);
const i32 = new Int32Array(buf);
const u8 = new Uint8Array(buf);
f64[0] = 3.14;
console.log(["as double:", f64[0]].join(" "));
console.log(["as int32[0]:", i32[0], "— low 4 bytes reinterpreted"].join(" "));
console.log(["as bytes:", [...u8].join(",")].join(" "));
u8[0] = 0xFF;
console.log(["after byte write, double:", f64[0], "— corrupted"].join(" "));
console.log("sizeof(union) = max member = 8 bytes, not the sum");`,
          [
            "as double: 3.14",
            "as int32[0]: 1374389535 — low 4 bytes reinterpreted",
            "as bytes: 31,133,235,81,184,30,9,64",
            "after byte write, double: 3.1400000000000996 — corrupted",
            "sizeof(union) = max member = 8 bytes, not the sum",
          ],
        ),
        question(
          "q-union-size",
          "union-size",
          "union { int i; double d; char c[16]; } — sizeof?",
          { sum: "28+ bytes — sum of members", max: "16 — the largest member plus padding", int: "8 — sizeof(double)", err: "compile error" },
          "max",
          "Members overlap; the union is as big as its largest member (16 here), not the sum.",
          { kind: "predict", difficulty: 1 },
        ),
        question(
          "q-active",
          "active-member",
          "u.d = 1.5; then reading u.i gives…",
          { one: "1 — the int value", impl: "Implementation-defined — the int member wasn't the last written", err: "Compile error", zero: "0" },
          "impl",
          "Only the last-written member (d) is validly readable; reading i reinterprets bytes with no guaranteed meaning.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "tagged-union",
      title: "Tagged unions for sum types",
      simpler: "A raw union is an unlabeled box — you can't tell what's inside. A tagged union puts a label on the box: a struct with a 'type' field saying which union member is currently valid.",
      blocks: [
        text(
          "tag-text",
          "C has no built-in variant type, but the pattern is simple: struct Value { enum Kind kind; union { int i; double d; char *s; } as; }; You set kind when you write a member and check it before reading. This is how C implements sum types — the tag makes the union safe. Always check the tag before accessing as.* — reading the wrong member is the UB from the last section.",
        ),
        code(
          "tag-code",
          "c",
          `enum Kind { KIND_INT, KIND_DOUBLE, KIND_STR };

struct Value {
    enum Kind kind;
    union {
        int i;
        double d;
        const char *s;
    } as;
};

void print_value(struct Value *v) {
    switch (v->kind) {
    case KIND_INT:    printf("int: %d\\n", v->as.i); break;
    case KIND_DOUBLE: printf("double: %f\\n", v->as.d); break;
    case KIND_STR:    printf("str: %s\\n", v->as.s); break;
    }
}`,
          "A tagged union in plain C",
        ),
        jsModel(
          "tag-model",
          "Tag + payload as a variant",
          `// Model the tagged union: kind decides which field is valid.
function makeInt(n) { return { kind: "int", as: { i: n } }; }
function makeStr(s) { return { kind: "str", as: { s } }; }
function print(v) {
  switch (v.kind) {
    case "int": return "int: " + v.as.i;
    case "str": return "str: " + v.as.s;
    case "double": return "double: " + v.as.d;
  }
}
const values = [makeInt(42), makeStr("hello")];
for (const v of values) console.log(print(v));
// reading as.i on the str value would give garbage — the tag prevents it`,
          ["int: 42", "str: hello"],
        ),
        compare(
          "tag-compare",
          `union { int i; double d; } u;
u.i = 42;
printf("%f", u.d);   // reads i's bytes as double — garbage`,
          `struct { int tag; union { int i; double d; } u; } v;
v.tag = INT_TAG; v.u.i = 42;
if (v.tag == INT_TAG) printf("%d", v.u.i);  // safe: tag checked`,
          "The tag tells you which member is live; without it you're guessing at bytes.",
        ),
        realCase(
          "tag-case",
          "The variant that printed garbage",
          "A config parser stores values in a union without a tag, switching on a separate 'type' string field that can get out of sync.",
          "When the type string says 'int' but the union holds a double's bytes, the program prints nonsense or crashes.",
          "Two fields that must stay consistent is a bug farm — the tag and payload can disagree.",
          "Use a single tagged union where kind and payload are set together; the tag is the source of truth.",
        ),
        question(
          "q-tag-check",
          "tagged-union",
          "Before reading v.as.i you must…",
          { always: "Nothing — unions are safe", check: "Verify v.kind == KIND_INT first", cast: "Cast to int*", init: "Initialize the union" },
          "check",
          "The tag tells you which member is live; reading without checking is the same UB as a raw union.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-tag-why",
          "tagged-union",
          "Why pair a tag with the union instead of trusting a separate type field?",
          { style: "Style", sync: "The tag and payload are set together — one source of truth that can't disagree", speed: "It's faster", std: "Required by standard" },
          "sync",
          "A separate type field can desync from the union's actual contents; the tag pattern keeps them atomic.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "type-punning",
      title: "Type punning and byte access",
      simpler: "Unions let you look at the same bytes two ways — like reading a book in English and then holding it up to a mirror. Fun for tricks, fragile for real code; memcpy is the honest way to reinterpret bytes.",
      blocks: [
        text(
          "pun-text",
          "The classic union trick: write a float, read its bytes as int to extract the exponent/mantissa, or check endianness. This is type punning — implementation-defined at best, UB for types without a common initial sequence. The portable way to reinterpret bytes is memcpy into a suitably-sized buffer or unsigned char array: unsigned char can alias anything, so char-level access is always legal. C23's nullptr and fixed types don't change this.",
        ),
        code(
          "pun-code",
          "c",
          `float f = 1.5f;
union { float f; unsigned char b[4]; } u;
u.f = f;
printf("%02x %02x %02x %02x\\n",
       u.b[0], u.b[1], u.b[2], u.b[3]);  /* endian-dependent order */

/* portable byte access — always legal */
unsigned char *p = (unsigned char *)&f;
printf("%02x\\n", p[0]);  /* first byte in memory order */

/* memcpy for type-to-type reinterpretation */
int i;
memcpy(&i, &f, sizeof(i) < sizeof(f) ? sizeof(i) : sizeof(f));`,
          "Byte-level access done portably",
        ),
        jsModel(
          "pun-model",
          "Reinterpreting bytes with typed arrays",
          `// JS DataView is the honest version of union type-punning.
const buf = new ArrayBuffer(4);
const f = new Float32Array(buf);
const u = new Uint8Array(buf);
const dv = new DataView(buf);
f[0] = 1.5;
console.log(["float 1.5 bytes:", [...u].map(b => b.toString(16).padStart(2, "0")).join(" ")].join(" "));
console.log(["as int32:", dv.getInt32(0, true), "— reinterpreted, not converted"].join(" "));
// endianness check:
const probe = new ArrayBuffer(4);
new Uint32Array(probe)[0] = 1;
console.log(["little-endian?", new Uint8Array(probe)[0] === 1].join(" "));`,
          ["float 1.5 bytes: 00 00 c0 3f", "as int32: 1069547520 — reinterpreted, not converted", "little-endian? true"],
        ),
        question(
          "q-char-alias",
          "type-punning",
          "Why can you always access any object through unsigned char*?",
          { size: "It's smaller", alias: "The standard allows char/unsigned char to alias any object type", fast: "It's faster", null: "It can't be NULL" },
          "alias",
          "unsigned char is the universal alias — reading any object's bytes through it is always defined, unlike union punning.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-endian",
          "type-punning",
          "Reading union bytes as an int gives different results on…",
          { never: "Never — it's portable", endian: "Big-endian vs little-endian machines — byte order differs", size: "32 vs 64-bit only", comp: "Different compilers only" },
          "endian",
          "Byte order is platform-dependent; the same union read as int yields different values across endiannesses.",
          { kind: "choice", difficulty: 1 },
        ),
        realCase(
          "pun-case",
          "The save file that broke on consoles",
          "A game saves player position by writing a union's raw bytes to disk.",
          "Save files work on dev machines but corrupt on other platforms — endianness and padding differ.",
          "Union byte layout isn't portable; writing raw bytes assumes a specific endianness and alignment.",
          "Serialize field-by-field in a defined format (or use memcpy per field with explicit endianness), never dump union bytes.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Variant/sum types in C — tagged unions are the standard pattern",
      "Memory-efficient storage when only one of several types is live",
      "Bit-level inspection — via unsigned char, not union punning",
    ],
    avoid: [
      "Reading union members you didn't write — implementation-defined/UB",
      "Union type-punning for portable code — use memcpy/unsigned char",
      "Serializing union bytes to disk/network — not portable",
    ],
  },

  explain: {
    prompt: "Explain unions in C: shared storage, the active-member rule, and how tagged unions make them safe.",
    modelAnswer:
      "A union's members all start at offset 0 sharing the same bytes; sizeof is the largest member's size, not the sum. Writing one member overwrites the others, and reading a member other than the last-written one is implementation-defined or undefined behavior. The safe pattern is a tagged union — a struct pairing a kind tag with the union — where you set the tag when writing and check it before reading. For byte reinterpretation, unsigned char* aliasing or memcpy is portable; union punning and raw byte dumps are not.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-shared",
      "shared-storage",
      "Union members…",
      { separate: "Have separate storage", share: "Share storage starting at offset 0", stack: "Live on the stack", heap: "Are on the heap" },
      "share",
      "All union members overlap at byte 0 — writing one overwrites the others.",
    ),
    reviewQuestion(
      "rq-size",
      "union-size",
      "sizeof(union) is…",
      { sum: "The sum of member sizes", max: "The largest member's size plus padding", min: "The smallest member", ptr: "A pointer's size" },
      "max",
      "Members overlap, so the union is only as big as its biggest member.",
    ),
    reviewQuestion(
      "rq-active",
      "active-member",
      "Reading a union member other than the last written is…",
      { ok: "Always safe", impl: "Implementation-defined or undefined behavior", err: "Compile error", zero: "Returns 0" },
      "impl",
      "Only the active member has a defined value; others reinterpret bytes unpredictably.",
    ),
    reviewQuestion(
      "rq-tag",
      "tagged-union",
      "A tagged union pairs…",
      { two: "Two unions", tag: "A type tag with the union payload", size: "Size with capacity", ptr: "Pointer with value" },
      "tag",
      "The tag records which member is live so reads are safe.",
    ),
    reviewQuestion(
      "rq-pun",
      "type-punning",
      "The portable way to inspect an object's bytes is…",
      { union: "Union punning", uchar: "unsigned char* or memcpy", cast: "int* cast", dump: "fwrite the struct" },
      "uchar",
      "unsigned char may alias any type; memcpy reinterprets bytes portably.",
    ),
    reviewQuestion(
      "rq-endian",
      "type-punning",
      "Union byte reads differ across…",
      { never: "Never", endian: "Endianness — byte order is platform-specific", comp: "Only compilers", speed: "Only speed" },
      "endian",
      "Byte order isn't portable; define explicit formats for stored/transmitted data.",
    ),
  ],

  summary: [
    "Union members share storage at offset 0 — sizeof is the largest member",
    "Only the last-written member is validly readable",
    "Tagged unions (tag + union) are C's safe sum-type pattern",
    "Type punning via unions is non-portable; use unsigned char*/memcpy",
    "Raw byte dumps of unions/structs aren't portable across endianness/ABI",
  ],

  sources: [
    { label: "cppreference: unions", url: "https://en.cppreference.com/w/c/language/union" },
    { label: "cppreference: effective type", url: "https://en.cppreference.com/w/c/language/object" },
    { label: "cppreference: memcpy", url: "https://en.cppreference.com/w/c/string/byte/memcpy" },
    { label: "Beej's Guide: pointers", url: "https://beej.us/guide/bgnet/html/" },
  ],
};
