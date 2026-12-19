// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-interfaces",
  title: "Interfaces, abstract classes and nested classes",
  mystery: "An anonymous inner class keeps an Activity alive after the activity is destroyed. The field looks harmless. What is the object still holding?",
  minutes: 30,
  lang: "java",
  requires: ["java-oop-basics"],

  shortAnswer:
    "An interface is a role a class can play, with abstract methods and optional default implementations; a class can implement many. An abstract class shares state and partial behaviour, and a class can extend only one. A static nested class is independent, while an inner class holds a reference to the outer instance.",

  ideas: [
    { id: "interface", text: "An interface declares a role with abstract methods, default methods and constants; a class implements many" },
    { id: "abstract", text: "An abstract class shares fields and partial implementation, but a subclass can extend only one" },
    { id: "choice", text: "Use an interface for a capability and an abstract class when subclasses share state or a template" },
    { id: "nested", text: "A static nested class is independent; a non-static inner class holds a reference to the outer object" },
    { id: "capture", text: "Inner and anonymous classes capture their surroundings, which can keep objects alive longer than intended" },
  ],

  misconceptions: [
    {
      id: "interface-state",
      belief: "Interfaces cannot contain any implementation",
      correction: "Since Java 8 an interface can have default and static methods, and since Java 9 private helper methods. It still cannot hold instance state.",
    },
    {
      id: "many-abstract",
      belief: "A class can extend several abstract classes",
      correction: "A class extends one class, abstract or not. Multiple type inheritance is only available through interfaces.",
    },
    {
      id: "nested-static",
      belief: "A nested class always holds a reference to the outer object",
      correction: "Only a non-static inner class does. A static nested class behaves like a normal class with a namespaced name.",
    },
  ],

  sections: [
    {
      id: "interfaces",
      title: "What an interface promises",
      simpler:
        "An interface is a job description. Any object that can do the job can be handed to code that only cares about the job.",
      blocks: [
        text(
          "interface-text",
          "An interface declares a set of methods a class promises to provide. A class implements the interface with `implements` and can implement several interfaces at once, which is how Java models multiple roles.\n\nA method in an interface is abstract unless it has a `default` or `static` body. A default method gives a usable implementation that an implementing class may override. Private interface methods, added in Java 9, let default methods share helper code without exposing it.\n\nFields in an interface are always `public static final`, even if those words are omitted: they are constants, not per-object state. An interface cannot be instantiated. Since Java 17, `sealed` interfaces can restrict which classes may implement them.",
        ),
        {
          id: "interface-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "A default method supplies behaviour; the class supplies the rest",
          source: `interface Named {
    String name();
    default String greet() { return "Hello, " + name(); }
}

class User implements Named {
    public String name() { return "Ada"; }
}

Named n = new User();
System.out.println(n.greet());  // prints: Hello, Ada`,
        },
        question(
          "q-interface",
          "interface",
          "Which statement about interfaces is true in Java 21?",
          {
            default: "An interface can have default and static methods",
            state: ["An interface holds instance fields", "interface-state"],
            one: ["A class can implement only one interface", "many-abstract"],
          },
          "default",
          "Default methods carry implementation; instance state still belongs to classes.",
        ),
      ],
    },
    {
      id: "abstract-vs-interface",
      title: "Abstract class or interface",
      simpler:
        "An abstract class is a half-finished house with walls already built. An interface is a list of rooms the house must contain, regardless of how it is built.",
      blocks: [
        text(
          "abstract-text",
          "An `abstract` class can hold fields, constructors and implemented methods alongside abstract methods. It is useful when subclasses share state or follow a template that fixes most of the work.\n\nThe constraints decide the choice. A class can extend only one abstract class, so using one consumes the single inheritance slot. A class can implement many interfaces, so interfaces describe capabilities such as `Comparable` or `AutoCloseable` that can be combined freely.\n\nA common pattern is an interface for the contract and an abstract base class for shared implementation. Callers depend on the interface; implementations reuse the base class if it helps. If the only shared code is a small default behaviour, put it in the interface instead.",
        ),
        compare(
          "abstract-compare",
          `abstract class Repository {
    protected final DataSource ds;   // shared state
    abstract void save(Entity e);
}`,
          `interface Savable {
    void save(Entity e);
    default void saveAll(List<Entity> items) {
        items.forEach(this::save);
    }
}`,
          "The abstract class shares a field and a constructor; the interface shares only behaviour and can be combined with other roles.",
        ),
        question(
          "q-choice",
          "choice",
          "Several unrelated classes need the same small default behaviour. Which fits best?",
          {
            iface: "An interface with a default method",
            abstract: ["An abstract base class with a field", "many-abstract"],
            extend: "Copy the method into each class",
          },
          "iface",
          "An interface can be added to any class without using its one superclass slot.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "nested",
      title: "Nested and inner classes",
      simpler:
        "A static nested class is a neighbour who lives in the same building but has their own keys. An inner class is a roommate who always knows where the roommate is.",
      blocks: [
        text(
          "nested-text",
          "A class declared inside another class is **nested**. If it is declared `static`, it has no link to an instance of the outer class; it is only namespaced, for example `Outer.Helper`.\n\nWithout `static`, it is an **inner** class. Each instance is tied to one outer instance and can read its fields and methods directly, because the JVM passes a reference to that outer object into the constructor.\n\nA local class is declared inside a method, and an anonymous class is an expression such as `new Runnable() { ... }`. Both can capture local variables; those variables must be effectively final, because the value is copied into the generated class. Java 21 still requires that for anonymous and local classes. Lambdas relax the type requirement but have the same capture rule.",
        ),
        {
          id: "nested-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "The inner class reads the outer field; the static one cannot",
          source: `class Outer {
    private int count = 3;

    static class Helper {
        int twice(int n) { return n * 2; }  // no Outer instance
    }

    class Inner {
        int next() { return count + 1; }   // reads Outer.this.count
    }
}

Outer o = new Outer();
System.out.println(new Outer.Helper().twice(4));  // prints: 8
System.out.println(o.new Inner().next());         // prints: 4`,
        },
        question(
          "q-nested",
          "nested",
          "Which kind of nested class has no reference to an outer instance?",
          {
            static: "A static nested class",
            inner: ["An inner class", "nested-static"],
            anon: "An anonymous class",
          },
          "static",
          "Only non-static inner, local and anonymous classes capture the enclosing instance.",
        ),
      ],
    },
    {
      id: "capture",
      title: "Captured references and lifetime",
      simpler:
        "If you hand someone a note that says where you live, they can come back long after you wanted to leave. A captured reference works the same way.",
      blocks: [
        text(
          "capture-text",
          "An inner class stores a reference to its outer object. If something else keeps the inner object, the outer object stays reachable too, along with everything it references. That is how a short callback can hold a whole screen or service in memory.\n\nAnonymous classes used as listeners are the usual case: register one on a long-lived object and it stays registered until it is removed. Keep the callback small, or use a static nested class that receives only the values it needs.\n\nThe rule is the same for lambdas. Capturing `this` inside a lambda captures the enclosing object, even when the code only reads one field. Copy the field into a local variable when the lambda should not hold the whole object.",
        ),
        realCase(
          "capture-case",
          "The listener that kept a screen alive",
          "A screen registered an anonymous listener on a global event bus and was closed when the user navigated away.",
          "Memory use grew each time the screen was opened, and a heap dump showed many retired screens still reachable.",
          "The listener captured the screen instance. The global bus held the listener, and the listener held the screen.",
          "Unregister the listener when the screen closes, or use a static nested listener that receives only the small piece of state it needs.",
        ),
        realCase(
          "capture-case-2",
          "The cache keyed by a callback",
          "A static cache stored callbacks for later use. One callback was an inner class from a request-scoped object.",
          "The cache kept request objects and their data long after the request finished.",
          "The inner class captured the enclosing request object, so caching the callback also cached everything the request held.",
          "Replace the inner class with a static nested class that receives a plain value, and avoid caching objects that capture a scope.",
        ),
        question(
          "q-capture",
          "capture",
          "Why can an anonymous listener keep an entire screen in memory?",
          {
            holds: "It holds a reference to the outer screen instance",
            clone: ["The JVM copies the screen into the listener", "nested-static"],
            gc: "Garbage collection ignores listeners",
          },
          "holds",
          "The captured outer reference keeps the whole object graph reachable.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "interfaces for roles that a class can combine with others",
      "an abstract class when subclasses share state or a template method",
      "static nested classes for helpers that need no outer instance",
    ],
    avoid: [
      "using an abstract class just to fit one method into unrelated classes",
      "anonymous inner classes that outlive their enclosing object",
      "assuming interface fields are per-object state",
    ],
  },

  explain: {
    prompt: "Compare an interface with an abstract class, and explain why an inner class can extend the lifetime of its outer object.",
    modelAnswer:
      "An interface names a role: it declares methods, may provide default and static implementations, and a class can implement several. It cannot hold instance state. An abstract class can hold fields, constructors and partial implementations, but a class extends only one, so it should be reserved for a genuine is-a hierarchy with shared state or a template. Choose an interface for a capability and an abstract class when subclasses share state. A static nested class has no link to an outer instance. A non-static inner, local or anonymous class captures the enclosing instance and any effectively final locals it uses. If a long-lived object keeps that callback, the captured object stays reachable too, which is a common source of retained memory.",
  },

  reviewQuestions: [
    reviewQuestion("r-default", "interface", "Which method body is allowed in an interface?", { default: "A default method", instance: ["An instance field", "interface-state"], privatefield: "A private instance field" }, "default", "Default, static and private methods are allowed; instance state is not."),
    reviewQuestion("r-one", "abstract", "How many abstract classes can a class extend?", { one: "One", many: ["Several", "many-abstract"], none: "Only with an interface" }, "one", "Interfaces provide multiple type inheritance."),
    reviewQuestion("r-static", "nested", "How is a static nested class created?", { outer: "new Outer.Helper()", instance: ["outer.new Helper()", "nested-static"], direct: "new Helper() from outside" }, "outer", "It is namespaced by the outer class but has no outer instance."),
    reviewQuestion("r-capture", "capture", "Which locals can an anonymous class capture in Java 21?", { final: "Effectively final locals", any: ["Any local", "nested-static"], fields: "Only static fields" }, "final", "The value is copied into the generated class."),
  ],

  summary: [
    "An interface is a role; a class can implement many",
    "An abstract class shares state and partial code; a class extends one",
    "Default methods let an interface carry behaviour without state",
    "Static nested classes are independent; inner classes hold the outer object",
    "Captured references can keep the outer object alive much longer",
  ],

  sources: [
    { label: "Oracle: Interfaces", url: "https://docs.oracle.com/javase/tutorial/java/IandI/index.html" },
    { label: "Oracle: Nested Classes", url: "https://docs.oracle.com/javase/tutorial/java/javaOO/nested.html" },
    { label: "Oracle: Abstract Methods and Classes", url: "https://docs.oracle.com/javase/tutorial/java/IandI/abstract.html" },
    { label: "dev.java: Interfaces", url: "https://dev.java/learn/using-interfaces/" },
  ],
};
