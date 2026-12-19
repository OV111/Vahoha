// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-patterns",
  title: "Creational and behavioural patterns",
  mystery: "A constructor takes twelve arguments, three of them null. A different class has the same problem. Adding a thirteenth argument means changing every caller. What shape would make the next change local?",
  minutes: 35,
  lang: "java",
  requires: ["java-interfaces", "java-solid"],

  shortAnswer:
    "A builder constructs complex objects step by step and validates at build time. Factory Method delegates creation to a subclass; Abstract Factory groups related factories. Observer publishes changes to registered listeners, and Decorator wraps an object to add behaviour without changing its class. Lombok's @Builder, @Data and @Value generate much of this boilerplate, but they change equality and mutability contracts.",

  ideas: [
    { id: "builder", text: "A builder replaces long constructors with named steps, keeps the object immutable and can validate before construction" },
    { id: "factory", text: "Factory Method lets a subclass decide which concrete product to create, so the caller depends on the product type only" },
    { id: "abstractfactory", text: "An Abstract Factory groups factory methods for a family of related products so they stay compatible" },
    { id: "observer", text: "Observer keeps a list of listeners and notifies them when state changes; listeners are registered through an interface" },
    { id: "decorator", text: "A decorator implements the same interface as its target, delegates to it and adds behaviour around the call" },
    { id: "lombok", text: "Lombok @Builder, @Data and @Value generate constructors, accessors and equality methods; @Value makes the class immutable" },
  ],

  misconceptions: [
    {
      id: "builder-setters",
      belief: "A builder is just a class with setters",
      correction: "It separates construction from the product, can enforce invariants at build(), and usually produces an immutable object.",
    },
    {
      id: "observer-leak",
      belief: "Listeners in an Observer are automatically removed when they are no longer used",
      correction: "A strong reference in the publisher keeps them alive. Provide removeListener or use weak references for long-lived publishers.",
    },
    {
      id: "lombok-free",
      belief: "Lombok annotations have no effect on equality or mutability",
      correction: "@Data generates mutable getters and setters with value equality; @Value generates a final immutable class with its own equality semantics.",
    },
  ],

  sections: [
    {
      id: "builder",
      title: "Builder for complex construction",
      simpler: "Instead of guessing what twelve constructor arguments mean, name each choice one at a time and press a final button to make the object.",
      blocks: [
        text(
          "builder-text",
          "A builder is useful when a class has many optional parameters or several fields that must satisfy an invariant. `new Request().timeout(3).retries(2).build()` reads clearly, while `new Request(3, 2, null, true)` does not.\\n\\nThe builder accumulates state, and `build()` checks it and creates the product. The product should be immutable: private final fields, no setters, and no way to change the built object. Copy collections in build() so later changes to the source list cannot alter the product.\\n\\nUse a builder when the number of parameters or validation steps justifies an extra class. For two or three required values, use a normal constructor or a static factory method.",
        ),
        {
          id: "builder-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "A small immutable builder",
          source: `final class Request {\n    private final int timeout;\n    private final int retries;\n\n    private Request(Builder b) {\n        this.timeout = b.timeout;\n        this.retries = b.retries;\n    }\n\n    static final class Builder {\n        private int timeout = 5, retries = 1;\n        Builder timeout(int v) { timeout = v; return this; }\n        Builder retries(int v) { retries = v; return this; }\n        Request build() {\n            if (timeout <= 0) throw new IllegalArgumentException("timeout");\n            return new Request(this);\n        }\n    }\n}\n\nRequest r = new Request.Builder().timeout(3).build();`,
        },
        question(
          "q-builder",
          "builder",
          "Where should a builder check an invariant such as timeout > 0?",
          {
            build: "In build(), before creating the product",
            setter: ["In the caller after build()", "builder-setters"],
            getter: "In a getter on the product",
          },
          "build",
          "Then no invalid product can escape.",
        ),
      ],
    },
    {
      id: "factory",
      title: "Factory Method",
      simpler: "A framework says 'make me a parser' without knowing which parser. Each subclass supplies its own answer.",
      blocks: [
        text(
          "factory-text",
          "Factory Method defines an abstract creation method in a base class or interface. Subclasses return their own concrete product, all of which share a common type. The client works with the product interface and never names the concrete class.\\n\\nA `static` factory method on the product class is a related, simpler idiom: `LocalDate.of(...)` or `List.of(...)` names the intent and can return cached or specialised implementations. It is not the Factory Method pattern in the strict sense because it does not rely on subclassing, but it solves the same naming and construction problem.\\n\\nFactories pay off when the choice of implementation is a real decision: platform-specific objects, configuration-driven products, or types whose constructor should stay private.",
        ),
        compare(
          "factory-compare",
          `Client client = new Client(new JsonParser());\n// caller must know JsonParser`,
          `interface ParserFactory { Parser create(); }\nclass JsonParserFactory implements ParserFactory {\n    public Parser create() { return new JsonParser(); }\n}\n// client depends on ParserFactory only`,
          "The concrete class is chosen at wiring time, not inside the client.",
        ),
        question(
          "q-factory",
          "factory",
          "Who decides which concrete product Factory Method creates?",
          {
            subclass: "The subclass implementing the factory method",
            client: ["The client calling it", "builder-setters"],
            jvm: "The JVM at runtime automatically",
          },
          "subclass",
          "The client only sees the common product interface.",
        ),
      ],
    },
    {
      id: "abstractfactory",
      title: "Abstract Factory",
      simpler: "One factory makes the button, the menu and the dialog for a theme. Using one factory keeps all three from the same theme.",
      blocks: [
        text(
          "abstractfactory-text",
          "An Abstract Factory exposes several creation methods for a **family** of related products. `UiFactory` might create `Button`, `Menu` and `Dialog`; `DarkUiFactory` and `LightUiFactory` each produce a matching set. The client receives one factory and cannot accidentally mix products from two themes.\\n\\nThis is different from Factory Method, which has one creation method and relies on subclassing. An Abstract Factory is often injected as an interface with several implementations.\\n\\nThe cost is that adding a new product type means changing the factory interface and every implementation. Use it when products are genuinely related and must be compatible, not to group unrelated constructors.",
        ),
        question(
          "q-abstract",
          "abstractfactory",
          "What does an Abstract Factory guarantee?",
          {
            family: "Products from one compatible family",
            one: ["Exactly one product object", "builder-setters"],
            singleton: "Only one instance of the factory",
          },
          "family",
          "Related products come from the same implementation.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "observer",
      title: "Observer and listeners",
      simpler: "A newsletter publisher keeps a mailing list. When there is news, it sends to everyone on the list. People can subscribe and unsubscribe.",
      blocks: [
        text(
          "observer-text",
          "Observer defines a subject that maintains listeners and calls them when an event occurs. In Java this appears as `EventListener` interfaces, `PropertyChangeListener`, and Spring application events.\\n\\nThe subject should hold listeners behind an interface so it does not depend on concrete subscribers. Notification usually happens after the state change; if listeners mutate the subject, use a snapshot of the list to avoid ConcurrentModificationException.\\n\\nA long-lived subject with strong references to listeners is a common memory leak. Add a `removeListener` method, or use weak references. Also decide what happens if one listener throws: isolate failures so one bad subscriber does not stop the rest.",
        ),
        {
          id: "observer-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "A minimal listener list",
          source: `interface PriceListener { void changed(double price); }\n\nclass PriceFeed {\n    private final List<PriceListener> listeners = new ArrayList<>();\n    private double price;\n\n    void addListener(PriceListener l) { listeners.add(l); }\n    void removeListener(PriceListener l) { listeners.remove(l); }\n\n    void setPrice(double p) {\n        price = p;\n        for (PriceListener l : List.copyOf(listeners)) l.changed(price);\n    }\n}`,
        },
        question(
          "q-observer",
          "observer",
          "Why iterate over List.copyOf(listeners) in setPrice?",
          {
            snapshot: "A listener may add or remove listeners during notification",
            faster: ["Copies are faster than lists", "observer-leak"],
            sort: "Listeners must be sorted by priority",
          },
          "snapshot",
          "A snapshot avoids concurrent modification and stable notification order.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "decorator",
      title: "Decorator",
      simpler: "Wrap a coffee with milk, then wrap that with sugar. Both wrappers still look like coffee to the customer.",
      blocks: [
        text(
          "decorator-text",
          "A decorator implements the same interface as the object it wraps, keeps a reference to that object, delegates calls, and adds behaviour before or after the delegation. You can stack decorators in any order.\\n\\nThe JDK uses this shape in `BufferedInputStream` wrapping `FileInputStream`, and in `Collections.checkedList` wrapping a list. Servlet filters and retrying clients are application-level examples.\\n\\nDecorator differs from subclassing: behaviour is composed at runtime and does not multiply classes for every combination. The trade-off is that identity-sensitive code and casts to the concrete class break, so depend on the interface.",
        ),
        compare(
          "decorator-compare",
          `class TimedClient implements Client {\n    private final Client delegate;\n    TimedClient(Client delegate) { this.delegate = delegate; }\n    public Result call(Request r) {\n        long t = System.nanoTime();\n        try { return delegate.call(r); }\n        finally { record(System.nanoTime() - t); }\n    }\n}`,
          `class TimedHttpClient extends HttpClient { ... }\n// one subclass per combination of behaviours`,
          "Wrapping composes behaviours at runtime instead of creating a class for each combination.",
        ),
        question(
          "q-decorator",
          "decorator",
          "What must a decorator share with its target?",
          {
            type: "The same interface or supertype",
            class: ["The same concrete class", "observer-leak"],
            state: "The same mutable state object",
          },
          "type",
          "That is what lets callers use either one interchangeably.",
        ),
      ],
    },
    {
      id: "lombok",
      title: "Lombok and generated boilerplate",
      simpler: "Annotations can write the repetitive constructor, getters and equals method for you. You still decide whether the result is mutable and how equality works.",
      blocks: [
        text(
          "lombok-text",
          "Project Lombok processes annotations at compile time. `@Builder` on a class generates a nested builder; `@Data` generates getters, setters, toString, equals and hashCode for mutable data; `@Value` makes fields private final and generates an all-args constructor without setters.\\n\\nGenerated equality uses the class's fields and is not automatically compatible with a subclass that adds fields. For JPA entities, generated equals/hashCode based on all fields is often wrong: identity should usually be the database id.\\n\\nLombok saves boilerplate but hides code from the source reader. Make the contract explicit in the class name and in tests, and be careful when combining @Builder with final fields or inheritance. Records are the JDK-native alternative for immutable data carriers.",
        ),
        realCase(
          "lombok-case",
          "The entity that broke in a HashSet",
          "A team put @Data on a JPA entity and stored instances in a HashSet before the id was assigned.",
          "Objects disappeared from the set after a flush changed their id, because hashCode changed.",
          "Generated equals and hashCode used every field, including the mutable id.",
          "Use a stable identifier for equality or avoid hashing entities before persistence.",
        ),
        question(
          "q-lombok",
          "lombok",
          "Which annotation generates a final, immutable class without setters?",
          {
            value: "@Value",
            data: ["@Data", "lombok-free"],
            builder: "@Builder",
          },
          "value",
          "@Value makes fields final and generates no setters.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "a builder for many optional parameters or invariants",
      "factory methods when construction needs a name or a chosen implementation",
      "an Abstract Factory for a compatible family of products",
      "Observer for event notification with explicit unsubscribe",
      "Decorator for composable behaviour around an interface",
    ],
    avoid: [
      "wrapping a two-field value object in a full builder",
      "patterns chosen before the variation actually exists",
      "assuming Lombok removes the need to think about equality",
    ],
  },

  explain: {
    prompt: "Compare Builder, Factory Method, Abstract Factory, Observer and Decorator, and state what Lombok generates.",
    modelAnswer:
      "Builder separates step-by-step construction from an immutable product and can validate in build(). Factory Method defers the choice of one product to a subclass, while a static factory method is a simpler naming idiom. Abstract Factory groups several creation methods so a family of related products stays compatible. Observer maintains listeners behind an interface, notifies them on change and needs explicit removal to avoid leaks; iterate over a snapshot when listeners may modify the list. Decorator implements the same interface as its target, delegates and adds behaviour, composing at runtime instead of subclassing every combination. Lombok @Builder generates a builder, @Data generates mutable accessors and equality, and @Value generates a final immutable class. Generated equality must still be checked against the domain's identity rules.",
  },

  reviewQuestions: [
    reviewQuestion("r-builder", "builder", "Where does a builder validate required fields?", { build: "In build()", getter: ["In a getter", "builder-setters"], field: "In the constructor of the client" }, "build", "Invalid objects should never be returned."),
    reviewQuestion("r-abstract", "abstractfactory", "Which factory keeps products compatible?", { family: "Abstract Factory", single: ["Factory Method", "builder-setters"], builder: "Builder" }, "family", "Several related creation methods share one implementation."),
    reviewQuestion("r-observer", "observer", "What must a long-lived publisher provide?", { remove: "A way to remove listeners", clock: "A timer", cache: ["A static cache", "observer-leak"] }, "remove", "Otherwise listeners are retained forever."),
    reviewQuestion("r-decorator", "decorator", "What does a decorator keep unchanged?", { contract: "The target's interface", state: ["The target's fields", "observer-leak"], name: "The target's class name" }, "contract", "Callers depend on the shared type."),
  ],

  summary: [
    "Builder names construction steps and validates before creating an immutable product",
    "Factory Method delegates one creation choice to a subclass",
    "Abstract Factory groups a compatible family of products",
    "Observer notifies registered listeners and needs explicit removal",
    "Decorator wraps a target behind the same interface to compose behaviour",
    "Lombok generates boilerplate but does not decide equality or mutability for you",
  ],

  sources: [
    { label: "Oracle: The Builder Pattern", url: "https://www.oracle.com/technetwork/articles/java/builder-1722819.html" },
    { label: "Refactoring Guru: Design Patterns", url: "https://refactoring.guru/design-patterns/catalog" },
    { label: "Project Lombok: @Builder", url: "https://projectlombok.org/features/Builder" },
    { label: "Project Lombok: @Value", url: "https://projectlombok.org/features/Value" },
  ],
};
