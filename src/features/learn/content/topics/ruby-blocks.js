import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-blocks",
  title: "Blocks: yield, &capture, &:method and Enumerator",
  mystery: "A method works with a block and returns nothing without one. Another method turns a two-character symbol into a callback. A third returns an object you can call next on. What is the same in all three?",
  minutes: 30,
  lang: "ruby",
  requires: ["ruby-enumerable", "ruby-object-model-basics"],

  shortAnswer:
    "A block is a piece of code passed alongside a method call. yield runs it; block_given? checks whether one arrived. &blk captures it as a Proc and &blk forwards it. &:downcase is shorthand for a block that calls downcase on each element. A method that returns enum_for(:each) when no block is given gives the caller an Enumerator that can be pulled with next.",

  ideas: [
    { id: "yield", text: "yield calls the block passed to the method; block_given? checks whether one was passed" },
    { id: "capture", text: "&blk captures the block as a Proc; &blk forwards it to another method" },
    { id: "sym2proc", text: "&:downcase expands to { |x| x.downcase } and calls the public method on each item" },
    { id: "enumerator", text: "A method that returns enum_for(:each) without a block gives back an Enumerator" },
    { id: "external", text: "Enumerator#next pulls values from outside; each is internal iteration" },
  ],

  misconceptions: [
    {
      id: "block-is-arg",
      belief: "A block is a normal argument and counts toward arity",
      correction: "It is not. yield works with no declared parameter. &blk is the explicit way to bind the block to a local variable.",
    },
    {
      id: "sym-any-method",
      belief: "&:foo works even when the element has no foo method",
      correction: "It is exactly { |x| x.foo }. A missing method raises NoMethodError. It also cannot pass arguments: &:foo(1) is a syntax error.",
    },
    {
      id: "enum-is-collection",
      belief: "enum_for returns the collection itself",
      correction: "It returns an Enumerator that will call the named method when you iterate it or call next. The values are still produced lazily.",
    },
  ],

  sections: [
    {
      id: "yield",
      title: "yield and block_given?",
      simpler:
        "A method can leave a blank slot in its instructions and let the caller fill it with a short piece of code. yield means 'run that piece now'.",
      blocks: [
        text(
          "yield-1",
          `A block is passed after the method call with \`{}\` or \`do ... end\`. Inside the method, \`yield\` runs it. The block is **not** a normal argument: it does not appear in the parameter list and does not affect arity.\n\n\`block_given?\` tells you whether one was supplied. It matters when the block is optional — calling \`yield\` without a block raises \`LocalJumpError\`.\n\nA block can take parameters: \`yield value\` becomes the block's first argument.`,
        ),
        {
          id: "yield-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "The caller decides what happens in the middle",
          source: `def around
  puts "before"
  puts "inside" if block_given? && yield
  puts "after"
end

around { true }   # => before, inside, after
around            # => before, after

def twice(value)
  yield value
  yield value
end

twice(3) { |n| print n * 2 }   # => 66`,
        },
        question(
          "q-yield",
          "yield",
          "What happens if a method calls yield and the caller passed no block?",
          {
            error: "LocalJumpError",
            nil: ["yield returns nil", "block-is-arg"],
            nothing: "The method silently skips it",
          },
          "error",
          "Guard an optional block with block_given?.",
        ),
        question(
          "q-arity",
          "yield",
          "Does a block count toward a method's arity?",
          { no: "No; yield needs no declared parameter", yes: ["Yes; it is the last argument", "block-is-arg"], sometimes: "Only with &blk" },
          "no",
          "Blocks travel alongside arguments, not inside the positional list.",
        ),
      ],
    },
    {
      id: "capture",
      title: "Explicit block capture with &",
      simpler:
        "Instead of pressing the caller's button immediately, you take the button itself and hand it to someone else, or press it later.",
      blocks: [
        text(
          "capture-1",
          `Prefixing a final parameter with \`&\` binds the passed block to a local \`Proc\`: \`def wrap(&block)\`. You can call it later with \`block.call\`, pass it to another method, or store it.\n\nThe same \`&\` at a call site turns a Proc back into a block: \`items.each(&block)\`. This is how you forward a block through a wrapper without writing a new one.\n\nsend and public_send cannot turn a Proc into a block; they take normal arguments only. Use \`&\` at the call site.`,
        ),
        {
          id: "capture-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Capture once, forward and call later",
          source: `def each_pair(&block)
  [["a", 1], ["b", 2]].each(&block)
end

each_pair { |k, v| puts "#{k}=#{v}" }   # => a=1, b=2

def remember(&block)
  block
end

saved = remember { |x| x * 3 }
puts saved.call(4)   # => 12`,
        },
        compare(
          "capture-compare",
          `def each_pair
  [["a", 1]].each { |pair| yield pair }
end`,
          `def each_pair(&block)
  [["a", 1]].each(&block)
end`,
          "Both work for one level. The second keeps the Proc, so it can be stored, forwarded, or checked with nil?.",
        ),
        question(
          "q-capture",
          "capture",
          "What does &block do in def each_pair(&block)?",
          {
            proc: "Binds the passed block to a Proc named block",
            copy: ["Copies the method body", "block-is-arg"],
            call: "Calls the block immediately",
          },
          "proc",
          "No call happens until you use block.call or pass it on with &block.",
        ),
      ],
    },
    {
      id: "sym2proc",
      title: "Symbol to proc",
      simpler:
        "Writing &:downcase is a shortcut for a tiny instruction that says: call downcase on whatever you hand me.",
      blocks: [
        text(
          "sym2proc-1",
          `\`&:downcase\` converts the symbol to a Proc equivalent to \`{ |item| item.downcase }\`. The \`&\` then turns that Proc into a block for the method.\n\nIt is short and clear when the block does exactly one public method call with no arguments. It is not a general shortcut: \`&:foo(1)\` is invalid, and a private method or a missing method fails with \`NoMethodError\`.\n\nFor anything with logic, write the block. Readability beats two saved characters.`,
        ),
        {
          id: "sym2proc-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "The long and short forms are the same call",
          source: `names = %w[Ada Grace]

puts names.map(&:downcase)              # => ["ada", "grace"]
puts names.map { |n| n.downcase }       # => ["ada", "grace"]
puts names.select { |n| n.start_with?("A") }  # => ["Ada"]
puts [1, 2, 3].map(&:to_s)              # => ["1", "2", "3"]`,
        },
        question(
          "q-sym",
          "sym2proc",
          "What does items.map(&:name) expand to?",
          {
            call: "items.map { |item| item.name }",
            attribute: ["items.map { |item| item[:name] }", "sym-any-method"],
            constant: "items.map { :name }",
          },
          "call",
          "It calls the method named by the symbol on each item.",
        ),
        realCase(
          "sym-case",
          "The nil that had no method",
          "A report used records.map(&:email) on rows from an old import.",
          "The job crashed partway through with NoMethodError on nil.",
          "Some rows had no email value, and &:email is a real method call on each element, not a safe navigation.",
          "The code now uses a block with record&.email and filters out missing values explicitly.",
        ),
      ],
    },
    {
      id: "enumerator",
      title: "Enumerator: iteration you can pull",
      simpler:
        "With each, the collection drives and hands you every item. With an Enumerator, you drive: you ask for the next item when you are ready.",
      blocks: [
        text(
          "enumerator-1",
          `Calling \`each\` without a block does not iterate — it returns an **Enumerator**. A collection method can do the same explicitly: \`return enum_for(:each) unless block_given?\`.\n\n\`next\` pulls one value from that Enumerator and remembers where it stopped. \`rewind\` goes back to the start. This is external iteration; \`each\` is internal iteration because the receiver controls the loop.\n\nAn Enumerator also includes Enumerable, so \`map\`, \`select\` and \`take\` work on it. That is how a method can offer both a block form and a chainable form.`,
        ),
        {
          id: "enumerator-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Internal and external iteration",
          source: `e = [1, 2, 3].each
puts e.class            # => Enumerator
puts e.next             # => 1
puts e.next             # => 2
puts e.take(2)          # => [3] from the current position

def steps(n)
  return enum_for(:steps, n) unless block_given?
  n.times { |i| yield i }
end

puts steps(3).to_a      # => [0, 1, 2]
steps(3) { |i| print i }  # => 012`,
        },
        compare(
          "enumerator-compare",
          `def rows
  @rows.each { |row| yield row }
end`,
          `def rows
  return enum_for(:rows) unless block_given?
  @rows.each { |row| yield row }
end`,
          "The first raises LocalJumpError when called without a block. The second returns an Enumerator, so rows.map { ... } works.",
        ),
        question(
          "q-enumerator",
          "enumerator",
          "What does [1, 2].each return when no block is given?",
          {
            enum: "An Enumerator",
            array: ["The same array", "enum-is-collection"],
            nil: "nil",
          },
          "enum",
          "Without a block, each wraps itself in an Enumerator.",
        ),
        question(
          "q-external",
          "external",
          "Which call pulls one value at a time from an Enumerator?",
          { each: "each", next: "next", map: "map" },
          "next",
          "next is external iteration; the caller controls when the next value is produced.",
        ),
        realCase(
          "enumerator-case",
          "The endpoint that serialized an Enumerator",
          "A helper changed rows.each to return enum_for(:each) when no block was passed.",
          "An endpoint began returning a JSON object describing an Enumerator instead of a list of rows.",
          "The caller relied on the old return value being an array; the new no-block path returned an Enumerator.",
          "The endpoint now calls to_a explicitly, and the helper documents both forms with tests.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "yield for a method that runs caller-supplied code at a clear point",
      "block_given? when the block is optional",
      "&blk to capture, store or forward a block to another method",
      "&:method when the block is exactly one public method call",
      "return enum_for(:each) unless block_given? to offer both block and chainable forms",
    ],
    avoid: [
      "yield without block_given? when the block is optional",
      "&:method when you need arguments, safe navigation or logic",
      "Calling to_a on an unbounded Enumerator",
      "Assuming a no-block each returns an array; it returns an Enumerator",
    ],
  },

  explain: {
    prompt: "Explain yield and block_given?, what &blk does at definition and call sites, what &:method expands to, and how an Enumerator changes who controls iteration.",
    modelAnswer:
      "A block travels alongside the arguments. yield runs it, and block_given? guards an optional block because a bare yield with no block raises LocalJumpError. A block is not part of arity. Using &blk in a parameter binds it to a Proc that you can call, store or forward; using &blk at a call site turns a Proc back into a block. The shorthand &:downcase expands to { |item| item.downcase }, so it calls a public method on each element and cannot pass arguments. Calling each without a block returns an Enumerator, and a method can return enum_for(:each) explicitly for the same effect. Enumerator#next pulls values under the caller's control, which makes lazy and bounded iteration possible; each is internal iteration because the receiver drives the loop.",
  },

  reviewQuestions: [
    reviewQuestion("r-yield", "yield", "A block is passed to a method. Inside, yield:", { run: "Runs the block", copy: "Copies it", skip: "Stores it for later" }, "run", "yield is the immediate call."),
    reviewQuestion("r-given", "yield", "Calling yield with no block raises:", { lje: "LocalJumpError", arg: "ArgumentError", none: "Nothing" }, "lje", "Use block_given? first."),
    reviewQuestion("r-capture", "capture", "def f(&b) binds b to:", { proc: "A Proc", string: "A Symbol", array: "An Array" }, "proc", "Use b.call or pass &b onward."),
    reviewQuestion("r-sym", "sym2proc", "&:to_s in a block position means:", { call: "Call to_s on each item", get: "Read an instance variable", const: "Use a constant" }, "call", "It is one public method call with no arguments."),
    reviewQuestion("r-enum", "enumerator", "A no-block each returns:", { enum: "An Enumerator", arr: "An array", nilv: "nil" }, "enum", "Call next or a terminal method on it."),
  ],

  summary: [
    "A block is passed alongside arguments and does not affect arity",
    "yield runs the block; block_given? guards an optional one",
    "&blk captures a block as a Proc, and &blk forwards a Proc as a block",
    "&:method is { |item| item.method } with no arguments",
    "Calling each without a block returns an Enumerator",
    "next is external iteration; each is internal iteration",
  ],

  sources: [
    { label: "Ruby docs: Proc", url: "https://docs.ruby-lang.org/en/4.0/Proc.html" },
    { label: "Ruby docs: Enumerator", url: "https://docs.ruby-lang.org/en/4.0/Enumerator.html" },
    { label: "Ruby syntax: blocks", url: "https://docs.ruby-lang.org/en/4.0/syntax/calling_methods_rdoc.html" },
    { label: "Ruby docs: Symbol#to_proc", url: "https://docs.ruby-lang.org/en/4.0/Symbol.html#method-i-to_proc" },
  ],
};
