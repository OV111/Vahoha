// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-setup-builds",
  title: "JDK, JAVA_HOME and build tools",
  mystery: "The project compiles in IntelliJ but the terminal says javac is not found. The code is identical. What is different?",
  minutes: 25,
  lang: "java",
  requires: ["java-jvm-basics"],

  shortAnswer:
    "The JDK contains javac, java and the standard library; JAVA_HOME points to it and PATH finds its bin directory. IntelliJ uses a project SDK, which can differ from the shell's JDK. Maven and Gradle both build the standard src/main/java layout: Maven declares the build in pom.xml, Gradle in build.gradle or build.gradle.kts.",

  ideas: [
    { id: "jdk", text: "The JDK includes the compiler, runtime and tools; a JRE alone cannot compile source" },
    { id: "java-home", text: "JAVA_HOME names the JDK root and PATH adds its bin folder so javac and java resolve" },
    { id: "ide", text: "IntelliJ keeps a project SDK setting that can point at a different JDK than the shell" },
    { id: "maven", text: "Maven uses pom.xml, coordinates and a standard directory layout with a fixed lifecycle" },
    { id: "gradle", text: "Gradle uses a build script and a wrapper, and does incremental work to skip unchanged tasks" },
  ],

  misconceptions: [
    {
      id: "jre-compiles",
      belief: "A JRE is enough to compile Java source",
      correction: "A JRE runs bytecode. Compiling needs the JDK, which contains javac and the development tools.",
    },
    {
      id: "home-bin",
      belief: "JAVA_HOME should point at the bin directory",
      correction: "It points at the JDK root. Tools add $JAVA_HOME/bin to PATH; pointing at bin produces doubled paths in scripts.",
    },
    {
      id: "ide-shell",
      belief: "If the IDE compiles, the terminal must use the same JDK",
      correction: "IntelliJ stores a project SDK independently of the shell. Both must be checked when behaviour differs.",
    },
  ],

  sections: [
    {
      id: "jdk",
      title: "JDK, JRE and JVM",
      simpler:
        "The JVM is the engine, the JRE is the engine plus the books it needs, and the JDK is that whole set plus the tools that write new books.",
      blocks: [
        text(
          "jdk-text",
          "The **JVM** runs bytecode. The **JRE** is the runtime plus the standard library classes. The **JDK** is the JRE plus development tools such as `javac`, `jar` and `jcmd`. To write Java you need the JDK.\n\nJava 21 and Java 25 are long-term support releases; most projects target one of them. `--release 21` tells javac to produce bytecode and use APIs available in Java 21, even when a newer JDK is installed. That is safer than `-source`/`-target` because it also checks the APIs.\n\nAfter installing a JDK, two checks matter: `java -version` shows what runs, and `javac -version` shows what compiles. They should agree.",
        ),
        {
          id: "jdk-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Check the tools before suspecting the code",
          source: `// In a terminal:
// java -version    -> openjdk version "21.0.x"
// javac -version   -> javac 21.0.x

// Compile for an older release even from a newer JDK:
// javac --release 21 Main.java
// java Main

public class Main {
    public static void main(String[] args) {
        System.out.println("ready");  // prints: ready
    }
}`,
        },
        question(
          "q-jdk",
          "jdk",
          "Which installation can compile a .java file?",
          {
            jdk: "The JDK",
            jre: ["The JRE", "jre-compiles"],
            jvm: "The JVM alone",
          },
          "jdk",
          "javac ships with the JDK, not with a runtime-only installation.",
        ),
      ],
    },
    {
      id: "paths",
      title: "JAVA_HOME and PATH",
      simpler:
        "JAVA_HOME tells tools where the toolbox lives. PATH is the list of places the shell looks when you say a tool's name.",
      blocks: [
        text(
          "path-text",
          "`JAVA_HOME` is an environment variable set to the JDK root, for example `C:\\Program Files\\Java\\jdk-21` or `/Library/Java/JavaVirtualMachines/jdk-21.jdk/Contents/Home`. Build tools and IDEs read it to find the compiler.\n\n`PATH` is the shell's search list. Adding `$JAVA_HOME/bin` (or `%JAVA_HOME%\\bin` on Windows) makes `javac` and `java` resolvable from any folder. Setting JAVA_HOME alone does not do this.\n\nIf several JDKs are installed, the first matching entry in PATH wins. A stale entry left by an older install is the most common reason a terminal reports a different version than the IDE.",
        ),
        compare(
          "path-compare",
          `JAVA_HOME=/Library/Java/JavaVirtualMachines/jdk-21.jdk/Contents/Home
PATH=...:/usr/bin
# javac: command not found - bin was never added`,
          `JAVA_HOME=/Library/Java/JavaVirtualMachines/jdk-21.jdk/Contents/Home
PATH="$JAVA_HOME/bin:$PATH"
# javac -version -> javac 21.0.x`,
          "JAVA_HOME identifies the JDK; PATH is what lets the shell find its executables.",
        ),
        realCase(
          "path-case",
          "It works in the IDE but not in the terminal",
          "A developer could run all tests from IntelliJ. Running mvn test in the terminal failed with 'javac: command not found'.",
          "The build could not start outside the IDE, so CI would have failed the same way.",
          "IntelliJ used its configured project SDK. The shell's PATH still pointed at an old JDK directory that had been deleted.",
          "Set JAVA_HOME to the installed JDK root, prepend its bin directory to PATH, and verify with java -version and javac -version in a fresh terminal.",
        ),
        question(
          "q-home",
          "java-home",
          "What does setting JAVA_HOME alone change?",
          {
            discover: "It gives tools a path to the JDK, but does not change the shell search path",
            path: ["It adds javac to PATH automatically", "home-bin"],
            compile: "It compiles the project",
          },
          "discover",
          "Tools read JAVA_HOME; the shell still needs bin on PATH.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "ide",
      title: "IntelliJ project setup",
      simpler:
        "An IDE can bring its own toolbox for each project. Check which toolbox the project picked before blaming the code.",
      blocks: [
        text(
          "ide-text",
          "IntelliJ stores a **project SDK** in the project settings. It also stores a language level, which decides which syntax is accepted. A project opened with SDK 21 cannot compile a Java 25 preview feature even if a newer JDK exists on the machine.\n\nWhen you open a Maven or Gradle project, let the IDE import the build file rather than creating a plain project. The build file then stays the source of truth for dependencies, source folders and compiler options, and the terminal and IDE agree.\n\nTwo settings are worth checking early: the project SDK and the compiler's target bytecode version. Both should match what CI uses.",
        ),
        question(
          "q-ide",
          "ide",
          "The IDE compiles code the terminal rejects. What is the first thing to check?",
          {
            sdk: "The project SDK and language level in IntelliJ",
            source: ["The source file encoding", "ide-shell"],
            cache: "The operating system cache",
          },
          "sdk",
          "The IDE can use a different JDK from the shell.",
        ),
      ],
    },
    {
      id: "build-tools",
      title: "Maven and Gradle",
      simpler:
        "Both are foremen who know where the source lives, which libraries to fetch and what order to do the work in. One writes the plan in XML, the other in code.",
      blocks: [
        text(
          "build-text",
          "Both tools use the same standard layout: `src/main/java` for production code, `src/main/resources` for resources, `src/test/java` for tests. That convention is why a project can move between them without moving files.\n\n**Maven** declares the project in `pom.xml`: a `groupId`, an `artifactId` and a `version` identify it, and `dependencies` list libraries by the same coordinates. Maven follows a fixed lifecycle: `compile`, `test`, `package`, `verify`, `install`. Plugins attach work to those phases.\n\n**Gradle** declares the build in `build.gradle` or `build.gradle.kts` using a DSL. Tasks form a dependency graph, and Gradle skips tasks whose inputs and outputs have not changed. That incremental behaviour often makes large builds faster.\n\nThe **wrapper** matters in both. `./mvnw` or `./gradlew` downloads the exact build-tool version the project expects, so a new machine and CI use the same one.",
        ),
        {
          id: "build-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "The same source layout works under either build tool",
          source: `project/
  pom.xml             # Maven: coordinates + dependencies
  build.gradle.kts    # Gradle: tasks + dependencies (alternative)
  src/main/java/com/example/Main.java
  src/main/resources/application.properties
  src/test/java/com/example/MainTest.java

// ./mvnw test     -> Maven lifecycle reaches the test phase
// ./gradlew test  -> Gradle runs the test task`,
        },
        realCase(
          "build-case",
          "The dependency that existed only on one laptop",
          "A developer added a library by putting its jar in a local lib folder. Tests passed locally, but CI failed with a missing class.",
          "Every fresh checkout failed, so the team could not reproduce or ship the feature.",
          "The jar was never declared as a dependency. The IDE had it on a local classpath that no build file described.",
          "Declare the library with its Maven coordinates in pom.xml or build.gradle.kts and use the wrapper so CI resolves the same version.",
        ),
        question(
          "q-build",
          "maven",
          "Where should a dependency be declared so that CI can resolve it?",
          {
            file: "In pom.xml or build.gradle.kts",
            ide: ["In the IDE's module settings only", "ide-shell"],
            lib: "By copying the jar into src/main/java",
          },
          "file",
          "The build file is the source of truth shared by the IDE, the terminal and CI.",
        ),
        question(
          "q-gradle",
          "gradle",
          "What is the main reason to use a wrapper script such as ./gradlew?",
          {
            pin: "It pins the build-tool version for every machine",
            fast: ["It makes compilation faster", "jre-compiles"],
            deps: "It downloads project dependencies",
          },
          "pin",
          "The wrapper makes local builds and CI use the same tool version.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "--release 21 to target an older JDK API from a newer installation",
      "the wrapper in every build command, including CI",
      "the standard src/main/java layout so either build tool works",
    ],
    avoid: [
      "depending on jars placed in a local folder instead of declaring them",
      "assuming the IDE's SDK matches the shell's JDK",
      "setting JAVA_HOME to the bin directory",
    ],
  },

  explain: {
    prompt: "Explain the difference between JDK, JRE and JVM, why JAVA_HOME and PATH both matter, and what Maven and Gradle have in common.",
    modelAnswer:
      "The JVM runs bytecode, the JRE adds the standard library, and the JDK adds tools such as javac. To compile you need the JDK. JAVA_HOME points at the JDK root so tools can find it; PATH must include its bin directory or the shell cannot find javac and java. IntelliJ stores its own project SDK and language level, so an IDE build can succeed while the terminal fails. Maven and Gradle share the standard src/main/java layout and both resolve declared dependencies. Maven uses pom.xml and a fixed lifecycle; Gradle uses a build script and an incremental task graph. A wrapper pins the build-tool version for local machines and CI.",
  },

  reviewQuestions: [
    reviewQuestion("r-jdk", "jdk", "Which command requires the JDK rather than a JRE?", { javac: "javac", java: "java", jarview: "java -jar" }, "javac", "Compilation needs the JDK."),
    reviewQuestion("r-path", "java-home", "What must be on PATH to run javac from any folder?", { bin: "The JDK's bin directory", root: "The JDK root only", home: "JAVA_HOME alone" }, "bin", "JAVA_HOME identifies the JDK; PATH locates its tools."),
    reviewQuestion("r-ide", "ide", "Which IDE setting decides which Java syntax is accepted?", { level: "Project SDK and language level", theme: "Editor theme", encoding: "File encoding" }, "level", "Language level controls the accepted syntax."),
    reviewQuestion("r-layout", "maven", "Where does Maven expect production Java source?", { main: "src/main/java", root: "src/java", test: "src/test/java" }, "main", "The standard layout is shared with Gradle."),
  ],

  summary: [
    "The JDK compiles; a JRE only runs bytecode",
    "JAVA_HOME names the JDK root; PATH must include its bin folder",
    "IntelliJ's project SDK can differ from the shell's JDK",
    "Maven uses pom.xml and a fixed lifecycle; Gradle uses a build script and tasks",
    "Both use src/main/java and a wrapper to pin the tool version",
  ],

  sources: [
    { label: "dev.java: Getting started with Java", url: "https://dev.java/learn/getting-started/" },
    { label: "Oracle: javac", url: "https://docs.oracle.com/en/java/javase/21/tools/javac.html" },
    { label: "OpenJDK: JDK 21", url: "https://openjdk.org/projects/jdk/21/" },
    { label: "Maven: Standard directory layout", url: "https://maven.apache.org/guides/introduction/introduction-to-the-standard-directory-layout.html" },
    { label: "Gradle: The wrapper", url: "https://docs.gradle.org/current/userguide/gradle_wrapper.html" },
  ],
};
