// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-build-tools",
  title: "Maven, Gradle and CI for Java",
  mystery: "Two developers run the same tests. One gets a green build in ten seconds; the other waits two minutes and sees a different dependency version. Neither changed the source. What differs?",
  minutes: 30,
  lang: "java",
  requires: ["java-setup-builds", "java-junit"],

  shortAnswer:
    "Maven uses an XML pom and a fixed lifecycle of phases such as compile, test, package and verify. Gradle uses a Groovy or Kotlin DSL and a task graph with up-to-date checks and a build cache. Both resolve dependencies from repositories; lockfiles and wrapper scripts make builds reproducible. Packaging ranges from a thin JAR to a fat JAR or a container image, and CI should run the same wrapper command developers use.",

  ideas: [
    { id: "maven", text: "Maven declares dependencies and plugins in pom.xml and runs a fixed lifecycle of phases" },
    { id: "gradle", text: "Gradle defines tasks in build.gradle or build.gradle.kts and skips tasks whose inputs and outputs are unchanged" },
    { id: "dependencies", text: "Dependency resolution uses coordinates and scopes; wrappers and version locking make builds reproducible" },
    { id: "lifecycle", text: "compile -> test -> package -> verify -> install/deploy are ordered phases; plugins bind goals to them" },
    { id: "packaging", text: "A thin JAR holds only application classes; a fat JAR bundles dependencies, and a container image bundles the runtime too" },
    { id: "ci", text: "CI checks out, sets up the JDK with the version file, caches dependencies and runs the wrapper with the same command as locally" },
  ],

  misconceptions: [
    {
      id: "maven-faster",
      belief: "Gradle is always faster than Maven",
      correction: "Gradle's incremental tasks often win on large projects, but a small project with a cold cache can be similar. Measure your build.",
    },
    {
      id: "latest-release",
      belief: "Using the newest dependency version is the safest default",
      correction: "Unpinned versions make builds change without a source commit. Use a BOM or lockfile and upgrade deliberately.",
    },
    {
      id: "fat-thin",
      belief: "A fat JAR contains the JDK as well as the application",
      correction: "A fat JAR bundles dependencies but still needs a JVM. A container image or native image handles the runtime packaging.",
    },
  ],

  sections: [
    {
      id: "maven",
      title: "Maven's pom and lifecycle",
      simpler: "Maven is a recipe with fixed steps. You declare what your project needs, and the phases always run in the same order.",
      blocks: [
        text(
          "maven-text",
          "A `pom.xml` declares groupId, artifactId, version, properties, dependencies and plugins. Dependencies use scope: `compile` by default, `test` for JUnit, `provided` when the runtime supplies the library.\\n\\nA Maven build is a lifecycle of phases. `mvn test` runs every phase up to test; `mvn verify` also runs integration tests and any verification plugins. Plugins bind goals to phases, for example the Surefire plugin to `test` and Failsafe to `integration-test`.\\n\\nA parent pom or a BOM (bill of materials) centralises versions. Spring Boot's parent supplies tested dependency versions so you do not write a version for every starter.",
        ),
        question(
          "q-maven",
          "maven",
          "Where does Maven declare dependencies and plugins?",
          {
            pom: "pom.xml",
            gradle: ["build.gradle", "maven-faster"],
            json: "package.json",
          },
          "pom",
          "Gradle uses build.gradle or build.gradle.kts.",
        ),
      ],
    },
    {
      id: "gradle",
      title: "Gradle tasks and incrementality",
      simpler: "Gradle asks what changed. If a file and its outputs are the same as last time, it reuses the result instead of rebuilding it.",
      blocks: [
        text(
          "gradle-text",
          "Gradle builds a task graph from `build.gradle` or `build.gradle.kts`. Tasks declare inputs and outputs, so Gradle can skip a task when nothing relevant changed. The build cache can reuse outputs across machines, which helps CI when remote caching is enabled.\\n\\n`./gradlew test`, `./gradlew bootJar` and `./gradlew build` are the common entry points. The wrapper script downloads the exact Gradle version declared in `gradle/wrapper/gradle-wrapper.properties`, so everyone uses the same tool.\\n\\nGradle is more flexible than Maven but that flexibility means build logic can become a program of its own. Keep custom tasks small and prefer conventions plugins for shared rules.",
        ),
        compare(
          "gradle-compare",
          `./mvnw test     # fixed lifecycle up to the test phase`,
          `./gradlew test  # task graph, skips up-to-date tasks`,
          "Both run the tests; only the execution model differs.",
        ),
        question(
          "q-gradle",
          "gradle",
          "How does Gradle decide a task is up to date?",
          {
            inputs: "Inputs and outputs have not changed",
            clock: ["The build ran less than an hour ago", "maven-faster"],
            cache: "It always rebuilds from scratch",
          },
          "inputs",
          "Declared inputs and outputs drive incremental builds.",
        ),
      ],
    },
    {
      id: "dependencies",
      title: "Reproducible dependencies",
      simpler: "A build should mean the same thing next month. Pin what you depend on and record the exact versions you resolved.",
      blocks: [
        text(
          "dependencies-text",
          "A coordinate such as `com.fasterxml.jackson.core:jackson-databind:2.17.2` identifies a dependency exactly. A version range or `latest.release` makes the build change when a repository changes, which makes failures hard to reproduce.\\n\\nMaven can generate a dependency lockfile in newer versions; Gradle has dependency locking and verification metadata. A BOM pins a compatible set of versions. Checksums guard against corrupted or replaced artifacts.\\n\\nThe wrapper is part of reproducibility too. Commit `mvnw`, `mvnw.cmd`, `.mvn/wrapper` or `gradlew` and the wrapper properties so a clone builds with the intended tool version without a global install.",
        ),
        realCase(
          "dependencies-case",
          "The build that broke on a Monday",
          "A library dependency used a dynamic version. A new release over the weekend changed a default setting.",
          "Tests failed on one machine while another stayed green, with no source change to explain it.",
          "Dependency resolution happened at build time against a moving version.",
          "Pin the version, add a lockfile, and upgrade with a deliberate pull request.",
        ),
        question(
          "q-dependencies",
          "dependencies",
          "Which practice makes a build reproducible?",
          {
            pin: "Pin versions and commit wrapper files",
            latest: ["Use latest.release for every dependency", "latest-release"],
            global: "Rely on a globally installed build tool",
          },
          "pin",
          "A clone should resolve the same inputs as the original build.",
        ),
      ],
    },
    {
      id: "lifecycle",
      title: "Phases, goals and tests",
      simpler: "The phases are a staircase. Running a later step runs all the earlier steps with it.",
      blocks: [
        text(
          "lifecycle-text",
          "In Maven, `validate`, `compile`, `test`, `package`, `verify`, `install` and `deploy` are ordered. Running `verify` compiles and runs unit tests first. Integration tests usually bind to `integration-test` and `verify` through Failsafe, so they run after the unit tests and against a packaged artifact.\\n\\nGradle has no fixed phases; `build` depends on `assemble` and `check`, and `check` depends on `test`. Understanding the task graph helps explain why a build ran a task twice or skipped it.\\n\\nKeep fast unit tests and slow integration tests distinguishable. A developer should be able to run the fast subset on every save while CI runs the full suite.",
        ),
        question(
          "q-lifecycle",
          "lifecycle",
          "What does running mvn verify also do?",
          {
            earlier: "Runs all earlier phases including test",
            only: ["Only verification plugins", "maven-faster"],
            deploy: "Deploys the artifact to a repository",
          },
          "earlier",
          "Maven phases are cumulative.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "packaging",
      title: "JARs, fat JARs and images",
      simpler: "A thin JAR is a box of your code. A fat JAR adds every library into the same box. A container adds the runtime and operating-system pieces around it.",
      blocks: [
        text(
          "packaging-text",
          "A plain JAR contains compiled classes and resources with a manifest naming the main class. It does not contain dependencies, so running it needs a classpath.\\n\\nA fat or uber JAR bundles dependencies into one archive. Maven Shade, Assembly and Spring Boot's repackaging plugin can create one. Spring Boot's layout puts application classes in `BOOT-INF/classes` and dependencies in `BOOT-INF/lib`, loaded by its own launcher.\\n\\nA container image packages the JRE, application and configuration together. Use a small base image, a non-root user and a deterministic tag. A native image compiled ahead of time starts faster and uses less memory but has reflection and class-initialisation constraints.",
        ),
        question(
          "q-packaging",
          "packaging",
          "What does a fat JAR include that a thin JAR does not?",
          {
            deps: "Dependency classes and resources",
            jdk: ["The JDK", "fat-thin"],
            source: "Source files",
          },
          "deps",
          "It still needs a JVM to run.",
        ),
      ],
    },
    {
      id: "ci",
      title: "Continuous integration",
      simpler: "CI is a fresh checkout running the same command a developer runs. If it uses a different command or JDK, a green build proves less.",
      blocks: [
        text(
          "ci-text",
          "A Java CI job checks out the repository, sets up the JDK declared in `.node-version`-style version files or a toolchain, caches the Maven or Gradle dependency directory, and runs `./mvnw -B verify` or `./gradlew build`.\\n\\n`actions/setup-java` can read a Maven toolchain or a Java version file and enable dependency caching. Keep the wrapper command identical to the local one so a failure is reproducible on a laptop.\\n\\nPublish artifacts only from protected branches, and keep secrets out of build logs. A build that needs a database should start a service container or use an embedded one, not depend on a shared external server.",
        ),
        question(
          "q-ci",
          "ci",
          "Which CI command best matches local development?",
          {
            wrapper: "./gradlew build",
            global: ["gradle build", "latest-release"],
            ide: "Run tests from the IDE",
          },
          "wrapper",
          "The wrapper pins the tool version used everywhere.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "a wrapper and pinned versions for reproducible builds",
      "Maven's fixed lifecycle when conventions are enough",
      "Gradle's task graph and build cache for large multi-module builds",
      "a fat JAR or image when the deployment target needs one artifact",
    ],
    avoid: [
      "dynamic dependency versions",
      "custom build logic that duplicates the simple task",
      "CI commands that differ from the local command",
      "assuming a fat JAR includes a JVM",
    ],
  },

  explain: {
    prompt: "Compare Maven and Gradle, explain the build lifecycle and packaging options, and describe a reproducible CI setup.",
    modelAnswer:
      "Maven uses pom.xml and a fixed lifecycle: validate, compile, test, package, verify, install and deploy, with plugins binding goals to phases. Gradle uses a DSL and a task graph with declared inputs and outputs, so up-to-date tasks and the build cache can be skipped or reused. Both resolve dependencies from repositories; pin versions with a BOM or lockfile and commit the wrapper scripts for reproducibility. A thin JAR contains only application classes, a fat JAR bundles dependencies but not the JVM, and a container image adds the runtime. CI should check out a clean tree, set up the declared JDK, cache dependencies and run the same wrapper command developers use, typically mvnw verify or gradlew build.",
  },

  reviewQuestions: [
    reviewQuestion("r-pom", "maven", "Which file declares a Maven project's dependencies?", { pom: "pom.xml", gradle: ["build.gradle", "maven-faster"], jar: "MANIFEST.MF" }, "pom", "Gradle uses a different DSL file."),
    reviewQuestion("r-up", "gradle", "Which Gradle feature skips unchanged tasks?", { inputs: "Up-to-date checks on inputs and outputs", daemon: ["The Gradle daemon", "maven-faster"], jit: "The JIT compiler" }, "inputs", "Declared inputs and outputs enable incrementality."),
    reviewQuestion("r-fat", "packaging", "What is missing from a fat JAR?", { jdk: "The JVM", deps: ["Dependencies", "fat-thin"], classes: "Application classes" }, "jdk", "A container or native image handles the runtime."),
    reviewQuestion("r-ci", "ci", "Which CI practice improves reproducibility?", { wrapper: "Run the committed wrapper command", latest: ["Use the latest plugin versions", "latest-release"], ide: "Build from an IDE" }, "wrapper", "The wrapper pins the tool version."),
  ],

  summary: [
    "Maven uses pom.xml and a fixed phase lifecycle",
    "Gradle uses a task graph with up-to-date checks and a build cache",
    "Pin dependencies and commit wrapper scripts for reproducibility",
    "compile, test, package and verify are ordered Maven phases",
    "A fat JAR bundles dependencies but still needs a JVM",
    "CI should run the same wrapper command as local development",
  ],

  sources: [
    { label: "Maven: Introduction to the Build Lifecycle", url: "https://maven.apache.org/guides/introduction/introduction-to-the-lifecycle.html" },
    { label: "Gradle: Incremental Builds", url: "https://docs.gradle.org/current/userguide/incremental_build.html" },
    { label: "Spring Boot: Maven Plugin", url: "https://docs.spring.io/spring-boot/maven-plugin/index.html" },
    { label: "GitHub Actions: setup-java", url: "https://github.com/actions/setup-java" },
  ],
};
