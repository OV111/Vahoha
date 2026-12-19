import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-hashes",
  title: "Hashes: symbol keys, string keys and keyword arguments",
  mystery: "The payload has an id. h[:id] returns nil, h['id'] returns a value, and the same method call works in Ruby 2.7 but raises ArgumentError in Ruby 3.0. What changed?",
  minutes: 25,
  lang: "ruby",
  requires: ["ruby-object-model-basics", "ruby-enumerable"],

  shortAnswer:
    "A Hash looks up keys by eql? and hash. Symbols are immutable, interned names: the same text is the same object, so :id is a fast, stable key. Strings are mutable objects, so 'id' is a different key from :id. Ruby's { id: 1 } uses a symbol. Keyword arguments are named parameters; since Ruby 3.0 a trailing positional hash is no longer converted to them automatically — use **.",

  ideas: [
    { id: "symbol-keys", text: "A Symbol is an immutable interned name; equal symbol text is the same object" },
    { id: "string-keys", text: "String keys are mutable objects; :id and 'id' are different Hash keys" },
    { id: "literal", text: "{ id: 1 } creates a symbol key, { 'id' => 1 } a string key; lookup uses eql?" },
    { id: "keywords", text: "Keyword arguments are named parameters; Ruby 3.0 separated them from positional hashes" },
    { id: "splat", text: "**hash forwards keywords and **opts collects them; a plain hash no longer converts" },
  ],

  misconceptions: [
    {
      id: "keys-same",
      belief: "A symbol key and an equal string key reach the same entry",
      correction: "Hash compares with eql?, and :id.eql?('id') is false. h[:id] and h['id'] are two different entries.",
    },
    {
      id: "symbol-mutable",
      belief: "Symbols are just faster strings that you can mutate",
      correction: "A Symbol is immutable and interned for the life of the process. It represents a name, not text you edit.",
    },
    {
      id: "hash-is-keywords",
      belief: "Passing a hash as the last argument is the same as passing keywords",
      correction: "Since Ruby 3.0 they are separate. def f(name:) needs a keyword; f({ name: 'Ada' }) raises ArgumentError. Use f(**options).",
    },
  ],

  sections: [
    {
      id: "symbol",
      title: "Symbols are names, strings are text",
      simpler:
        "A symbol is a permanent name tag pinned to a drawer. A string is a note you can cross out and rewrite. Two tags with the same word are the same tag; two notes with the same word are still two notes.",
      blocks: [
        text(
          "symbol-1",
          `Ruby interns symbols: writing \`:id\` twice gives the same object, because the name is stored once. A String literal creates a new mutable object each time it is evaluated.\n\nHash lookup calls \`eql?\` and \`hash\` on keys. That makes symbols good keys — stable, immutable and cheap to compare. Strings also work, but they must not be mutated after insertion or the entry becomes unreachable by that key.\n\nData that crosses a boundary usually has string keys. JSON, for example, produces strings. Normalize once at the edge instead of guessing at every lookup.`,
        ),
        {
          id: "symbol-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Two keys with the same letters are not the same key",
          source: `puts :id.equal?(:id)        # => true
puts "id".equal?("id")       # => false
puts :id.eql?("id")          # => false

h = { id: 1, "id" => 2 }
puts h[:id]                  # => 1
puts h["id"]                 # => 2
puts h.fetch(:missing, 0)    # => 0`,
        },
        question(
          "q-keys",
          "symbol-keys",
          "Why is :id a stable Hash key?",
          {
            interned: "It is immutable and interned, so its hash never changes",
            mutable: ["It can be changed after insertion", "symbol-mutable"],
            string: "It is converted to a string at lookup",
          },
          "interned",
          "A symbol's identity and hash are fixed for the process.",
        ),
        question(
          "q-mutate",
          "string-keys",
          "What happens if you mutate a string after using it as a Hash key?",
          {
            orphan: "The old entry can no longer be found by that string",
            update: ["The entry updates automatically", "keys-same"],
            error: "Ruby raises a TypeError",
          },
          "orphan",
          "Hash hashes the key at insertion; changing it breaks the mapping. Ruby duplicates and freezes such string keys.",
          { difficulty: 2 },
        ),
        realCase(
          "symbol-case",
          "The user who was never found",
          "An API client parsed a JSON body and looked up user[:id] everywhere.",
          "Every lookup returned nil, so requests were retried with a missing id.",
          "JSON.parse produces string keys. The code assumed the symbol keys used elsewhere in the app.",
          "The client now transforms keys to symbols at the boundary with transform_keys(&:to_sym), and one test asserts the shape.",
        ),
      ],
    },
    {
      id: "literal",
      title: "Reading a Hash literal",
      simpler:
        "The punctuation of the literal tells you what kind of key you made. A word followed by a colon is a name tag; a string followed by an arrow is a piece of text.",
      blocks: [
        text(
          "literal-1",
          `\`{ id: 1 }\` is shorthand for \`{ :id => 1 }\`. \`{ "id" => 1 }\` uses a String. Both are ordinary Hash entries, and the same rules apply to \`fetch\`, \`key?\` and \`dig\`.\n\nA variable cannot be a symbol key with the shorthand: \`{ key: 1 }\` always means \`:key\`. Use \`{ key => 1 }\` when the key comes from a variable.\n\nSymbols are also the usual keys for option hashes and configuration, where the set of names is fixed by the code rather than by data.`,
        ),
        {
          id: "literal-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "The shorthand always makes a symbol",
          source: `key = "id"

puts({ id: 1 })           # => {:id=>1}
puts({ key: 1 })          # => {:key=>1}, not {"id"=>1}
puts({ key => 1 })        # => {"id"=>1}

config = { host: "localhost", port: 5432 }
puts config.dig(:host)    # => "localhost"
puts config.key?(:port)   # => true`,
        },
        compare(
          "literal-compare",
          `params = { "page" => 2 }
puts params[:page]`,
          `params = { page: 2 }
puts params[:page]`,
          "The first prints nil because the key is a String. Pick one convention for a hash and keep to it.",
        ),
        question(
          "q-literal",
          "literal",
          "What key does { name: 'Ada' } create?",
          {
            symbol: "The symbol :name",
            string: ["The string 'name'", "keys-same"],
            var: "Whatever name is bound to",
          },
          "symbol",
          "The label: shorthand always creates a symbol key.",
        ),
      ],
    },
    {
      id: "keywords",
      title: "Keyword arguments are not a trailing hash",
      simpler:
        "A keyword argument is a labelled delivery: the label is part of the method's contract. A trailing hash is a parcel with labels inside it. Since Ruby 3.0 the postman no longer opens the parcel for you.",
      blocks: [
        text(
          "keywords-1",
          `A method can declare named parameters: \`def connect(host:, port: 5432)\`. Callers write \`connect(host: "db")\`; the names are checked, and a missing required keyword raises \`ArgumentError\`.\n\nBefore Ruby 3.0, passing a hash as the final positional argument was often converted to keywords. That conversion caused ambiguity, so it was removed. In current Ruby you must write \`connect(**options)\` to expand a hash into keywords.\n\nThe same rule applies in reverse: \`def build(**options)\` collects keywords into a new hash.`,
        ),
        {
          id: "keywords-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Use ** to turn a hash into keywords",
          source: `def connect(host:, port: 5432)
  "#{host}:#{port}"
end

opts = { host: "db.internal", port: 5433 }
puts connect(host: "db.internal")   # => "db.internal:5432"
puts connect(**opts)                # => "db.internal:5433"

begin
  connect(opts)
rescue ArgumentError => e
  puts e.message  # => wrong number of arguments (given 1, expected 0)
end`,
        },
        question(
          "q-keywords",
          "keywords",
          "In current Ruby, what does connect(opts) do when connect takes host:?",
          {
            error: "Raises ArgumentError; a positional hash is not converted",
            works: ["It passes opts as keywords", "hash-is-keywords"],
            nil: "It passes nil for host",
          },
          "error",
          "Ruby 3.0 separated positional arguments from keywords; use connect(**opts).",
        ),
        question(
          "q-splat",
          "splat",
          "Which call forwards a hash as keyword arguments?",
          { plain: "f(opts)", splat: "f(**opts)", arrow: "f(opts.to_a)" },
          "splat",
          "The double splat expands a hash into keywords at the call site.",
        ),
        realCase(
          "keywords-case",
          "The upgrade that broke every client",
          "A gem upgraded from Ruby 2.7 to Ruby 3.0 and kept calling configure(options) on a method with keyword parameters.",
          "Every request failed at boot with a wrong-number-of-arguments error.",
          "Ruby 2.7 implicitly converted the final hash to keywords and warned; Ruby 3.0 removed that conversion.",
          "The call became configure(**options), and CI now runs on the same Ruby version as production.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Symbols for a fixed set of keys defined in code, such as options and config",
      "Strings for keys that come from JSON, CSV or user input",
      "fetch with a default instead of [] when a missing key matters",
      "Keyword arguments for named parameters; ** to expand a hash into them",
    ],
    avoid: [
      "Mixing :id and 'id' in one hash",
      "Mutating a string after using it as a Hash key",
      "Relying on the pre-3.0 hash-to-keywords conversion",
      "Symbols built from unbounded user input as permanent keys",
    ],
  },

  explain: {
    prompt: "Explain the difference between symbol and string Hash keys, what the { key: value } literal creates, and how keyword arguments differ from a trailing hash in current Ruby.",
    modelAnswer:
      "A Hash compares keys with eql? and hash. Symbols are immutable interned names, so :id is always the same object and makes a stable key; strings are mutable objects, and 'id' is a different key from :id. The literal { id: 1 } creates the symbol :id, while { 'id' => 1 } creates a string key. JSON.parse produces string keys, so I normalize at the boundary rather than guessing at each lookup. Keyword arguments are declared by name, such as def connect(host:, port: 5432), and they are checked at call time. Before Ruby 3.0 a final positional hash was silently converted to keywords; that conversion is gone, so I write connect(**options) to forward a hash. def build(**options) collects keywords into a hash in the other direction.",
  },

  reviewQuestions: [
    reviewQuestion("r-symbol", "symbol-keys", ":id and 'id' as Hash keys:", { same: "Are different keys", equal: "Are the same key", error: "Raises an error" }, "same", "Hash uses eql?, and the two objects are not equal."),
    reviewQuestion("r-literal", "literal", "{ user: 1 } has a key of:", { sym: ":user", str: "'user'", var: "the variable user" }, "sym", "The shorthand always creates a symbol."),
    reviewQuestion("r-sep", "keywords", "Since Ruby 3.0, a trailing positional hash passed to a keyword method:", { err: "Raises ArgumentError", conv: "Becomes keywords", warn: "Warns and works" }, "err", "The conversion was removed; use **."),
    reviewQuestion("r-collect", "splat", "def f(**opts) does what?", { collect: "Collects keyword arguments into a hash", pos: "Collects positional arguments", nothing: "Declares no parameters" }, "collect", "It is the collecting side of **."),
  ],

  summary: [
    "Hash keys are compared with eql? and hash, so :id and 'id' are different keys",
    "Symbols are immutable interned names; strings are mutable text",
    "{ id: 1 } creates a symbol key; { 'id' => 1 } creates a string key",
    "Normalize keys at a data boundary such as JSON parsing",
    "Keyword arguments are named and checked; Ruby 3.0 separated them from positional hashes",
    "Use **hash to forward keywords and **opts to collect them",
  ],

  sources: [
    { label: "Ruby docs: Hash", url: "https://docs.ruby-lang.org/en/4.0/Hash.html" },
    { label: "Ruby docs: Symbol", url: "https://docs.ruby-lang.org/en/4.0/Symbol.html" },
    { label: "Ruby syntax: methods and keyword arguments", url: "https://docs.ruby-lang.org/en/4.0/syntax/methods_rdoc.html" },
    { label: "Ruby 3.0 release notes: keyword arguments", url: "https://www.ruby-lang.org/en/news/2020/12/25/ruby-3-0-0-released/" },
  ],
};
