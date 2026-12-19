import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-object-model-basics",
  title: "The Ruby object model: objects, messages, duck typing, open classes",
  mystery: "You call 1.to_s, nil.nil? and true.&(false) without declaring anything. Then one line in one file changes String for every string in the process. What is actually happening?",
  minutes: 30,
  lang: "ruby",
  requires: [],

  shortAnswer:
    "Every value is an object. A call like x.foo sends the message foo to x, and method lookup starts in x.class. Duck typing asks what an object can do with respond_to?, not which class it is. Classes stay open: reopening one adds or replaces methods for every instance in the process, and the later definition wins.",

  ideas: [
    { id: "objects", text: "Every value is an object; 1, nil and true all have a class and methods" },
    { id: "messages", text: "x.foo sends :foo to x; lookup starts in x.class and walks up the ancestors" },
    { id: "duck", text: "Capability beats class: respond_to?(:each) is the Ruby question" },
    { id: "open", text: "Reopening a class adds or replaces methods for all instances; the later definition wins" },
    { id: "surprise", text: "Least surprise keeps common cases consistent: 0 is truthy, to_s works on every value" },
  ],

  misconceptions: [
    {
      id: "not-objects",
      belief: "Integers, booleans and nil are primitives with no methods",
      correction: "They are objects. 1.class is Integer, nil.nil? is true, and true responds to &. Only their literal syntax is special.",
    },
    {
      id: "duck-no-checks",
      belief: "Duck typing means Ruby never checks anything at runtime",
      correction: "Ruby checks at call time. If the receiver has no matching method it raises NoMethodError. Duck typing moves the check from the class to the method.",
    },
    {
      id: "patch-is-local",
      belief: "A class reopened in one file only changes that file",
      correction: "Classes are process-wide. A method added in one file is visible to every instance, including objects built by code you never wrote.",
    },
  ],

  sections: [
    {
      id: "messages",
      title: "Every value answers messages",
      simpler:
        "A value is like an appliance with buttons. You press a button by saying its name, and the appliance looks in its own manual to find what that button does.",
      blocks: [
        text(
          "msg-1",
          `Nothing in Ruby is a bare value. \`1\` is an \`Integer\` object with methods. \`nil\` is the one \`NilClass\` object. \`true\` is a \`TrueClass\` object.\n\nAn expression \`x.foo\` is a **message send**: Ruby looks for a method named \`foo\` starting at \`x.class\`, then walks up the ancestors. Operators use the same path — \`2 + 3\` calls \`Integer#+\` with \`3\`.\n\nThe receiver decides the behavior, which is why one syntax works on very different values.`,
        ),
        {
          id: "msg-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Operators and methods are both messages",
          source: `puts 1.class                 # => Integer
puts nil.class               # => NilClass
puts true.class              # => TrueClass
puts 1.respond_to?(:to_s)    # => true
puts 2 + 3                   # => 5
puts true & false            # => false
puts nil.to_s                # => ""`,
        },
        question(
          "q-operator",
          "messages",
          "What actually happens when Ruby evaluates 2 + 3?",
          {
            method: "It calls Integer#+ on 2 with 3 as the argument",
            global: ["A global operator function handles it", "not-objects"],
            cast: "2 is converted to a String first",
          },
          "method",
          "Operators are methods on the left-hand receiver.",
        ),
        question(
          "q-kind",
          "messages",
          "predict: def kind(x); x.class; end — what does kind(nil) return?",
          { nilclass: "NilClass", object: "Object", error: "NoMethodError" },
          "nilclass",
          "nil is an object, and its class is NilClass.",
          { kind: "predict" },
        ),
      ],
    },
    {
      id: "duck",
      title: "Duck typing: ask what it can do",
      simpler:
        "You do not need to know a bird's species to ask whether it can quack. In Ruby you ask the object whether it has the method you need, and call it if it does.",
      blocks: [
        text(
          "duck-1",
          `Ruby cares about **capability**, not class. A method that takes a collection only needs the collection to respond to the methods it calls.\n\n\`respond_to?\` asks that question directly. \`[1, 2].respond_to?(:each)\` is \`true\`; \`5.respond_to?(:each)\` is \`false\`. If you skip the check and call a missing method, Ruby raises \`NoMethodError\` at that moment — duck typing is still checked, just not by a class guard.`,
        ),
        {
          id: "duck-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Array and Range both answer sum",
          source: `def total(collection)
  collection.sum
end

puts total([1, 2, 3])   # => 6
puts total((1..3))      # => 6
puts [1, 2].respond_to?(:each)  # => true
puts 5.respond_to?(:each)       # => false`,
        },
        compare(
          "duck-compare",
          `def render(items)
  return "" unless items.is_a?(Array)
  items.map(&:to_s).join(", ")
end`,
          `def render(items)
  return "" unless items.respond_to?(:map)
  items.map(&:to_s).join(", ")
end`,
          "The first version rejects a Range or a Set that could do the job. The second states the real requirement: it must respond to map.",
        ),
        question(
          "q-duck",
          "duck",
          "A helper only needs to iterate its argument. Which check fits Ruby?",
          {
            respond: "respond_to?(:each)",
            classcheck: ["is_a?(Array)", "duck-no-checks"],
            rescue: "Wrap everything in rescue NoMethodError",
          },
          "respond",
          "The requirement is a method, not a class.",
        ),
      ],
    },
    {
      id: "open",
      title: "Open classes: definitions that never close",
      simpler:
        "A class is more like a shared noticeboard than a sealed box. Anyone can pin a new instruction on it, and everyone who uses that class sees the new instruction.",
      blocks: [
        text(
          "open-1",
          `A \`class\` block does not create a fresh class every time. If the class exists, Ruby **reopens** it and executes the new definitions. Methods are added; a method with the same name replaces the old one.\n\nThe effect is process-wide. Adding a method to \`String\` in one file makes it available to strings created by your code, the standard library and every gem loaded in that process. Order matters: the last definition of a method wins.`,
        ),
        {
          id: "open-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A later definition replaces the earlier one",
          source: `class String
  def tag
    "<#{self}>"
  end
end

puts "hi".tag   # => <hi>

class String
  def tag
    "[#{self}]"
  end
end

puts "hi".tag   # => [hi]`,
        },
        compare(
          "open-compare",
          `class Hash
  def fetch(key)
    self[key]
  end
end`,
          `class Invoice
  def fetch_field(key)
    fields[key]
  end
end`,
          "The left version changes fetch for every Hash in the process, including libraries that rely on it raising KeyError. The right version keeps the change on your own class.",
        ),
        realCase(
          "open-case",
          "The patch that changed someone else's cache keys",
          "A boot file reopened Hash#fetch to return nil for missing keys instead of raising KeyError.",
          "A caching library began treating missing entries as valid values, and stale responses reached users.",
          "Reopening a core class changes it for the whole process, including gems that expect the original KeyError behavior.",
          "The team moved the helper onto their own class and later used a refinement for the few places that needed it.",
        ),
        question(
          "q-open",
          "open",
          "Two files define String#tag. Which definition wins?",
          {
            last: "The one executed last",
            first: ["The one executed first", "patch-is-local"],
            neither: "Ruby raises a duplicate method error",
          },
          "last",
          "Reopening replaces the method; the later definition stays.",
        ),
      ],
    },
    {
      id: "surprise",
      title: "Least surprise as a daily rule",
      simpler:
        "A familiar door handle turns the way you expect. Ruby tries to make ordinary code behave the way a reader expects, so you spend your attention on the unusual parts.",
      blocks: [
        text(
          "surprise-1",
          `Matz designed Ruby to minimize surprise for an experienced programmer. In practice that means common operations stay consistent: \`to_s\` works on every object, and only \`nil\` and \`false\` are falsey.\n\nThe second rule surprises people coming from JavaScript or PHP: \`0\`, \`""\` and \`[]\` are all **truthy** in Ruby. They are objects, and only the two special falsey values fail a condition.`,
        ),
        {
          id: "surprise-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Only nil and false are falsey",
          source: `puts 1.to_s       # => "1"
puts nil.to_s     # => ""
puts [1, 2].to_s  # => "[1, 2]"

if 0
  puts "zero is truthy"   # => zero is truthy
end

if ""
  puts "empty string is truthy"  # => empty string is truthy
end`,
        },
        realCase(
          "surprise-case",
          "The zero that passed the guard",
          "A Ruby API checked `if user_id` before loading a user, and user_id arrived from a JSON body as 0.",
          "Requests with id 0 passed the guard and then failed later with a confusing lookup error.",
          "In Ruby only nil and false are falsey. The author had carried a truthiness rule from another language.",
          "The guard became `unless user_id.nil?`, and the endpoint now validates the id range before doing any work.",
        ),
        question(
          "q-surprise",
          "surprise",
          "Which value is falsey in Ruby?",
          { zero: "0", empty: "An empty string", nilvalue: "nil", array: "An empty array" },
          "nilvalue",
          "Only nil and false are falsey; every other object is truthy.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Call methods on any value — integers, nil and booleans are objects",
      "Use respond_to? when the requirement is a capability, not a class",
      "Reopen a class to add one clearly named helper to your own code",
      "Follow core conventions like to_s and truthiness so readers are not surprised",
    ],
    avoid: [
      "Replacing an existing core method; every caller in the process changes",
      "is_a? chains when respond_to? names the real requirement",
      "Assuming a value is falsey because it is falsey in another language",
      "Monkey patches as the default extension mechanism; prefer a small local helper",
    ],
  },

  explain: {
    prompt: "Explain why every Ruby value has methods, what a message send does, how duck typing differs from a class check, and what happens when you reopen a class.",
    modelAnswer:
      "Every value is an object: 1, nil and true have classes and methods. Calling x.foo sends the message foo to x, and Ruby looks for the method starting at x.class, then up the ancestors; operators like + are methods too. Duck typing means I ask what the object can do with respond_to?, not which class it belongs to, and a missing method still raises NoMethodError at call time. A class block reopens an existing class, so a new method is visible to every instance in the process and a method with the same name replaces the old one. Least surprise keeps ordinary cases consistent, for example to_s works everywhere and only nil and false are falsey, which is why 0 passes an if check.",
  },

  reviewQuestions: [
    reviewQuestion("r-class", "objects", "What is nil.class?", { n: "NilClass", o: "Object", e: "NoMethodError" }, "n", "nil is the singleton instance of NilClass."),
    reviewQuestion("r-message", "messages", "An expression like x.foo is:", { send: "A message sent to x, resolved from x.class", free: "A free function", macro: "A compile-time macro" }, "send", "The receiver's class supplies the method."),
    reviewQuestion("r-duck", "duck", "Which question does duck typing ask?", { what: "What methods does this object have?", where: "Which class does it inherit from?", when: "When was it created?" }, "what", "respond_to? checks capability."),
    reviewQuestion("r-open", "open", "A method added to String in one file is visible to:", { all: "Every String in the process", file: "Only that file", future: "Only future strings" }, "all", "Classes are open and process-wide.", { difficulty: 2 }),
  ],

  summary: [
    "Every value is an object: 1, nil and true all have classes and methods",
    "x.foo is a message send; lookup starts at x.class and walks up",
    "Operators are method calls on the receiver",
    "Duck typing checks capability with respond_to?, not class identity",
    "Reopening a class is process-wide; the last definition of a method wins",
    "Only nil and false are falsey in Ruby",
  ],

  sources: [
    { label: "Ruby: about Ruby", url: "https://www.ruby-lang.org/en/about/" },
    { label: "Ruby docs: Object", url: "https://docs.ruby-lang.org/en/4.0/Object.html" },
    { label: "Ruby docs: Object#respond_to?", url: "https://docs.ruby-lang.org/en/4.0/Object.html#method-i-respond_to-3F" },
    { label: "Ruby syntax: refinements", url: "https://docs.ruby-lang.org/en/4.0/syntax/refinements_rdoc.html" },
  ],
};
