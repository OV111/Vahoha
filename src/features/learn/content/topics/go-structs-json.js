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
  topicId: "go-structs-json",
  title: "Structs, embedding, and JSON",
  mystery:
    "Your API returns {\"Name\":\"Ada\",\"Age\":36} — capitalized field names in JSON — but your frontend expects snake_case. The struct tags were right there in the code, ignored. What makes Go's JSON tags actually apply?",
  minutes: 20,
  lang: "go",
  requires: ["go-basics"],

  shortAnswer:
    "Structs group named fields; embedding promotes an inner struct's fields and methods to the outer one — Go's composition mechanism. encoding/json maps exported fields to JSON using struct tags like `json:\"name,omitempty\"`; custom MarshalJSON/UnmarshalJSON handle anything the tags can't.",

  ideas: [
    { id: "struct-basics", text: "Structs are named field groups; only exported (capitalized) fields are visible outside the package" },
    { id: "embedding", text: "Embedding a type promotes its fields and methods — composition without inheritance" },
    { id: "json-tags", text: "json tags rename fields and control omitempty; untagged fields use their Go name" },
    { id: "custom-marshal", text: "MarshalJSON/UnmarshalJSON override default encoding for special formats" },
  ],

  misconceptions: [
    {
      id: "lowercase-json",
      belief: "json tags work on unexported (lowercase) struct fields",
      correction: "encoding/json only sees EXPORTED fields. A lowercase field with a perfect tag is invisible — the tag does nothing.",
    },
    {
      id: "embedding-inherit",
      belief: "Embedding is inheritance — the outer struct 'is a' inner struct",
      correction: "Embedding is composition: fields and methods are promoted for convenience, but there's no subtype relationship — an Outer isn't usable where an Inner is expected (unless interfaces say so).",
    },
    {
      id: "tag-everything",
      belief: "You must tag every field or JSON breaks",
      correction: "Untagged fields serialize under their Go name (capitalized). Tags are for renaming/omitting — optional but conventional for APIs.",
    },
    {
      id: "omitempty-null",
      belief: "omitempty omits zero values including false and 0",
      correction: "omitempty omits empty values: 0, \"\", false, nil, empty slices/maps — but NOT a struct zero value. Use pointers for 'unset' semantics.",
    },
  ],

  sections: [
    {
      id: "structs",
      title: "Structs and field visibility",
      simpler:
        "A struct is a labeled box of fields. Capitalized labels are public — anyone can open them. Lowercase labels are private — only code in the same package can.",
      blocks: [
        text(
          "struct-1",
          `A struct groups related fields:

\`\`\`go
type User struct {
    ID    int    \`json:"id"\`
    Name  string \`json:"name"\`
    Email string \`json:"email,omitempty"\`
    age   int    // unexported — invisible outside package
}
\`\`\`

**Exported vs unexported**: capitalized field/method names are public; lowercase are package-private. This applies everywhere in Go — struct fields, functions, types, methods.

**Constructors**: no special syntax — a function returning the struct (NewUser) is the convention. **Composite literals**: User{ID: 1, Name: "Ada"} — field names recommended to avoid order bugs.`,
        ),
        code(
          "struct-code",
          "go",
          `package main

import "fmt"

type Point struct{ X, Y int }

func main() {
    p := Point{X: 1, Y: 2}   // keyed literal — safe
    q := Point{1, 2}        // unkeyed — fragile if fields reorder
    fmt.Println(p.X + q.Y)

    // unexported fields can't be set from another package:
    // u := User{age: 30} // compile error outside package
}`,
          "Exported fields are public API; unexported enforce encapsulation",
        ),
        question(
          "struct-q",
          "struct-basics",
          "Why can't another package set user.age directly?",
          {
            export: "age is unexported — lowercase names are package-private in Go",
            final: "Struct fields are immutable by default",
            private: "Go has no private fields",
          },
          "export",
          "Go's visibility rule is naming-based: capitalized = exported (public), lowercase = package-private. It's the only access control Go has.",
        ),
      ],
    },
    {
      id: "embedding",
      title: "Struct embedding: composition, not inheritance",
      simpler:
        "Embedding is like giving your struct a toolbox: the tools inside become reachable as if they were your own — you can use the hammer without owning the whole workshop.",
      blocks: [
        text(
          "embed-1",
          `Embed a type by declaring it without a field name:

\`\`\`go
type Animal struct{ Name string }
func (a Animal) Speak() string { return a.Name + " makes a sound" }

type Dog struct {
    Animal              // embedded — fields+methods promoted
    Breed string
}
\`\`\`

d := Dog{Animal: Animal{Name: "Rex"}, Breed: "lab"}
d.Speak()   // promoted method — works
d.Name      // promoted field — works

**Rules**: promoted fields/methods act like the outer's own. Ambiguity (two embedded types with same name) requires explicit selection: \`d.Animal.Speak()\`. No inheritance — Dog isn't an Animal to the type system.`,
        ),
        code(
          "embed-code",
          "go",
          `package main

import "fmt"

type Reader struct{ Source string }
func (r Reader) Read() string { return "from " + r.Source }

type File struct {
    Reader            // promoted: File gets Read() for free
    Path   string
}

func main() {
    f := File{Reader: Reader{Source: "disk"}, Path: "/tmp/x"}
    fmt.Println(f.Read())        // "from disk" — promoted
    fmt.Println(f.Reader.Source) // explicit path also works
}`,
          "Embedded methods and fields promote to the outer struct",
        ),
        compare(
          "embed-compare",
          `// Inheritance thinking (wrong for Go):
// Dog IS-A Animal — pass Dog where Animal expected
type Dog struct { Animal } // still just composition`,
          `// Go reality: Dog HAS-A Animal (embedded)
// d.Speak() works via promotion,
// but Dog is not assignable to Animal`,
          "Embedding promotes members for convenience — it doesn't create a subtype relationship. Interfaces provide polymorphism instead.",
        ),
        question(
          "embed-q",
          "embedding",
          "type Dog struct { Animal } — can you pass a Dog to func(a Animal)?",
          {
            no: "No — embedding isn't inheritance; Dog isn't an Animal",
            yes: "Yes — embedded means it is one",
            auto: "Only with a cast",
          },
          "no",
          "Go has no subtype relationship through embedding. d.Speak() works by promotion, but Dog isn't assignable to Animal — use interfaces for that.",
        ),
        realCase(
          "embed-ambiguity",
          "The ambiguous selector that broke the build",
          "A struct embedded both Logger and MetricsRecorder — both had a Flush() method.",
          "f.Flush() became ambiguous — compile error 'ambiguous selector'.",
          "Two embedded types promoted the same method name; Go can't choose.",
          "Disambiguated explicitly: f.Logger.Flush() and f.MetricsRecorder.Flush(), or renamed one method.",
        ),
      ],
    },
    {
      id: "json",
      title: "encoding/json and struct tags",
      simpler:
        "Struct tags are Post-it notes on fields telling the JSON encoder how to label them: `json:\"user_name,omitempty\"` means 'call it user_name and skip it when empty'.",
      blocks: [
        text(
          "json-1",
          `encoding/json maps **exported** struct fields to JSON keys. Without tags, the Go field name is used verbatim (capitalized). Tags control the mapping:

- \`json:"name"\` — rename to "name"
- \`json:"name,omitempty"\` — rename + omit when empty (0, "", false, nil, empty collections)
- \`json:"-"\` — never serialize this field
- \`json:",omitempty"\` — keep Go name, add omitempty

**omitempty gotchas**: doesn't omit struct zero values (use *T for 'unset'), and omits false/0 which may be meaningful — sometimes you want explicit false.

Other tags exist for other packages: \`db:"column"\`, \`yaml:"key"\`, \`validate:"required"\` — each package reads its own namespace.`,
        ),
        code(
          "json-code",
          "go",
          `package main

import (
    "encoding/json"
    "fmt"
)

type User struct {
    ID    int    \`json:"id"\`
    Name  string \`json:"name"\`
    Email string \`json:"email,omitempty"\`
    Token string \`json:"-"\`              // never serialized
    Age   *int   \`json:"age,omitempty"\`  // nil pointer -> omitted
}

func main() {
    u := User{ID: 1, Name: "Ada", Token: "secret"}
    b, _ := json.Marshal(u)
    fmt.Println(string(b))
    // {"id":1,"name":"Ada"} — email/age/token all omitted
}`,
          "Tags rename keys; omitempty drops empty values; \"-\" hides secrets",
        ),
        question(
          "json-q",
          "json-tags",
          "A field tagged json:\"-\" does what?",
          {
            hide: "It's excluded from JSON entirely — both marshal and unmarshal",
            rename: "It's renamed to \"-\"",
            null: "It serializes as null",
          },
          "hide",
          "json:\"-\" excludes the field completely — the standard way to keep secrets (tokens, passwords) out of API responses.",
        ),
        question(
          "json-q2",
          "json-tags",
          "Why did {\"Name\":\"Ada\"} appear in JSON output despite wanting lowercase keys?",
          {
            tags: "No json tags — Go uses the field name verbatim, capitalized",
            export: "The field wasn't exported",
            bug: "A Go bug in encoding/json",
          },
          "tags",
          "Without tags, encoding/json uses the Go field name as-is. API conventions need explicit json:\"name\" tags on every field.",
        ),
        realCase(
          "token-leak",
          "The API that leaked session tokens",
          "A User struct serialized directly to JSON for an admin endpoint. It had a Token field for internal auth checks.",
          "Every API response included live session tokens — a critical credential leak.",
          "The Token field was exported (needed elsewhere) and had no json:\"-\" tag, so it serialized like everything else.",
          "Added json:\"-\" to Token (and audited all structs for secret fields). Better long-term: separate API response DTOs from internal models.",
        ),
      ],
    },
    {
      id: "custom-marshal",
      title: "Custom marshaling: when tags aren't enough",
      simpler:
        "Sometimes a field needs special handling — a time format, a computed value, a different wire shape. MarshalJSON lets the type describe its own JSON.",
      blocks: [
        text(
          "marshal-1",
          `When struct tags can't express the format, implement the marshaler interfaces:

\`\`\`go
func (u User) MarshalJSON() ([]byte, error) { ... }
func (u *User) UnmarshalJSON(data []byte) error { ... }
\`\`\`

MarshalJSON returns the JSON bytes; UnmarshalJSON parses them back. Common uses: custom time formats, flattening nested structures, emitting computed fields, handling legacy formats.

**Warning**: MarshalJSON on value receiver applies to both T and *T; on pointer receiver only *T marshals custom. UnmarshalJSON MUST be on pointer receiver — it mutates. Also watch for infinite recursion: inside MarshalJSON, alias the type to avoid calling yourself.`,
        ),
        code(
          "marshal-code",
          "go",
          `package main

import (
    "encoding/json"
    "fmt"
    "time"
)

type Event struct {
    Name string
    At   time.Time
}

// Custom format: "2006-01-02" instead of RFC3339
func (e Event) MarshalJSON() ([]byte, error) {
    type Alias Event // avoid recursion
    return json.Marshal(struct {
        Alias
        At string \`json:"at"\`
    }{
        Alias: Alias(e),
        At:    e.At.Format("2006-01-02"),
    })
}

func main() {
    e := Event{Name: "launch", At: time.Date(2026, 1, 2, 0, 0, 0, 0, time.UTC)}
    b, _ := json.Marshal(e)
    fmt.Println(string(b)) // {"Name":"launch","At":"2026-01-02"}
}`,
          "The Alias trick prevents infinite recursion inside MarshalJSON",
        ),
        question(
          "marshal-q",
          "custom-marshal",
          "Why does UnmarshalJSON need a pointer receiver?",
          {
            mutate: "It must modify the receiver — value receivers get a copy",
            speed: "Pointer receivers are faster",
            spec: "The spec requires it for JSON only",
          },
          "mutate",
          "UnmarshalJSON fills in the struct's fields — on a value receiver it would mutate a throwaway copy. MarshalJSON can be either (it only reads).",
        ),
        question(
          "marshal-q2",
          "custom-marshal",
          "Inside MarshalJSON, calling json.Marshal(e) directly causes…",
          {
            recurse: "Infinite recursion — it calls MarshalJSON again",
            fine: "Nothing — it's the normal pattern",
            error: "A compile error",
          },
          "recurse",
          "e still implements Marshaler — Marshal calls MarshalJSON again → stack overflow. The Alias type strips the method set to break the cycle.",
        ),
        realCase(
          "legacy-date",
          "The API that couldn't read its own dates",
          "An integration needed dates as \"02/01/2006\" (DD/MM/YYYY) but time.Time marshals as RFC3339.",
          "The partner API rejected every payload — format mismatch.",
          "encoding/json has no per-field date-format tag; the default RFC3339 didn't match the legacy spec.",
          "Implemented MarshalJSON/UnmarshalJSON on the event type with the custom format, using the Alias pattern to avoid recursion.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Modeling API request/response types",
      "Composing types without inheritance",
      "Handling JSON edge cases tags can't express",
    ],
    avoid: [
      "Collection internals — go-slices-maps",
      "Interface-based polymorphism — go-interfaces",
    ],
  },

  explain: {
    prompt: "Explain the difference between struct embedding and inheritance, and why json:\"-\" matters for security.",
    modelAnswer:
      "Embedding promotes an inner struct's fields and methods to the outer one — it's composition for convenience, not a subtype relationship; a Dog embedding Animal still isn't assignable to Animal. json:\"-\" excludes a field from serialization entirely — essential for keeping tokens, passwords, and internal fields out of API responses, since any exported field serializes by default.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-export",
      "struct-basics",
      "Which struct field is invisible outside its package?",
      {
        lower: "email string — lowercase is package-private",
        upper: "Email string — exported",
        tagged: "email with a json tag",
      },
      "lower",
      "Go visibility is name-based: capitalized = exported, lowercase = package-private.",
    ),
    reviewQuestion(
      "rq-embed",
      "embedding",
      "Embedding a struct gives you…",
      {
        promote: "Promoted fields/methods — composition, not inheritance",
        inherit: "A real is-a relationship",
        private: "Private field access",
      },
      "promote",
      "Embedded members act like the outer's own, but there's no subtype relationship — interfaces handle polymorphism.",
    ),
    reviewQuestion(
      "rq-ambig",
      "embedding",
      "Two embedded types both have Flush() — f.Flush() does what?",
      {
        error: "Compile error — ambiguous selector; qualify explicitly",
        pick: "Picks one randomly",
        both: "Calls both",
      },
      "error",
      "Go can't resolve the ambiguity — you must write f.TypeA.Flush() explicitly.",
    ),
    reviewQuestion(
      "rq-omitempty",
      "json-tags",
      "json:\"name,omitempty\" omits the field when…",
      {
        empty: "Value is 'empty': 0, \"\", false, nil, or empty collection",
        zero: "Only when it's the zero struct value",
        never: "Never — omitempty is ignored",
      },
      "empty",
      "omitempty drops Go's 'empty' values; struct zero values are NOT omitted — use pointers for unset semantics.",
    ),
    reviewQuestion(
      "rq-alias",
      "custom-marshal",
      "The Alias type inside MarshalJSON prevents…",
      {
        recurse: "Infinite recursion — it strips the Marshaler method set",
        slow: "Slow serialization",
        import: "Import cycles",
      },
      "recurse",
      "type Alias Event has no methods — marshaling it uses default encoding instead of calling MarshalJSON again.",
    ),
  ],

  summary: [
    "Structs group named fields; capitalized = exported, lowercase = package-private.",
    "Embedding promotes fields/methods — composition, not inheritance; ambiguity needs explicit qualification.",
    "json tags rename keys; omitempty drops empty values; \"-\" hides fields entirely (secrets!).",
    "Untagged fields serialize under their Go name — tag APIs explicitly.",
    "MarshalJSON/UnmarshalJSON handle custom formats; UnmarshalJSON needs pointer receiver.",
    "The Alias pattern prevents infinite recursion inside MarshalJSON.",
    "Each package reads its own tag namespace: json, db, yaml, validate.",
  ],

  sources: [
    { label: "go.dev — Struct types", url: "https://go.dev/ref/spec#Struct_types" },
    { label: "go.dev — Encoding JSON (blog)", url: "https://go.dev/blog/json" },
    { label: "pkg.go.dev — encoding/json", url: "https://pkg.go.dev/encoding/json" },
    { label: "go.dev — Effective Go: embedding", url: "https://go.dev/doc/effective_go#embedding" },
    { label: "pkg.go.dev — json.Marshaler", url: "https://pkg.go.dev/encoding/json#Marshaler" },
  ],
};
