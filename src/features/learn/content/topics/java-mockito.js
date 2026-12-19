// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-mockito",
  title: "Mockito mocks, stubbing and matchers",
  mystery: "A test stubs a method, but the stub never applies. The production code calls the same method with the same-looking value. What could make two equal-looking arguments different to Mockito?",
  minutes: 30,
  lang: "java",
  requires: ["java-junit", "java-interfaces"],

  shortAnswer:
    "Mockito creates a test double that records calls and returns stubbed values. `when(dep.call(arg)).thenReturn(value)` sets a stub; `verify(dep).call(arg)` checks an interaction. Matchers such as `any`, `eq` and `argThat` replace exact values, and all arguments in one call must use matchers. Mocks are generated with Byte Buddy, with inline instrumentation able to mock final classes and methods in Mockito 5.",

  ideas: [
    { id: "mock", text: "A mock replaces a collaborator so a unit test controls its behaviour and does not need real services" },
    { id: "stub", text: "when(...).thenReturn(...) defines a response; unstubbed calls return default values such as null, 0 or false" },
    { id: "verify", text: "verify checks that an interaction happened; verifyNoMoreInteractions or verifyNoInteractions catch extra calls" },
    { id: "matchers", text: "ArgumentMatchers replace exact values; mixing raw values and matchers in one call breaks stubbing" },
    { id: "generation", text: "Mockito generates mocks with Byte Buddy; the inline mock maker can mock final classes and static methods" },
    { id: "pitfalls", text: "Stubbing too much, verifying implementation details and mocking value objects make tests brittle" },
  ],

  misconceptions: [
    {
      id: "mock-real",
      belief: "A mocked object still runs its real method unless you stub it",
      correction: "A mock does not run real code. Unstubbed methods return a default value; use spy or CALLS_REAL_METHODS when you need real behaviour.",
    },
    {
      id: "mix-matchers",
      belief: "You can mix a matcher with a literal value in one stub",
      correction: "If one argument uses a matcher, all arguments must. Otherwise Mockito reports InvalidUseOfMatchersException.",
    },
    {
      id: "verify-everything",
      belief: "Every good test should verify every call a mock received",
      correction: "Verify interactions that are the behaviour under test. Verifying internal calls locks the test to one implementation.",
    },
  ],

  sections: [
    {
      id: "mock",
      title: "What a mock replaces",
      simpler: "A mock is an actor playing the role of a collaborator. You tell it what to say, and you can later ask it what it was asked to do.",
      blocks: [
        text(
          "mock-text",
          "A unit test checks one unit. If that unit calls a payment gateway, an email service or a clock, a mock stands in for the dependency with predictable behaviour. `mock(Clock.class)` creates one; in Spring tests `@MockitoBean` or `@MockBean` supplies a mock to the container.\\n\\nA **stub** controls outputs; a **mock** can also be verified. Mockito uses the same object for both. A **spy** wraps a real object and calls through unless you stub a method.\\n\\nPrefer mocks at the boundary of the system, not for value objects or your own data classes. A test that mocks everything except the class under test often measures the mocking setup rather than the behaviour.",
        ),
        question(
          "q-mock",
          "mock",
          "What does an unstubbed method on a Mockito mock return?",
          {
            default: "A default value such as null, 0 or false",
            real: ["The result of the real method", "mock-real"],
            throw: "Always an exception",
          },
          "default",
          "Use spy when you want real behaviour.",
        ),
      ],
    },
    {
      id: "stub",
      title: "Stubbing answers",
      simpler: "You tell the actor: when asked this question, give that answer. If it is asked something else, it gives a blank answer.",
      blocks: [
        text(
          "stub-text",
          "`when(gateway.charge(amount)).thenReturn(receipt);` tells the mock what to return for a matching call. `thenThrow(exception)` covers error paths and can take several answers in order. `doReturn(...).when(mock).method()` is useful for spies or void methods, where calling the method inside `when` would run real code.\\n\\nStub only calls the test actually needs. Mockito can be configured to report unnecessary stubbings, which is a useful signal that the test is over-specified.\\n\\nA stub is matched by arguments. If the production code passes a different object with the same apparent contents and the class has no equals implementation, the stub will not match and the mock returns its default value.",
        ),
        {
          id: "stub-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Stubbing a dependency",
          source: `PaymentGateway gateway = mock(PaymentGateway.class);\nOrderService service = new OrderService(gateway);\n\nwhen(gateway.charge(any(Money.class)))\n        .thenReturn(new Receipt("ok"));\n\nReceipt r = service.placeOrder(new Money(10));\nassertEquals("ok", r.status());`,
        },
        question(
          "q-stub",
          "stub",
          "Which method sets the return value for a stubbed call?",
          {
            stubresponse: "thenReturn",
            verify: ["verify", "mock-real"],
            assert: "assertEquals",
          },
          "stubresponse",
          "verify checks calls; it does not define answers.",
        ),
      ],
    },
    {
      id: "verify",
      title: "Verifying interactions",
      simpler: "After the test, ask the actor: did anyone call you, how many times, and with what?",
      blocks: [
        text(
          "verify-text",
          "`verify(gateway).charge(amount)` checks exactly one matching call. `verify(gateway, times(2))` checks a count, `never()` checks absence, and `inOrder(...)` checks relative order. `verifyNoMoreInteractions` catches calls you did not expect, but it makes tests fragile when the unit legitimately gains a new call.\\n\\nVerify outcomes when they are observable, and interactions when the side effect is the behaviour under test. Sending an email is a behaviour worth verifying; asking a formatter for the date three times is an implementation detail.\\n\\nA test with many verify calls and no state assertion is usually asserting the algorithm instead of the result.",
        ),
        compare(
          "verify-compare",
          `verify(gateway).charge(amount);\nverify(gateway).log(amount);\nverify(gateway).notify(amount);`,
          `assertEquals("ok", result.status());\nverify(gateway).charge(amount);`,
          "Check the result first, then only the interaction that is part of the contract.",
        ),
        question(
          "q-verify",
          "verify",
          "Which verification checks that a call never happened?",
          {
            never: "verify(mock, never()).call()",
            times: ["verify(mock, times(0)).call()", "mock-real"],
            nocalls: "verifyNoInteractions(mock)",
          },
          "never",
          "times(0) also works, but never() reads clearly.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "matchers",
      title: "Argument matchers",
      simpler: "Instead of demanding an exact object, you can say 'any money', 'a value equal to ten', or 'a request where the flag is true'.",
      blocks: [
        text(
          "matchers-text",
          "`any(Class)`, `eq(value)`, `contains`, `argThat(predicate)` and `capture()` are argument matchers. They let a stub apply to a family of calls. `any()` matches anything including null; `any(Class)` matches non-null instances of that type in Mockito 5.\\n\\nThe trap: if one argument in a call uses a matcher, **all** arguments must use matchers. `when(service.find(eq(\"ada\"), 10))` throws InvalidUseOfMatchersException; use `eq(10)` for the second argument.\\n\\n`ArgumentCaptor` captures the actual argument for later assertions, which is useful when the object was built inside the code under test. Custom `argThat` matchers should be named and small; a large predicate hides the expectation.",
        ),
        realCase(
          "matchers-case",
          "The stub that never matched",
          "A test stubbed `lookup(eq(request), 30)` but the service called `lookup(request, 30)` with a freshly built object.",
          "The mock returned null and the test failed in an unrelated assertion.",
          "The request class had no equals implementation, so argument equality used identity.",
          "Use argThat with a predicate on the relevant fields, or capture the argument and assert on it.",
        ),
        question(
          "q-matchers",
          "matchers",
          "Why does when(service.find(eq(\"ada\"), 10)) fail?",
          {
            mix: "One argument uses a matcher and the other does not",
            null: ["eq does not accept strings", "mix-matchers"],
            stubbing: "when cannot be used with two arguments",
          },
          "mix",
          "Use eq(10) for the second argument too.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "generation",
      title: "How mocks are generated",
      simpler: "Mockito builds a stand-in class at runtime. Modern Mockito can also rewrite bytecode so even final classes can be replaced.",
      blocks: [
        text(
          "generation-text",
          "Mockito uses Byte Buddy to generate a subclass or interface implementation at runtime. By default a mock of a class is a subclass, so final classes and final methods cannot be overridden by that route.\\n\\nThe **inline mock maker** instruments the class with a Java agent instead, allowing final classes, final methods and static methods to be mocked. It became the default in Mockito 5; older versions need `mockito-inline` on the test classpath.\\n\\n`mockStatic(Clock.class)` uses the same instrumentation and must be closed with try-with-resources, because the instrumentation is thread-local. Overusing static mocks often means the code should take a Clock or other dependency as an argument.",
        ),
        question(
          "q-generation",
          "generation",
          "Which mock maker can mock final classes by default in Mockito 5?",
          {
            inline: "The inline mock maker",
            subclass: ["The subclass mock maker", "mock-real"],
            junit: "The JUnit platform",
          },
          "inline",
          "It instruments bytecode through a Java agent.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "pitfalls",
      title: "Keeping tests useful",
      simpler: "A mock test is only as good as its assumptions. If the stub pretends the world is different from production, a green test proves nothing.",
      blocks: [
        text(
          "pitfalls-text",
          "Brittle mock tests usually have too many stubs, too many verify calls, or mocks of simple data classes. They fail when the implementation is refactored even though the result is still correct.\\n\\nPrefer real objects for value types, clocks you control through an interface, and an in-memory database for repository behaviour in integration tests. Mock at the boundary: network clients, message brokers and external APIs.\\n\\nMockito's strict stubs, enabled by default with the JUnit 5 extension, report unused stubbings and argument mismatches. That feedback catches a test whose setup no longer matches the code.",
        ),
        question(
          "q-pitfalls",
          "pitfalls",
          "Which is the best candidate to mock in a unit test?",
          {
            external: "A remote payment client",
            value: ["A simple Money value object", "verify-everything"],
            list: "An ArrayList of inputs",
          },
          "external",
          "Mocks pay off at slow or unpredictable boundaries.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "mocking external services and clocks at the boundary",
      "stubbing error paths that are hard to produce for real",
      "verify for calls that are the behaviour under test",
      "argument captors or argThat for objects built inside the unit",
    ],
    avoid: [
      "mocking value objects and collections",
      "mixing matchers with literal arguments",
      "verifying every internal interaction",
      "static mocks where an injected dependency would work",
    ],
  },

  explain: {
    prompt: "Explain what a Mockito mock does, how stubbing and verification differ, why matchers must be used consistently, and how mocks are generated.",
    modelAnswer:
      "A Mockito mock is a generated test double that does not run real code; unstubbed methods return defaults. when(...).thenReturn(...) defines an answer for matching arguments, while verify(...) checks which calls happened. Check the result of the unit first and verify only interactions that are part of the contract. Argument matchers such as any, eq and argThat broaden matching, but all arguments of a call must use matchers or Mockito throws InvalidUseOfMatchersException; ArgumentCaptor captures values built inside the code. Mockito generates subclasses with Byte Buddy, and the inline mock maker uses a Java agent to mock final and static members, which is the default in Mockito 5. Mock boundaries such as remote clients, not value objects, and use strict stubs to catch stale setup.",
  },

  reviewQuestions: [
    reviewQuestion("r-default", "mock", "What does an unstubbed boolean-returning mock method return?", { false: "false", nullv: ["null", "mock-real"], throw: "An exception" }, "false", "Primitives return their zero value."),
    reviewQuestion("r-verify", "verify", "Which call checks a mock was never invoked?", { never: "verify(mock, never()).call()", stub: ["when(mock).call()", "verify-everything"], real: "spy(mock)" }, "never", "never() is a VerificationMode."),
    reviewQuestion("r-matcher", "matchers", "Which call is valid?", { all: "when(f.find(eq(\"a\"), anyInt()))", mixed: ["when(f.find(eq(\"a\"), 1))", "mix-matchers"], raw: "when(f.find(\"a\", anyInt()))" }, "all", "All arguments must use matchers."),
    reviewQuestion("r-inline", "generation", "What enables mocking final classes in Mockito 5?", { inline: "The inline mock maker", vintage: ["JUnit Vintage", "mock-real"], spy: "A spy" }, "inline", "It instruments bytecode with a Java agent."),
  ],

  summary: [
    "A mock records calls and returns stubbed values; it runs no real code",
    "when(...).thenReturn(...) defines answers; verify(...) checks interactions",
    "Unstubbed methods return default values",
    "All arguments must use matchers if any argument does",
    "Mockito 5 uses the inline mock maker by default for final members",
    "Mock boundaries, not value objects or every internal call",
  ],

  sources: [
    { label: "Mockito documentation", url: "https://javadoc.io/doc/org.mockito/mockito-core/latest/org/mockito/Mockito.html" },
    { label: "Mockito: ArgumentMatchers", url: "https://javadoc.io/doc/org.mockito/mockito-core/latest/org/mockito/ArgumentMatchers.html" },
    { label: "Byte Buddy", url: "https://bytebuddy.net/" },
  ],
};
