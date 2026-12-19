import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-advanced-meta",
  title: "Advanced metaprogramming: singleton classes, prepend, alias_method and respond_to_missing?",
  mystery: "One method exists only on a single object. A wrapper runs before an existing method without editing that method. A dynamic call still answers respond_to? even though no def line exists. What runtime doors are open here?",
  minutes: 30,
  lang: "ruby",
  requires: ["ruby-method-lookup", "ruby-define-method", "ruby-hooks", "ruby-classes", "ruby-method-missing"],

  shortAnswer:
    "A singleton class holds methods for one object; class methods are singleton methods on the class object. prepend places a module before the class in lookup, so its method runs first and super reaches the original. alias_method copies a method under a new name at that moment. When method_missing handles names, override respond_to_missing? so reflection tells the truth.",

  ideas: [
    { id: "singleton", text: "A singleton class holds methods for one object; class methods live in the class object's singleton class" },
    { id: "prepend", text: "prepend puts a module before the class in lookup, so its method runs and super reaches the class method" },
    { id: "alias", text: "alias_method copies the current method body under a new name; it is not a live link" },
    { id: "respond", text: "respond_to_missing? keeps respond_to? and method(:name) honest for dynamic methods" },
    { id: "boundary", text: "Metaprogramming needs narrow boundaries, tests and block forms instead of eval strings" },
  ],

  misconceptions: [
    {
      id: "singleton-one-per-class",
      belief: "A singleton class is a second class shared by all instances",
      correction: "Each object has its own singleton class. Class methods are singleton methods on the class object, not methods on every instance.",
    },
    {
      id: "prepend-vs-include",
      belief: "prepend and include put a module at the same point in lookup",
      correction: "include puts the module after the class, so a class method wins. prepend puts it before the class, so the module method runs and super calls the class method.",
    },
    {
      id: "alias-live",
      belief: "alias_method keeps a live link to the original method",
      correction: "It copies the method body at that moment. Redefining the original later does not change the alias.",
    },
  ],

  sections: [
    {
      id: "singleton",
      title: "Methods for one object",
      simpler: "Most methods live on a class and are shared by its instances. A singleton class is a private add-on for one object only.",
      blocks: [
        text(
          "singleton-1",
          "`def obj.hello; end` and `class << obj; ... end` both add a method to obj's singleton class. Another object of the same class does not get it.\n\nInside `class << self` in a class body, `self` is the class object, so a `def` there becomes a class method. The lookup rules are the same as for any other class.\n\n`obj.singleton_methods` lists these per-object methods. They are useful for small adapters and test doubles, not for behavior every instance should share.",
        ),
        {
          id: "singleton-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "One object, one extra method",
          source: `class Report; end

a = Report.new
b = Report.new

def a.ready?
  true
end

class << b
  def ready? = false
end

puts a.ready?                  # => true
puts b.ready?                  # => false
puts b.respond_to?(:ready?)    # => true
puts Report.new.respond_to?(:ready?)  # => false`,
        },
        question(
          "q-singleton",
          "singleton",
          "Where does def obj.ready? define the method?",
          { singleton: "In obj's singleton class", shared: ["In obj's class for all instances", "singleton-one-per-class"], global: "At top level" },
          "singleton",
          "Only that object answers the call.",
        ),
      ],
    },
    {
      id: "prepend",
      title: "prepend runs before the class",
      simpler: "include puts a module behind the class, like a backup. prepend puts it in front, like a jacket you put on before leaving. The jacket can still call what is underneath with super.",
      blocks: [
        text(
          "prepend-1",
          "`prepend Trace` inserts Trace before the class in the ancestor chain. A method in Trace with the same name as a class method runs first. Calling `super` continues to the class method.\n\n`include Trace` does the opposite: the class method is found first, and the module method only runs if the class calls super.\n\nRuby 2.0 added prepend. It is the safer way to wrap behavior because the wrapper lives outside the class and can be removed by changing one line.",
        ),
        {
          id: "prepend-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A wrapper without editing the original",
          source: `module Logged
  def save
    puts "before save"
    result = super
    puts "after save"
    result
  end
end

class Record
  prepend Logged

  def save = "saved"
end

puts Record.ancestors.take(3).inspect  # => [Logged, Record, Object]
puts Record.new.save
# before save
# after save
# saved`,
        },
        compare(
          "prepend-compare",
          `class Record
  include Logged
  def save = "saved"
end
# Logged#save is not reached unless Record#save calls super`,
          `class Record
  prepend Logged
  def save = "saved"
end
# Logged#save runs first and super reaches Record#save`,
          "include and prepend insert the module on opposite sides of the class in lookup.",
        ),
        question(
          "q-prepend",
          "prepend",
          "In a prepended module, what does super call?",
          { classmethod: "The class's same-named method", next: ["The next prepended module only", "prepend-vs-include"], nothing: "Nothing; it stops" },
          "classmethod",
          "It continues up the ancestor chain to the class.",
        ),
        realCase(
          "prepend-case",
          "The instrumentation patch nobody could remove",
          "A team reopened a class and redefined save to log timing, then called the saved original through an alias.",
          "Two gems patched the same method and the aliases pointed at different copies depending on load order.",
          "Reopening the class mutated one shared method body, and aliases made the order fragile.",
          "Each instrumentation concern moved into its own module with prepend and super.",
        ),
      ],
    },
    {
      id: "alias",
      title: "alias_method copies a method",
      simpler: "alias_method makes a second name tag for the method as it exists right now. Later changes to the original do not rewrite the copy.",
      blocks: [
        text(
          "alias-1",
          "`alias_method :old_save, :save` copies the current save method under the name old_save. The `alias` keyword does the same with literal names and a different syntax.\n\nBecause it is a copy, redefining save later leaves old_save pointing at the earlier body. That is useful when deliberately wrapping the old behavior, and dangerous when you expect the alias to follow.\n\nPrefer prepend for a wrapper; use alias_method when you need a snapshot of the current implementation.",
        ),
        {
          id: "alias-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "The copy does not follow the original",
          source: `class Counter
  def value = 1
  alias_method :old_value, :value

  def value = 2
end

c = Counter.new
puts c.value       # => 2
puts c.old_value   # => 1`,
        },
        question(
          "q-alias",
          "alias",
          "What does alias_method capture?",
          { copy: "A copy of the method body at that moment", link: ["A live link to the original", "alias-live"], name: "Only the method name" },
          "copy",
          "Later redefinitions do not change the copy.",
        ),
      ],
    },
    {
      id: "respond",
      title: "Tell the truth about dynamic methods",
      simpler: "A method_missing handler can answer letters that were never written. respond_to_missing? is the note that tells Ruby which imaginary letters are real.",
      blocks: [
        text(
          "respond-1",
          "When `method_missing` handles `find_by_email`, `obj.respond_to?(:find_by_email)` still returns false unless you override `respond_to_missing?(name, include_private)`.\n\nThe override should call `super` for methods that really exist, then return true for the dynamic names your handler supports. `obj.method(:find_by_email)` then works too.\n\nThis matters to libraries that check capabilities before calling, and to humans reading the object's interface.",
        ),
        {
          id: "respond-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A dynamic finder that advertises itself",
          source: `class Query
  def method_missing(name, *args)
    if name.to_s.start_with?("find_by_")
      "query:#{name.to_s.delete_prefix("find_by_")}"
    else
      super
    end
  end

  def respond_to_missing?(name, include_private = false)
    name.to_s.start_with?("find_by_") || super
  end
end

q = Query.new
puts q.respond_to?(:find_by_email)  # => true
puts q.method(:find_by_email).call  # => query:email
puts q.respond_to?(:delete_all)     # => false`,
        },
        question(
          "q-respond",
          "respond",
          "Why override respond_to_missing? after defining method_missing?",
          { honest: "So respond_to? and method reflect handled names", faster: ["It makes calls faster", "alias-live"], required: "Ruby forbids method_missing otherwise" },
          "honest",
          "Reflection should match the object's real interface.",
        ),
      ],
    },
    {
      id: "boundary",
      title: "Keep magic at the boundary",
      simpler: "A trapdoor is fine in one room with a sign on it. It is not fine scattered through the whole house.",
      blocks: [
        text(
          "boundary-1",
          "Metaprogramming makes names and code appear at runtime. That is powerful in frameworks and adapters, and confusing when application rules depend on unseen methods.\n\nKeep generated code in a small module or base class with a clear name. Document the dynamic API and test both the generated methods and their absence.\n\nUse block forms such as define_method and class_eval. A string is parsed as source code, so untrusted text must never reach it.",
        ),
        question(
          "q-boundary",
          "boundary",
          "Where should generated methods usually live?",
          { small: "In a small, named boundary module", everywhere: ["Spread across application classes", "alias-live"], config: "In an eval string in config" },
          "small",
          "A visible boundary keeps the API understandable and testable.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Singleton methods for one-off objects and adapters",
      "prepend for cross-cutting wrappers that need super",
      "alias_method when you need a snapshot of a current method",
      "respond_to_missing? whenever method_missing implements a public API",
      "Generated methods inside a small, tested boundary",
    ],
    avoid: [
      "Per-object methods for behavior every instance needs",
      "Reopening a class to overwrite a method when prepend fits",
      "Expecting alias_method to track later redefinitions",
      "class_eval or instance_eval strings built from user input",
    ],
  },

  explain: {
    prompt: "Explain singleton classes, why prepend differs from include, what alias_method captures, and the role of respond_to_missing?.",
    modelAnswer:
      "A singleton class holds methods for one object; def obj.foo and class << obj both write there. Class methods are singleton methods on the class object. include puts a module after the class in lookup, while prepend puts it before, so a prepended wrapper runs first and super reaches the class method. alias_method copies the method body at that moment, so a later redefinition does not update the alias; prepend is usually clearer for wrapping. When method_missing implements names, I override respond_to_missing? so respond_to? and method agree with the real behavior. I keep generated methods inside a small named module and never build eval strings from untrusted input.",
  },

  reviewQuestions: [
    reviewQuestion("r-singleton", "singleton", "A singleton method belongs to:", { one: "One object", all: "All instances", subclass: "All subclasses" }, "one", "Class methods are singleton methods of the class object."),
    reviewQuestion("r-prepend", "prepend", "prepend places a module:", { before: "Before the class", after: "After the class", outside: "Outside lookup" }, "before", "super continues to the class method."),
    reviewQuestion("r-alias", "alias", "alias_method creates:", { copy: "A copy of the current method", link: "A live link", constant: "A constant" }, "copy", "Later method changes do not update it."),
    reviewQuestion("r-respond", "respond", "respond_to_missing? makes respond_to? reflect:", { dynamic: "Dynamic method_missing names", speed: "Call throughput", ivars: "Instance variables" }, "dynamic", "It also makes method(:name) work."),
    reviewQuestion("r-boundary", "boundary", "Generated methods should be:", { contained: "In a small tested boundary", global: "Everywhere", untested: "Untestable" }, "contained", "Dynamic APIs still need tests and names."),
  ],

  summary: [
    "Singleton classes hold methods for one object",
    "Class methods are singleton methods on the class object",
    "prepend runs before the class; include runs after it",
    "alias_method copies the current method body",
    "respond_to_missing? makes reflection honest for dynamic methods",
    "Keep generated code in a small, tested boundary and avoid eval strings",
  ],

  sources: [
    { label: "Ruby docs: Object#singleton_class", url: "https://docs.ruby-lang.org/en/4.0/Object.html#method-i-singleton_class" },
    { label: "Ruby docs: Module#prepend", url: "https://docs.ruby-lang.org/en/4.0/Module.html#method-i-prepend" },
    { label: "Ruby docs: Module#alias_method", url: "https://docs.ruby-lang.org/en/4.0/Module.html#method-i-alias_method" },
    { label: "Ruby docs: Object#respond_to_missing?", url: "https://docs.ruby-lang.org/en/4.0/Object.html#method-i-respond_to_missing-3F" },
  ],
};
