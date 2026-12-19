// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-lambdas",
  title: "Lambdas and functional interfaces",
  mystery: "The same arrow expression can be passed to two methods that expect different interfaces and behaves differently in each. The expression did not change. What supplied its type?",
  minutes: 30,
  lang: "java",
  requires: ["java-oop-basics", "java-interfaces"],

  shortAnswer:
    "A lambda is an instance of a functional interface: an interface with one abstract method. The target type comes from the parameter or variable, not from the lambda itself. Predicate tests, Function transforms, Consumer accepts without returning, and Supplier provides a value. A method reference is a shorter lambda that forwards to an existing method.",

  ideas: [
    { id: "target", text: "A lambda has no type of its own; the target functional interface supplies the parameter and return types" },
    { id: "functional", text: "A functional interface has one abstract method; default and static methods do not count" },
    { id: "builtins", text: "Predicate returns boolean, Function maps a value, Consumer returns void and Supplier takes no arguments" },
    { id: "capture", text: "A lambda can use effectively final locals; captured values are copied, and captured this keeps the outer object" },
    { id: "methods", text: "A method reference is shorthand for a lambda that only forwards to an existing method or constructor" },
  ],

  misconceptions: [
    {
      id: "lambda-object",
      belief: "A lambda expression creates a plain Object with a call method",
      correction: "It creates an instance of a functional interface chosen from the target type. Without a target type, a lambda cannot compile.",
    },
    {
      id: "mutate-capture",
      belief: "A lambda can increment a local variable captured from the enclosing method",
      correction: "Captured locals must be effectively final. Their value is copied into the lambda object; use a holder or a field when mutation is really needed.",
    },
    {
      id: "always-shorter",
      belief: "A method reference is always clearer than a lambda",
      correction: "It helps when the lambda only forwards. Expressions with logic or several arguments are often clearer as a lambda.",
    },
  ],

  sections: [
    {
      id: "target",
      title: "Target typing",
      simpler:
        "The arrow is a blank form with no name on it. The method you hand it to supplies the form, so the same marks can mean different things in different envelopes.",
      blocks: [
        text(
          "target-text",
          "A lambda expression has the form `(parameters) -> expression` or `(parameters) -> { statements }`. It does not declare a type. Java looks at where it is used and infers a **target type**: a functional interface.\n\nThat is why `x -> x > 0` can be a `Predicate<Integer>` in one place and a `Predicate<String>` elsewhere only if the body still compiles. The parameter's type comes from the interface method, and the return type comes from the body.\n\nWithout a target, such as in a bare variable declaration with `var`, the compiler cannot infer a type. Assign the lambda to a named functional interface first. A parameter list with one element may omit the parentheses, but keeping them is allowed and often clearer.",
        ),
        {
          id: "target-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "One expression, two target types",
          source: `Predicate<Integer> positive = x -> x > 0;
Function<Integer, Integer> doubled = x -> x * 2;

System.out.println(positive.test(3));   // prints: true
System.out.println(doubled.apply(3));   // prints: 6

// var mystery = x -> x > 0;  // compile error: no target type`,
        },
        question(
          "q-target",
          "target",
          "Where does a lambda parameter get its type?",
          {
            target: "From the functional interface it is assigned to",
            body: ["From the expression on the right", "lambda-object"],
            object: "From Object",
          },
          "target",
          "Lambdas are target typed; without a target they do not compile.",
        ),
      ],
    },
    {
      id: "functional",
      title: "Functional interfaces",
      simpler:
        "A functional interface is an invitation with exactly one required answer. Extra optional notes are allowed; the one required question makes it usable as a lambda.",
      blocks: [
        text(
          "functional-text",
          "A functional interface has exactly one abstract method. `@FunctionalInterface` asks the compiler to enforce that rule, so adding a second abstract method later fails at compile time.\n\nDefault methods and static methods do not count as abstract. Methods inherited from `Object`, such as `toString`, also do not count. An interface can therefore have several methods and still be functional.\n\nJava supplies common interfaces in `java.util.function`: `Predicate<T>`, `Function<T,R>`, `Consumer<T>`, `Supplier<T>`, plus primitive variants such as `IntPredicate` that avoid boxing. Define your own only when a named domain concept helps callers; otherwise use a built-in one.",
        ),
        question(
          "q-functional",
          "functional",
          "Which interface is functional?",
          {
            two: "interface A { void run(); default void go() {} }",
            no: ["interface B { void a(); void b(); }", "lambda-object"],
            obj: "interface C extends Object { String toString(); }",
          },
          "two",
          "A default method is not abstract, so A has one abstract method.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "builtins",
      title: "The four common shapes",
      simpler:
        "Four tools cover most cases: a yes/no test, a translation, an action with no result, and a source of values.",
      blocks: [
        text(
          "builtin-text",
          "`Predicate<T>` has `boolean test(T t)`. `Function<T,R>` has `R apply(T t)`. `Consumer<T>` has `void accept(T t)`. `Supplier<T>` has `T get()` and takes no argument. `BiFunction<T,U,R>` and `BiConsumer<T,U>` handle two inputs.\n\nThese interfaces also provide composition methods. `predicate.and(other)`, `predicate.or(other)` and `predicate.negate()` combine tests. `function.andThen(g)` applies this function then g; `function.compose(g)` applies g first. `Consumer.andThen` runs two actions in order.\n\nPay attention to eagerness: calling `andThen` builds a composed function, but nothing runs until `apply` is called. A `Supplier` is a standard way to defer expensive work until it is actually needed.",
        ),
        {
          id: "builtin-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Compose small functions instead of writing one large lambda",
          source: `import java.util.function.*;

Predicate<String> nonEmpty = s -> !s.isEmpty();
Predicate<String> shortName = s -> s.length() < 10;
System.out.println(nonEmpty.and(shortName).test("Ada"));  // prints: true

Function<String, String> trim = String::trim;
Function<String, Integer> length = String::length;
System.out.println(trim.andThen(length).apply("  Ada  ")); // prints: 3

Supplier<Long> now = System::currentTimeMillis;
// now.get() evaluates only when called`,
        },
        question(
          "q-builtins",
          "builtins",
          "Which interface has T get() and no parameters?",
          {
            supplier: "Supplier<T>",
            consumer: ["Consumer<T>", "lambda-object"],
            function: "Function<T,R>",
          },
          "supplier",
          "A supplier provides a value on demand.",
        ),
      ],
    },
    {
      id: "capture",
      title: "Capturing the surroundings",
      simpler:
        "A lambda takes a photograph of the local values it uses. It does not keep a live connection to the variables themselves.",
      blocks: [
        text(
          "capture-text",
          "A lambda may read local variables from the enclosing scope, but they must be **effectively final**: either declared final or never reassigned after the first value. The value is copied into the lambda object, because the lambda may run after the method has returned.\n\nA field is different. Reading `this.field` inside a lambda captures the enclosing object, not a copy of the field, so later changes are visible. That can keep the object alive longer than intended when the lambda is stored somewhere long-lived.\n\nTo accumulate a value, use a mutable holder such as an array or an `AtomicInteger`, or better, reduce with a stream. Reaching for a holder is often a sign that a loop or a reduction would express the intent more clearly.",
        ),
        realCase(
          "capture-case",
          "The counter that never incremented",
          "A developer wrote a lambda that incremented a local int counter for each processed item. The code would not compile, so they wrapped the increment in a try block and ignored the error.",
          "The count stayed at zero and the metrics were meaningless.",
          "Captured locals are effectively final; the increment was not legal. The workaround hid the compiler's correct objection.",
          "Use a stream count, a long accumulator, or an AtomicInteger when the lambda truly needs shared mutable state.",
        ),
        question(
          "q-capture",
          "capture",
          "Why must a captured local be effectively final?",
          {
            copy: "Its value is copied into the lambda object, which may outlive the method",
            speed: ["Final variables are faster", "mutate-capture"],
            syntax: "Java requires final on every local",
          },
          "copy",
          "The compiler forbids reassignment because the lambda holds a copy, not the variable.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "methods",
      title: "Method references",
      simpler:
        "When the arrow's only job is to call an existing method by name, you can write just the name and let Java work out the arguments.",
      blocks: [
        text(
          "method-text",
          "A method reference uses `::`. There are four forms: `Class::staticMethod`, `object::instanceMethod`, `Class::instanceMethod` where the receiver becomes the first lambda parameter, and `Class::new` for a constructor.\n\n`String::length` is short for `s -> s.length()`. `System.out::println` is short for `x -> System.out.println(x)`. `ArrayList::new` is a supplier of lists. Which form applies is resolved from the target type, the same way a lambda is typed.\n\nUse a method reference when it is shorter and equally clear. A lambda with filtering logic, several steps or explicit arguments is usually easier to read than a method reference with hidden argument placement.",
        ),
        compare(
          "method-compare",
          `names.stream().filter(s -> s.isEmpty()).forEach(s -> System.out.println(s));`,
          `names.stream().filter(String::isEmpty).forEach(System.out::println);`,
          "Both work; the method references remove a lambda that only forwards its argument.",
        ),
        realCase(
          "method-case",
          "The method reference that changed meaning",
          "A developer replaced `s -> s.trim().length()` with `String::length` for readability.",
          "Validation started rejecting inputs with leading spaces that had previously passed.",
          "The method reference dropped the trim step; it did not just rename the lambda.",
          "Keep a lambda when it does more than forward, and review behaviour rather than line length when refactoring.",
        ),
        question(
          "q-method",
          "methods",
          "What is String::length equivalent to?",
          {
            lambda: "s -> s.length()",
            static: ["new String() then length()", "always-shorter"],
            supplier: "() -> new String()",
          },
          "lambda",
          "The receiver becomes the lambda's first parameter.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "built-in functional interfaces from java.util.function",
      "@FunctionalInterface on your own single-method contracts",
      "method references when a lambda only forwards a call",
    ],
    avoid: [
      "lambdas without a target type",
      "capturing a mutable local to accumulate a result",
      "custom functional interfaces where a built-in one exists",
    ],
  },

  explain: {
    prompt: "Explain target typing, what makes an interface functional, the four common function shapes and when a method reference is appropriate.",
    modelAnswer:
      "A lambda has no type of its own. The parameter or variable it is assigned to supplies a functional interface, which determines the parameter and return types. A functional interface has one abstract method; default, static and Object methods do not count. The common shapes are Predicate for a boolean test, Function for a transformation, Consumer for a void action and Supplier for a value with no input. Lambdas can capture effectively final locals because the value is copied into the generated object, but capturing this keeps the outer instance alive. Method references such as String::length are shorthand for a lambda that only forwards to an existing method, and they are resolved from the target type as well.",
  },

  reviewQuestions: [
    reviewQuestion("r-target", "target", "What gives a lambda its parameter types?", { target: "The target functional interface", body: ["The lambda body", "lambda-object"], name: "Its variable name" }, "target", "Without a target type, a lambda does not compile."),
    reviewQuestion("r-func", "functional", "How many abstract methods may a functional interface have?", { one: "One", two: ["Two", "lambda-object"], any: "Any number" }, "one", "Default and static methods are not abstract."),
    reviewQuestion("r-shape", "builtins", "Which interface models 'void accept(T t)'?", { consumer: "Consumer<T>", supplier: ["Supplier<T>", "lambda-object"], predicate: "Predicate<T>" }, "consumer", "Consumer performs an action with no result."),
    reviewQuestion("r-ref", "methods", "Which method reference is a supplier of lists?", { ctor: "ArrayList::new", instance: ["list::size", "always-shorter"], staticm: "Integer::parseInt" }, "ctor", "A constructor reference has no parameters and returns a new object."),
  ],

  summary: [
    "A lambda is typed by its target functional interface",
    "A functional interface has exactly one abstract method",
    "Predicate tests, Function maps, Consumer acts, Supplier provides",
    "Captured locals must be effectively final; their values are copied",
    "Method references shorten a lambda that only forwards a call",
  ],

  sources: [
    { label: "Oracle: Lambda Expressions", url: "https://docs.oracle.com/javase/tutorial/java/javaOO/lambdaexpressions.html" },
    { label: "Oracle: java.util.function", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/function/package-summary.html" },
    { label: "dev.java: Lambdas", url: "https://dev.java/learn/lambda-expressions/" },
    { label: "OpenJDK: JEP 126 Lambda Expressions", url: "https://openjdk.org/jeps/126" },
  ],
};
