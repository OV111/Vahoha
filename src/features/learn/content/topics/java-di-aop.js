// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-di-aop",
  title: "Dependency injection, annotations and AOP",
  mystery: "A logging annotation was added to a service. It works when called from a test and is silently ignored when one method calls another method in the same object. What is standing between the caller and the service?",
  minutes: 30,
  lang: "java",
  requires: ["java-solid", "java-oop-basics"],

  shortAnswer:
    "Dependency injection hands an object its collaborators instead of letting it construct them. A container reads annotations such as @Component and @Inject, creates the object graph and wires it by type. AOP adds cross-cutting behaviour by wrapping beans in a proxy. Calls that stay inside the same object bypass the proxy, which is why self-invocation loses advice.",

  ideas: [
    { id: "di", text: "DI supplies collaborators from outside, usually through a constructor, so classes depend on interfaces and tests can substitute fakes" },
    { id: "container", text: "A container builds the object graph from annotations or configuration and manages bean scope and lifecycle" },
    { id: "annotations", text: "Annotations such as @Component, @Inject and @Qualifier are metadata read by tools; they do not add behaviour by themselves" },
    { id: "proxy", text: "AOP wraps a bean in a proxy: JDK dynamic proxies use interfaces, CGLIB subclasses the class" },
    { id: "advice", text: "Advice such as @Transactional or @Timed runs around a join point; self-invocation does not pass through the proxy" },
    { id: "pitfalls", text: "Field injection hides dependencies, circular dependencies reveal design problems, and proxies break casts to concrete classes" },
  ],

  misconceptions: [
    {
      id: "annotation-magic",
      belief: "Adding an annotation is enough to make a class managed by the container",
      correction: "The annotation is only metadata. A component scan or explicit registration must find the class and create the bean.",
    },
    {
      id: "self-call",
      belief: "A method annotated @Transactional always starts a transaction, even when called from another method of the same class",
      correction: "Internal calls go to `this`, not the proxy. Put the method in another bean or use AspectJ weaving.",
    },
    {
      id: "field-inject",
      belief: "Field injection is cleaner than constructor injection because it removes a long parameter list",
      correction: "It hides required dependencies, prevents final fields and makes objects hard to construct in a plain unit test.",
    },
  ],

  sections: [
    {
      id: "di",
      title: "Injection without a framework",
      simpler: "A service does not fetch its own tools from a cupboard. Someone hands it the tools when it is created, so a test can hand it different ones.",
      blocks: [
        text(
          "di-text",
          "Dependency injection is a technique, not a library. `OrderService(PaymentGateway gateway)` receives its collaborator; `new StripeGateway()` inside the constructor chooses it for the class. Constructor injection makes required dependencies obvious, allows final fields and keeps the class usable in a plain unit test.\\n\\nSetter injection is useful for genuinely optional dependencies. Field injection is convenient in frameworks but hides the contract and cannot populate final fields. Service locators and static singletons look similar but move the choice back inside the class.\\n\\nA composition root, often `main` or a framework configuration class, decides which concrete implementations to use. Everything below it sees only interfaces.",
        ),
        compare(
          "di-compare",
          `class OrderService {\n    private final PaymentGateway gateway = new StripeGateway();\n}`,
          `class OrderService {\n    private final PaymentGateway gateway;\n    OrderService(PaymentGateway gateway) {\n        this.gateway = gateway;\n    }\n}`,
          "The concrete choice moves to the composition root and the class stays testable.",
        ),
        question(
          "q-di",
          "di",
          "Which form of injection keeps a dependency visible in the class contract?",
          {
            constructor: "Constructor injection",
            field: ["Field injection", "field-inject"],
            static: "A static singleton lookup",
          },
          "constructor",
          "The parameters list exactly what the object needs.",
        ),
      ],
    },
    {
      id: "container",
      title: "What the container does",
      simpler: "The container is the factory and the ledger: it knows which objects exist, how long each lives, and who needs whom.",
      blocks: [
        text(
          "container-text",
          "A container such as Spring's ApplicationContext reads configuration, instantiates beans, resolves their dependencies and calls lifecycle callbacks. It also decides scope: singleton by default, prototype for a fresh instance per request, or request/session scope in a web application.\\n\\nBeans are created in dependency order. Circular dependencies are usually a sign that responsibilities are tangled: A needs B and B needs A. Constructor injection makes the cycle fail fast at startup, which is better than a half-initialised object.\\n\\nThe container can also proxy beans, add lifecycle callbacks such as @PostConstruct, and close resources with @PreDestroy or AutoCloseable. Knowing which object you actually hold — the raw bean or a proxy — matters when debugging.",
        ),
        question(
          "q-container",
          "container",
          "What does a bean scope define?",
          {
            lifetime: "How many instances exist and how long they live",
            package: ["The Java package of the class", "annotation-magic"],
            priority: "The order of method calls",
          },
          "lifetime",
          "Singleton and prototype are the common scopes.",
        ),
      ],
    },
    {
      id: "annotations",
      title: "Annotations as metadata",
      simpler: "An annotation is a sticky note on a class. The note does nothing until someone reads it and acts on it.",
      blocks: [
        text(
          "annotations-text",
          "`@Component`, `@Service` and `@Repository` mark classes for component scanning. `@Inject` or `@Autowired` tells the container where to supply a dependency; `@Qualifier` or `@Named` disambiguates when several beans share a type. `@Configuration` and `@Bean` declare beans in code.\\n\\nAn annotation with no reader is inert. A class annotated @Component outside the scanned package is never instantiated, which is why 'why is my bean missing?' usually means 'the scan did not reach it'.\\n\\nKeep annotations on the outside. Business logic that reads its own annotations becomes hard to test and couples the domain to the framework. Meta-annotations such as @RestController combine several annotations into one.",
        ),
        realCase(
          "annotations-case",
          "The bean that was never created",
          "A developer added @Service to a class in a package outside the application's scan root.",
          "Injection failed at startup with 'no qualifying bean', despite the annotation.",
          "The annotation was only metadata; no component scan visited that package.",
          "Move the class under the scan root or declare it explicitly with @Bean.",
        ),
        question(
          "q-annotations",
          "annotations",
          "What makes @Component effective?",
          {
            scan: "A component scan or explicit registration reads it",
            magic: ["The JVM runs it automatically", "annotation-magic"],
            compile: "javac generates a subclass",
          },
          "scan",
          "Without a reader, an annotation changes nothing.",
        ),
      ],
    },
    {
      id: "proxy",
      title: "Proxies",
      simpler: "Callers think they are talking to the service. In reality they talk to a stand-in that can do extra work before and after passing the message on.",
      blocks: [
        text(
          "proxy-text",
          "A JDK dynamic proxy implements the bean's interfaces and forwards calls to an InvocationHandler. It is created when the bean has an interface. CGLIB creates a subclass and overrides methods, which works without an interface but cannot proxy final classes or final methods.\\n\\nBecause the injected object may be a proxy, casting a bean to its concrete implementation can fail. Program against interfaces to avoid that. A proxy also changes identity: `bean == otherBean` may be false for the same underlying singleton.\\n\\nSpring Boot defaults to CGLIB for AOP proxies, including @Transactional, unless configured otherwise. The proxy is created at startup, so advice can be applied without touching business code.",
        ),
        compare(
          "proxy-compare",
          `PaymentService bean = context.getBean(PaymentService.class);\nbean.pay(amount);  // may be a proxy`,
          `StripeService impl = (StripeService) bean;\n// can fail: the proxy may not extend StripeService`,
          "Depend on interfaces; proxies are not guaranteed to be the concrete class.",
        ),
        question(
          "q-proxy",
          "proxy",
          "Which proxy style requires the bean to implement an interface?",
          {
            jdk: "JDK dynamic proxy",
            cglib: ["CGLIB subclass proxy", "self-call"],
            both: "Neither",
          },
          "jdk",
          "CGLIB subclasses the class instead.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "advice",
      title: "Advice and self-invocation",
      simpler: "The guard at the door checks everyone who enters from outside. If you walk from one room to another inside the building, you never pass the guard.",
      blocks: [
        text(
          "advice-text",
          "Aspect-oriented programming weaves cross-cutting concerns — transactions, metrics, security checks — around join points such as method calls. Spring AOP implements this with proxies around beans. Advice can run before, after, around a method or only when it throws.\\n\\n**Self-invocation** is the classic trap. If `placeOrder()` calls `validate()` on `this`, the call never reaches the proxy, so `@Transactional` or a custom advice on `validate()` is skipped. Move the advised method into another bean, call it through the injected interface, or use AspectJ weaving which works at bytecode level.\\n\\nProxy-based advice only applies to public methods reached from outside the bean. It is not a general interception mechanism for every call in the JVM.",
        ),
        {
          id: "advice-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "The inner call bypasses advice",
          source: `@Service\nclass OrderService {\n    public void placeOrder(Order o) {\n        validate(o);          // direct call: no advice runs\n    }\n\n    @Timed\n    public void validate(Order o) { /* ... */ }\n}\n\n// Fix: inject a Validator bean and call validator.validate(o)`,
        },
        question(
          "q-advice",
          "advice",
          "Why is advice skipped on a self-invocation?",
          {
            thiscall: "The call goes to this, not through the proxy",
            private: ["The method is private", "self-call"],
            thread: "The call runs on another thread",
          },
          "thiscall",
          "Only calls entering through the proxy are intercepted.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "pitfalls",
      title: "Testing and design pitfalls",
      simpler: "The container is very good at hiding where objects come from. That convenience can hide a design problem until the app starts or a test gets slow.",
      blocks: [
        text(
          "pitfalls-text",
          "Prefer constructor injection so a unit test can create the object with plain Java and fakes. A test that must boot the whole container to check one calculation is an integration test wearing a unit test's clothes.\\n\\nWatch for too many dependencies: eight constructor arguments often means the class has several responsibilities. Split it. Watch for circular dependencies too; they usually mean two classes should share a third abstraction.\\n\\nScope mismatches matter. Injecting a request-scoped bean into a singleton means the singleton would hold a stale request, so the container injects a proxy that resolves the current scope at call time. Understanding that layer helps when a bean behaves differently in tests and in production.",
        ),
        question(
          "q-pitfalls",
          "pitfalls",
          "What does a constructor with eight collaborators usually suggest?",
          {
            split: "The class may have several responsibilities",
            framework: ["The framework is too slow", "field-inject"],
            singleton: "All eight should be singletons",
          },
          "split",
          "Look for cohesive groups to extract.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "constructor injection for required collaborators",
      "annotations for wiring at the composition root",
      "proxies for transactions, metrics or security across many beans",
      "a separate bean for methods that need advice",
    ],
    avoid: [
      "field injection in classes meant to be unit tested",
      "assuming an annotation works without a reader or scan",
      "calling advised methods on this",
      "casting proxied beans to concrete classes",
    ],
  },

  explain: {
    prompt: "Explain DI, why annotations alone do nothing, how proxies implement AOP, and why self-invocation loses advice.",
    modelAnswer:
      "Dependency injection means an object receives its collaborators from outside, ideally in the constructor, so it depends on interfaces and can be tested with fakes. A container creates the object graph, manages scope and lifecycle, and reads annotations such as @Component and @Inject. The annotations are metadata: a component scan must find them, or no bean exists. AOP adds cross-cutting behaviour by wrapping beans in a proxy, either a JDK dynamic proxy using interfaces or a CGLIB subclass. Only calls that enter through the proxy are intercepted, so a method calling another method on this skips advice such as @Transactional. Move the advised method into another bean or use AspectJ weaving. Avoid field injection, circular dependencies and casts from proxies to concrete classes.",
  },

  reviewQuestions: [
    reviewQuestion("r-di", "di", "Which injection style supports final fields?", { constructor: "Constructor injection", field: ["Field injection", "field-inject"], setter: "Setter injection" }, "constructor", "Final fields must be set during construction."),
    reviewQuestion("r-scan", "annotations", "Why can a @Service class still be missing from the context?", { scan: "It is outside the component scan", magic: ["Annotations create beans by themselves", "annotation-magic"], final: "It has a final method" }, "scan", "The annotation needs a reader."),
    reviewQuestion("r-proxy", "proxy", "Which proxy type works without interfaces?", { cglib: "CGLIB subclass proxy", jdk: ["JDK dynamic proxy", "self-call"], none: "Neither" }, "cglib", "CGLIB cannot proxy final classes or methods."),
    reviewQuestion("r-self", "advice", "Which call is NOT intercepted by a Spring AOP proxy?", { internal: "this.otherMethod()", external: ["injectedBean.otherMethod()", "self-call"], http: "A controller calling the bean" }, "internal", "Internal calls never reach the proxy."),
  ],

  summary: [
    "DI gives an object its collaborators from outside, preferably via constructor",
    "Annotations are metadata; a container or scan must act on them",
    "Bean scopes decide instance count and lifetime",
    "Spring AOP wraps beans with JDK or CGLIB proxies",
    "Self-invocation bypasses proxy advice such as @Transactional",
    "Circular dependencies and long constructor lists signal design problems",
  ],

  sources: [
    { label: "Spring: Core Technologies (IoC Container)", url: "https://docs.spring.io/spring-framework/reference/core.html" },
    { label: "Spring: AOP Proxies", url: "https://docs.spring.io/spring-framework/reference/core/aop/proxying.html" },
    { label: "Jakarta CDI specification", url: "https://jakarta.ee/specifications/cdi/" },
  ],
};
