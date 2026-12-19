import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-hooks",
  title: "included, extended, prepended, inherited and method_added hooks",
  mystery: "A module starts logging the moment a class includes it. A base class learns about every subclass automatically. Nobody called a setup method. Which callbacks did Ruby call for them?",
  minutes: 25,
  lang: "ruby",
  requires: ["ruby-method-lookup", "ruby-define-method"],

  shortAnswer:
    "Ruby calls lifecycle hooks automatically: included when a module is included, extended when it is used with extend, prepended when it is prepended, inherited when a class is subclassed, and method_added when an instance method is defined. Call super inside a hook so other hooks in the chain still run, and guard method_added so it does not re-trigger itself.",

  ideas: [
    { id: "mixin-hooks", text: "included, extended and prepended fire when a module joins a class or object" },
    { id: "inherited", text: "inherited fires on the superclass with the new subclass as its argument" },
    { id: "method-added", text: "method_added fires for each new instance method; singleton_method_added fires for class methods" },
    { id: "super", text: "Hooks are methods too, so calling super preserves behavior from ancestor hooks" },
    { id: "guard", text: "A hook that defines a method triggers method_added again; use a guard to stop recursion" },
  ],

  misconceptions: [
    {
      id: "hooks-manual",
      belief: "Hooks only run if the class calls them explicitly",
      correction: "Ruby calls them as part of include, extend, prepend, inheritance and def. You define the method; the runtime invokes it.",
    },
    {
      id: "inherited-instance",
      belief: "inherited is an instance method on the subclass",
      correction: "It is a class method on the superclass and receives the subclass object as its argument.",
    },
    {
      id: "hook-recursion",
      belief: "Defining a method inside method_added is always safe",
      correction: "The new definition fires method_added again. Use an instance variable flag or define the method before enabling the hook.",
    },
  ],

  sections: [
    {
      id: "mixin-hooks",
      title: "Hooks when a module joins",
      simpler: "A module can leave instructions saying: the moment you attach me to a class, do this setup. Ruby reads those instructions for you.",
      blocks: [
        text(
          "mixin-1",
          `A module can define \`self.included(base)\`, \`self.extended(base)\` or \`self.prepended(base)\`. Ruby calls the matching one with the receiving class or object.\n\nA common pattern is to include other modules or extend class methods from \`included\`. That is how a single \`include\` can install both instance and class behavior.\n\nHooks are ordinary singleton methods on the module. Call \`super\` when you are adding behavior to a hook that may also be defined elsewhere in the chain.`,
        ),
        {
          id: "mixin-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "One include installs both sides",
          source: `module Trackable
  def self.included(base)
    super
    base.extend(ClassMethods)
  end

  module ClassMethods
    def tracked_fields
      @tracked_fields ||= []
    end
  end

  def touch(field)
    self.class.tracked_fields << field
  end
end

class User
  include Trackable
end

User.new.touch(:name)
puts User.tracked_fields.inspect  # => [:name]`,
        },
        question(
          "q-mixin",
          "mixin-hooks",
          "What does self.included(base) receive?",
          { base: "The class or module that included it", instance: ["An instance of that class", "hooks-manual"], name: "A symbol with the module name" },
          "base",
          "Ruby passes the receiver of include as the argument.",
        ),
        question(
          "q-super",
          "super",
          "Why call super inside a hook?",
          { chain: "So other hooks in the chain still run", error: ["It is required syntax", "hook-recursion"], speed: "It skips later hooks" },
          "chain",
          "Hooks are methods and participate in lookup.",
        ),
      ],
    },
    {
      id: "inherited",
      title: "inherited watches subclasses",
      simpler: "A parent can keep a list of children without being told about each birth. Ruby calls the parent when a child class is created.",
      blocks: [
        text(
          "inherited-1",
          `\`Class#inherited(subclass)\` is a class method on the superclass. Ruby calls it when a subclass is created, passing that subclass.\n\nUse it for registries and default configuration. Do not use it to build the class itself — the class body has not run yet when the hook fires.\n\nCall \`super\` so a parent's own inherited hook also sees the new subclass.`,
        ),
        {
          id: "inherited-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A registry with no explicit registration",
          source: `class Job
  def self.inherited(subclass)
    super
    registry << subclass
  end

  def self.registry
    @registry ||= []
  end
end

class CleanupJob < Job; end
class ExportJob < Job; end

puts Job.registry.inspect  # => [CleanupJob, ExportJob]`,
        },
        realCase(
          "inherited-case",
          "The worker that never appeared",
          "A scheduler expected every Job subclass to register itself by calling a macro in each class body.",
          "One subclass forgot the macro and never ran, with no error at boot.",
          "Registration depended on a manual step inside the class body, which was easy to omit.",
          "The base class now uses inherited, so every subclass is present as soon as it is defined.",
        ),
        question(
          "q-inherited",
          "inherited",
          "When Ruby calls a superclass's inherited hook, what is the argument?",
          { child: "The new subclass", parent: ["The superclass", "inherited-instance"], symbol: "The subclass name as a string" },
          "child",
          "The hook receives the class object that was just created.",
        ),
      ],
    },
    {
      id: "method-added",
      title: "method_added and singleton_method_added",
      simpler: "A class can be told every time someone pins a new instruction on its wall. That is useful for checking names, but adding a new instruction while listening can start a loop.",
      blocks: [
        text(
          "method-added-1",
          `\`self.method_added(name)\` is a class method called when an instance method is defined in that class. \`self.singleton_method_added(name)\` fires for class methods and for singleton methods on any object.\n\nThe hook sees the method after it exists. It is used for deprecation checks, naming conventions and automatic metadata.\n\nIf the hook itself defines a method, that definition fires the hook again. Keep a flag while you define it, or install the generated method before turning the hook on.`,
        ),
        {
          id: "method-added-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A guarded hook that stamps names",
          source: `class Service
  def self.method_added(name)
    return if @installing
    super
    (@public_methods_seen ||= []) << name unless name == :initialize
  end

  def self.seen
    @public_methods_seen ||= []
  end
end

class Billing < Service
  def charge; end
end

puts Billing.seen.inspect  # => [:charge]`,
        },
        compare(
          "method-added-compare",
          `def self.method_added(name)
  define_method("#{name}_with_log") { send(name) }
end`,
          `def self.method_added(name)
  return if @installing
  @installing = true
  define_method("#{name}_with_log") { send(name) }
ensure
  @installing = false
end`,
          "The first defines a new method from inside the hook, which fires the hook again forever. The flag stops the recursion.",
        ),
        question(
          "q-added",
          "method-added",
          "method_added fires when:",
          { def: "An instance method is defined", call: ["A method is called", "hooks-manual"], include: "A module is included" },
          "def",
          "Use singleton_method_added for class methods.",
        ),
        question(
          "q-recursion",
          "guard",
          "A hook defines a method. Why can that loop forever?",
          { again: "The new definition fires the hook again", never: ["Hooks do not nest", "hook-recursion"], slow: "Ruby caches the hook" },
          "again",
          "Guard the definition with a flag.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "included to install class methods alongside a module's instance methods",
      "extended and prepended hooks for setup tied to those operations",
      "inherited for class registries and shared defaults",
      "method_added for naming checks and metadata",
      "super in hooks so ancestors keep their behavior",
    ],
    avoid: [
      "Doing heavy work in a hook that runs at class load time",
      "Defining methods inside method_added without a recursion guard",
      "Assuming inherited runs after the subclass body",
      "Using hooks to hide behavior that a reader should see in the class",
    ],
  },

  explain: {
    prompt: "List the common Ruby lifecycle hooks, explain what arguments they receive, and describe the recursion risk in method_added.",
    modelAnswer:
      "Ruby calls included, extended and prepended when a module is attached, passing the receiving class or object. Class#inherited is called on a superclass with the new subclass as its argument, before that subclass body runs. method_added fires on the class when an instance method is defined; singleton_method_added fires for class methods. These are normal methods, so calling super keeps ancestor hooks in the chain. If method_added defines a method, that definition fires method_added again, so I guard the definition with a flag. Hooks are best for small setup and metadata, not for hiding the main behavior of a class.",
  },

  reviewQuestions: [
    reviewQuestion("r-inc", "mixin-hooks", "included is called on:", { mod: "The module being included", klass: "The including class", obj: "An instance" }, "mod", "It receives the including class as its argument."),
    reviewQuestion("r-inh", "inherited", "inherited receives:", { child: "The new subclass", parent: "The superclass", nilv: "Nothing" }, "child", "It is a class method on the parent."),
    reviewQuestion("r-added", "method-added", "singleton_method_added watches:", { classmethods: "Class and singleton methods", instances: "Instance methods only", fields: "Variables" }, "classmethods", "method_added watches instance methods."),
    reviewQuestion("r-guard", "guard", "A guard is needed when a hook:", { defines: "Defines a method", reads: "Reads a constant", calls: "Calls super" }, "defines", "The definition re-triggers the hook."),
  ],

  summary: [
    "included, extended and prepended are module callbacks with the receiver as argument",
    "inherited is a superclass hook that receives the new subclass",
    "method_added sees new instance methods; singleton_method_added sees class methods",
    "Call super in hooks so ancestor behavior survives",
    "Defining a method inside method_added re-triggers it unless guarded",
    "Keep hook work small and visible",
  ],

  sources: [
    { label: "Ruby docs: Module#included", url: "https://docs.ruby-lang.org/en/4.0/Module.html#method-i-included" },
    { label: "Ruby docs: Module#extended", url: "https://docs.ruby-lang.org/en/4.0/Module.html#method-i-extended" },
    { label: "Ruby docs: Class#inherited", url: "https://docs.ruby-lang.org/en/4.0/Class.html#method-i-inherited" },
    { label: "Ruby docs: Module#method_added", url: "https://docs.ruby-lang.org/en/4.0/Module.html#method-i-method_added" },
  ],
};
