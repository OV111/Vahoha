import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-method-lookup",
  title: "Method lookup: ancestors, singleton classes, mixins and super",
  mystery: "Two modules define the same method. Including one loses to the class's own method, prepending the other wins, and a third definition works only on one object. How does Ruby decide?",
  minutes: 35,
  lang: "ruby",
  requires: ["ruby-object-model-basics", "ruby-blocks"],

  shortAnswer:
    "Ruby searches a receiver's singleton class first, then its class, then included modules, then the superclass and its modules, ending at Object, Kernel and BasicObject. include puts a module below the class, extend puts it on the singleton class so its methods become class methods, and prepend puts it above the class. super continues the search at the next entry.",

  ideas: [
    { id: "ancestors", text: "Lookup walks singleton class, class, included modules, superclass, Object, Kernel, BasicObject" },
    { id: "singleton", text: "Every object has a hidden singleton class holding methods defined on that object alone" },
    { id: "include", text: "include inserts a module into the instance lookup chain below the class" },
    { id: "prepend", text: "prepend inserts a module above the class, so its method runs first and can call super" },
    { id: "super", text: "super calls the next method in the chain; super() passes no arguments and super(args) passes new ones" },
  ],

  misconceptions: [
    {
      id: "modules-replace-super",
      belief: "Including a module removes the superclass from the lookup path",
      correction: "The module sits between the class and the superclass. The superclass and its ancestors are still searched afterward.",
    },
    {
      id: "module-always-wins",
      belief: "A method in an included module always overrides a method in the class",
      correction: "The class's own method wins with include. Use prepend to place the module ahead of the class, or call super from the class method.",
    },
    {
      id: "super-everything",
      belief: "super calls every ancestor method at once",
      correction: "It calls the next entry in the chain. That method may call super itself, which continues the walk.",
    },
  ],

  sections: [
    {
      id: "ancestors",
      title: "The lookup path you can print",
      simpler:
        "Ruby follows a fixed list of places to look for a method. You can ask any class to print that list, in the exact order it searches.",
      blocks: [
        text(
          "ancestors-1",
          `When you call \`obj.foo\`, Ruby walks one chain: the object's **singleton class** if it has one, then the object's class, then modules included in that class, then the superclass and its modules, and finally \`Object\`, \`Kernel\` and \`BasicObject\`.\n\n\`Class#ancestors\` prints that chain for a class. The first entry that defines the method wins.\n\nThe last two entries explain why \`puts\`, \`class\` and \`==\` work on almost everything: they come from Kernel and BasicObject, not from your class.`,
        ),
        {
          id: "ancestors-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "The printed list is the search order",
          source: `module Loggable
  def label
    "logged"
  end
end

class Base
  def label
    "base"
  end
end

class Child < Base
  include Loggable
end

puts Child.ancestors.inspect
# => [Child, Loggable, Base, Object, Kernel, BasicObject]
puts Child.new.label   # => "logged"`,
        },
        question(
          "q-ancestors",
          "ancestors",
          "In [Child, Loggable, Base, Object, Kernel, BasicObject], which method wins for Child.new.label?",
          {
            loggable: "The first entry that defines label, here Loggable",
            base: ["Base, because it is the superclass", "modules-replace-super"],
            object: "Object, because it is last",
          },
          "loggable",
          "Ruby takes the first definition in the chain.",
        ),
      ],
    },
    {
      id: "singleton",
      title: "Singleton classes: methods for one object",
      simpler:
        "Most objects share their class's instruction book. An object can also carry its own tiny private book with instructions that apply only to it.",
      blocks: [
        text(
          "singleton-1",
          `Every object has a singleton class, sometimes called its eigenclass. \`def obj.foo\` defines a method there, so only that object answers \`foo\`.\n\nClass methods are the same idea: \`def self.build\` inside a class defines \`build\` in the singleton class of the class. That is why a class method is not available to instances.\n\nClass-level macros such as \`attr_accessor\` and \`validates\` are ordinary methods on the singleton class, which is why they are available in a class body.`,
        ),
        {
          id: "singleton-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "One object gets its own method",
          source: `obj = Object.new
other = Object.new

def obj.greet
  "only for obj"
end

puts obj.greet                  # => "only for obj"
puts other.respond_to?(:greet)  # => false

class Widget
  def self.build
    new
  end
end

puts Widget.singleton_class.instance_methods(false).include?(:build)
# => true`,
        },
        question(
          "q-singleton",
          "singleton",
          "Where does def object.hello live?",
          {
            eigen: "In the object's singleton class",
            class: ["In the object's class, for all instances", "modules-replace-super"],
            global: "As a global function",
          },
          "eigen",
          "A singleton class holds methods for exactly that object.",
        ),
      ],
    },
    {
      id: "mixins",
      title: "include, extend and prepend",
      simpler:
        "A module is a bundle of methods. You can put it under your own methods, attach it to the object itself, or put it in front of your methods so it gets the first turn.",
      blocks: [
        text(
          "mixins-1",
          `\`include Mod\` adds Mod to the instance lookup chain, after the class itself. \`extend Mod\` adds it to the singleton class, so its methods become available on that object — commonly used to add class methods.\n\n\`prepend Mod\`, added in Ruby 2.0, puts Mod before the class. A prepended method can do work and then call \`super\` to run the class's original method. This is the safe way to wrap behavior without replacing the method.\n\nAll three insert the module into the same chain; only the position changes.`,
        ),
        {
          id: "mixins-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "One module, three positions",
          source: `module Tag
  def tag
    "module"
  end
end

class Included
  include Tag
end

class Extended
  extend Tag
end

class Prepended
  prepend Tag
  def tag
    "class"
  end
end

puts Included.new.tag      # => "module"
puts Extended.tag          # => "module"
puts Extended.new.respond_to?(:tag)  # => false
puts Prepended.new.tag     # => "module"`,
        },
        compare(
          "mixins-compare",
          `module Trace
  def run
    puts "before"
    super
  end
end

class Job
  def run
    puts "work"
  end
end`,
          `module Trace
  def run
    puts "before"
    super
  end
end

class Job
  prepend Trace
  def run
    puts "work"
  end
end`,
          "On the left, include puts Trace below Job, so Job#run never calls Trace and super has nowhere to go. On the right, prepend lets Trace wrap the original method.",
        ),
        question(
          "q-extend",
          "include",
          "Which call makes a module's methods available on the class object itself?",
          { extend: "extend", include: ["include", "module-always-wins"], prepend: "prepend" },
          "extend",
          "extend adds the module to the singleton class of the receiver.",
        ),
        question(
          "q-prepend",
          "prepend",
          "Why does a prepended module's method see the class's original method through super?",
          {
            before: "It sits before the class in the lookup chain",
            after: ["It sits after the class", "module-always-wins"],
            copy: "It copies the class body",
          },
          "before",
          "prepend (Ruby 2.0+) places the module ahead of the class.",
          { difficulty: 2 },
        ),
        realCase(
          "mixins-case",
          "The wrapper that was never called",
          "A team added a Trace module with super to log job runs and used include to install it.",
          "No log lines appeared, and one run raised NoMethodError for super.",
          "include placed Trace below the class method, so the class method ran first and there was no next entry for super.",
          "The module was installed with prepend, and a test checks that the original method still runs once.",
        ),
      ],
    },
    {
      id: "super",
      title: "super continues the chain",
      simpler:
        "super means 'do the same thing as the next place in the instruction list'. You can pass along the same notes, different notes, or no notes at all.",
      blocks: [
        text(
          "super-1",
          `Bare \`super\` forwards the current method's arguments unchanged. \`super()\` forwards none. \`super(a, b)\` forwards exactly what you list.\n\nSuper is not limited to inheritance: it continues through included and prepended modules too, because all of them live in the same chain. If a method calls super at the end of the chain, Ruby raises \`NoMethodError\`.\n\nA common pattern is to transform the result: call super, then adjust what it returned. This preserves behavior added higher in the chain.`,
        ),
        {
          id: "super-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Three forms of super",
          source: `class Parent
  def speak(word = "hi")
    "parent: #{word}"
  end
end

class Child < Parent
  def speak(word = "hi")
    super + " + child"
  end

  def silent
    super()
  end
end

c = Child.new
puts c.speak("yo")   # => "parent: yo + child"
puts c.silent        # => "parent: hi" (Parent's default applies)`,
        },
        question(
          "q-super",
          "super",
          "What is the difference between super and super() in a method with one argument?",
          {
            args: "super forwards the argument; super() forwards none",
            same: ["They are identical", "super-everything"],
            error: "super() is a syntax error",
          },
          "args",
          "Bare super forwards current arguments; parentheses mean an explicit, empty argument list.",
        ),
        realCase(
          "super-case",
          "The override that dropped the parent's work",
          "A subclass overrode a serializer's call method to add a field.",
          "Responses lost the parent's error handling, and malformed records returned partial data.",
          "The override rebuilt the result from scratch instead of calling super, so the parent's guard clauses never ran.",
          "The method now calls super first and merges the extra field into the returned hash.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Print ancestors when you need to know which definition wins",
      "include for instance methods shared across classes",
      "extend for class-level methods on one object or class",
      "prepend (Ruby 2.0+) to wrap an existing method and call super",
      "super to extend behavior instead of replacing it",
    ],
    avoid: [
      "Assuming an included module beats the class's own method",
      "expect extend to add instance methods to objects of the class",
      "Calling super when no next method exists",
      "Replacing a method body when you only meant to adjust its result",
    ],
  },

  explain: {
    prompt: "Walk through the method lookup path, explain singleton classes, compare include, extend and prepend, and describe what super does.",
    modelAnswer:
      "Ruby searches the receiver's singleton class first, then its class, then included modules, then the superclass and its modules, ending at Object, Kernel and BasicObject. Class#ancestors prints that order. Every object has a singleton class for methods defined on that object alone; class methods such as self.build live in the singleton class of the class. include inserts a module below the class, extend inserts it into the singleton class so its methods become class methods, and prepend, added in Ruby 2.0, inserts it above the class. That last position is what lets a prepended method wrap the original and call super. Bare super forwards the current arguments, super() forwards none, and super(a, b) forwards what you list. It continues through the same chain, so it also works with modules.",
  },

  reviewQuestions: [
    reviewQuestion("r-first", "ancestors", "Lookup starts at:", { eigen: "The receiver's singleton class", object: "Object", parent: "The superclass" }, "eigen", "Then the class and the rest of the ancestors."),
    reviewQuestion("r-single", "singleton", "def self.build inside a class defines a method on:", { eigen: "The class's singleton class", instances: "All instances", module: "Included modules" }, "eigen", "That is why instances do not have it."),
    reviewQuestion("r-extend", "include", "extend adds a module's methods to:", { singleton: "The receiver's singleton class", instances: "Every instance", subclass: "Every subclass" }, "singleton", "Extending a class adds class methods."),
    reviewQuestion("r-prepend", "prepend", "prepend was introduced in:", { v20: "Ruby 2.0", v30: "Ruby 3.0", v10: "Ruby 1.9" }, "v20", "It inserts the module before the class in the chain."),
    reviewQuestion("r-super", "super", "super() passes:", { none: "No arguments", all: "All current arguments", first: "Only the first argument" }, "none", "Bare super passes all current arguments."),
  ],

  summary: [
    "Lookup order is singleton class, class, included modules, superclass, Object, Kernel, BasicObject",
    "Class#ancestors prints the chain in search order",
    "A singleton class holds methods for one object; class methods live there too",
    "include goes below the class, extend onto the singleton class, prepend above the class",
    "prepend arrived in Ruby 2.0 and lets a module wrap the original method",
    "super continues at the next entry; super() passes no arguments",
  ],

  sources: [
    { label: "Ruby docs: Module#ancestors", url: "https://docs.ruby-lang.org/en/4.0/Module.html#method-i-ancestors" },
    { label: "Ruby docs: Module#include", url: "https://docs.ruby-lang.org/en/4.0/Module.html#method-i-include" },
    { label: "Ruby docs: Module#prepend", url: "https://docs.ruby-lang.org/en/4.0/Module.html#method-i-prepend" },
    { label: "Ruby syntax: modules and classes", url: "https://docs.ruby-lang.org/en/4.0/syntax/modules_and_classes_rdoc.html" },
  ],
};
