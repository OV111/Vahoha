// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-spring-boot",
  title: "Spring Boot and data access",
  mystery: "A class with no configuration declares a DataSource, a transaction manager and a web server, and the application starts. Who created those objects, and how can you replace one?",
  minutes: 35,
  lang: "java",
  requires: ["java-di-aop", "java-build-tools", "db-connections", "db-n-plus-one"],

  shortAnswer:
    "Spring Boot combines auto-configuration, starters and an embedded server. It adds beans when certain classes are on the classpath and no equivalent bean exists, and backs off when you define your own. Configuration comes from properties, YAML, environment variables and profiles. For data access, a DataSource plus JdbcTemplate or Spring Data JPA repositories handles connections, transactions and mapping.",

  ideas: [
    { id: "autoconfig", text: "Auto-configuration creates beans when classpath and property conditions match and backs off when the application defines its own" },
    { id: "starters", text: "Starters are dependency bundles such as spring-boot-starter-web or -data-jpa with tested compatible versions" },
    { id: "embedded", text: "An embedded servlet or reactive server runs inside the application, so a plain JAR is runnable without a separate app server" },
    { id: "config", text: "Externalised configuration uses application.properties or YAML, environment variables and profiles with @ConfigurationProperties" },
    { id: "jdbc", text: "DataSource pools connections; JdbcTemplate handles resources and exceptions, and Spring Data JPA adds repositories and transactions" },
    { id: "packaging", text: "An executable JAR uses a custom class loader; native images and containers are alternative deployment shapes" },
  ],

  misconceptions: [
    {
      id: "magic",
      belief: "Auto-configuration overrides beans the application defines",
      correction: "Most auto-configurations are conditional on a missing bean. Defining your own DataSource, for example, makes Boot step back.",
    },
    {
      id: "starter-runtime",
      belief: "A starter contains the entire framework and application server code",
      correction: "A starter is a curated list of dependencies; the actual libraries come from the repository through transitive resolution.",
    },
    {
      id: "jpa-auto",
      belief: "Spring Data JPA automatically knows which database to connect to",
      correction: "A JDBC URL, credentials and a driver are still needed; Boot derives them from configuration or fails at startup.",
    },
  ],

  sections: [
    {
      id: "autoconfig",
      title: "Conditional auto-configuration",
      simpler: "Spring Boot looks at what is on the classpath and what you have already defined, then fills in the missing pieces.",
      blocks: [
        text(
          "autoconfig-text",
          "`@SpringBootApplication` combines component scanning, configuration and `@EnableAutoConfiguration`. Auto-configuration classes use conditions such as `@ConditionalOnClass`, `@ConditionalOnMissingBean` and `@ConditionalOnProperty`.\\n\\nIf H2 is on the classpath and no DataSource bean exists, Boot creates an embedded one. If you define your own DataSource, the automatic one is skipped. That back-off behaviour is why adding a bean can change several parts of the application.\\n\\nUse `--debug` or the condition evaluation report to see why a bean was created or skipped. Guessing is slower than reading the report.",
        ),
        question(
          "q-autoconfig",
          "autoconfig",
          "What happens when an application defines its own DataSource bean?",
          {
            backoff: "Boot's DataSource auto-configuration backs off",
            override: ["Boot overwrites the user bean", "magic"],
            duplicate: "Startup fails with two DataSources",
          },
          "backoff",
          "Conditional-on-missing-bean avoids duplication.",
        ),
      ],
    },
    {
      id: "starters",
      title: "Starters and dependencies",
      simpler: "A starter is a shopping list: one dependency brings in the tested set of libraries for a job.",
      blocks: [
        text(
          "starters-text",
          "`spring-boot-starter-web` brings Spring MVC, JSON tooling and an embedded server. `spring-boot-starter-data-jpa` brings JPA, a transaction manager and Spring Data. `spring-boot-starter-test` brings JUnit, Mockito, AssertJ and more.\\n\\nStarters do not contain framework code; they are POMs that declare other dependencies. The Boot parent or BOM supplies compatible versions, so individual starters do not need versions.\\n\\nAdd only the starters a service needs. Each one expands the classpath, and classpath contents drive auto-configuration.",
        ),
        question(
          "q-starters",
          "starters",
          "What is a Spring Boot starter?",
          {
            list: "A curated set of dependency declarations",
            code: ["A jar containing the whole framework", "starter-runtime"],
            server: "A separate application server",
          },
          "list",
          "The actual libraries are resolved transitively.",
        ),
      ],
    },
    {
      id: "embedded",
      title: "The embedded server",
      simpler: "The application carries its own web server. You run a JAR, not deploy to a separately installed Tomcat.",
      blocks: [
        text(
          "embedded-text",
          "A starter-web application starts Tomcat on port 8080 by default; starter-webflux starts Netty when Tomcat is absent. `server.port`, `server.address` and TLS properties configure it.\\n\\nThis changes deployment: the artifact is a runnable process with its own lifecycle, health endpoint and configuration. It also changes testing: a MockMvc slice avoids starting a port, while @SpringBootTest with RANDOM_PORT starts a real one.\\n\\nAn embedded server is still a real server. Thread pools, connection limits and timeouts need tuning just as they would in a deployed WAR.",
        ),
        question(
          "q-embedded",
          "embedded",
          "Which server does spring-boot-starter-web use by default?",
          {
            tomcat: "Tomcat",
            netty: ["Netty", "starter-runtime"],
            jetty: "Jetty",
          },
          "tomcat",
          "WebFlux uses Netty when Tomcat is not on the classpath.",
        ),
      ],
    },
    {
      id: "config",
      title: "Externalised configuration",
      simpler: "The same artifact can run in different environments because settings come from outside the JAR.",
      blocks: [
        text(
          "config-text",
          "Configuration sources include application.properties or application.yml, profile-specific files, environment variables, system properties and command-line arguments. Later sources override earlier ones. `SPRING_DATASOURCE_URL` maps to `spring.datasource.url`.\\n\\nA profile groups settings: `application-prod.yml` is loaded when `SPRING_PROFILES_ACTIVE=prod`. `@ConfigurationProperties(prefix = \"app\")` binds a group of properties to a typed object with validation, which is better than scattering @Value fields.\\n\\nKeep secrets in the environment or a secret manager, not in the repository. Anything in a VITE_-style public bundle is visible to users; server configuration is not shipped to the browser.",
        ),
        {
          id: "config-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Typed configuration properties",
          source: `@ConfigurationProperties(prefix = "app.orders")\npublic record OrderProperties(int maxItems, Duration timeout) {}\n\n// application.yml\n// app:\n//   orders:\n//     max-items: 50\n//     timeout: 3s\n\n// SPRING_APPLICATION_ORDERS_MAXITEMS=100 overrides the file`,
        },
        question(
          "q-config",
          "config",
          "Which source usually overrides application.yml in a deployed service?",
          {
            env: "An environment variable",
            file: ["A default property in code", "jpa-auto"],
            readme: "A README example",
          },
          "env",
          "Environment and command-line values come later in the precedence order.",
        ),
      ],
    },
    {
      id: "jdbc",
      title: "JDBC and repositories",
      simpler: "A pool lends connections, a template handles the tedious resource cleanup, and repositories turn methods into queries.",
      blocks: [
        text(
          "jdbc-text",
          "A `DataSource` is the connection factory and usually a pool such as HikariCP. `JdbcTemplate` opens and closes resources, translates SQLExceptions into Spring's DataAccessException hierarchy, and lets you write SQL directly.\\n\\nSpring Data JPA adds entities and repository interfaces. Declaring `interface OrderRepository extends JpaRepository<Order, Long>` gives CRUD methods; a method name such as `findByCustomerEmail` is translated into a query, or you can write JPQL or native SQL with @Query.\\n\\n`@Transactional` demarcates a unit of work and rolls back on unchecked exceptions. Watch for the N+1 query problem: fetching a list and then lazily loading a relation per row. Use a join fetch or an explicit entity graph.",
        ),
        realCase(
          "jdbc-case",
          "The endpoint that made a thousand queries",
          "A repository returned 500 orders, then the response mapping read each order's customer one at a time.",
          "The endpoint took seconds and saturated the connection pool.",
          "Lazy loading produced one extra query per order.",
          "Fetch the customers in one query with a join fetch or a batch size.",
        ),
        question(
          "q-jdbc",
          "jdbc",
          "What does JdbcTemplate handle for you?",
          {
            resources: "Opening and closing JDBC resources and translating exceptions",
            sql: ["Writing the SQL query", "jpa-auto"],
            pool: "Creating the connection pool",
          },
          "resources",
          "You still supply the SQL; the DataSource supplies the pool.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "packaging",
      title: "Running the artifact",
      simpler: "The application can be an executable JAR, a container image or a native binary. The code is the same; the startup story changes.",
      blocks: [
        text(
          "packaging-text",
          "Spring Boot repackages the JAR with dependencies under BOOT-INF and starts it through `JarLauncher`. `java -jar app.jar` is enough in a runtime image with a JDK or JRE.\\n\\nA container image adds the runtime and OS dependencies. Use a slim base image, a non-root user and layer caching so dependency layers are reused when only source changes.\\n\\nA GraalVM native image compiles ahead of time: startup is fast and memory is lower, but reflection, dynamic proxies and resources must be configured or registered. Native image is an optimisation for specific deployment shapes, not a requirement for a Spring service.",
        ),
        question(
          "q-packaging",
          "packaging",
          "Which deployment option needs explicit configuration for reflection?",
          {
            native: "A GraalVM native image",
            jar: "An executable JAR",
            container: "A container running a JAR",
          },
          "native",
          "Ahead-of-time compilation needs reachable elements registered.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "starters for standard service capabilities",
      "auto-configuration with explicit beans when defaults do not fit",
      "@ConfigurationProperties for validated settings",
      "JdbcTemplate for explicit SQL and Spring Data JPA for entity-centric work",
    ],
    avoid: [
      "secrets in configuration files committed to the repository",
      "assuming auto-configuration overrides your beans",
      "fetching relations one row at a time",
      "native images without checking reflection and resource configuration",
    ],
  },

  explain: {
    prompt: "Explain auto-configuration, starters, externalised configuration and the basics of JDBC data access in Spring Boot.",
    modelAnswer:
      "Auto-configuration creates beans based on classpath and property conditions and backs off when the application supplies its own bean, so defining a DataSource changes what Boot creates. Starters are curated dependency lists with versions from the Boot BOM; they shape the classpath and therefore the auto-configuration. An embedded Tomcat or Netty makes a plain JAR runnable. Configuration comes from properties, YAML, environment variables, profiles and command-line arguments in a defined precedence, and @ConfigurationProperties binds it to typed objects. For data, a pooled DataSource supplies connections, JdbcTemplate manages resources and exception translation, and Spring Data JPA repositories map methods to queries. Use @Transactional for a unit of work and avoid N+1 queries with fetch joins.",
  },

  reviewQuestions: [
    reviewQuestion("r-auto", "autoconfig", "Which condition makes Boot skip a default bean?", { missing: "The application defines its own bean", absent: ["The class is missing from the classpath", "magic"], profile: "A profile is active" }, "missing", "ConditionalOnMissingBean backs off."),
    reviewQuestion("r-starter", "starters", "Where do starter dependency versions usually come from?", { bom: "The Boot parent or BOM", pom: ["Each starter declares all versions", "starter-runtime"], env: "Environment variables" }, "bom", "The BOM pins a compatible set."),
    reviewQuestion("r-config", "config", "Which annotation binds a property prefix to a typed object?", { props: "@ConfigurationProperties", value: ["@Value", "jpa-auto"], bean: "@Bean" }, "props", "It supports validation and grouped settings."),
    reviewQuestion("r-jdbc", "jdbc", "Which Spring type pools connections as a DataSource?", { hikari: "HikariCP", jdbc: ["JdbcTemplate", "jpa-auto"], jpa: "JpaRepository" }, "hikari", "JdbcTemplate uses the pooled DataSource."),
  ],

  summary: [
    "Auto-configuration is conditional and backs off when you define a bean",
    "Starters are dependency lists, not framework code",
    "An embedded server makes a JAR directly runnable",
    "External configuration and profiles let one artifact serve many environments",
    "DataSource pools connections; JdbcTemplate and JPA repositories build on it",
    "Native images trade startup speed for ahead-of-time constraints",
  ],

  sources: [
    { label: "Spring Boot: Features", url: "https://docs.spring.io/spring-boot/reference/features/" },
    { label: "Spring Boot: External Configuration", url: "https://docs.spring.io/spring-boot/reference/features/external-config.html" },
    { label: "Spring Data JPA", url: "https://docs.spring.io/spring-data/jpa/reference/" },
    { label: "Spring Boot: Container Images", url: "https://docs.spring.io/spring-boot/maven-plugin/build-image.html" },
  ],
};
