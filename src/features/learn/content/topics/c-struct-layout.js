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
  topicId: "c-struct-layout",
  title: "C struct layout: padding, alignment, bit fields",
  mystery:
    "struct { char a; int b; } reports sizeof = 8, not 5. Three bytes vanished — the compiler inserted padding so b lands on a 4-byte boundary. Those bytes aren't in your source, aren't initialized, and differ between platforms. What are they for, and when can they hurt you?",
  minutes: 35,
  lang: "c",
  requires: ["c-memory-layout", "c-integers"],

  shortAnswer:
    "The compiler inserts padding bytes so every member sits at an address aligned to its type's requirement — char needs 1, int needs 4, double needs 8 on x86-64. sizeof(struct) includes tail padding to a multiple of the strictest member's alignment. This is platform-dependent: the same struct can have different sizes on different ABIs. __attribute__((packed)) removes padding for wire formats; bit fields pack flags into a single unit but have implementation-defined layout.",

  ideas: [
    { id: "alignment", text: "Each type has an alignment requirement; members are placed at aligned offsets, padding fills the gaps" },
    { id: "sizeof-rule", text: "sizeof(struct) rounds up to a multiple of the strictest member's alignment — includes tail padding" },
    { id: "platform-dep", text: "Padding depends on the ABI — the same struct has different sizeof on different platforms/compilers" },
    { id: "packed", text: "__attribute__((packed)) removes padding for wire formats — but unaligned access can be slow or fault on some CPUs" },
    { id: "bitfields", text: "Bit fields pack members into one storage unit — layout is implementation-defined, use for flags not portable structs" },
  ],

  misconceptions: [
    {
      id: "sizeof-sum",
      belief: "sizeof(struct) equals the sum of member sizes",
      correction: "Padding bytes are added for alignment — sizeof can be much larger than the sum. Always use sizeof, never compute it.",
    },
    {
      id: "padding-free",
      belief: "Structs are packed with no gaps",
      correction: "The compiler inserts padding so members align to their type's boundary — gaps are normal and platform-dependent.",
    },
    {
      id: "packed-free",
      belief: "__attribute__((packed)) is always safe",
      correction: "Packed structs can produce unaligned member access — slow on x86, faults on some ARM. Use memcpy for portable unaligned reads.",
    },
    {
      id: "bitfield-portable",
      belief: "Bit field layout is the same everywhere",
      correction: "Bit field order, size and padding are implementation-defined — fine for local flags, not for portable/wire structs.",
    },
  ],

  sections: [
    {
      id: "padding",
      title: "Why padding exists",
      simpler: "Struct members are like books on a shelf — the compiler lines each one up so it starts at a 'natural' position the CPU reads fastest. The gaps between them are padding: wasted space bought for speed.",
      blocks: [
        text(
          "pad-text",
          "Every type has an alignment: char 1, short 2, int 4, long/double 8 on x86-64. A member must start at an offset divisible by its alignment, so the compiler inserts padding bytes between members. sizeof(struct) adds tail padding so the whole struct's size is a multiple of the strictest member's alignment — arrays of structs stay aligned. The result: struct { char a; int b; } is 8 bytes (1 + 3 pad + 4), not 5.",
        ),
        code(
          "pad-code",
          "c",
          `struct S {
    char a;    /* offset 0, size 1 */
    /* 3 bytes padding */
    int b;     /* offset 4, size 4 — needs 4-alignment */
    /* tail: struct size rounds to 8 (multiple of 4) */
};
printf("%zu\\n", sizeof(struct S));  /* 8, not 5 */

struct T {
    int a;     /* offset 0 */
    char b;    /* offset 4 */
    /* 3 bytes tail padding → sizeof 8 */
};
printf("%zu\\n", sizeof(struct T));  /* 8 */`,
          "Padding in action",
        ),
        jsModel(
          "pad-model",
          "Layout as offset math",
          `// Model: each member needs offset % alignment == 0.
const align = { char: 1, short: 2, int: 4, double: 8 };
const size = { char: 1, short: 2, int: 4, double: 8 };
function layout(members) {
  let off = 0, maxAlign = 1, pad = 0;
  for (const [name, type] of members) {
    const a = align[type];
    const gap = (a - (off % a)) % a;
    pad += gap; off += gap;
    console.log("  " + name + " (" + type + "): offset " + off + ", size " + size[type]);
    off += size[type];
    maxAlign = Math.max(maxAlign, a);
  }
  const tail = (maxAlign - (off % maxAlign)) % maxAlign;
  pad += tail; off += tail;
  console.log("  total sizeof: " + off + " (" + pad + " bytes padding)");
}
console.log("struct { char a; int b; }");
layout([["a", "char"], ["b", "int"]]);
console.log("struct { int a; char b; }");
layout([["a", "int"], ["b", "char"]]);`,
          [
            "struct { char a; int b; }",
            "  a (char): offset 0, size 1",
            "  b (int): offset 4, size 4",
            "  total sizeof: 8 (3 bytes padding)",
            "struct { int a; char b; }",
            "  a (int): offset 0, size 4",
            "  b (char): offset 4, size 1",
            "  total sizeof: 8 (3 bytes padding)",
          ],
        ),
        question(
          "q-sizeof-pad",
          "sizeof-rule",
          "struct { char a; int b; } — sizeof on x86-64?",
          { five: "5", eight: "8 — padding included", four: "4", err: "compile error" },
          "eight",
          "b needs 4-alignment: 1 byte for a + 3 padding + 4 for b = 8. sizeof includes padding.",
          { kind: "predict", difficulty: 1 },
        ),
        question(
          "q-reorder",
          "alignment",
          "Reordering members to put int first and char last in struct { char a; int b; char c; }…",
          { same: "No effect on size", smaller: "Can reduce padding — largest alignment first usually packs tighter", bigger: "Always makes it bigger", err: "Illegal" },
          "smaller",
          "Ordering members by descending alignment minimizes padding — a classic struct-size optimization.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "platform",
      title: "Platform-dependent layout",
      simpler: "Struct layout is a local agreement between your compiler and CPU — like driving on the right vs left side of the road. It works perfectly until you ship the binary somewhere with different rules.",
      blocks: [
        text(
          "plat-text",
          "Alignment rules come from the ABI (Application Binary Interface), not the C standard. long is 4 bytes on 32-bit Windows but 8 on 64-bit Linux; double alignment differs on some ARM; bit field order varies by compiler. Consequences: never serialize raw structs to disk/network and expect portability, never hardcode offsets, and use offsetof from <stddef.h> when you must. sizeof and alignof give you the truth on the current platform.",
        ),
        code(
          "plat-code",
          "c",
          `#include <stddef.h>

struct Packet {
    uint8_t type;
    uint32_t seq;
    double timestamp;
};

/* offsetof gives the real offset on THIS platform */
printf("type at %zu, seq at %zu, ts at %zu, size %zu\\n",
       offsetof(struct Packet, type),
       offsetof(struct Packet, seq),
       offsetof(struct Packet, timestamp),
       sizeof(struct Packet));
/* x86-64: 0, 4, 8, 16 — never assume these numbers elsewhere */`,
          "offsetof — the portable way to ask",
        ),
        terminal(
          "plat-terminal",
          "Inspect real layouts",
          [
            "cat > layout.c <<'EOF'",
            "#include <stdio.h>",
            "struct S { char a; int b; double c; };",
            "int main(){printf(\"%zu\\n\", sizeof(struct S));}",
            "EOF",
            "gcc layout.c -o layout && ./layout",
          ],
          "Prints the real sizeof on your platform — never hardcode it",
        ),
        jsModel(
          "plat-model",
          "Same struct, different ABIs",
          `// LP64 (Linux x86-64) vs LLP64 (Windows x64) vs 32-bit.
const abis = {
  "LP64 linux64": { char: 1, int: 4, long: 8, double: 8, alignLong: 8 },
  "LLP64 win64": { char: 1, int: 4, long: 4, double: 8, alignLong: 4 },
  "ILP32 32bit": { char: 1, int: 4, long: 4, double: 8, alignLong: 4 },
};
for (const [name, t] of Object.entries(abis)) {
  console.log(name + ": long=" + t.long + "B align=" + t.alignLong + "B");
}
console.log("sizeof(long) differs: 8 on LP64, 4 on LLP64/ILP32");
console.log("never hardcode — use sizeof/offsetof at compile time");`,
          [
            "LP64 linux64: long=8B align=8B",
            "LLP64 win64: long=4B align=4B",
            "ILP32 32bit: long=4B align=4B",
            "sizeof(long) differs: 8 on LP64, 4 on LLP64/ILP32",
            "never hardcode — use sizeof/offsetof at compile time",
          ],
        ),
        realCase(
          "plat-case",
          "The struct that broke on ARM",
          "A game sends player structs over the network, serialized with fwrite of the raw struct.",
          "PC clients (x86) work; ARM clients read garbage — padding bytes differ between the architectures.",
          "Raw struct serialization includes platform-specific padding and endianness; the two ABIs lay out the struct differently.",
          "Define an explicit wire format: pack fields with memcpy at fixed offsets, or serialize field-by-field — never fwrite a struct.",
        ),
        question(
          "q-abi",
          "platform-dep",
          "Why can't you fwrite a struct to a file and read it on another machine?",
          { endian: "Endianness only", layout: "Padding/alignment and type sizes differ between ABIs — the byte layout isn't portable", size: "Structs are too big", perm: "File permissions" },
          "layout",
          "The C standard doesn't fix member offsets, padding or type sizes — different platforms produce different bytes for the same struct.",
          { kind: "find-bug", difficulty: 2 },
        ),
        question(
          "q-offsetof",
          "platform-dep",
          "The portable way to get a member's offset is…",
          { guess: "Hardcode it", offsetof: "offsetof(struct T, member) from <stddef.h>", sizeof: "sizeof the member", ptr: "Pointer subtraction" },
          "offsetof",
          "offsetof computes the real offset at compile time on the current platform — never assume it.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "packed-bitfields",
      title: "Packed structs and bit fields",
      simpler: "Packed structs are removing the shelf gaps to fit more books — dangerous if a book needs the gap to be read. Bit fields are writing multiple small values into one container — handy for flags, unreliable for portable formats.",
      blocks: [
        text(
          "pb-text",
          "__attribute__((packed)) tells the compiler to remove all padding — members sit at unaligned offsets, minimizing sizeof for wire protocols. The cost: accessing an unaligned int may compile to byte-by-byte loads or fault on strict-alignment CPUs (some ARM). Bit fields (unsigned x : 3;) pack members into a shared storage unit — great for flags and small ranges, but their layout (order, padding between units, whether they straddle boundaries) is implementation-defined. For portable packed data, define the format explicitly and memcpy.",
        ),
        code(
          "pb-code",
          "c",
          `struct __attribute__((packed)) Pkt {
    uint8_t type;    /* offset 0 */
    uint32_t seq;    /* offset 1 — UNALIGNED int access! */
    uint16_t flags;  /* offset 5 */
};                 /* sizeof = 7, no padding */

struct Flags {
    unsigned on : 1;
    unsigned mode : 2;   /* 0-3 */
    unsigned level : 3; /* 0-7 */
    unsigned : 0;       /* force next unit */
    unsigned big : 8;
};
f.on = 1; f.mode = 2;   /* stored in one int-sized unit */`,
          "Packed and bit fields",
        ),
        jsModel(
          "pb-model",
          "Bit fields as a bit budget",
          `// Model: bit fields share one storage unit.
function makeFlags() {
  let unit = 0;
  return {
    set on(v) { unit = (unit & ~1) | (v & 1); },
    get on() { return unit & 1; },
    set mode(v) { unit = (unit & ~0b110) | ((v & 0b11) << 1); },
    get mode() { return (unit >> 1) & 0b11; },
    set level(v) { unit = (unit & ~0b111000) | ((v & 0b111) << 3); },
    get level() { return (unit >> 3) & 0b111; },
    raw: () => unit.toString(2).padStart(6, "0"),
  };
}
const f = makeFlags();
f.on = 1; f.mode = 2; f.level = 5;
console.log(["on:", f.on, "mode:", f.mode, "level:", f.level].join(" "));
console.log(["packed into", f.raw(), "— one storage unit"].join(" "));
console.log("mode can only hold 0-3; level 0-7 — overflow wraps");`,
          ["on: 1 mode: 2 level: 5", "packed into 101101 — one storage unit", "mode can only hold 0-3; level 0-7 — overflow wraps"],
        ),
        realCase(
          "pb-case",
          "The flag byte that wasn't",
          "A protocol parser reads bit fields expecting a fixed layout; works on gcc/x86.",
          "On a different compiler the fields land in different bit positions — parsed values are wrong.",
          "Bit field layout is implementation-defined; the two compilers pack them differently.",
          "Define the wire format with explicit masks/shifts on a uint8_t/uint16_t, or document the exact ABI you target.",
        ),
        question(
          "q-packed-cost",
          "packed",
          "The downside of __attribute__((packed)) is…",
          { size: "Bigger structs", unaligned: "Members sit at unaligned addresses — potentially slow or faulting access", slow: "Slower compilation", std: "Non-standard so illegal" },
          "unaligned",
          "Removing padding can leave int/double members unaligned; x86 tolerates it, strict-alignment CPUs may fault.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-bitfield-range",
          "bitfields",
          "unsigned mode : 2 can hold values…",
          { any: "Any int", small: "0 to 3 — two bits", neg: "-2 to 1", byte: "0 to 255" },
          "small",
          "n bits hold 0..2^n-1; assigning outside wraps or is truncated.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-bitfield-port",
          "bitfields",
          "Bit field layout is…",
          { fixed: "Fixed by the C standard", impl: "Implementation-defined — varies by compiler/platform", packed: "Always packed", slow: "Always slow" },
          "impl",
          "The standard doesn't specify bit field order or padding — fine for flags, not for portable formats.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Designing memory-efficient structs — order members by alignment",
      "Wire/network protocols — packed structs or explicit byte formats",
      "Flags and small state — bit fields for compact local use",
    ],
    avoid: [
      "Serializing raw structs to disk/network — layout isn't portable",
      "Hardcoding member offsets — use offsetof",
      "Bit fields in anything that crosses a compiler/platform boundary",
    ],
  },

  explain: {
    prompt: "Explain struct padding, why sizeof includes it, and when __attribute__((packed)) and bit fields are appropriate.",
    modelAnswer:
      "Each type has an alignment requirement; the compiler pads members to aligned offsets so the CPU can access them efficiently, and pads the struct's tail so arrays stay aligned. sizeof(struct) therefore exceeds the sum of member sizes — struct { char; int; } is 8 bytes on x86-64. Padding is ABI-dependent: same struct, different size on different platforms, so never serialize raw structs or hardcode offsets — use offsetof. __attribute__((packed)) removes padding for compact wire formats but creates unaligned access (slow or faulting on strict CPUs). Bit fields pack flags into shared units but their layout is implementation-defined — fine locally, never portable.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-pad",
      "alignment",
      "Padding exists to…",
      { fill: "Fill space randomly", align: "Align members to their type's boundary for efficient access", size: "Make structs bigger", init: "Initialize members" },
      "align",
      "Members must start at aligned offsets; padding fills the gaps.",
    ),
    reviewQuestion(
      "rq-sizeof",
      "sizeof-rule",
      "sizeof(struct) includes…",
      { members: "Only member bytes", tail: "Member bytes plus inter-member and tail padding", ptr: "Just a pointer", align: "Only alignment" },
      "tail",
      "Tail padding rounds sizeof to a multiple of the strictest alignment.",
    ),
    reviewQuestion(
      "rq-reorder",
      "alignment",
      "To minimize padding, order members…",
      { alpha: "Alphabetically", align: "By descending alignment (largest first)", size: "By size ascending", random: "Randomly" },
      "align",
      "Largest-alignment members first reduces gaps between members.",
    ),
    reviewQuestion(
      "rq-packed",
      "packed",
      "__attribute__((packed)) removes padding but risks…",
      { bigger: "Bigger structs", unaligned: "Unaligned member access — slow or faulting", illegal: "Illegal C", slow: "Slow compilation" },
      "unaligned",
      "Packed members can sit at unaligned addresses; some CPUs fault on unaligned access.",
    ),
    reviewQuestion(
      "rq-bitfield",
      "bitfields",
      "Bit fields are appropriate for…",
      { portable: "Portable wire formats", flags: "Local flags and compact state", strings: "Strings", arrays: "Arrays" },
      "flags",
      "Layout is implementation-defined — fine for local flags, not portable data.",
    ),
    reviewQuestion(
      "rq-offsetof",
      "platform-dep",
      "To get a member's offset portably use…",
      { guess: "Hardcode it", off: "offsetof(struct, member)", size: "sizeof(member)", ptr: "Pointer math" },
      "off",
      "offsetof computes the real offset at compile time.",
    ),
  ],

  summary: [
    "Members align to their type's boundary; padding fills gaps",
    "sizeof(struct) includes padding and rounds to strictest alignment",
    "Layout is ABI-dependent — never serialize raw structs or hardcode offsets",
    "Reorder members by descending alignment to pack tighter",
    "__attribute__((packed)) removes padding but risks unaligned access",
    "Bit fields pack flags but are implementation-defined — not portable",
  ],

  sources: [
    { label: "cppreference: alignment", url: "https://en.cppreference.com/w/c/language/object" },
    { label: "cppreference: bit fields", url: "https://en.cppreference.com/w/c/language/bit_field" },
    { label: "GCC: type attributes (packed)", url: "https://gcc.gnu.org/onlinedocs/gcc/Common-Type-Attributes.html" },
    { label: "man7.org: offsetof(3)", url: "https://man7.org/linux/man-pages/man3/offsetof.3.html" },
  ],
};
