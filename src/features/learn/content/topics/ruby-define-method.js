import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-define-method",
  title: "define_method, class_eval, send and runtime reflection",
  mystery: "A loop writes twenty methods without twenty def lines. Another call reaches a private method that the class tried to hide. A third tool counts every String alive in the process. What runtime doors are being opened?",
  minutes: 30,
  lang: "ruby",
  requires: ["ruby-method-lookup", "ruby-blocks", "ruby-object-model-basics"],

  shortAnswer:
    "define_method builds a real method from a block and keeps the block's local variables in a closure. class_eval runs code with the class as self, so def inside it creates instance methods. send can call private methods; public_send cannot. instance_variables and methods inspect one object, and ObjectSpace walks objects in the whole process for diagnostics.",

  ideas: [
    { id: "define", text: "define_method creates a method from a block; locals in the block are captured as a closure" },
    { id: "classeval", text: "class_eval changes self to the class, so def inside it defines instance methods" },
    { id: "send", text: "send ignores visibility; public_send raises NoMethodError for private methods" },
    { id: "reflect", text: "instance_variables, methods and method expose an object's state and callable names" },
    { id: "objectspace", text: "ObjectSpace enumerates live objects for debugging and memory checks, not for application logic" },
  ],

  misconceptions: [
    {
      id: "define-block-self",
      belief: "A block passed to define_method keeps the self it had where it was written",
      correction: "The block becomes the method body, so self inside it is the receiver at call time. Its local variables are still captured from the defining scope.",
    },
    {
      id: "eval-inject",
      belief: "class_eval with a string is safe if the string comes from a config file",
      correction: "A string is parsed as Ruby code. Never build it from untrusted input; use a block and define_method instead.",
    },
    {
      id: "send-visibility",
      belief: "send respects private and protected methods",
      correction: "send deliberately bypasses visibility. public_send is the version that respects it and is the safer default for dynamic calls.",
    },
  ],

  sections: [
    {
      id: "define",
      title: "Methods built at runtime",
      simpler: "A recipe card can be printed from a template. define_method prints one card per name, and each card remembers the notes that were on the table when it was made.",
      blocks: [
        text(
          "define-1",
          `\`define_method(:name) { |arg| ... }\` adds a real method to a class. It can be called at load time in a loop, so twenty similar fields need twenty short lines instead of twenty written-out methods.\n\nThe block closes over local variables from the defining scope. The variables are shared: changing one later changes what every generated method sees. Keep captured values in a local that is not reassigned if that surprises you.\n\nInside the generated method, \`self\` is the object receiving the call, not the class where the block was written.`,
        ),
        {
          id: "define-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "One loop, many real methods",
          source: `class Card
  FIELDS = %i[title author year].freeze

  FIELDS.each do |field|
    define_method(field) do
      @data[field]
    end

    define_method("#{field}=") do |value|
      @data[field] = value
    end
  end

  def initialize
    @data = {}
  end
end

card = Card.new
card.title = "Ruby"
puts card.title   # => "Ruby"
puts Card.instance_methods(false).include?(:title)  # => true`,
        },
        question(
          "q-define",
          "define",
          "What does define_method give the generated method access to from its defining scope?",
          { locals: "Local variables in a closure", ivars: ["Instance variables of the class", "define-block-self"], constants: "Only constants" },
          "locals",
          "The block closes over locals; self changes to the receiver at call time.",
        ),
        question(
          "q-real",
          "define",
          "Methods made with define_method are:",
          { real: "Real methods found by normal lookup", text: ["Text parsed on every call", "eval-inject"], private: "Always private" },
          "real",
          "They appear in instance_methods and can be called normally.",
        ),
      ],
    },
    {
      id: "classeval",
      title: "class_eval changes self",
      simpler: "class_eval steps inside the class's own room. While you are there, writing a method definition puts it on the class, not on the object that invited you in.",
      blocks: [
        text(
          "classeval-1",
          `\`SomeClass.class_eval do ... end\` runs the block with \`self\` set to \`SomeClass\`. A \`def\` inside the block therefore defines an **instance method** on SomeClass.\n\n\`instance_eval\` is different: it sets \`self\` to one object and defines methods in that object's singleton class. Choosing the wrong one puts the method in the wrong place.\n\nA string passed to class_eval is parsed as source code. A block is parsed where it was written, so constants resolve in that lexical scope. Prefer the block form and never interpolate untrusted text into a code string.`,
        ),
        {
          id: "classeval-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Two eval doors, two destinations",
          source: `class Widget; end

Widget.class_eval do
  def kind = "instance"
end

obj = Widget.new
obj.instance_eval do
  def special = "singleton"
end

puts obj.kind       # => "instance"
puts obj.special    # => "singleton"
puts Widget.new.respond_to?(:special)  # => false`,
        },
        compare(
          "classeval-compare",
          `Widget.class_eval("def #{name}; @data[:#{name}]; end")`,
          `Widget.class_eval do
  define_method(name) { @data[name] }
end`,
          "The string form parses user-controlled text as code. The block form uses define_method and treats the name as data.",
        ),
        question(
          "q-eval",
          "classeval",
          "Inside SomeClass.class_eval do ... end, what is self?",
          { class: "SomeClass", instance: ["A new instance of SomeClass", "define-block-self"], main: "The top-level main object" },
          "class",
          "def in that block becomes an instance method on SomeClass.",
        ),
        realCase(
          "classeval-case",
          "The config key that became code",
          "A plugin built class_eval strings from keys in a YAML config file.",
          "A key containing Ruby syntax changed a method body at boot, and the process ran code nobody had reviewed.",
          "class_eval with a string parses text as Ruby, so data crossing into it becomes executable code.",
          "The plugin switched to a block plus define_method, which treats keys as data and keeps constant lookup predictable.",
        ),
      ],
    },
    {
      id: "send",
      title: "send and public_send",
      simpler: "send is a master key that opens every door, including private ones. public_send only opens doors that are meant for visitors.",
      blocks: [
        text(
          "send-1",
          `\`obj.send(:method_name, *args)\` calls a method even if it is private or protected. \`obj.public_send(...)\` raises \`NoMethodError\` for those methods.\n\nDynamic call sites usually want \`public_send\`: it keeps the object's public contract intact. Use \`send\` deliberately, for framework code or tests that need to reach a private hook.\n\nNever pass raw user input as the method name. A user who can choose the symbol can choose a method you did not intend to expose, even with public_send.`,
        ),
        {
          id: "send-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Master key versus visitor key",
          source: `class Account
  def title
    "Public"
  end

  private

  def secret
    "Private"
  end
end

a = Account.new
puts a.public_send(:title)   # => "Public"
puts a.send(:secret)         # => "Private"
a.public_send(:secret)       # => NoMethodError`,
        },
        question(
          "q-send",
          "send",
          "Which call respects private visibility?",
          { public: "public_send", send: ["send", "send-visibility"], both: "Neither" },
          "public",
          "send bypasses visibility on purpose.",
        ),
      ],
    },
    {
      id: "reflect",
      title: "Asking an object about itself",
      simpler: "Reflection is looking at the object's labelled drawers and its list of buttons without opening every one by hand.",
      blocks: [
        text(
          "reflect-1",
          `\`obj.instance_variables\` lists names such as \`:@name\`; \`obj.instance_variable_get(:@name)\` reads the value. \`obj.methods\` lists callable names, and \`obj.methods(false)\` limits the list to singleton methods.\n\n\`obj.method(:name)\` returns a Method object you can call or pass on with \`&\`. \`SomeClass.instance_method(:name)\` returns an UnboundMethod from the class itself.\n\nReflection is best for debugging, serialization and framework code. Application logic that depends on variable names is hard to refactor.`,
        ),
        {
          id: "reflect-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Inspect state and callable names",
          source: `class User
  attr_reader :name

  def initialize(name)
    @name = name
  end
end

u = User.new("Ada")
puts u.instance_variables.inspect          # => [:@name]
puts u.instance_variable_get(:@name)       # => "Ada"
puts u.method(:name).call                  # => "Ada"
puts User.instance_method(:name).owner     # => User`,
        },
        question(
          "q-reflect",
          "reflect",
          "What does instance_variables return?",
          { names: "Symbols like :@name", values: ["The values of the variables", "send-visibility"], methods: "Method names" },
          "names",
          "Use instance_variable_get to read a value by name.",
        ),
      ],
    },
    {
      id: "objectspace",
      title: "ObjectSpace for whole-process checks",
      simpler: "Reflection looks in one room. ObjectSpace walks the whole building and counts what is inside, which is useful for a memory audit but slow for everyday work.",
      blocks: [
        text(
          "objectspace-1",
          `\`ObjectSpace.each_object(String) { |s| ... }\` visits live String objects in the process. \`ObjectSpace.count_objects[:T_STRING]\` gives a count without walking them all.\n\nThis is a diagnostic tool: leak checks, memory reports and tests that assert an object was collected. It is not an application data store; the set of objects changes while you look at it.\n\nRuby's garbage collector decides when unreachable objects are freed. A finalizer can observe that, but it is not a reliable place for business logic.`,
        ),
        {
          id: "objectspace-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Counts are diagnostics, not state",
          source: `before = ObjectSpace.count_objects[:T_STRING]
100.times { |i| "value-#{i}".dup }
GC.start
after = ObjectSpace.count_objects[:T_STRING]

puts "strings: #{before} -> #{after}"
puts ObjectSpace.each_object(Class).count { |c| c.name&.start_with?("User") }
# => depends on what the process has loaded`,
        },
        question(
          "q-space",
          "objectspace",
          "What is ObjectSpace mainly useful for?",
          { debug: "Memory diagnostics and leak checks", store: ["Storing application state", "eval-inject"], speed: "Faster method calls" },
          "debug",
          "It inspects the live objects of the whole process.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "define_method in a loop when several methods share one shape",
      "class_eval with a block to install methods on a class",
      "public_send for calls whose method name comes from data",
      "instance_variables and methods for debugging and serialization",
      "ObjectSpace for memory reports in development",
    ],
    avoid: [
      "class_eval with strings built from user input",
      "send with untrusted method names",
      "Reflection in hot paths where a direct call works",
      "ObjectSpace as a source of application truth",
    ],
  },

  explain: {
    prompt: "Compare define_method with class_eval, explain send versus public_send, and describe what reflection and ObjectSpace are for.",
    modelAnswer:
      "define_method builds a real method from a block. The block closes over local variables, while self inside the new method is the receiver at call time. class_eval with a block sets self to the class, so a def inside it creates an instance method; a string is parsed as Ruby and must never contain untrusted text. instance_eval sets self to one object instead. send calls a method even if it is private, while public_send respects visibility and should be the default for dynamic calls. instance_variables, methods and method inspect one object; ObjectSpace walks or counts objects across the process and belongs in diagnostics, not application logic.",
  },

  reviewQuestions: [
    reviewQuestion("r-define", "define", "define_method builds:", { real: "A real method from a block", text: "A string that is parsed later", const: "A constant" }, "real", "Normal lookup finds it."),
    reviewQuestion("r-eval", "classeval", "In class_eval do ... end, self is:", { klass: "The class", obj: "An instance", main: "main" }, "klass", "That is why def creates instance methods."),
    reviewQuestion("r-send", "send", "public_send on a private method:", { err: "Raises NoMethodError", works: "Calls it", warn: "Warns and calls it" }, "err", "send would call it."),
    reviewQuestion("r-reflect", "reflect", "instance_variables gives you:", { names: "Variable name symbols", values: "Their values", both: "Both" }, "names", "Use instance_variable_get for values."),
    reviewQuestion("r-space", "objectspace", "ObjectSpace.each_object is best used for:", { debug: "Diagnostics", api: "Public APIs", loops: "Faster loops" }, "debug", "It walks live objects in the process."),
  ],

  summary: [
    "define_method creates real methods from blocks and captures defining locals",
    "Inside a generated method, self is the receiver at call time",
    "class_eval with a block sets self to the class; never eval untrusted strings",
    "send bypasses visibility; public_send respects it",
    "instance_variables and methods inspect one object",
    "ObjectSpace walks or counts process objects for diagnostics only",
  ],

  sources: [
    { label: "Ruby docs: Module#define_method", url: "https://docs.ruby-lang.org/en/4.0/Module.html#method-i-define_method" },
    { label: "Ruby docs: Module#class_eval", url: "https://docs.ruby-lang.org/en/4.0/Module.html#method-i-class_eval" },
    { label: "Ruby docs: Object#public_send", url: "https://docs.ruby-lang.org/en/4.0/Object.html#method-i-public_send" },
    { label: "Ruby docs: ObjectSpace", url: "https://docs.ruby-lang.org/en/4.0/ObjectSpace.html" },
  ],
};
