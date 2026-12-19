import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-procs-lambdas",
  title: "Procs, lambdas, Method objects and currying",
  mystery: "A callback stored in a job queue crashes with LocalJumpError hours after it was created. The same code as a lambda would not. What does a return inside each one actually return from?",
  minutes: 30,
  lang: "ruby",
  requires: ["ruby-blocks", "ruby-object-model-basics"],

  shortAnswer:
    "A proc with a return exits the method where it was created; a lambda's return exits only the lambda. Lambdas check arity, procs do not: a proc fills missing arguments with nil and ignores extras. method(:name) returns a Method bound to its receiver, and curry turns a multi-argument callable into one that takes arguments a step at a time.",

  ideas: [
    { id: "proc-return", text: "A proc's return targets the method that created it; called later, it can raise LocalJumpError" },
    { id: "lambda-return", text: "A lambda's return exits the lambda itself, so it is safe to store and call later" },
    { id: "arity", text: "Lambdas enforce arity; procs fill missing arguments with nil and drop extras" },
    { id: "method-object", text: "method(:name) returns a Method bound to a receiver; &method(:name) passes it as a block" },
    { id: "curry", text: "curry builds a callable that accepts arguments one step at a time until its arity is met" },
  ],

  misconceptions: [
    {
      id: "same-thing",
      belief: "Procs and lambdas differ only in how they are written",
      correction: "They differ in return semantics and argument checking. Those differences decide which one is safe to store or pass around.",
    },
    {
      id: "lambda-speed",
      belief: "Lambdas are faster than procs",
      correction: "The difference is semantics, not speed. Choose by return behavior and arity rules, then make the code clear.",
    },
    {
      id: "method-detached",
      belief: "method(:foo) returns a function detached from its object",
      correction: "It returns a Method bound to that receiver, with self fixed. UnboundMethod exists when you need to rebind it to another object.",
    },
  ],

  sections: [
    {
      id: "returns",
      title: "Where does return go?",
      simpler:
        "A proc's return is a note addressed to the method that wrote it. A lambda's return is addressed to the lambda itself. If the original method has already gone home, the note has nowhere to go.",
      blocks: [
        text(
          "returns-1",
          `A **proc** made with \`proc {}\`, \`Proc.new {}\` or a bare block treats \`return\` as a return from the enclosing method. If that method has already finished when the proc runs, Ruby raises \`LocalJumpError\`.\n\nA **lambda** made with \`-> {}\` or \`lambda {}\` treats \`return\` as a return from the lambda itself. The call simply produces that value and the enclosing method keeps going.\n\nThis is the reason to prefer a lambda for a callback you store, pass through a queue or invoke from another thread.`,
        ),
        {
          id: "returns-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Same return keyword, different destination",
          source: `def with_proc
  p = proc { return "left the method" }
  p.call
  "after the call"
end

def with_lambda
  l = -> { return "left the lambda" }
  l.call
  "after the call"
end

puts with_proc     # => "left the method"
puts with_lambda   # => "after the call"`,
        },
        question(
          "q-return",
          "proc-return",
          "A proc with a return is called after its defining method has finished. What happens?",
          {
            error: "LocalJumpError",
            value: ["It returns the value normally", "same-thing"],
            exit: "It exits the whole program",
          },
          "error",
          "The return still targets the defining method, which no longer has a frame to return from.",
        ),
        realCase(
          "returns-case",
          "The callback that woke up too late",
          "A retry queue stored a block with return in it and called it from a worker after the request had finished.",
          "Retries failed with LocalJumpError, and the job was marked dead after three attempts.",
          "The block was a proc, so its return targeted a request method whose stack frame was gone.",
          "The callback became a lambda with no return, and the worker now checks the callable's arity at enqueue time.",
        ),
      ],
    },
    {
      id: "arity",
      title: "Strict lambdas, forgiving procs",
      simpler:
        "A lambda is a strict waiter: it insists on exactly the ordered dishes on the ticket. A proc is relaxed: missing dishes become empty plates and extra ones are ignored.",
      blocks: [
        text(
          "arity-1",
          `A lambda checks arguments like a method. Too few or too many raises \`ArgumentError\`.\n\nA proc does not. Missing arguments become \`nil\`; extra arguments are discarded. That makes procs convenient for callbacks with optional context, but it hides mistakes when the arguments carry meaning.\n\nYou can ask a callable how many arguments it expects with \`lambda.arity\` or \`proc.arity\`. Block parameters with defaults produce a negative arity such as \`-2\`, meaning two required arguments.`,
        ),
        {
          id: "arity-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "One call, two rules",
          source: `loose = proc { |a, b| p [a, b] }
loose.call(1)          # => [1, nil]
loose.call(1, 2, 3)    # => [1, 2]

strict = ->(a, b) { [a, b] }
strict.call(1, 2)      # => [1, 2]
strict.call(1)         # => ArgumentError

puts strict.arity      # => 2`,
        },
        compare(
          "arity-compare",
          `callback = proc { |user| send_email(user) }
callback.call`,
          `callback = ->(user) { send_email(user) }
callback.call`,
          "The proc sends email to nil. The lambda fails immediately with ArgumentError, which is easier to trace.",
        ),
        question(
          "q-arity",
          "arity",
          "A proc declared with two parameters is called with one. What is the second parameter?",
          { nilvalue: "nil", error: ["ArgumentError", "lambda-speed"], default: "The last argument repeated" },
          "nilvalue",
          "Procs do not enforce arity; missing parameters are nil.",
        ),
      ],
    },
    {
      id: "method-object",
      title: "Method objects keep their receiver",
      simpler:
        "You can wrap a named method into an object, like putting a labelled button in a box. It remembers which machine it belongs to, so pressing it uses that machine's settings.",
      blocks: [
        text(
          "method-1",
          `\`obj.method(:name)\` returns a \`Method\` object bound to \`obj\`. Calling it later keeps that receiver, so its \`self\` and instance variables are the original object's.\n\nPassing \`&obj.method(:name)\` to an iterator uses the method as the block. This is the clean way to turn a named method into a callback without writing \`{ |x| obj.name(x) }\`.\n\nFor a method you want to attach to a different object, there is \`UnboundMethod\` with \`bind\`; the ordinary \`method\` call is already bound.`,
        ),
        {
          id: "method-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "The receiver travels with the Method",
          source: `class Greeter
  def initialize(prefix)
    @prefix = prefix
  end

  def greet(name)
    "#{@prefix}, #{name}!"
  end
end

greeter = Greeter.new("Hi")
m = greeter.method(:greet)
puts m.call("Ada")   # => "Hi, Ada!"
puts %w[Ada Grace].map(&greeter.method(:greet))
# => ["Hi, Ada!", "Hi, Grace!"]`,
        },
        question(
          "q-method",
          "method-object",
          "What does greeter.method(:greet) remember?",
          {
            receiver: "The receiver greeter and its instance variables",
            name: ["Only the method name", "method-detached"],
            class: "Only the class",
          },
          "receiver",
          "A Method is bound to the object it came from.",
        ),
      ],
    },
    {
      id: "curry",
      title: "Curry for partial application",
      simpler:
        "A vending machine that takes one coin at a time and remembers how many you have put in. When it has enough, it gives you the drink.",
      blocks: [
        text(
          "curry-1",
          `\`callable.curry\` returns a lambda that accepts fewer arguments than the original needs. Each call pins one argument and returns the next lambda, until the arity is satisfied and the original body runs.\n\nCurrying is useful when a general function needs a fixed part at many call sites: a base URL, a tax rate, a user id. It works on lambdas, procs and Method objects.\n\nDo not confuse it with calling the function with no arguments: \`curried.call\` still waits for the first argument and returns another callable.`,
        ),
        {
          id: "curry-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Pin one argument, reuse the rest",
          source: `add = ->(a, b) { a + b }
inc = add.curry[1]

puts inc.call(5)          # => 6
puts [1, 2, 3].map(&inc)  # => [2, 3, 4]

combine = ->(a, b, c) { a + b + c }
puts combine.curry[1][2][3]  # => 6
puts inc.arity            # => 1`,
        },
        question(
          "q-curry",
          "curry",
          "What does add.curry[1] return when add takes two arguments?",
          {
            lambda: "A lambda waiting for the remaining argument",
            number: ["The number 1", "same-thing"],
            call: "The result of add(1, nil)",
          },
          "lambda",
          "Curry pins one argument and returns the next callable.",
        ),
        realCase(
          "curry-case",
          "The config that was never applied",
          "A team built API clients with endpoint.curry[base_url] and stored the result in a config hash.",
          "Requests went to a relative path because the config held a lambda, not a built client.",
          "Currying stops one argument short of the original arity; the final argument was still missing.",
          "The config now stores the fully applied client and a test asserts that it responds to the request method.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Lambdas for callbacks you store, queue or call later",
      "Procs when optional or extra arguments are intentionally tolerated",
      "&method(:name) to pass an existing method as a block",
      "curry when many call sites fix the same leading argument",
    ],
    avoid: [
      "return inside a proc that may outlive its defining method",
      "Relying on a proc's silent nil filling when the argument carries meaning",
      "curry when a normal default argument or keyword argument is clearer",
      "Expecting a Method to be unbound; it keeps its receiver",
    ],
  },

  explain: {
    prompt: "Compare proc and lambda return behavior and arity rules, explain Method objects, and describe what curry gives you.",
    modelAnswer:
      "A proc made from a block treats return as a return from the method where it was created. If that frame is gone, calling it raises LocalJumpError. A lambda's return exits only the lambda, which is why lambdas are safer for stored callbacks. Lambdas also enforce arity like methods, while procs fill missing parameters with nil and ignore extras; that can hide mistakes. method(:name) returns a Method bound to its receiver, so self and the instance variables stay with the original object, and &method(:name) passes it as a block. Currying returns a callable that pins arguments one at a time until the original arity is met, which is handy when many call sites fix the same leading argument.",
  },

  reviewQuestions: [
    reviewQuestion("r-return", "lambda-return", "A lambda's return exits:", { itself: "The lambda", defining: "The defining method", program: "The program" }, "itself", "That makes lambdas safe to store."),
    reviewQuestion("r-arity", "arity", "Calling a two-parameter proc with one argument gives:", { nilv: "nil for the second parameter", err: "ArgumentError", skip: "The call is skipped" }, "nilv", "Procs do not check arity."),
    reviewQuestion("r-method", "method-object", "A Method object is bound to:", { receiver: "Its receiver", class: "Its class only", nothing: "Nothing" }, "receiver", "self is fixed to that object."),
    reviewQuestion("r-curry", "curry", "curried.call with too few arguments returns:", { nextlambda: "Another callable", result: "The final result", err: "An error" }, "nextlambda", "Curry waits until the arity is satisfied."),
  ],

  summary: [
    "A proc's return targets its defining method; a lambda's return targets the lambda",
    "Stored callbacks with return should be lambdas",
    "Lambdas check arity; procs use nil for missing arguments and drop extras",
    "method(:name) returns a Method bound to its receiver",
    "&method(:name) passes that Method as a block",
    "curry pins arguments one step at a time until the callable can run",
  ],

  sources: [
    { label: "Ruby docs: Proc", url: "https://docs.ruby-lang.org/en/4.0/Proc.html" },
    { label: "Ruby docs: Method", url: "https://docs.ruby-lang.org/en/4.0/Method.html" },
    { label: "Ruby docs: Proc#curry", url: "https://docs.ruby-lang.org/en/4.0/Proc.html#method-i-curry" },
    { label: "Ruby syntax: lambdas", url: "https://docs.ruby-lang.org/en/4.0/syntax/methods_rdoc.html" },
  ],
};
