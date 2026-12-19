// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-jvm-basics",
  title: "Bytecode, class loading and the JIT",
  mystery: "The same .class file runs on Windows and Linux, and a loop is slow for the first second and fast after. What is actually executing?",
  minutes: 30,
  lang: "java",
  requires: ["how-computers-work"],

  shortAnswer:
    "javac compiles source to bytecode in .class files, not machine code. The JVM loads a class on first use, links and verifies its bytecode, then starts by interpreting it. Methods that run often are compiled to native code by the JIT, so a program warms up instead of staying slow.",

  ideas: [
    { id: "bytecode", text: "javac emits platform-independent bytecode in .class files; only the JVM turns it into machine code" },
    { id: "loading", text: "A class is loaded on first use by a class loader, then linked and initialized before its code runs" },
    { id: "verification", text: "The verifier checks bytecode at load time, so a damaged or malicious class cannot corrupt the JVM" },
    { id: "interpreter", text: "Bytecode first runs in an interpreter, which starts fast but executes slowly" },
    { id: "jit", text: "The JIT compiles hot methods to native code, which is why long-running programs speed up after warm-up" },
  ],

  misconceptions: [
    {
      id: "javac-native",
      belief: "javac compiles Java to native machine code for the machine it runs on",
      correction: "javac emits bytecode. The JVM on each machine translates or compiles that bytecode to the local machine code at run time.",
    },
    {
      id: "all-at-startup",
      belief: "The JVM loads every class in the project before main starts",
      correction: "Classes are loaded on demand, when code first refers to them. A class that is never used may never be loaded.",
    },
    {
      id: "interpreted-slow",
      belief: "Java is interpreted, so it can never be as fast as compiled code",
      correction: "Interpretation is only the start. The JIT compiles methods that run often into native code, so steady-state speed can approach compiled languages.",
    },
  ],

  sections: [
    {
      id: "compile-model",
      title: "Source to bytecode",
      simpler:
        "javac does not build a Windows program or a Linux program. It builds one portable instruction set, and each JVM understands it.",
      blocks: [
        text(
          "compile-text",
          "`javac Main.java` writes `Main.class`. That file holds **bytecode**: short instructions for a stack-based virtual machine. It is not machine code, so the same file runs wherever a JVM exists.\n\nThe JVM is the part that knows the operating system and CPU. `java Main` starts a JVM, loads the class and executes its `main` method. This split is why Java uses the phrase **write once, run anywhere**: you ship the same .class files and each platform provides its own JVM.",
        ),
        {
          id: "compile-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "One source file, one class file, one bytecode entry point",
          source: `// Main.java
public class Main {
    public static void main(String[] args) {
        int total = 0;
        for (int i = 0; i < 3; i++) total += i;
        System.out.println(total);
    }
}

// javac Main.java   -> creates Main.class (bytecode)
// java Main         -> JVM loads Main, then prints: 3`,
        },
        question(
          "q-bytecode",
          "bytecode",
          "What does javac put in Main.class?",
          {
            bytecode: "Bytecode that any JVM can read",
            native: ["Native code for the current CPU", "javac-native"],
            source: "The original source text, compressed",
          },
          "bytecode",
          "javac targets the JVM, not the operating system or CPU.",
        ),
      ],
    },
    {
      id: "loading",
      title: "Loading, linking and initialization",
      simpler:
        "A class is fetched when something first needs it, like a book pulled from a shelf only when you ask for it. Before you read it, the JVM checks that the pages are valid.",
      blocks: [
        text(
          "loading-text",
          "A class is not loaded at startup just because it is on the classpath. The JVM loads it when code first **uses** it: creating an instance, calling a static method, or reading a static field.\n\nLoading finds the bytes and creates a class in memory. **Linking** checks references between classes and prepares static storage. **Initialization** runs static initializers. A class is initialized once, even if many threads ask for it at the same time.\n\nA **class loader** does the finding. The built-in loaders start with the JDK classes, then application classes. Loading is a hierarchy, so two loaders can each hold a class with the same name without colliding.",
        ),
        {
          id: "loading-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Helper is loaded and initialized on first use, not at startup",
          source: `class Main {
    static class Helper {
        static { System.out.println("Helper initialized"); }
        static void run() { System.out.println("working"); }
    }

    public static void main(String[] args) {
        System.out.println("main started");
        Helper.run();   // first active use of Helper
        Helper.run();   // already loaded and initialized
    }
}
// prints:
// main started
// Helper initialized
// working
// working`,
        },
        realCase(
          "loading-case",
          "The plugin that failed only in production",
          "A plugin class was present in a development build but missing from the production jar. The application started normally and served requests for an hour.",
          "The first request that touched the plugin threw NoClassDefFoundError, after the health check had already reported the service as healthy.",
          "The class was loaded on first use, not at startup. Nothing referenced it during boot, so the missing class stayed hidden.",
          "Add a startup check that touches every optional plugin, or load plugins explicitly at boot so a missing class fails the health check instead of a user request.",
        ),
        question(
          "q-loading",
          "loading",
          "When is a class normally loaded and initialized?",
          {
            firstuse: "On first active use by running code",
            startup: ["For every class on the classpath, at JVM startup", "all-at-startup"],
            compile: "When javac reads the source file",
          },
          "firstuse",
          "Loading is lazy: the JVM waits until the class is actually needed.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "verification",
      title: "The verifier is a gate",
      simpler:
        "Before a guest enters a building, security checks their ID. The JVM checks bytecode the same way, before any instruction of the class runs.",
      blocks: [
        text(
          "verify-text",
          "Bytecode from javac is normally well behaved, but a .class file is just data. Someone can edit it, or generate it with another tool. The JVM therefore **verifies** bytecode during linking.\n\nThe verifier checks that the stack and local variables hold values of the expected type, that branch targets are valid, and that code does not forge pointers or jump into the middle of an instruction. If the check fails, the JVM throws VerifyError and the class never runs.\n\nThis is one reason Java is safe against a whole class of memory bugs: the runtime, not the author of the class file, decides what is allowed.",
        ),
        compare(
          "verify-compare",
          `// A hand-edited class file whose bytecode
// pushes a String where an int is expected.
// javac would never produce this class.

// The JVM rejects it during linking:
// Exception in thread "main" java.lang.VerifyError`,
          `// javac-produced bytecode type-checks:
int size = 10;          // int on the stack
System.out.println(size); // consumed as an int

// The verifier accepts the class and main runs.`,
          "The verifier is a load-time gate. It rejects bad bytecode before a single instruction of that class executes.",
        ),
        question(
          "q-verify",
          "verification",
          "What happens when a class fails bytecode verification?",
          {
            reject: "The class is rejected before its code runs",
            run: ["It runs, but slower", "interpreted-slow"],
            ignore: "The verifier only warns",
          },
          "reject",
          "Verification is a hard gate: a VerifyError stops the class from being used.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "execution",
      title: "Interpret first, compile the hot parts",
      simpler:
        "A chef follows a recipe slowly the first time. After cooking it a hundred times, they work from memory and much faster. The JVM does the same with methods.",
      blocks: [
        text(
          "execution-text",
          "The JVM starts by **interpreting** bytecode: it reads an instruction, works out what it means and does it. That starts quickly, but each instruction costs more than it would in native code.\n\nWhile the program runs, the JVM counts how often methods execute. A method that crosses a threshold becomes **hot** and is handed to the Just-In-Time (JIT) compiler, which produces native machine code for that method on that machine. Later calls jump straight to the native version.\n\nThe JIT can make assumptions based on what it has seen, such as the types that reach a call site. If a new type appears, the compiled code is discarded and the method is compiled again with a wider view. That is **deoptimization**, and it is why a benchmark must include a warm-up phase.",
        ),
        realCase(
          "jit-case",
          "The benchmark that measured the wrong thing",
          "A team compared two list implementations by timing a single call in a fresh JVM. One version looked twice as fast and was shipped.",
          "In production the difference vanished, and under load the chosen version was slightly slower.",
          "The short benchmark measured interpretation and compilation time, not steady-state execution. The JIT never reached the point where either version ran as native code.",
          "Warm up both versions with thousands of iterations, then measure, and use a harness such as JMH so compilation and garbage collection do not distort the result.",
        ),
        question(
          "q-jit",
          "jit",
          "Why does a long-running Java service often get faster after a few minutes?",
          {
            warm: "Hot methods have been compiled to native code by the JIT",
            cache: ["The JVM caches the source file", "javac-native"],
            gc: "The garbage collector stops running",
          },
          "warm",
          "The JIT compiles methods that run often; warm-up is that compilation time.",
          { difficulty: 2 },
        ),
        question(
          "q-interpreter",
          "interpreter",
          "What executes bytecode before the JIT has compiled a method?",
          {
            interpreter: "An interpreter inside the JVM",
            os: ["The operating system directly", "javac-native"],
            javac: "javac, at compile time",
          },
          "interpreter",
          "Interpretation gets the program running immediately; the JIT improves hot code later.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "think of .class files as portable bytecode, not native binaries",
      "expect a warm-up period in benchmarks and short-lived tools",
      "look at class loading when an optional feature fails only on first use",
    ],
    avoid: [
      "assuming every class is loaded at startup",
      "comparing cold-start timings as if they measured steady-state speed",
      "trusting a hand-edited class file: the verifier can still reject it",
    ],
  },

  explain: {
    prompt: "Describe what javac produces, what the JVM does when a class is first used, and why a Java service gets faster after warm-up.",
    modelAnswer:
      "javac compiles source to bytecode in .class files. Bytecode is platform-independent: it runs on any JVM, and the JVM handles the translation to the local machine. A class is loaded on first active use by a class loader, linked, verified and initialized. The verifier checks the bytecode before any of its instructions run, so a corrupt class cannot compromise the JVM. Execution begins in an interpreter, which starts fast but is slower per instruction. The JVM watches for hot methods and the JIT compiles them to native code, so a long-running program speeds up after warm-up. New types can invalidate compiled assumptions and cause deoptimization, which is why benchmarks need a warm-up phase.",
  },

  reviewQuestions: [
    reviewQuestion("r-bytecode", "bytecode", "Which file does javac create from Main.java?", { class: "Main.class with bytecode", exe: "Main.exe with native code", jar: "A jar with the source" }, "class", "The JVM reads bytecode and adapts it to the host machine."),
    reviewQuestion("r-firstuse", "loading", "What triggers class initialization?", { first: "First active use of the class", boot: "JVM startup, always", write: "Editing the source" }, "first", "Static initializers run once, when the class is first used."),
    reviewQuestion("r-verify", "verification", "Which error means the JVM rejected a class's bytecode?", { verify: "VerifyError", null: "NullPointerException", io: "IOException" }, "verify", "Verification happens during linking, before the class runs."),
    reviewQuestion("r-jit", "jit", "What does the JIT compile?", { hot: "Methods that run often, into native code", all: "Every method, at startup", source: "Java source into bytecode" }, "hot", "javac makes bytecode; the JIT makes native code for hot methods."),
  ],

  summary: [
    "javac produces portable bytecode in .class files",
    "The JVM loads, links, verifies and initializes a class on first use",
    "The verifier rejects bad bytecode before any of it runs",
    "Execution starts in an interpreter, so startup is quick",
    "The JIT compiles hot methods to native code; benchmarks need warm-up",
  ],

  sources: [
    { label: "Oracle: The Java Virtual Machine Specification", url: "https://docs.oracle.com/javase/specs/jvms/se21/html/index.html" },
    { label: "Oracle: javac", url: "https://docs.oracle.com/en/java/javase/21/tools/javac.html" },
    { label: "dev.java: JVM overview", url: "https://dev.java/learn/jvm/" },
    { label: "OpenJDK: HotSpot glossary", url: "https://openjdk.org/groups/hotspot/docs/HotSpotGlossary.html" },
  ],
};
