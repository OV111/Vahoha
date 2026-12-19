import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-classes",
  title: "Classes: attr methods, Struct data classes and mixins",
  mystery: "An object exposes name and name= but you cannot find the variables they touch. Another object compares with < and sorts itself without defining either. Where did those methods come from?",
  minutes: 30,
  lang: "ruby",
  requires: ["ruby-method-lookup", "ruby-object-model-basics", "ruby-enumerable"],

  shortAnswer:
    "attr_reader, attr_writer and attr_accessor generate getter and setter methods; the @instance variables stay hidden behind them. Struct.new generates a small class with accessors, an initializer and value equality; keyword_init: true arrived in Ruby 2.5. Including Comparable and defining <=> gives you <, >, == and sorting. Defining each and including Enumerable gives a class the whole enumerable toolbox.",

  ideas: [
    { id: "attr", text: "attr_* defines methods, not public variables: the state stays in @instance variables" },
    { id: "visibility", text: "attr_reader defines a getter, attr_writer a setter, attr_accessor both; writers can be made private" },
    { id: "struct", text: "Struct.new generates a class with members, accessors and value equality; keyword_init: true is Ruby 2.5+" },
    { id: "comparable", text: "Include Comparable and define <=> to get <, >, ==, between? and sorting" },
    { id: "enumerable-class", text: "Define each and include Enumerable to give your own class map, select and friends" },
  ],

  misconceptions: [
    {
      id: "attr-public-ivar",
      belief: "attr_accessor makes the instance variable public",
      correction: "It defines two methods. Callers can only reach the state through those methods, so you can later add validation or logging there.",
    },
    {
      id: "struct-hash",
      belief: "A Struct is a Hash with dot access and arbitrary keys",
      correction: "It is a generated class with a fixed member list, a defined initializer and value equality based on those members.",
    },
    {
      id: "comparable-magic",
      belief: "Including Comparable is enough to sort objects",
      correction: "You must define <=> returning -1, 0, 1 or nil. Comparable builds every other comparison from that one method.",
    },
  ],

  sections: [
    {
      id: "attr",
      title: "attr methods are methods",
      simpler:
        "A guard gives you a window and a slot. You cannot reach into the room yourself; every visit goes through the guard, who can check what you bring.",
      blocks: [
        text(
          "attr-1",
          `\`attr_reader :name\` generates \`def name; @name; end\`. \`attr_writer :name\` generates \`def name=(value); @name = value; end\`. \`attr_accessor\` generates both.\n\nThe instance variable itself is not public. It is stored in the object and can only be reached from inside the class. This is why you can add validation later by replacing the generated setter with a real method.\n\nMarking a writer private with \`private :name=\` lets the object change its own state while callers can only read it.`,
        ),
        {
          id: "attr-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "State stays behind generated methods",
          source: `class User
  attr_reader :id
  attr_accessor :name

  def initialize(id:, name:)
    @id = id
    @name = name
  end
end

u = User.new(id: 1, name: "Ada")
u.name = "Grace"
puts u.name   # => "Grace"
puts u.id     # => 1
u.id = 2      # => NoMethodError: undefined method 'id='`,
        },
        question(
          "q-attr",
          "attr",
          "What does attr_accessor :name actually create?",
          {
            methods: "A getter and a setter method",
            public: ["A public @name variable", "attr-public-ivar"],
            constant: "A constant named name",
          },
          "methods",
          "The @name variable remains internal to the object.",
        ),
        question(
          "q-private",
          "visibility",
          "How do you let callers read a field but not write it?",
          { reader: "attr_reader", accessor: "attr_accessor", writer: "attr_writer" },
          "reader",
          "A reader generates only the getter.",
        ),
      ],
    },
    {
      id: "struct",
      title: "Struct for small data classes",
      simpler:
        "A form with a fixed set of labelled boxes. You fill in the boxes at creation, read or change them by name, and two forms with the same contents count as equal.",
      blocks: [
        text(
          "struct-1",
          `\`Point = Struct.new(:x, :y)\` creates a class. Instances get \`x\`, \`y\`, their setters, an initializer and \`==\` based on the member values.\n\nWith \`keyword_init: true\`, added in Ruby 2.5, the initializer takes keywords: \`Point.new(x: 1, y: 2)\`. That reads better than positional arguments when members have the same type.\n\nA Struct is best for a small, stable bundle of values. When behavior grows or members change often, write a normal class so the shape is explicit.`,
        ),
        {
          id: "struct-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Value equality comes with the generated class",
          source: `Point = Struct.new(:x, :y, keyword_init: true)

a = Point.new(x: 1, y: 2)
b = Point.new(x: 1, y: 2)
puts a.x       # => 1
puts a == b    # => true
puts a.members # => [:x, :y]

a.x = 3
puts a         # => #<struct Point x=3, y=2>`,
        },
        compare(
          "struct-compare",
          `class Point
  def initialize(x, y)
    @x, @y = x, y
  end
  def ==(other)
    @x == other.x && @y == other.y
  end
end`,
          `Point = Struct.new(:x, :y, keyword_init: true)`,
          "The hand-written class needs accessors and an equality method; Struct generates them. Use the class when you need real behavior or invariants.",
        ),
        question(
          "q-struct",
          "struct",
          "What does Struct.new give you besides accessors?",
          {
            equality: "An initializer and value-based ==",
            hash: ["Arbitrary keys like a Hash", "struct-hash"],
            inheritance: "Automatic subclassing",
          },
          "equality",
          "Equality compares member values.",
          { difficulty: 2 },
        ),
        realCase(
          "struct-case",
          "The struct that outgrew itself",
          "A team used a Struct for a config object and kept adding derived fields and validation methods.",
          "Every new member changed the positional initializer, and two call sites passed values in the wrong order.",
          "A Struct's initializer is tied to its fixed member list; it does not express invariants or derived state.",
          "They replaced it with a normal class using keyword arguments and kept Struct for a small coordinate value.",
        ),
      ],
    },
    {
      id: "comparable",
      title: "Comparable from one method",
      simpler:
        "A scale only needs to know which of two weights is heavier. Once it can answer that one question, it can answer all the other comparisons.",
      blocks: [
        text(
          "comparable-1",
          `Define \`<=>\` to return a negative number when self is smaller, zero when equal, a positive number when larger, or \`nil\` when the two cannot be compared. Then \`include Comparable\`.\n\nComparable uses that one method to provide \`<\`, \`<=\`, \`==\`, \`>\`, \`>=\`, \`between?\` and \`clamp\`, and makes \`sort\` work. Array and String already do this.\n\nIf \`<=>\` returns nil for an incomparable object, the operators raise ArgumentError rather than guessing.`,
        ),
        {
          id: "comparable-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "One method buys every comparison",
          source: `class Version
  include Comparable
  attr_reader :parts

  def initialize(text)
    @parts = text.split(".").map(&:to_i)
  end

  def <=>(other)
    parts <=> other.parts
  end

  def to_s
    parts.join(".")
  end
end

puts Version.new("1.2") < Version.new("1.10")  # => true
puts [Version.new("2.0"), Version.new("1.9")].sort.map(&:to_s).inspect
# => ["1.9", "2.0"]`,
        },
        question(
          "q-comp",
          "comparable",
          "What must a class define before Comparable can help?",
          {
            spaceship: "<=> returning -1, 0, 1 or nil",
            all: ["Every operator separately", "comparable-magic"],
            hash: "hash and eql?",
          },
          "spaceship",
          "Comparable builds the operators from <=>.",
        ),
      ],
    },
    {
      id: "enumerable-class",
      title: "Enumerable in a class you wrote",
      simpler:
        "If your object can hand out its items one by one, it can borrow every tool built for lists — without becoming a list itself.",
      blocks: [
        text(
          "enumerable-1",
          `A collection class does not need to subclass Array. Define \`each\` to yield items, include \`Enumerable\`, and methods such as \`map\`, \`select\`, \`find\`, \`any?\` and \`sum\` become available.\n\nMake \`each\` return \`enum_for(:each)\` when no block is given. Then callers can also write \`deck.select { ... }\` or \`deck.each.next\`.\n\nThis is composition over inheritance: the class keeps its own representation and its own methods, and borrows only iteration behavior.`,
        ),
        {
          id: "enumerable-class-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A small class with the whole toolbox",
          source: `class Deck
  include Enumerable

  def initialize(cards)
    @cards = cards
  end

  def each
    return enum_for(:each) unless block_given?
    @cards.each { |card| yield card }
  end
end

deck = Deck.new(["A", "K", "Q"])
puts deck.map(&:downcase).inspect  # => ["a", "k", "q"]
puts deck.find { |c| c == "K" }   # => "K"
puts deck.each.next               # => "A"`,
        },
        question(
          "q-enum-class",
          "enumerable-class",
          "A class includes Enumerable but map raises NoMethodError internally. What is missing?",
          {
            each: "An each method that yields items",
            toa: ["A to_a method", "comparable-magic"],
            size: "A size method",
          },
          "each",
          "Enumerable methods are implemented on top of each.",
        ),
        realCase(
          "enumerable-class-case",
          "The wrapper that lost its enumerable methods",
          "A wrapper object held a list of events but did not define each, so callers kept calling map on it.",
          "Reports crashed with NoMethodError, and a workaround converted the whole list to an array first.",
          "Including Enumerable without each leaves nothing for the borrowed methods to iterate.",
          "The wrapper gained each with enum_for(:each), and the workaround was removed.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "attr_reader by default and attr_writer only when callers must change state",
      "Replace a generated setter with a real method when validation is needed",
      "Struct for small, stable value bundles; keyword_init: true (Ruby 2.5+) for clarity",
      "Comparable plus <=> for objects that have a natural order",
      "each plus Enumerable for a collection class with its own representation",
    ],
    avoid: [
      "Exposing @instance variables directly instead of going through methods",
      "A Struct whose members keep growing or need invariants",
      "Including Comparable without defining <=>",
      "Including Enumerable in a class that cannot yield a sequence",
    ],
  },

  explain: {
    prompt: "Explain what attr methods generate, when a Struct is a good fit, how Comparable uses <=>, and how a custom class can borrow Enumerable.",
    modelAnswer:
      "attr_reader, attr_writer and attr_accessor define getter and setter methods; they do not expose the @instance variables. Keeping the state behind methods lets me add validation later, and I can make a writer private. Struct.new generates a small class with accessors, an initializer and value equality; keyword_init: true, added in Ruby 2.5, makes construction read clearly, but a Struct with growing behavior should become a normal class. Comparable needs one method, <=>, which returns a negative number, zero, a positive number or nil; from it Comparable builds <, >, ==, between?, clamp and sorting. A collection class can define each, return enum_for(:each) when no block is given, and include Enumerable to get map, select and the rest without inheriting Array.",
  },

  reviewQuestions: [
    reviewQuestion("r-attr", "attr", "attr_reader :name defines:", { get: "A getter method", set: "A setter method", var: "A public variable" }, "get", "Use attr_accessor for both."),
    reviewQuestion("r-struct", "struct", "Struct instances compare equal when:", { values: "Their member values match", object: "They are the same object", class: "Their class matches" }, "values", "Struct has value equality."),
    reviewQuestion("r-keyword", "struct", "keyword_init: true was added in:", { v25: "Ruby 2.5", v30: "Ruby 3.0", v20: "Ruby 2.0" }, "v25", "It makes Struct initializers take keywords."),
    reviewQuestion("r-comp", "comparable", "Comparable builds operators from:", { cmp: "<=>", eq: "== only", sort: "sort" }, "cmp", "Define <=> and include Comparable."),
    reviewQuestion("r-enum", "enumerable-class", "A class using Enumerable must define:", { each: "each", size: "size", tos: "to_s" }, "each", "Every borrowed method calls each."),
  ],

  summary: [
    "attr_* generates methods; @instance variables stay inside the object",
    "attr_reader reads, attr_writer writes, attr_accessor does both",
    "Struct.new generates accessors, an initializer and value equality; keyword_init: true is Ruby 2.5+",
    "Comparable turns a single <=> into <, >, ==, between? and sorting",
    "A class with each can include Enumerable and borrow map, select and friends",
    "Return enum_for(:each) so a no-block call gives an Enumerator",
  ],

  sources: [
    { label: "Ruby docs: Module#attr_reader", url: "https://docs.ruby-lang.org/en/4.0/Module.html#method-i-attr_reader" },
    { label: "Ruby docs: Struct", url: "https://docs.ruby-lang.org/en/4.0/Struct.html" },
    { label: "Ruby docs: Comparable", url: "https://docs.ruby-lang.org/en/4.0/Comparable.html" },
    { label: "Ruby docs: Enumerable", url: "https://docs.ruby-lang.org/en/4.0/Enumerable.html" },
  ],
};
