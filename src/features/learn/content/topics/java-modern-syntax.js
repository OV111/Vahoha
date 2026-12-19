// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-modern-syntax",
  title: "Text blocks, var and compact source files",
  mystery: "A first Java program needs a class, a public static void main and four lines of boilerplate just to print one word. A tutorial shows the same program with one method and no class. Is that a different language?",
  minutes: 25,
  lang: "java",
  requires: ["java-types", "java-jvm-basics"],

  shortAnswer:
    "Modern Java removes ceremony without changing the language's model. Text blocks write multiline strings with `\"\"\"`; `var` infers a local variable's type from its initializer. Compact source files let a small program contain just methods, with an instance main method, and module imports bring in a whole module's exported packages. Text blocks are final in Java 15, var in Java 10, and module imports and compact source files in Java 25; on Java 21 the last two are unavailable or preview.",

  ideas: [
    { id: "textblock", text: "A text block uses triple quotes, preserves line breaks and strips incidental indentation based on the closing delimiter" },
    { id: "var", text: "var infers a local variable's type from its initializer; it does not mean dynamic typing and cannot be used for fields or parameters" },
    { id: "compact", text: "A compact source file omits the class declaration and runs an instance main method; final in Java 25, preview on Java 21–24" },
    { id: "moduleimport", text: "import module java.base imports all packages exported by that module; it is final in Java 25 and can create name ambiguities" },
    { id: "versions", text: "var is final in Java 10, text blocks in Java 15, compact source files and module imports in Java 25" },
    { id: "judgement", text: "These features reduce boilerplate but can hide types and imports; prefer explicit types where inference obscures intent" },
  ],

  misconceptions: [
    {
      id: "var-dynamic",
      belief: "var makes Java dynamically typed",
      correction: "The type is inferred once at compile time from the initializer and never changes. var is not Object.",
    },
    {
      id: "indent-trim",
      belief: "A text block keeps exactly the spaces typed in the source, including indentation",
      correction: "Incidental indentation is stripped using the closing delimiter's position; use \\s to keep trailing spaces.",
    },
    {
      id: "compact-final21",
      belief: "Compact source files are a final Java 21 feature",
      correction: "JEP 445 was preview in Java 21 and the feature became final in Java 25 as JEP 512, after four more preview rounds.",
    },
  ],

  sections: [
    {
      id: "textblock",
      title: "Text blocks",
      simpler: "Instead of joining strings with plus signs and \\n, write the text across several lines. Java removes the indentation that only exists to align the source code.",
      blocks: [
        text(
          "textblock-text",
          "A text block starts and ends with `\"\"\"`. The content begins on the next line. Incidental common indentation is removed, based largely on where the closing delimiter sits, and trailing spaces on each line are stripped. Place the closing delimiter on its own line to keep the final newline.\\n\\n`\\s` explicitly preserves a trailing space, and `\\` at a line end joins lines without a newline. Text blocks are ordinary `String` values, so they work anywhere a string literal does and are compiled the same way.\\n\\nThey are especially useful for JSON, SQL, HTML and expected output in tests. **Version:** final in Java 15 (JEP 378).",
        ),
        {
          id: "textblock-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "A multiline string without concatenation",
          source: `String json = """\n    {\n      "name": "Ada",\n      "role": "dev"\n    }\n    """;\n\nSystem.out.println(json.contains("\\n"));  // prints: true\n// String oneLine = """\n//     first \\\n//     second""";  -> "first second"`,
        },
        question(
          "q-textblock",
          "textblock",
          "What happens to the source-code indentation in a text block?",
          {
            strip: "Incidental indentation is removed",
            keep: ["It is kept exactly", "indent-trim"],
            tabs: "It is converted to tabs",
          },
          "strip",
          "The closing delimiter's position controls how much is removed.",
        ),
      ],
    },
    {
      id: "var",
      title: "Local variable type inference",
      simpler: "You still get a fixed type, but Java reads it from the value you assign instead of making you write it twice.",
      blocks: [
        text(
          "var-text",
          "`var names = new ArrayList<String>();` infers `ArrayList<String>`. The type is fixed at compile time; assigning an incompatible value later fails to compile. `var` is not a synonym for `Object` and has no runtime representation.\\n\\nIt is only allowed for local variables, enhanced-for variables and lambda parameters (Java 11+). It cannot be used for fields, method parameters, return types or a local variable without an initializer, and the initializer cannot be null or a lambda without a target type.\\n\\nUse it when the type is obvious from the right-hand side: a constructor call, a factory method or a stream. Avoid it when the initializer is a method call whose return type is not clear at the reading site. **Version:** final in Java 10 (JEP 286).",
        ),
        compare(
          "var-compare",
          `URL url = new URL("https://example.com");\nMap<String, List<Order>> map = buildOrderMap();`,
          `var url = new URL("https://example.com");\nMap<String, List<Order>> map = buildOrderMap();`,
          "Inference helps when the constructor names the type; explicit types help when a method call hides it.",
        ),
        question(
          "q-var",
          "var",
          "Which declaration is legal?",
          {
            local: "var list = new ArrayList<String>();",
            field: ["private var name = \"Ada\";", "var-dynamic"],
            param: "void f(var value) {}",
          },
          "local",
          "var works only for locally initialised variables.",
        ),
      ],
    },
    {
      id: "compact",
      title: "Compact source files",
      simpler: "For a tiny program, you can write just the method. Java wraps it in a generated class behind the scenes.",
      blocks: [
        text(
          "compact-text",
          "A compact source file contains imports and methods without a class declaration. The methods belong to an implicitly declared, unnamed class in the unnamed package. Execution starts at an instance `main` method, so `static` and `public` are not required: `void main() { System.out.println(\"hi\"); }`.\\n\\nThe unnamed class cannot be referenced by name, so this style is for small programs and scripts, not libraries. Once the program needs a named class, tests or reuse, write a normal class. The compiled result is still a .class file on the same JVM.\\n\\n**Versions:** unnamed classes and instance main methods were preview in Java 21 (JEP 445), 22 (JEP 458), 23 (JEP 477) and 24 (JEP 488). They became final in Java 25 as compact source files and instance main methods (JEP 512). On Java 21 use `--release 21 --enable-preview`; on Java 25 no flag is needed.",
        ),
        {
          id: "compact-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "A whole program in one method (Java 25)",
          source: `void main() {\n    System.out.println("Hello, Java");\n}\n\n// Java 21 preview: javac --release 21 --enable-preview Hello.java\n// java --enable-preview Hello\n// Java 25: javac Hello.java && java Hello`,
        },
        question(
          "q-compact",
          "compact",
          "Which main method can a compact source file use?",
          {
            instance: "void main()",
            static: ["public static void main(String[] args) only", "compact-final21"],
            none: "No main method at all",
          },
          "instance",
          "An instance main method needs no class, public or static.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "moduleimport",
      title: "Module imports",
      simpler: "One import can bring in every package a module exports, instead of listing each class or package by hand.",
      blocks: [
        text(
          "moduleimport-text",
          "`import module java.base;` imports all packages exported by that module on demand. It is a single source file convenience, not a change to the module system: readability and encapsulation are unchanged.\\n\\nA normal on-demand import such as `import java.util.*;` still imports one package. A module import can import thousands of types, so name collisions are more likely. If both `java.sql` and `java.base` export a type with the same simple name, such as `Date`, using the simple name is ambiguous and you must qualify it.\\n\\n**Version:** module import declarations are final in Java 25 (JEP 511). They cannot be used in a Java 21 project.",
        ),
        compare(
          "moduleimport-compare",
          `import java.util.List;\nimport java.util.Map;\nimport java.time.LocalDate;`,
          `import module java.base;\n// List, Map, LocalDate and all other exported types`,
          "Fewer imports, but a greater chance that two modules export the same simple name.",
        ),
        question(
          "q-moduleimport",
          "moduleimport",
          "What is a downside of import module java.base?",
          {
            ambiguous: "Two exported types can share a simple name",
            slow: ["Compilation becomes slower", "compact-final21"],
            encapsulation: "It breaks module encapsulation",
          },
          "ambiguous",
          "Qualify colliding names explicitly.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "versions",
      title: "Version checklist",
      simpler: "Know which JDK the project targets. Some conveniences have been finished for years; others are recent or were previews for several releases.",
      blocks: [
        text(
          "versions-text",
          "| Feature | Final in | Status on Java 21 |\\n|---|---|---|\\n| `var` | Java 10 | final |\\n| Text blocks | Java 15 | final |\\n| Compact source files | Java 25 | preview, needs `--enable-preview` |\\n| Module imports | Java 25 | unavailable |\\n\\nThis track targets Java 21. Use var and text blocks freely. Keep a normal class and explicit `main` for application code, and treat compact source files as a teaching or scripting convenience only when the JDK and flags allow it.",
        ),
        question(
          "q-versions",
          "versions",
          "Which feature is final in Java 15?",
          {
            textblock: "Text blocks",
            var: ["var", "compact-final21"],
            module: "Module imports",
          },
          "textblock",
          "JEP 378 finalised text blocks in Java 15.",
        ),
      ],
    },
    {
      id: "judgement",
      title: "Readability trade-offs",
      simpler: "Less code is not always clearer. A shortcut that saves a line but makes the reader check another file is not a win.",
      blocks: [
        text(
          "judgement-text",
          "Inference, shorter syntax and on-demand imports all trade explicitness for brevity. They help most when the missing information is obvious from the nearby code. They hurt when a reader must hover, scroll or guess which type or module is involved.\\n\\nFor teaching and small scripts, compact source files let a learner focus on one idea. For a shared codebase, named classes and explicit imports make navigation and error messages predictable.\\n\\nA good rule: remove boilerplate that carries no information, keep declarations that explain a decision. `var url = new URL(...)` carries no new information; `var result = process()` hides a decision and is worth spelling out.",
        ),
        realCase(
          "judgement-case",
          "The imports that hid a dependency",
          "A team replaced explicit imports with a module import in a large service.",
          "Code review could no longer tell which module a type came from, and two Date types became ambiguous.",
          "On-demand imports hid the origin of simple names and widened the namespace.",
          "Keep explicit imports in shared code and use module imports only in small single-file programs.",
        ),
        question(
          "q-judgement",
          "judgement",
          "When is var most helpful?",
          {
            obvious: "When the initializer names the type",
            hidden: ["When a method's return type is unclear", "var-dynamic"],
            fields: "For fields and parameters",
          },
          "obvious",
          "Inference saves repetition only when the type is already visible.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "text blocks for JSON, SQL and multiline expected output",
      "var when the constructor or factory already names the type",
      "compact source files for small examples and scripts",
      "module imports in single-file programs on Java 25",
    ],
    avoid: [
      "var when the initializer hides the type",
      "compact source files for libraries or named APIs",
      "module imports where simple names may collide",
      "using Java 25 syntax in a Java 21 project without checking flags",
    ],
  },

  explain: {
    prompt: "Explain text blocks, var, compact source files and module imports, including their version status.",
    modelAnswer:
      "A text block uses triple quotes and strips incidental indentation based on the closing delimiter, leaving ordinary multiline String values. var infers a fixed local type from the initializer; it works only for locals with an initializer and does not mean dynamic typing. Compact source files omit the class declaration and start at an instance main method, which is convenient for tiny programs but cannot be referenced by name. Module imports import all packages exported by a module and can cause ambiguous simple names. Text blocks finalised in Java 15, var in Java 10, and both compact source files and module imports in Java 25. On Java 21, compact source files are still preview and need --enable-preview, while module imports are unavailable. Use these features to remove boilerplate that carries no information, not to hide meaning.",
  },

  reviewQuestions: [
    reviewQuestion("r-indent", "textblock", "What removes indentation from a text block?", { strip: "The closing delimiter's position", tabs: ["The tab key", "indent-trim"], gc: "The compiler's formatter" }, "strip", "Incidental common indentation is stripped."),
    reviewQuestion("r-var", "var", "Which is true about var?", { fixed: "The inferred type is fixed at compile time", dynamic: ["The type can change later", "var-dynamic"], field: "It works for fields" }, "fixed", "Java remains statically typed."),
    reviewQuestion("r-compact", "compact", "Which Java version finalised compact source files?", { j25: "Java 25", j21: ["Java 21", "compact-final21"], j17: "Java 17" }, "j25", "JEP 512 finalised them after several previews."),
    reviewQuestion("r-module", "moduleimport", "Which Java version has final module imports?", { j25: "Java 25", j21: ["Java 21", "compact-final21"], j10: "Java 10" }, "j25", "JEP 511 finalised them in Java 25."),
  ],

  summary: [
    "Text blocks write multiline strings and strip incidental indentation",
    "var infers a fixed local type from the initializer",
    "Compact source files use an instance main method and no class",
    "Module imports import a module's exported packages and can collide by name",
    "var is Java 10, text blocks Java 15, compact sources and module imports Java 25",
    "Keep explicit code where the missing information helps the reader",
  ],

  sources: [
    { label: "Oracle: Text Blocks", url: "https://docs.oracle.com/en/java/javase/21/language/text-blocks.html" },
    { label: "Oracle: Local Variable Type Inference", url: "https://docs.oracle.com/en/java/javase/21/language/local-variable-type-inference.html" },
    { label: "Oracle: Unnamed Classes and Instance Main Methods", url: "https://docs.oracle.com/en/java/javase/21/language/implicitly-declared-classes-and-instance-main-methods.html" },
    { label: "JEP 511: Module Import Declarations", url: "https://openjdk.org/jeps/511" },
    { label: "JEP 512: Compact Source Files and Instance Main Methods", url: "https://openjdk.org/jeps/512" },
  ],
};
