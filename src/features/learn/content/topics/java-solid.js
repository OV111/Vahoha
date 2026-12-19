// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-solid",
  title: "SOLID principles in Java",
  mystery: "A 900-line service has one method per feature, but adding a new payment method means editing it in six places. The class has no obvious bug. Why is a change so risky?",
  minutes: 35,
  lang: "java",
  requires: ["java-interfaces", "java-oop-basics"],

  shortAnswer:
    "SOLID is five design guides: a class has one reason to change, behaviour is extended by adding code rather than editing it, subtypes honour their base contract, interfaces fit their callers, and high-level code depends on abstractions. In Java these show up as small interfaces, composition, strategy objects and constructor injection. They reduce the blast radius of a change; they are not laws to apply mechanically.",

  ideas: [
    { id: "srp", text: "Single responsibility: one class has one reason to change, so validation, persistence and formatting belong in different classes" },
    { id: "ocp", text: "Open/closed: add a new implementation behind an interface instead of editing a switch in existing code" },
    { id: "lsp", text: "Liskov substitution: a subclass must honour the parent's contract, including preconditions, postconditions and behaviour" },
    { id: "isp", text: "Interface segregation: small role-specific interfaces beat one wide interface with methods most callers never use" },
    { id: "dip", text: "Dependency inversion: both high-level and low-level code depend on abstractions, injected rather than constructed internally" },
    { id: "strategy", text: "The strategy pattern applies OCP and DIP: an algorithm is an interface, chosen by the caller and swapped without editing the client" },
  ],

  misconceptions: [
    {
      id: "all-five",
      belief: "SOLID means every class must satisfy all five principles at all times",
      correction: "They are guides for where change is likely. A tiny data class or a simple script does not need an interface per field.",
    },
    {
      id: "wide-interface",
      belief: "One large interface is cleaner because it lists everything a type can do",
      correction: "It forces implementations to write stub methods and couples callers to methods they never use. Split by role.",
    },
    {
      id: "dip-framework",
      belief: "Dependency inversion means using a DI framework like Spring",
      correction: "The principle is about depending on abstractions and injecting them. Constructor parameters work with no framework at all.",
    },
  ],

  sections: [
    {
      id: "srp",
      title: "Single responsibility",
      simpler: "A class should have one job. If the boss of formatting also decides how rows are saved, a change to storage can break the display.",
      blocks: [
        text(
          "srp-text",
          "A responsibility is a **reason to change**. An `Invoice` class that computes totals, formats HTML, writes to the database and sends email has four reasons to change. A change to the email provider can break the total calculation because they share a file.\\n\\nSplit by reason: `Invoice` holds the data and calculation, `InvoiceRepository` persists it, `InvoiceRenderer` formats it and `Mailer` sends it. Each class can be tested and changed independently.\\n\\nThe trap is splitting too far. A class with one field and one getter is not a responsibility; it is noise. Look for the axes that actually change together in this codebase, not for the smallest possible class.",
        ),
        compare(
          "srp-compare",
          `class Invoice {\n    BigDecimal total() { ... }\n    String toHtml() { ... }\n    void save(Connection c) { ... }\n    void sendEmail() { ... }\n}`,
          `class Invoice { BigDecimal total() { ... } }\nclass InvoiceRepository { void save(Invoice i) { ... } }\nclass InvoiceRenderer { String toHtml(Invoice i) { ... } }`,
          "Each class now has one reason to change, so edits stay local.",
        ),
        question(
          "q-srp",
          "srp",
          "What defines a responsibility in SRP?",
          {
            change: "A reason to change",
            lines: ["A limit of fifty lines", "all-five"],
            methods: "Exactly one method",
          },
          "change",
          "Group code by what changes together, not by size.",
        ),
      ],
    },
    {
      id: "ocp",
      title: "Open/closed and switches",
      simpler: "Instead of adding another case to a big switch every time a new option appears, teach the code to accept new options written elsewhere.",
      blocks: [
        text(
          "ocp-text",
          "Open for extension, closed for modification means new behaviour arrives as new code, not as edits to stable code. A `switch (paymentType)` that grows a case for each provider is the classic violation: every new provider risks breaking existing ones.\\n\\nIn Java, define `interface PaymentMethod { void pay(Money amount); }` and inject a map from provider id to implementation. Adding a provider adds a class and a registration; the client code does not change.\\n\\nJava's modern `switch` expressions with pattern matching improve readability but do not by themselves satisfy OCP. They are a good fit for a closed set of types that change together, such as sealed shapes in one module.",
        ),
        {
          id: "ocp-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Adding a provider adds a class, not a case",
          source: `interface PaymentMethod {\n    void pay(Money amount);\n}\n\nfinal class CardPayment implements PaymentMethod {\n    public void pay(Money amount) { /* ... */ }\n}\n\n// injected by the caller; no switch to edit\nMap<String, PaymentMethod> methods = Map.of(\n    "card", new CardPayment(), "bank", new BankPayment());`,
        },
        question(
          "q-ocp",
          "ocp",
          "Which change best follows the open/closed principle?",
          {
            add: "Add a new PaymentMethod implementation",
            edit: ["Add a case to the existing switch", "all-five"],
            flag: "Add a boolean flag to the existing class",
          },
          "add",
          "New behaviour comes from new code behind an existing abstraction.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "lsp",
      title: "Liskov substitution",
      simpler: "If a function says it accepts any Bird, it must work when you hand it a Penguin. A subclass that throws on fly() has broken the promise.",
      blocks: [
        text(
          "lsp-text",
          "A subtype must be usable wherever its supertype is expected. That means it cannot strengthen preconditions, weaken postconditions, or throw unexpected checked exceptions. `List.of(...)` returns an immutable List: code that calls `add` on a List and expects success will fail with UnsupportedOperationException, so an API should say whether mutation is required.\\n\\nThe classic bad example is `Square extends Rectangle`. Setting width and height independently works for a rectangle but cannot preserve the square invariant. Callers that treat a Square as a Rectangle observe surprising results.\\n\\nPrefer composition when the 'is-a' relationship is doubtful. Also check equals/hashCode symmetry across a hierarchy: adding fields to a subclass often breaks equality contracts.",
        ),
        realCase(
          "lsp-case",
          "The read-only repository",
          "A service accepted a `Repository` interface with a save method. A test implementation threw UnsupportedOperationException from save.",
          "Code that worked with the database repository failed only under the test double.",
          "The substitute did not honour the interface's behavioural contract.",
          "Split the interface into a read-only and a writable role, or document and check the optional operation.",
        ),
        question(
          "q-lsp",
          "lsp",
          "Which subclass violates Liskov substitution?",
          {
            square: "Square extends Rectangle but breaks width/height independence",
            arraylist: ["ArrayList extends AbstractList", "all-five"],
            impl: "A specific PaymentMethod implementing the interface",
          },
          "square",
          "Callers expecting a Rectangle get behaviour they cannot rely on.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "isp",
      title: "Interface segregation",
      simpler: "Do not hand every worker a manual full of buttons they will never press. Give the reader a read button and the writer a write button.",
      blocks: [
        text(
          "isp-text",
          "A wide interface forces implementations to provide methods they do not support and callers to depend on features they do not use. `Reader` and `Writer` are easier to work with than a single `ReadWriteDevice`.\\n\\nIn Java, split by **role**, not by class. A service might depend on `PaymentCharger` and `AuditLogger` separately, while one implementation implements both. The client sees only what it needs, which also makes mocking simpler.\\n\\nFunctional interfaces are the extreme case: `Function`, `Predicate` and `Consumer` each have one abstract method, so a lambda can implement them. That is why small interfaces compose so well with streams and dependency injection.",
        ),
        question(
          "q-isp",
          "isp",
          "Why split a wide interface into role-specific ones?",
          {
            roles: "Callers and implementors only see methods they actually use",
            shorter: ["Java limits interface methods", "wide-interface"],
            faster: "Method dispatch becomes faster",
          },
          "roles",
          "Small interfaces reduce coupling and make substitutes easier.",
        ),
      ],
    },
    {
      id: "dip",
      title: "Dependency inversion",
      simpler: "A lamp does not solder itself to a power station. It exposes a socket, and the power source is plugged in from outside.",
      blocks: [
        text(
          "dip-text",
          "High-level business code should not construct its low-level dependencies with `new`. Both should depend on an abstraction owned by the high-level layer. `OrderService` depends on `PaymentGateway`, and `StripeGateway` implements it; the wiring happens at composition root, often in a framework or a main method.\\n\\nConstructor injection makes the dependency visible in the signature and keeps the class testable with a fake. Service locators and static global access hide the dependency and make tests order-dependent.\\n\\nThis is a design principle, not a framework requirement. A plain Java main can wire dependencies by hand. Frameworks automate the wiring, but a class full of `new` remains tightly coupled even inside Spring.",
        ),
        compare(
          "dip-compare",
          `class OrderService {\n    private final StripeGateway gateway = new StripeGateway();\n}`,
          `class OrderService {\n    private final PaymentGateway gateway;\n    OrderService(PaymentGateway gateway) { this.gateway = gateway; }\n}`,
          "The abstraction is owned by the service, and the concrete choice moves to the caller.",
        ),
        question(
          "q-dip",
          "dip",
          "What does dependency inversion require?",
          {
            abstraction: "High-level code depends on an injected abstraction",
            spring: ["Using a DI framework", "dip-framework"],
            subclass: "Every class extends an abstract base class",
          },
          "abstraction",
          "A framework is optional; constructor injection is enough.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "strategy",
      title: "Strategy in practice",
      simpler: "A strategy is a replaceable rule. The code that uses it knows the rule's name, not its recipe.",
      blocks: [
        text(
          "strategy-text",
          "A strategy bundles an algorithm behind an interface so the client delegates the choice. `Comparator` is a strategy: sorting code accepts a comparison rule instead of hard-coding one. Discount policies, retry policies and pricing rules are typical strategies.\\n\\nStrategies are stateless and reusable when possible, which makes them safe to share across threads. Their constructor should usually be the only place where their own dependencies enter.\\n\\nThe cost is extra classes and indirection. For a rule that never changes, a private method is clearer. Reach for a strategy when the rule varies independently of the caller or has several implementations that need their own tests.",
        ),
        realCase(
          "strategy-case",
          "The discount switch that could not be tested",
          "A pricing service had a twelve-case switch for customer discounts, including database lookups inside two cases.",
          "Adding a discount required editing the service, and tests needed a database for unrelated cases.",
          "The algorithm was fused with the caller and its dependencies.",
          "Introduce a DiscountStrategy per rule, inject the selected one, and test each in isolation.",
        ),
        question(
          "q-strategy",
          "strategy",
          "Which statement about strategies is true?",
          {
            swap: "The caller can swap the algorithm without editing the client",
            switch: ["A strategy is a switch with more cases", "dip-framework"],
            state: "Every strategy must keep mutable state",
          },
          "swap",
          "That is OCP and DIP applied to one algorithm.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "code with several likely axes of change",
      "a rule with multiple implementations, such as pricing or retry",
      "constructor injection to make dependencies visible",
      "small role-specific interfaces for mocking and reuse",
    ],
    avoid: [
      "adding interfaces around code that never varies",
      "treating the five principles as mandatory in a data holder",
      "isolation so extreme that every field becomes a class",
    ],
  },

  explain: {
    prompt: "Explain the five SOLID principles and how interfaces, composition and strategy apply them in Java.",
    modelAnswer:
      "SRP says a class has one reason to change, so formatting, persistence and business rules are separated. OCP says new behaviour should arrive as new code behind an abstraction rather than by editing a stable switch. LSP requires a subtype to honour the base contract, which a Square extending Rectangle often fails to do. ISP splits wide interfaces into roles so callers depend only on what they use; functional interfaces are the smallest form. DIP moves the choice of concrete dependency out of high-level code and into composition root, usually via constructor injection. Strategy applies OCP and DIP to an algorithm: define an interface, write implementations, and inject the chosen one. These are guides for likely change, not laws; a simple immutable value class does not need an interface for every method.",
  },

  reviewQuestions: [
    reviewQuestion("r-srp", "srp", "What is one responsibility?", { change: "One reason to change", method: ["One method", "all-five"], field: "One field" }, "change", "Reasons to change define cohesion."),
    reviewQuestion("r-ocp", "ocp", "What signals an OCP violation?", { switch: "Adding a case requires editing stable code", tests: ["Writing tests", "all-five"], interface: "Defining an interface" }, "switch", "Prefer adding implementations."),
    reviewQuestion("r-isp", "isp", "Which interface fits ISP best?", { roles: "Reader and Writer", wide: ["ReadWriteDatabase", "wide-interface"], none: "No interface at all" }, "roles", "Split by caller role."),
    reviewQuestion("r-dip", "dip", "How should high-level code receive a low-level service?", { inject: "Through a constructor as an interface", new: ["By calling new on the concrete class", "dip-framework"], static: "Through a static singleton" }, "inject", "Injection keeps the dependency explicit and testable."),
  ],

  summary: [
    "SRP: group code by one reason to change",
    "OCP: extend with new implementations instead of editing stable code",
    "LSP: a subtype must honour the base class contract",
    "ISP: split interfaces by caller role",
    "DIP: depend on abstractions injected from outside",
    "Strategy is OCP and DIP applied to an algorithm",
  ],

  sources: [
    { label: "Oracle: Object-Oriented Programming Concepts", url: "https://docs.oracle.com/javase/tutorial/java/concepts/" },
    { label: "Oracle: Interfaces", url: "https://docs.oracle.com/javase/tutorial/java/interfaces/" },
    { label: "Refactoring Guru: SOLID", url: "https://refactoring.guru/design-patterns/principles" },
  ],
};
