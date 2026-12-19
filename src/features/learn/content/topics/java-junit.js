// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-junit",
  title: "JUnit 5, lifecycle and parameterized tests",
  mystery: "A test passes alone and fails when run after another test. Both tests create their own objects. What state could they be sharing?",
  minutes: 30,
  lang: "java",
  requires: ["java-exceptions", "java-build-tools"],

  shortAnswer:
    "JUnit 5 is JUnit Platform plus Jupiter, the test API, and Vintage for old JUnit 4 tests. @Test marks a test; @BeforeEach and @AfterEach run around each method. Arrange-Act-Assert or Given-When-Then keeps a test readable. @ParameterizedTest with a source annotation reuses one test for many inputs, and @Nested groups related tests. AssertJ offers fluent assertions as an alternative to JUnit's assertEquals.",

  ideas: [
    { id: "platform", text: "JUnit 5 separates the Platform launcher, the Jupiter API and the Vintage engine for JUnit 4 tests" },
    { id: "lifecycle", text: "@BeforeEach and @AfterEach run per test, @BeforeAll and @AfterAll once per class; a fresh instance is created per test by default" },
    { id: "assertions", text: "assertEquals checks values, assertThrows checks exceptions, assertAll groups assertions; AssertJ provides fluent assertions" },
    { id: "structure", text: "Given-When-Then or Arrange-Act-Assert separates setup, action and verification so a failure is easy to locate" },
    { id: "parameterized", text: "@ParameterizedTest with @ValueSource, @CsvSource or a method source runs one test over many inputs" },
    { id: "nested", text: "@Nested classes group tests by behaviour and can share an outer fixture; @DisplayName improves reports" },
  ],

  misconceptions: [
    {
      id: "shared-instance",
      belief: "JUnit 5 reuses the same test instance for every method in a class",
      correction: "The default lifecycle creates a new instance per test method, so instance fields do not leak between tests unless they are static.",
    },
    {
      id: "assert-many",
      belief: "A test should assert exactly one thing",
      correction: "Asserting several related properties is fine. assertAll or AssertJ's soft assertions report every failure instead of stopping at the first.",
    },
    {
      id: "parameter-loop",
      belief: "A loop inside a @Test is the same as a parameterized test",
      correction: "A parameterized test reports each input as its own case and can supply arguments from CSV, methods or enums.",
    },
  ],

  sections: [
    {
      id: "platform",
      title: "JUnit Platform, Jupiter and Vintage",
      simpler: "Platform is the launcher, Jupiter is the test language, and Vintage lets old JUnit 4 tests run on the same launcher.",
      blocks: [
        text(
          "platform-text",
          "JUnit 5 is modular. `junit-platform` discovers and launches tests, `junit-jupiter` provides `@Test`, assertions and extensions, and `junit-vintage` runs JUnit 4 tests on the same platform.\\n\\nA build needs the Jupiter API to compile tests and the engine on the test runtime classpath; build plugins usually provide the launcher. On Maven, `junit-jupiter` aggregates api, params and engine.\\n\\nExtensions replace JUnit 4 rules. `@ExtendWith` registers them declaratively; `@RegisterExtension` registers an instance as a field.",
        ),
        question(
          "q-platform",
          "platform",
          "Which part of JUnit 5 supplies @Test and assertions?",
          {
            jupiter: "Jupiter",
            platform: ["Platform", "shared-instance"],
            vintage: "Vintage",
          },
          "jupiter",
          "Platform launches; Jupiter is the test API.",
        ),
      ],
    },
    {
      id: "lifecycle",
      title: "Lifecycle callbacks",
      simpler: "Before each test, set the table. After each test, clear it. Do it once for the whole class only when the setup really is shared.",
      blocks: [
        text(
          "lifecycle-text",
          "`@BeforeEach` runs before every test method, `@AfterEach` after every test method, even when the test fails. `@BeforeAll` and `@AfterAll` run once per class and must be static unless the test class uses `@TestInstance(PER_CLASS)`.\\n\\nThe default `PER_METHOD` lifecycle gives each test a fresh instance, which prevents accidental state sharing. Static fields and external resources can still leak.\\n\\nTeardown belongs in @AfterEach or try-with-resources so it runs on failure. A test that leaves a temp file or an open connection behind makes later tests flaky.",
        ),
        {
          id: "lifecycle-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Lifecycle around each test",
          source: `import org.junit.jupiter.api.*;\n\nclass CalculatorTest {\n    private Calculator calculator;\n\n    @BeforeEach\n    void setUp() { calculator = new Calculator(); }\n\n    @Test\n    void addsTwoNumbers() {\n        assertEquals(4, calculator.add(2, 2));\n    }\n\n    @AfterEach\n    void cleanUp() { /* close resources */ }\n}`,
        },
        question(
          "q-lifecycle",
          "lifecycle",
          "Which annotation runs before every test method?",
          {
            beforeeach: "@BeforeEach",
            beforeall: ["@BeforeAll", "shared-instance"],
            aftereach: "@AfterEach",
          },
          "beforeeach",
          "@BeforeAll runs once per class.",
        ),
      ],
    },
    {
      id: "assertions",
      title: "Assertions",
      simpler: "An assertion is a claim the test makes. A good message says what was expected and what actually happened.",
      blocks: [
        text(
          "assertions-text",
          "Jupiter provides `assertEquals`, `assertTrue`, `assertNull`, `assertThrows` and `assertAll`. `assertThrows` returns the thrown exception so you can check its message or cause. `assertAll` evaluates every lambda and reports all failures together.\\n\\nAssertJ adds a fluent style: `assertThat(list).hasSize(2).extracting(\"name\").containsExactly(\"Ada\", \"Ben\")`. It reads close to a sentence and produces detailed failure messages.\\n\\nAvoid `assertTrue(x == y)` when `assertEquals(x, y)` would print both values. Prefer a specific assertion over a generic one, because the failure message is what a developer reads first.",
        ),
        compare(
          "assertions-compare",
          `assertTrue(result.name().equals("Ada"));\nassertTrue(items.size() == 2);`,
          `assertEquals("Ada", result.name());\nassertThat(items).hasSize(2);`,
          "Specific assertions print expected and actual values on failure.",
        ),
        question(
          "q-assertions",
          "assertions",
          "Which Jupiter assertion checks several conditions and reports all failures?",
          {
            all: "assertAll",
            true: ["assertTrue", "assert-many"],
            throws: "assertThrows",
          },
          "all",
          "Each condition is a lambda inside assertAll.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "structure",
      title: "Given-When-Then",
      simpler: "First describe the starting state, then do one thing, then check what happened. Three blocks make a test easy to skim.",
      blocks: [
        text(
          "structure-text",
          "Arrange-Act-Assert and Given-When-Then are the same idea with different words. Setup goes in the first block, the single action under test in the second, and assertions in the third. Blank lines or comments can mark the blocks.\\n\\nA test that performs several actions is often testing several behaviours. Split it so the failing test names the broken behaviour. Test method names should state the outcome: `rejectsEmptyPassword` is more useful than `testPassword`.\\n\\nKeep fixtures minimal. A test that builds twenty objects before checking one flag is hard to maintain; a helper or a builder can hide the noise without hiding the behaviour.",
        ),
        realCase(
          "structure-case",
          "The test that did everything",
          "A single test created a user, logged in, changed a password, logged out and checked four results.",
          "When it failed, no one knew which step broke, and fixing one assertion changed several others.",
          "The test covered multiple behaviours with one name and one assertion block.",
          "Split it into four focused tests, each with its own Given-When-Then structure.",
        ),
        question(
          "q-structure",
          "structure",
          "What belongs in the 'When' block?",
          {
            action: "The single action under test",
            setup: ["Object creation and fixtures", "assert-many"],
            verify: "All assertions",
          },
          "action",
          "One action makes a failure easy to interpret.",
        ),
      ],
    },
    {
      id: "parameterized",
      title: "Parameterized tests",
      simpler: "Write the test once and hand it a table of inputs. Each row becomes its own reported case.",
      blocks: [
        text(
          "parameterized-text",
          "`@ParameterizedTest` needs at least one argument source. `@ValueSource` supplies literals, `@CsvSource` rows of values, `@EnumSource` enum constants, and `@MethodSource` a stream from a static factory method. `@NullAndEmptySource` covers common edge cases.\\n\\nUse `@DisplayName` on the test or a `name` attribute on the source to make reports readable: `name = \"{0} + {1} = {2}\"`. Each row is reported separately, so one failing input does not hide the others.\\n\\nA loop inside one @Test is cheaper to write but reports as a single case. Use it only when the inputs are an implementation detail of one behaviour.",
        ),
        {
          id: "parameterized-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "One test, many reported cases",
          source: `import org.junit.jupiter.params.ParameterizedTest;\nimport org.junit.jupiter.params.provider.CsvSource;\n\n@ParameterizedTest(name = "{0} + {1} = {2}")\n@CsvSource({"1, 2, 3", "0, 0, 0", "-1, 1, 0"})\nvoid addsPairs(int a, int b, int expected) {\n    assertEquals(expected, calculator.add(a, b));\n}`,
        },
        question(
          "q-parameterized",
          "parameterized",
          "How does a parameterized test differ from a loop in a @Test?",
          {
            cases: "Each input is reported as its own test case",
            speed: ["It always runs faster", "parameter-loop"],
            only: "It can only test strings",
          },
          "cases",
          "Failures are isolated to one input row.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "nested",
      title: "Nested tests and naming",
      simpler: "Group tests the way you describe the behaviour: one group for a valid input, another for errors. Reports then read like a specification.",
      blocks: [
        text(
          "nested-text",
          "An inner, non-static class annotated `@Nested` inherits the outer test instance and its @BeforeEach methods. It lets a fixture be shared by a group of tests without making it static.\\n\\n`@DisplayName` changes the name shown in reports and can describe behaviour in plain language, including spaces. Keep the method name descriptive too, because IDEs and stack traces use it.\\n\\nDo not over-nest. Two levels are usually enough: a class for the unit and nested groups for distinct states. Deeper trees are harder to scan than a well-named flat list.",
        ),
        question(
          "q-nested",
          "nested",
          "Which annotation groups tests while sharing the outer test instance?",
          {
            nested: "@Nested",
            nestedstatic: ["A static inner class", "shared-instance"],
            display: "@DisplayName",
          },
          "nested",
          "A static inner class is independent of the outer instance.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "a fresh fixture per test via @BeforeEach",
      "assertThrows for error paths and assertAll for related checks",
      "Given-When-Then to name one behaviour per test",
      "parameterized tests for tables of inputs",
    ],
    avoid: [
      "static mutable fixtures that leak between tests",
      "one test covering several unrelated behaviours",
      "assertTrue for equality checks that could print values",
    ],
  },

  explain: {
    prompt: "Explain JUnit 5's modules, its lifecycle annotations, and how parameterized tests and Given-When-Then improve a suite.",
    modelAnswer:
      "JUnit 5 splits into the Platform that discovers and launches tests, Jupiter that provides @Test and assertions, and Vintage that runs JUnit 4 tests. By default each test method gets a fresh test instance, so @BeforeEach and @AfterEach set up and clean up per test while @BeforeAll and @AfterAll run once per class. Assertions should be specific: assertEquals prints expected and actual, assertThrows returns the exception for further checks, and assertAll reports multiple failures. AssertJ offers fluent assertions. Given-When-Then separates setup, action and verification so a failure points at one behaviour. Parameterized tests use @ValueSource, @CsvSource or a method source to report each input as its own case, and @Nested groups related tests around a shared fixture.",
  },

  reviewQuestions: [
    reviewQuestion("r-modules", "platform", "Which JUnit 5 module provides the test API?", { jupiter: "Jupiter", vintage: ["Vintage", "shared-instance"], gradle: "Gradle" }, "jupiter", "Platform is the launcher; Vintage runs old tests."),
    reviewQuestion("r-fresh", "lifecycle", "What does JUnit 5 create by default for each test method?", { instance: "A new test instance", thread: ["A new thread", "assert-many"], class: "A new class loader" }, "instance", "PER_METHOD prevents field leakage."),
    reviewQuestion("r-throws", "assertions", "Which assertion returns the exception for further inspection?", { throws: "assertThrows", true: ["assertTrue", "assert-many"], all: "assertAll" }, "throws", "You can check the message or cause on the returned object."),
    reviewQuestion("r-source", "parameterized", "Which annotation supplies comma-separated rows?", { csv: "@CsvSource", value: ["@ValueSource", "parameter-loop"], enum: "@EnumSource" }, "csv", "@ValueSource supplies single literal values."),
  ],

  summary: [
    "JUnit 5 has Platform, Jupiter and Vintage modules",
    "A fresh test instance is created per method by default",
    "@BeforeEach and @AfterEach run around every test",
    "Prefer specific assertions; assertAll reports several failures",
    "Given-When-Then keeps one behaviour per test",
    "Parameterized tests report each input row as its own case",
  ],

  sources: [
    { label: "JUnit 5 User Guide", url: "https://junit.org/junit5/docs/current/user-guide/" },
    { label: "JUnit Jupiter API", url: "https://junit.org/junit5/docs/current/api/" },
    { label: "AssertJ documentation", url: "https://assertj.github.io/doc/" },
  ],
};
