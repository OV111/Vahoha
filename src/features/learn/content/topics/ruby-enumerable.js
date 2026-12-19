import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-enumerable",
  title: "Enumerable: map, select, reduce, flat_map, grouping and lazy",
  mystery: "Two lines of Ruby read almost the same. One builds a million-element array and takes seconds; the other returns in milliseconds on an infinite range. What changed?",
  minutes: 35,
  lang: "ruby",
  requires: ["ruby-object-model-basics", "ruby-tooling"],

  shortAnswer:
    "Enumerable is a module: a class that defines each gets map, select, reduce and dozens more for free. map transforms, select filters, reduce folds into one value, and flat_map maps then flattens one level. group_by buckets elements and tally counts them. A lazy enumerator passes values one at a time so a chain can stop early.",

  ideas: [
    { id: "mixin", text: "Enumerable is a module included by Array, Hash and Range; defining each supplies the rest" },
    { id: "transform", text: "map returns a result per element, select keeps elements, reduce folds into one accumulator" },
    { id: "flatmap", text: "flat_map maps then flattens one level: use it when one input produces several outputs" },
    { id: "grouping", text: "group_by buckets by key; tally counts elements and arrived in Ruby 2.7" },
    { id: "lazy", text: "lazy defers work until a terminal method asks, so a chain can stop without building everything" },
  ],

  misconceptions: [
    {
      id: "each-transforms",
      belief: "each returns a new collection with the block's results",
      correction: "each returns the receiver. map and select return new collections. Use each for side effects such as printing or writing.",
    },
    {
      id: "lazy-always-fast",
      belief: "lazy makes an enumerable chain faster in every case",
      correction: "Lazy adds per-element overhead. It wins on infinite or very large sources when you take only a few values; on a small array the eager chain is cheaper.",
    },
    {
      id: "reduce-same-type",
      belief: "reduce's accumulator must be the same type as the elements",
      correction: "The accumulator can be anything: a Hash, a String, an array. The block's last expression becomes the next accumulator.",
    },
  ],

  sections: [
    {
      id: "contract",
      title: "One method buys you a hundred",
      simpler: "A class only has to hand out its items one by one. A shared toolbox then gives it sorting, counting, searching and mapping without writing any of them again.",
      blocks: [
        text(
          "contract-1",
          `**Enumerable** is a module. Array, Hash and Range include it, but any class can too: define \`each\` to yield items, include \`Enumerable\`, and methods like \`map\`, \`select\`, \`find\`, \`min\` and \`sum\` become available.\n\n\`each\` is the contract. Those methods call it internally, so the order and the items it yields are the only things you must get right.\n\nA Hash yields \`[key, value]\` pairs; \`each_key\` and \`each_value\` yield one part when that is what you need.`,
        ),
        {
          id: "contract-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A tiny class gets Enumerable for free",
          source: `class Steps
  include Enumerable

  def initialize(n)
    @n = n
  end

  def each
    return enum_for(:each) unless block_given?
    1.upto(@n) { |i| yield i }
  end
end

steps = Steps.new(4)
puts steps.map { |n| n * 2 }   # => [2, 4, 6, 8]
puts steps.select(&:even?)    # => [2, 4]
puts steps.sum                # => 10
puts steps.first              # => 1`,
        },
        question(
          "q-contract",
          "mixin",
          "What must a class define to use Enumerable?",
          { each: "each, which yields its items", map: ["map, which transforms items", "each-transforms"], size: "size and to_s" },
          "each",
          "Enumerable methods are built on top of each.",
        ),
      ],
    },
    {
      id: "transform",
      title: "map, select and reduce",
      simpler: "map changes every item and keeps the count. select keeps only some items. reduce answers one question by combining all items into a single result.",
      blocks: [
        text(
          "transform-1",
          `\`map\` builds a new array with one result per input. \`select\` builds a new array of inputs whose block returned a truthy value. \`reduce(initial) { |memo, item| ... }\` carries one value forward: the block's last expression becomes the next memo.\n\nThe memo does not have to look like the items. You can reduce numbers into a Hash of counts or into a String.\n\nUse \`each\` when you only want side effects; its return value is the receiver.`,
        ),
        {
          id: "transform-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Three shapes of iteration",
          source: `nums = [1, 2, 3, 4]

puts nums.map { |n| n * 2 }                 # => [2, 4, 6, 8]
puts nums.select(&:even?)                   # => [2, 4]
puts nums.reduce(0) { |sum, n| sum + n }    # => 10
puts nums.reduce("") { |s, n| s + n.to_s }  # => "1234"
puts nums.each { |n| n * 2 }                # => [1, 2, 3, 4]`,
        },
        compare(
          "transform-compare",
          `total = 0
[1, 2, 3].each { |n| total += n }
puts total`,
          `total = [1, 2, 3].reduce(0) { |sum, n| sum + n }
puts total`,
          "Both print 6. reduce names the accumulation as a value-producing operation; each is for side effects and returns the array.",
        ),
        question(
          "q-map",
          "transform",
          "What does each return in [1, 2].each { |n| n * 2 }?",
          { receiver: "The original array [1, 2]", mapped: ["The new array [2, 4]", "each-transforms"], nilvalue: "nil" },
          "receiver",
          "each returns the receiver; map returns the transformed array.",
        ),
        question(
          "q-reduce",
          "transform",
          "A reduce block ends with `groups[item] = 1`. What is the next memo?",
          { hash: "Whatever groups is", number: ["A number", "reduce-same-type"], bool: "A boolean" },
          "hash",
          "The memo is just the block's last value; it can be a Hash even when items are strings.",
          { difficulty: 2 },
        ),
        realCase(
          "transform-case",
          "The loop that wrote nothing",
          "A service used each to build a payload from database rows.",
          "The response body was the original rows, not the transformed payload.",
          "each returned its receiver. The block's result was discarded, so the method returned the untransformed collection.",
          "The method now uses map for the transformation and keeps each only for the audit log side effect.",
        ),
      ],
    },
    {
      id: "grouping",
      title: "flat_map, group_by and tally",
      simpler: "flat_map lets each input produce several items and pours them into one list. group_by sorts items into labelled boxes. tally counts how many items have each value.",
      blocks: [
        text(
          "grouping-1",
          `\`flat_map { |x| ... }\` maps and then concatenates one level. Reach for it when each input can produce zero, one or many outputs; \`select\` plus \`map\` is a slower way to say the same thing.\n\n\`group_by\` returns a Hash from key to an array of matching items. \`tally\` returns a Hash from element to count and was added in Ruby 2.7. Both preserve the order in which keys were first seen.`,
        ),
        {
          id: "grouping-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "One input, several outputs",
          source: `puts [1, 2, 3].flat_map { |n| [n, -n] }   # => [1, -1, 2, -2, 3, -3]
puts %w[ruby rust go].group_by { |w| w.length }
# => {5=>["ruby"], 4=>["rust", "go"]}
puts %w[a b a c b a].tally              # => {"a"=>3, "b"=>2, "c"=>1}
puts [[1, 2], [3]].flat_map(&:itself)   # => [1, 2, 3]`,
        },
        question(
          "q-flat",
          "flatmap",
          "Each order has many lines. Which method returns one flat list of lines?",
          { flat: "flat_map", map: ["map", "each-transforms"], select: "select" },
          "flat",
          "flat_map maps to arrays and concatenates one level.",
        ),
        question(
          "q-tally",
          "grouping",
          "Which method counts occurrences of each element in Ruby 2.7 and later?",
          { group: "group_by", tally: "tally", count: "count" },
          "tally",
          "tally returns a Hash of element to count; group_by returns arrays of items.",
        ),
        realCase(
          "grouping-case",
          "The dashboard that double counted",
          "A report used map to turn each invoice into an array of line items.",
          "Charts showed nested arrays, and a sum raised NoMethodError in production.",
          "map kept the inner arrays; the code needed one flat list of line items.",
          "The report switched to flat_map, and a test now checks the shape of the result, not just its length.",
        ),
      ],
    },
    {
      id: "lazy",
      title: "Lazy enumerators: take only what you need",
      simpler: "A conveyor belt that makes the next item only when the person at the end asks for it. If they leave after three items, nothing else is ever made.",
      blocks: [
        text(
          "lazy-1",
          `A normal chain builds a new array at every step. On a large or infinite source that is wasteful, and on an infinite range it never finishes.\n\n\`.lazy\` wraps the enumerator so each step waits until a later step asks for a value. It only helps when you stop early with \`first\`, \`find\`, \`take\` or another terminal method that does not consume everything. If you call \`to_a\` on a lazy chain, you still build the whole result.`,
        ),
        {
          id: "lazy-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "An infinite source, a finite answer",
          source: `infinite = (1..Float::INFINITY)

puts infinite.lazy.map { |n| n * n }.find { |n| n > 100 }  # => 121
puts infinite.lazy.select(&:even?).first(3)               # => [2, 4, 6]
puts (1..100).lazy.map { |n| n * 2 }.take(3).to_a         # => [2, 4, 6]`,
        },
        question(
          "q-lazy",
          "lazy",
          "Why does the lazy chain finish on an infinite range?",
          { demand: "find stops asking for values once one matches", magic: ["lazy precomputes the whole range", "lazy-always-fast"], cache: "The range is finite internally" },
          "demand",
          "Lazy methods pull values on demand; a terminal method decides when to stop.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Include Enumerable and define each when a class holds a sequence",
      "map and select for new collections, each for side effects",
      "flat_map when one input can produce several outputs",
      "tally for counts and group_by for buckets of items",
      "lazy with first, find or take on large or infinite sources",
    ],
    avoid: [
      "each when you actually need the block's results",
      "lazy on small arrays where the extra overhead wins nothing",
      "to_a on the end of a lazy chain over an unbounded source",
      "reduce when map or select says the intent more clearly",
    ],
  },

  explain: {
    prompt: "Explain why defining each gives a class the whole Enumerable toolbox, how map, select, reduce and flat_map differ, and when lazy helps.",
    modelAnswer:
      "Enumerable is a module built on each. Include it and define each to yield items, and you get map, select, reduce, find, sum and more. map produces one result per element, select keeps the elements whose block was truthy, and reduce carries an accumulator that can be any type; the block's last value becomes the next memo. flat_map maps and then flattens one level, which is what you want when one input yields several outputs. group_by returns a Hash of key to array of items, and tally, added in Ruby 2.7, returns a Hash of element to count. A lazy enumerator defers each step until a terminal method pulls values, so find or first can stop early on a huge or infinite source; on small arrays the overhead is not worth it, and to_a still builds everything.",
  },

  reviewQuestions: [
    reviewQuestion("r-include", "mixin", "What does a class need to use Enumerable?", { each: "An each method that yields items", map: "A map method", sort: "A sort method" }, "each", "Every other method is built on each."),
    reviewQuestion("r-select", "transform", "select returns:", { keep: "Inputs whose block returned truthy", mapped: "The block results", int: "An integer" }, "keep", "map returns the block results; select returns original items."),
    reviewQuestion("r-flat", "flatmap", "flat_map is best when:", { many: "Each input produces several outputs", one: "Each input produces one scalar", none: "You only need a count" }, "many", "It maps then concatenates one level."),
    reviewQuestion("r-tally", "grouping", "In Ruby 2.7+, tally gives you:", { counts: "A Hash of element to count", groups: "A Hash of key to array", sum: "A total" }, "counts", "Use group_by when you need the items themselves."),
    reviewQuestion("r-lazy", "lazy", "lazy pays off when:", { early: "You stop early on a large source", tiny: "The source is tiny", full: "You call to_a anyway" }, "early", "The benefit is avoiding work, not making each step cheaper."),
  ],

  summary: [
    "Enumerable is a module built on each; include it and define each",
    "map transforms, select filters, reduce folds into an accumulator of any type",
    "each returns the receiver; it is for side effects",
    "flat_map maps and flattens one level when one input yields many outputs",
    "group_by buckets items; tally (Ruby 2.7+) counts them",
    "lazy defers work and helps only when a terminal method stops early",
  ],

  sources: [
    { label: "Ruby docs: Enumerable", url: "https://docs.ruby-lang.org/en/4.0/Enumerable.html" },
    { label: "Ruby docs: Enumerator::Lazy", url: "https://docs.ruby-lang.org/en/4.0/Enumerator/Lazy.html" },
    { label: "Ruby docs: Array#flat_map", url: "https://docs.ruby-lang.org/en/4.0/Array.html#method-i-flat_map" },
    { label: "Ruby 2.7 release notes: tally", url: "https://www.ruby-lang.org/en/news/2019/12/25/ruby-2-7-0-released/" },
  ],
};
