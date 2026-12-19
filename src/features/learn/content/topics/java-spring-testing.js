// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-spring-testing",
  title: "Spring Boot test slices and Testcontainers",
  mystery: "A @WebMvcTest starts in two seconds, but a @SpringBootTest for the same controller takes twenty and occasionally fails because a port is in use. Why does one load so much more of the application?",
  minutes: 30,
  lang: "java",
  requires: ["java-junit", "java-di-aop", "java-spring-boot"],

  shortAnswer:
    "A test slice loads only the beans relevant to one layer: @WebMvcTest for controllers, @DataJpaTest for repositories, @WebMvcTest plus a mocked service for HTTP behaviour. @SpringBootTest loads the full context. Spring caches contexts with the same configuration, and Testcontainers provides disposable real services in Docker for integration tests.",

  ideas: [
    { id: "slices", text: "A test slice limits component scanning to one layer, so startup is faster and unrelated beans cannot interfere" },
    { id: "webmvc", text: "@WebMvcTest loads the web layer with MockMvc and leaves service dependencies to a mock" },
    { id: "datajpa", text: "@DataJpaTest configures JPA repositories and a transactional in-memory or container database, rolled back per test" },
    { id: "cache", text: "Spring caches an ApplicationContext and reuses it for tests with the same configuration; differing annotations create new contexts" },
    { id: "containers", text: "Testcontainers starts disposable Docker services such as PostgreSQL or Kafka, giving integration tests the real dependency" },
    { id: "levels", text: "Use the smallest slice that tests the behaviour; reach for a full context only when wiring itself is under test" },
  ],

  misconceptions: [
    {
      id: "full-always",
      belief: "Every Spring test should use @SpringBootTest to be realistic",
      correction: "A full context is slower and couples a unit test to every bean. Test the smallest layer that answers the question.",
    },
    {
      id: "slice-all",
      belief: "@WebMvcTest includes service and repository beans automatically",
      correction: "It scans controllers and web infrastructure. Add a mock for the service, or import an explicit configuration.",
    },
    {
      id: "h2-equal",
      belief: "An in-memory H2 database proves the code works on production PostgreSQL",
      correction: "SQL dialects and constraints differ. Use Testcontainers with the same engine for behaviour that depends on the database.",
    },
  ],

  sections: [
    {
      id: "slices",
      title: "Why slices exist",
      simpler: "Instead of starting the whole restaurant to test one waiter, start the waiter with a stand-in kitchen.",
      blocks: [
        text(
          "slices-text",
          "`@SpringBootTest` starts the full application context: configuration, web server if requested, data sources and every bean. That is useful for wiring tests but slow when all you need is one controller or repository.\\n\\nSlice annotations create a restricted context. `@WebMvcTest`, `@DataJpaTest`, `@WebFluxTest`, `@JsonTest` and `@RestClientTest` import only the auto-configuration and components of one layer. Other layers must be supplied as mocks or explicit imports.\\n\\nA smaller context is faster and gives clearer failures: an unrelated broken bean in another layer cannot stop a controller test.",
        ),
        question(
          "q-slices",
          "slices",
          "What does a test slice do?",
          {
            limit: "Loads only one layer's beans and configuration",
            everything: ["Loads every bean in the application", "full-always"],
            none: "Loads no Spring configuration at all",
          },
          "limit",
          "Less context means faster startup and fewer unrelated failures.",
        ),
      ],
    },
    {
      id: "webmvc",
      title: "Controller tests with MockMvc",
      simpler: "MockMvc sends an HTTP-shaped request straight to the controller, without opening a real port.",
      blocks: [
        text(
          "webmvc-text",
          "`@WebMvcTest(OrderController.class)` loads the controller, MVC infrastructure and converters, but not @Service beans. Supply the collaborator as a mock. In Spring Boot 3.4 and later the annotation is `@MockitoBean`; older releases use `@MockBean`.\\n\\n`MockMvc` performs requests in-process: `mockMvc.perform(get(\"/orders/1\")).andExpect(status().isOk())` checks routing, JSON binding, validation and serialisation without a network socket. Use `jsonPath` to assert response fields and `objectMapper` to build request bodies.\\n\\nThis is not a full HTTP test: filters and security configuration are included only if the slice loads them, and there is no real client, port or DNS.",
        ),
        {
          id: "webmvc-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "A controller slice with a mocked service",
          source: `@WebMvcTest(OrderController.class)\nclass OrderControllerTest {\n    @MockitoBean OrderService service;      // @MockBean on Boot < 3.4\n    @Autowired MockMvc mockMvc;\n\n    @Test\n    void returnsOrder() throws Exception {\n        when(service.find(1L)).thenReturn(new Order(1L, "Ada"));\n        mockMvc.perform(get("/orders/1"))\n               .andExpect(status().isOk())\n               .andExpect(jsonPath("$.customer").value("Ada"));\n    }\n}`,
        },
        question(
          "q-webmvc",
          "webmvc",
          "Which bean is NOT loaded by @WebMvcTest by default?",
          {
            service: "A plain @Service bean",
            controller: ["The controller under test", "slice-all"],
            converter: "A JSON converter",
          },
          "service",
          "Provide it as a mock or import its configuration.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "datajpa",
      title: "Repository slices",
      simpler: "A repository test starts with a database just for the test. Each test runs in a transaction that is rolled back, so the next one sees a clean database.",
      blocks: [
        text(
          "datajpa-text",
          "`@DataJpaTest` scans @Entity and Spring Data repositories, configures an embedded database and makes tests transactional by default. Changes are rolled back after each test, so fixtures do not leak.\\n\\nAn embedded H2 database is fast but not identical to production PostgreSQL or MySQL. Differences in SQL dialect, generated keys and constraint behaviour can hide bugs. A container with the real engine is the reliable choice for behaviour that depends on SQL details.\\n\\nUse `@Import` to bring in a concrete configuration and `@Transactional(propagation = NOT_SUPPORTED)` when the test needs to observe commits rather than a single transaction.",
        ),
        question(
          "q-datajpa",
          "datajpa",
          "What happens to database changes made by a @DataJpaTest?",
          {
            rollback: "They are rolled back after the test",
            commit: ["They are committed permanently", "h2-equal"],
            shared: "They are shared with the next test",
          },
          "rollback",
          "Tests are transactional by default in this slice.",
        ),
      ],
    },
    {
      id: "cache",
      title: "Context caching",
      simpler: "Spring keeps each assembled application context in a drawer. The next test with the same ingredients reuses it instead of rebuilding it.",
      blocks: [
        text(
          "cache-text",
          "Starting an ApplicationContext is expensive. Spring's TestContext framework caches contexts by a key built from configuration classes, active profiles, property sources, context customizers and test listeners. Two tests with the same key share one context.\\n\\nAdding a different @MockBean, profile or property value creates a new key and a new context, which is why a suite with twenty slightly different annotations can start twenty contexts. Reuse a common base configuration to keep the suite fast.\\n\\nA cached context also carries dirty state. Annotate a test with @DirtiesContext when it changes singleton state that later tests must not see; use it sparingly because it forces a rebuild.",
        ),
        realCase(
          "cache-case",
          "The suite that got slower every week",
          "Each new test class added a different @MockBean and a slightly different property override.",
          "Startup time grew from seconds to minutes, and memory pressure increased.",
          "Every variation produced a distinct context key, so Spring rebuilt the application repeatedly.",
          "Group tests by shared configuration and use fewer distinct mock and property combinations.",
        ),
        question(
          "q-cache",
          "cache",
          "Which change is most likely to create a new cached context?",
          {
            mock: "A different @MockitoBean definition",
            method: ["A new @Test method", "full-always"],
            assert: "A different assertion",
          },
          "mock",
          "The mock definition is part of the cache key.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "containers",
      title: "Testcontainers",
      simpler: "A test asks Docker for a fresh database, uses it, and throws the container away. No shared test server, no leftover data.",
      blocks: [
        text(
          "containers-text",
          "Testcontainers starts real services in short-lived Docker containers. A `@Container` field with `PostgreSQLContainer` gives the test a JDBC URL, username and password. `@DynamicPropertySource` copies those values into the Spring environment before the context starts.\\n\\nA singleton container pattern starts one container for the whole suite and reuses it, which is faster than one per test class. Tests still need unique data or cleanup to avoid interfering with each other.\\n\\nContainers need a working Docker daemon, which is unavailable in many CI sandboxes. When Docker is not available, an embedded database can cover simple queries, but SQL-specific behaviour must be tested against the real engine somewhere.",
        ),
        {
          id: "containers-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "A real PostgreSQL for integration tests",
          source: `@Testcontainers\nclass OrderRepositoryIT {\n    @Container\n    static final PostgreSQLContainer<?> DB =\n        new PostgreSQLContainer<>("postgres:16-alpine");\n\n    @DynamicPropertySource\n    static void props(DynamicPropertyRegistry r) {\n        r.add("spring.datasource.url", DB::getJdbcUrl);\n        r.add("spring.datasource.username", DB::getUsername);\n        r.add("spring.datasource.password", DB::getPassword);\n    }\n}`,
        },
        question(
          "q-containers",
          "containers",
          "Which annotation passes container values into a Spring test context?",
          {
            dynamic: "@DynamicPropertySource",
            mockbean: ["@MockitoBean", "h2-equal"],
            nested: "@Nested",
          },
          "dynamic",
          "It registers properties before the context starts.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "levels",
      title: "Choosing the right level",
      simpler: "Use the cheapest test that can catch the bug. Controller formatting needs a slice; wiring between real beans needs the whole context.",
      blocks: [
        text(
          "levels-text",
          "A practical split: plain JUnit tests for business rules, @WebMvcTest for routing and JSON, @DataJpaTest for query behaviour, and a small number of @SpringBootTest checks that the application actually assembles.\\n\\nIntegration tests with Testcontainers verify that the application and a real dependency agree. They are slower, so keep the scenario set focused on the risky seams: SQL, migrations, message formats and client configuration.\\n\\nAvoid a pyramid made only of slow full-context tests. Fast tests give immediate feedback; slow tests give confidence. Both have a place, and the name of a test class should say which one it is.",
        ),
        question(
          "q-levels",
          "levels",
          "Which bug is best caught by @WebMvcTest?",
          {
            json: "A field missing from the JSON response",
            sql: ["A SQL query returning the wrong rows", "h2-equal"],
            wiring: "A missing bean in the full application",
          },
          "json",
          "Serialisation and routing live in the web slice.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "@WebMvcTest for controllers, validation and JSON",
      "@DataJpaTest for repository behaviour",
      "@SpringBootTest for a few wiring checks",
      "Testcontainers when SQL or a broker must match production",
    ],
    avoid: [
      "starting the full context for a pure business rule",
      "expecting @WebMvcTest to include service beans",
      "assuming H2 proves PostgreSQL behaviour",
      "many near-identical context configurations",
    ],
  },

  explain: {
    prompt: "Explain Spring test slices, context caching, and when Testcontainers is worth the extra cost.",
    modelAnswer:
      "A slice annotation loads only the beans of one layer, so @WebMvcTest scans controllers and web infrastructure while a @Service must be supplied as a mock, and @DataJpaTest configures repositories with a transactional embedded or container database rolled back per test. @SpringBootTest loads everything and is reserved for wiring checks. Spring caches contexts by configuration key, so different mocks, profiles or properties create new contexts and slow the suite; reuse common configurations. Testcontainers starts disposable Docker services with real engines, and @DynamicPropertySource feeds their connection details into the test context. Use it where the exact SQL dialect or broker behaviour matters, because an embedded database is not a perfect stand-in.",
  },

  reviewQuestions: [
    reviewQuestion("r-slice", "slices", "Which annotation tests controllers only?", { webmvc: "@WebMvcTest", datajpa: ["@DataJpaTest", "slice-all"], boot: "@SpringBootTest" }, "webmvc", "Other layers must be mocked or imported."),
    reviewQuestion("r-rollback", "datajpa", "What is the default transaction behaviour in @DataJpaTest?", { rollback: "Rollback after each test", commit: ["Commit after each test", "h2-equal"], none: "No transaction" }, "rollback", "Fixtures do not leak between tests."),
    reviewQuestion("r-cache", "cache", "Which change creates a new cached context?", { profile: "A different active profile", name: ["A different test method", "full-always"], assertion: "A different assertion" }, "profile", "Profiles are part of the cache key."),
    reviewQuestion("r-container", "containers", "Why use Testcontainers over H2?", { real: "It runs the real database engine", speed: ["It is faster", "h2-equal"], nodocker: "It needs no Docker" }, "real", "SQL dialects and constraints then match production."),
  ],

  summary: [
    "Test slices load only one layer of the application",
    "@WebMvcTest uses MockMvc and needs mocked service beans",
    "@DataJpaTest is transactional and rolls back per test",
    "Spring caches contexts by configuration key",
    "Testcontainers runs real services in disposable Docker containers",
    "Choose the smallest test level that can catch the bug",
  ],

  sources: [
    { label: "Spring Boot Testing", url: "https://docs.spring.io/spring-boot/reference/testing/" },
    { label: "Spring TestContext Framework", url: "https://docs.spring.io/spring-framework/reference/testing/testcontext-framework.html" },
    { label: "Testcontainers for Java", url: "https://java.testcontainers.org/" },
  ],
};
