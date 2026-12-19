import { text, question, compare, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, source, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable: false,
  ...(caption ? { caption } : {}),
});

export default {
  topicId: "go-pointers-strings",
  title: "Pointers, strings, runes, and bytes",
  mystery:
    "s[0] gives you a byte, not a character — len(\"héllo\") returns 6, not 5. And *p = 42 changes the original variable while p = 42 doesn't. Go has pointers but no pointer arithmetic. What's going on?",
  minutes: 15,
  lang: "go",
  requires: ["go-basics"],

  shortAnswer:
    "Go pointers (&x, *p) reference memory directly — used for mutation, avoiding copies, and nil-able values. Strings are immutable UTF-8 byte sequences; range decodes runes while indexing gives bytes. No pointer arithmetic keeps memory safe.",

  ideas: [
    { id: "pointer-basics", text: "&x takes the address, *p dereferences — pointers enable mutation and avoid copies" },
    { id: "nil-pointer", text: "Pointers can be nil — checking for nil prevents crashes; nil is the zero value" },
    { id: "no-arith", text: "No pointer arithmetic — Go sacrifices it for memory safety" },
    { id: "string-utf8", text: "Strings are immutable UTF-8 byte sequences — len() counts bytes, range counts runes" },
    { id: "rune-byte", text: "rune = int32 Unicode code point; byte = uint8 — indexing gives bytes, range gives runes" },
    { id: "string-immut", text: "Strings are immutable — 'modifying' creates a new string; []byte(s) converts for mutation" },
  ],

  misconceptions: [
    {
      id: "len-chars",
      belief: "len(s) counts characters in a string",
      correction: "len() counts BYTES — 'héllo' is 6 bytes (é is 2 bytes in UTF-8), not 5 characters. Use utf8.RuneCountInString for characters.",
    },
    {
      id: "index-char",
      belief: "s[0] gives the first character",
      correction: "s[i] gives a BYTE (uint8), not a character. For the first rune, use []rune(s)[0] or range.",
    },
    {
      id: "pointer-copy",
      belief: "Passing a pointer copies the data",
      correction: "Passing a pointer copies only the address — the pointee is shared. Mutations through it affect all references.",
    },
    {
      id: "nil-safe",
      belief: "Dereferencing nil pointers is safe",
      correction: "*p on nil panics — always check p != nil first. Nil is the zero value for pointers.",
    },
  ],

  sections: [
    {
      id: "pointers",
      title: "Pointers: addresses without arithmetic",
      simpler:
        "A pointer is a house address — you don't get a copy of the house, just directions to it. Follow the address to change the house itself.",
      blocks: [
        text(
          "ptr-1",
          `**Pointer basics**: \`&x\` takes x's memory address, \`*p\` dereferences (reads/writes through) it.

\`\`\`go
x := 42
p := &x    // p holds x's address
fmt.Println(*p) // 42 — read through pointer
*p = 100   // write through pointer — x is now 100
\`\`\`

**Why pointers**: (1) mutate caller's data without returning it, (2) avoid copying large structs, (3) represent 'nothing' with nil.

**nil**: pointers' zero value — dereferencing nil panics. Functions return nil to signal 'no value' (common with errors).

**No pointer arithmetic**: unlike C, you can't do \`p+1\` — Go removed it for memory safety. Pointers only point to valid allocated objects.

**Pointer receivers**: methods on \`*T\` mutate the receiver — \`func (u *User) SetName()\`. Value receivers \`(u User)\` get a copy.`,
        ),
        code(
          "ptr-code",
          "go",
          `package main

import "fmt"

func increment(p *int) {
    *p++ // (*p)++ — increment through pointer
}

func main() {
    x := 5
    increment(&x)
    fmt.Println(x) // 6 — caller's x changed

    var p *int // nil pointer
    if p == nil {
        fmt.Println("nil — safe to check")
    }
    // *p would panic here
}`,
          "&x passes the address; *p reads/writes through it; nil must be checked",
        ),
        question(
          "ptr-q",
          "pointer-basics",
          "x := 42; p := &x; *p = 100 — what is x now?",
          {
            hundred: "100 — *p writes through the pointer to x's memory",
            fortytwo: "42 — pointers copy",
            panic: "Panic",
          },
          "hundred",
          "*p = 100 writes to the memory p points to — which is x. Pointers share memory, not copies.",
        ),
        question(
          "nil-q",
          "nil-pointer",
          "var p *int; fmt.Println(*p) does what?",
          {
            panic: "Panics — nil pointer dereference",
            zero: "Prints 0",
            nil: "Prints nil",
          },
          "panic",
          "Dereferencing nil panics — always check p != nil before *p.",
        ),
      ],
    },
    {
      id: "strings",
      title: "Strings, runes, and bytes",
      simpler:
        "A Go string is a recipe card listing ingredients by weight, not a plate of food. len() weighs the ingredients (bytes); range serves them one at a time (runes).",
      blocks: [
        text(
          "str-1",
          `**Strings are immutable UTF-8 byte sequences** — a string header is (pointer, length) pointing to bytes.

**len(s)** counts BYTES: \`len("héllo")\` = 6 (é is 2 bytes in UTF-8).

**range over string** decodes UTF-8 and yields runes (index, rune):

\`\`\`go
for i, r := range "héllo" {
    // i = byte index, r = rune (Unicode code point)
}
\`\`\`

**s[i]** gives a BYTE (uint8) at byte index — not a character. For characters: \`[]rune(s)\` converts to rune slice, or use range.

**rune** = int32 alias for a Unicode code point. **byte** = uint8 alias.

**Immutability**: strings can't be modified — \`s[0] = 'x'\` won't compile. Convert to \`[]byte(s)\`, modify, convert back — creates new string.

**utf8 package**: \`utf8.RuneCountInString(s)\` counts characters, \`utf8.DecodeRuneInString\` decodes one rune.`,
        ),
        code(
          "str-code",
          "go",
          `package main

import (
    "fmt"
    "unicode/utf8"
)

func main() {
    s := "héllo"
    fmt.Println(len(s))                    // 6 — bytes
    fmt.Println(utf8.RuneCountInString(s)) // 5 — runes

    for i, r := range s {
        fmt.Printf("byte %d: rune %c\\n", i, r)
    }

    b := []byte(s)  // mutable copy
    b[0] = 'H'
    fmt.Println(string(b)) // "Héllo"
}`,
          "len counts bytes; range yields runes; []byte(s) enables mutation",
        ),
        compare(
          "byte-vs-rune",
          `s := "héllo"
fmt.Println(len(s))   // 6 — bytes
fmt.Println(s[1])    // 195 — first byte of é`,
          `s := "héllo"
for _, r := range s {
    fmt.Println(r)   // h é l l o — runes
}`,
          "Indexing gives bytes (may split multi-byte chars); range decodes UTF-8 into runes — use range for character iteration.",
        ),
        question(
          "len-q",
          "string-utf8",
          "len(\"héllo\") returns…",
          {
            six: "6 — bytes, é is 2 bytes in UTF-8",
            five: "5 — characters",
            four: "4",
          },
          "six",
          "len() counts bytes — é occupies 2 bytes in UTF-8. For character count, use utf8.RuneCountInString.",
        ),
        question(
          "range-q",
          "rune-byte",
          "for i, r := range s — what are i and r?",
          {
           byterune: "i is byte index, r is the decoded rune (Unicode code point)",
            charidx: "i is char index, r is byte",
            bothbyte: "Both are bytes",
          },
          "byterune",
          "range over string yields (byte_index, rune) — i jumps by rune width (1-4 bytes), r is the decoded code point.",
        ),
        question(
          "immut-q",
          "string-immut",
          "Why can't you do s[0] = 'x' on a string?",
          {
            immutable: "Strings are immutable — convert to []byte, modify, convert back",
            compile: "It's a compile error by design",
            slow: "Too slow",
          },
          "immutable",
          "Go strings are immutable for safety and efficiency (can share memory). b := []byte(s); b[0]='x'; s2 := string(b) creates a modified copy.",
        ),
        realCase(
          "utf8-bug",
          "The truncation that cut emoji in half",
          "A service truncated usernames to 10 characters using s[:10] — usernames with emoji got mangled.",
          "Users saw broken characters (�) in profiles; some names displayed as garbage.",
          "s[:10] slices BYTES — cutting mid-rune produces invalid UTF-8.",
          "Switched to []rune(s)[:10] or utf8-aware truncation — slices on rune boundaries, valid UTF-8 guaranteed.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Mutating caller's data or avoiding struct copies — pointers",
      "Representing optional/nil-able values — pointers",
      "Iterating characters — range over string (yields runes)",
      "Modifying strings — []byte(s) conversion",
    ],
    avoid: [
      "Pointer arithmetic — doesn't exist in Go",
      "s[i] for characters — gives bytes, use range or []rune",
      "Dereferencing nil without checking",
    ],
  },

  explain: {
    prompt: "Explain why len(\"héllo\") is 6 but range yields 5 items.",
    modelAnswer:
      "Go strings are UTF-8 byte sequences. len() counts bytes — é is 2 bytes in UTF-8, so 'héllo' is 6 bytes. range decodes UTF-8 and yields runes (Unicode code points) — é is one rune, so 5 iterations. Indexing s[i] gives bytes; range gives decoded characters. For character-level work, use range or []rune conversion.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-ptr",
      "pointer-basics",
      "&x gives you…",
      {
        address: "x's memory address — *p dereferences it",
        copy: "A copy of x",
        value: "x's value",
      },
      "address",
      "& takes the address, * dereferences — pointers share memory, mutations affect the original.",
    ),
    reviewQuestion(
      "rq-nil",
      "nil-pointer",
      "Dereferencing a nil pointer…",
      {
        panic: "Panics — always check p != nil first",
        zero: "Returns zero value",
        safe: "Is safe",
      },
      "panic",
      "nil is the zero value for pointers — *p on nil panics. Check before dereferencing.",
    ),
    reviewQuestion(
      "rq-len",
      "string-utf8",
      "len(s) on a string counts…",
      {
        bytes: "Bytes — not characters (UTF-8 variable-width)",
        chars: "Characters",
        runes: "Runes",
      },
      "bytes",
      "len() counts bytes — multi-byte UTF-8 chars count multiple. Use utf8.RuneCountInString for characters.",
    ),
    reviewQuestion(
      "rq-range",
      "rune-byte",
      "for i, r := range s yields…",
      {
        bytelen: "Byte index + decoded rune",
        idxchar: "Char index + byte",
        bothrune: "Two runes",
      },
      "bytelen",
      "range over string gives (byte_offset, rune) — i is where the rune starts in bytes, r is the character.",
    ),
    reviewQuestion(
      "rq-immut",
      "string-immut",
      "To modify a string you must…",
      {
        convert: "Convert to []byte, modify, convert back — strings are immutable",
        direct: "Index and assign",
        append: "Use append",
      },
      "convert",
      "Strings immutable by design — []byte(s) creates mutable copy, string(b) converts back.",
    ),
    reviewQuestion(
      "rq-nil-safe",
      "nil-pointer",
      "Functions return nil pointers to signal…",
      {
        absent: "No value/error — nil is the conventional 'nothing here'",
        empty: "Empty result",
        error: "Always an error",
      },
      "absent",
      "nil pointer = absent value — idiomatic Go for optional results, always check before use.",
    ),
  ],

  summary: [
    "&x takes address, *p dereferences — pointers share memory for mutation and copy avoidance.",
    "nil is pointer zero value — dereferencing panics; always check.",
    "No pointer arithmetic in Go — memory safety over C-style flexibility.",
    "Strings are immutable UTF-8 byte sequences — len() counts bytes.",
    "range over string yields (byte_index, rune) — proper character iteration.",
    "s[i] gives bytes; []rune(s) or range gives characters.",
    "Modify strings via []byte(s) → change → string(b) — creates new string.",
    "utf8.RuneCountInString counts characters; utf8.DecodeRuneInString decodes one.",
  ],

  sources: [
    { label: "go.dev — Pointer types", url: "https://go.dev/ref/spec#Pointer_types" },
    { label: "go.dev — Strings and runes", url: "https://go.dev/blog/strings" },
    { label: "pkg.go.dev — unicode/utf8", url: "https://pkg.go.dev/unicode/utf8" },
    { label: "go.dev — Spec: String types", url: "https://go.dev/ref/spec#String_types" },
    { label: "go.dev — Effective Go: strings", url: "https://go.dev/doc/effective_go#strings" },
  ],
};
