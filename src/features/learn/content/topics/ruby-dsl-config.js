import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-dsl-config",
  title: "DSLs with instance_eval and block-based configuration",
  mystery: "A config file reads like a sentence: host 'localhost', timeout 5. There are no dots in front of those calls, yet they set values on a config object. What changed self, and why can a plain block do the same job more safely?",
  minutes: 25,
  lang: "ruby",
  requires: ["ruby-blocks", "ruby-method-lookup", "ruby-define-method"],

  shortAnswer:
    "instance_eval runs a block with self set to the receiver, so bare method calls inside it go to that object. instance_exec is the same but passes arguments. A block-based config can simply yield self and let callers write config.host = '...' instead. Capture a block with &block when you need to run it later or in another context, and never eval user-supplied strings.",

  ideas: [
    { id: "self", text: "instance_eval changes self to the receiver for the duration of the block" },
    { id: "exec", text: "instance_exec also changes self and passes arguments into the block" },
    { id: "yield", text: "Yielding self gives callers a normal block API without changing self" },
    { id: "capture", text: "&block captures a configuration block so it can be stored or run later" },
    { id: "safety", text: "String eval parses code; block forms keep data as data and are the safe choice" },
  ],

  misconceptions: [
    {
      id: "eval-string",
      belief: "instance_eval needs a string of Ruby code to do anything useful",
      correction: "The block form is the normal API. A string is parsed as source code and should not be built from user input.",
    },
    {
      id: "self-local",
      belief: "Changing self with instance_eval also changes local variables from the caller's scope",
      correction: "Locals from the defining scope are still visible in the block. Only self and the reachable methods change.",
    },
    {
      id: "dsl-magic",
      belief: "A DSL using instance_eval cannot be written as an ordinary API",
      correction: "Most of them can. Yielding self or passing a config object is more explicit and avoids surprises about which methods are callable.",
    },
  ],

  sections: [
    {
      id: "self",
      title: "instance_eval changes the receiver",
      simpler: "Normally a method call without a dot goes to the current object. instance_eval briefly makes another object the current one, so bare calls land there.",
      blocks: [
        text(
          "self-1",
          `\`obj.instance_eval { ... }\` runs the block with \`self\` set to \`obj\`. A bare call such as \`host "db"\` becomes \`obj.host("db")\`.\n\nThis is the trick behind many internal DSLs: config files, RSpec example groups and route maps all read like declarations because the block is evaluated against a builder object.\n\nLocal variables from the place where the block was written still work. What changes is the method lookup target, not the whole scope.`,
        ),
        {
          id: "self-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Bare calls go to the config object",
          source: `class Config
  attr_reader :host, :timeout

  def initialize
    @timeout = 5
  end

  def host(value)
    @host = value
  end

  def timeout(value)
    @timeout = value
  end
end

config = Config.new
config.instance_eval do
  host "localhost"
  timeout 10
end

puts config.host     # => "localhost"
puts config.timeout  # => 10`,
        },
        question(
          "q-self",
          "self",
          "Inside obj.instance_eval { }, where does a bare method call go?",
          { obj: "To obj", caller: ["To the caller's self", "self-local"], global: "To a global function" },
          "obj",
          "instance_eval sets self to the receiver for the block.",
        ),
      ],
    },
    {
      id: "exec",
      title: "instance_exec passes arguments",
      simpler: "instance_exec is instance_eval with a delivery slot: the receiver still becomes self, and the values you hand in become the block's parameters.",
      blocks: [
        text(
          "exec-1",
          `\`instance_exec(*args) { |a, b| ... }\` changes \`self\` like \`instance_eval\` and also passes \`args\` to the block. A normal \`instance_eval\` block cannot take arguments.\n\nThat matters when the DSL needs outside data, such as an environment name or a request object, while still calling methods on the builder.\n\nBoth methods also come from BasicObject, so they exist even on objects with almost no methods.`,
        ),
        {
          id: "exec-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Outside data, inside the DSL",
          source: `class Router
  def get(path)
    @path = path
  end

  def show
    @path
  end
end

env = "production"
router = Router.new
result = router.instance_exec(env) do |environment|
  get "/#{environment}/health"
  show
end

puts result  # => "/production/health"`,
        },
        question(
          "q-exec",
          "exec",
          "What can instance_exec do that instance_eval cannot?",
          { args: "Pass arguments into the block", private: ["Call private methods", "eval-string"], freeze: "Freeze the receiver" },
          "args",
          "The block's parameters receive the values passed to instance_exec.",
        ),
      ],
    },
    {
      id: "yield",
      title: "A plain block is often enough",
      simpler: "Instead of lending your identity to a block, you can hand the caller a labelled form to fill in. It reads almost the same and there is no trick about self.",
      blocks: [
        text(
          "yield-1",
          `A config helper can accept a block and \`yield self\`: \`Config.build { |c| c.host = "db" }\`. Callers see the object explicitly, so method lookup is never surprising and editors can offer completion.\n\nThe instance_eval form removes the \`c.\` prefix. That is nicer for a small DSL but makes it easier to call a method you did not intend.\n\nChoose the explicit form for application configuration. Keep instance_eval for a DSL whose whole purpose is a compact declaration language.`,
        ),
        {
          id: "yield-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "The same setup without changing self",
          source: `class Config
  attr_accessor :host, :timeout

  def self.build
    config = new
    config.timeout = 5
    yield config if block_given?
    config
  end
end

config = Config.build do |c|
  c.host = "localhost"
  c.timeout = 10
end

puts [config.host, config.timeout].inspect  # => ["localhost", 10]`,
        },
        compare(
          "yield-compare",
          `Config.build do
  host "localhost"
  timeout 10
end`,
          `Config.build do |config|
  config.host = "localhost"
  config.timeout = 10
end`,
          "The first reads like a DSL but depends on self being changed. The second is explicit, so a reader always knows where host and timeout are defined.",
        ),
        question(
          "q-yield",
          "yield",
          "What does yielding self from a config builder give callers?",
          { object: "An explicit config object to work with", copy: ["A copy of the block", "dsl-magic"], nilv: "Nothing" },
          "object",
          "The block receives the object as a parameter instead of relying on instance_eval.",
        ),
        realCase(
          "yield-case",
          "The setter that hit the wrong object",
          "A config DSL used instance_eval, and a block named log called the enclosing object's log method instead of the builder's.",
          "The setting was applied to the calling service, and the config silently kept its default.",
          "instance_eval changes method lookup to the receiver, so unrelated methods can be reachable from the DSL block.",
          "The team switched to yielding the config object and kept instance_eval only in the route DSL, where the compact form is the point.",
        ),
      ],
    },
    {
      id: "capture",
      title: "Store the block, run it later",
      simpler: "A block can be put in a box and opened later, with the same surrounding variables still attached.",
      blocks: [
        text(
          "capture-1",
          `\`def setup(&block)\` captures the passed block as a Proc. Store it and call \`block.call\` when the time is right, or pass it on with \`&block\`.\n\nA captured block keeps its closure, so locals from the definition site remain available. That is how test frameworks collect configuration blocks and run them after the setup phase.\n\nIf the block must run against a different receiver later, use \`target.instance_exec(&block)\`. Do not turn it into a string.`,
        ),
        {
          id: "capture-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A block kept for later",
          source: `class Builder
  def initialize
    @setups = []
  end

  def setup(&block)
    @setups << block
  end

  def run
    config = Config.new
    @setups.each { |block| block.call(config) }
    config
  end
end

builder = Builder.new
builder.setup { |config| config.host = "db" }
puts builder.run.host  # => "db"`,
        },
        question(
          "q-capture",
          "capture",
          "What does &block do in def setup(&block)?",
          { proc: "Stores the passed block as a Proc", copy: ["Copies the method body", "dsl-magic"], run: "Runs it immediately" },
          "proc",
          "The Proc can be called later or forwarded with &block.",
        ),
      ],
    },
    {
      id: "safety",
      title: "Keep data out of code strings",
      simpler: "A recipe read from a user is an ingredient list, not permission to rewrite the kitchen. Parsing it as Ruby gives it that power.",
      blocks: [
        text(
          "safety-1",
          `\`instance_eval("host '#{value}'")\` parses the finished string as Ruby. If \`value\` came from a form, the form now controls code.\n\nThe block form cannot be attacked this way: \`instance_eval { host value }\` treats \`value\` as data passed to a method. The same rule applies to class_eval and module_eval.\n\nUse strings only for code you wrote and control, such as a fixed source template in a generator.`,
        ),
        question(
          "q-safe",
          "safety",
          "A config value comes from user input. Which form is safe?",
          { block: "A block that passes the value as an argument", string: ["An interpolated eval string", "eval-string"], system: "A shell command" },
          "block",
          "Blocks keep untrusted values as data, not parsed code.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "instance_eval for a compact internal DSL with a fixed vocabulary",
      "instance_exec when the DSL block needs outside arguments",
      "yield self for plain configuration APIs",
      "&block to collect and run configuration later",
      "Block forms whenever a value came from outside the program",
    ],
    avoid: [
      "instance_eval with strings built from user input",
      "A DSL when an explicit object parameter is nearly as readable",
      "Depending on caller-local methods from inside an instance_eval block",
      "Letting a config block call arbitrary methods on the builder",
    ],
  },

  explain: {
    prompt: "Explain what instance_eval and instance_exec change, how a block that yields self can replace a DSL, and why string eval is risky.",
    modelAnswer:
      "instance_eval runs a block with self set to the receiver, so bare calls like host 'db' go to that object. Locals from the defining scope are still visible; only method lookup changes. instance_exec does the same and passes arguments to the block, which is useful when the DSL needs outside data. A simpler API is to yield the config object to a normal block, so callers write config.host instead of relying on a changed self. Capturing the block with &block lets a framework store it and call it later with the same closure. I never build eval strings from user input, because a string is parsed as Ruby code; the block form keeps values as data.",
  },

  reviewQuestions: [
    reviewQuestion("r-self", "self", "instance_eval sets self to:", { receiver: "The receiver", caller: "The caller", nilv: "nil" }, "receiver", "Bare calls go to that object."),
    reviewQuestion("r-exec", "exec", "instance_exec adds:", { args: "Arguments for the block", speed: "A faster parser", scope: "New local variables" }, "args", "It is instance_eval with parameters."),
    reviewQuestion("r-yield", "yield", "yield self in a builder gives a block:", { obj: "The object as a parameter", string: "Ruby source", copy: "A copy of self" }, "obj", "Callers can then write config.host."),
    reviewQuestion("r-capture", "capture", "&block in a parameter binds:", { proc: "A Proc", symbol: "A Symbol", string: "A string" }, "proc", "It can be called or forwarded later."),
    reviewQuestion("r-safe", "safety", "Untrusted config data should be passed through:", { blockform: "A block", string: "An eval string", shell: "A shell command" }, "blockform", "Blocks do not parse data as code."),
  ],

  summary: [
    "instance_eval sets self to the receiver for a block",
    "instance_exec also passes arguments into the block",
    "Yielding self gives an explicit config API with no lookup trick",
    "&block captures a Proc that can be stored or forwarded",
    "Captured blocks keep their defining locals",
    "Never build eval strings from user input; use block forms",
  ],

  sources: [
    { label: "Ruby docs: BasicObject#instance_eval", url: "https://docs.ruby-lang.org/en/4.0/BasicObject.html#method-i-instance_eval" },
    { label: "Ruby docs: BasicObject#instance_exec", url: "https://docs.ruby-lang.org/en/4.0/BasicObject.html#method-i-instance_exec" },
    { label: "Ruby docs: Proc", url: "https://docs.ruby-lang.org/en/4.0/Proc.html" },
    { label: "Ruby syntax: exceptions and eval notes", url: "https://docs.ruby-lang.org/en/4.0/syntax/calling_methods_rdoc.html" },
  ],
};
