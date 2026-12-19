// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-records-sealed",
  title: "Records and sealed hierarchies",
  mystery: "A hierarchy has six subclasses in one file and eight elsewhere. A switch over the base type has no default branch, yet the compiler says every case is covered. How can it know?",
  minutes: 30,
  lang: "java",
  requires: ["java-enums-records", "java-solid"],

  shortAnswer:
    "A record is a final, immutable data carrier whose fields, constructor, accessors, equals, hashCode and toString are generated from its components. A compact constructor validates inputs. A sealed class or interface lists its permitted direct subclasses with permits, so the compiler can check that a pattern switch is exhaustive without a default branch. Records became final in Java 16, sealed classes in Java 17, and record patterns in Java 21.",

  ideas: [
    { id: "record", text: "A record declares components and the compiler generates private final fields, accessors, equals, hashCode and toString" },
    { id: "compact", text: "A compact constructor validates or normalises components; fields are assigned implicitly at the end" },
    { id: "limits", text: "Records are final and cannot extend classes; they can implement interfaces and have extra methods, but add no instance fields" },
    { id: "sealed", text: "A sealed type names its permitted direct subtypes; permitted classes must be final, sealed or non-sealed" },
    { id: "exhaustive", text: "A sealed hierarchy lets a pattern switch be exhaustive at compile time, so no default branch is needed" },
    { id: "versions", text: "Records are final in Java 16, sealed classes in Java 17, and record patterns in Java 21" },
  ],

  misconceptions: [
    {
      id: "record-mutable",
      belief: "A record's fields can be changed after construction with a generated setter",
      correction: "Record components are private final and there are no setters. A mutable component such as a List still needs defensive copying.",
    },
    {
      id: "sealed-everywhere",
      belief: "A sealed interface permits any class that implements it",
      correction: "Only the direct subtypes named in permits can implement it at compile time, and each of them must declare how it extends further.",
    },
    {
      id: "record-extends",
      belief: "A record can extend another class to reuse fields",
      correction: "Records are implicitly final and cannot extend classes; they can implement interfaces.",
    },
  ],

  sections: [
    {
      id: "record",
      title: "What a record generates",
      simpler: "A record is a name plus a list of values. Java writes the boring methods that compare, print and expose those values for you.",
      blocks: [
        text(
          "record-text",
          "`record Point(int x, int y) {}` creates a final class with private final fields, `x()` and `y()` accessors, and value-based `equals`, `hashCode` and `toString`. Accessors are named after the component, not prefixed with `get`.\\n\\nYou can add methods, static fields and constructors. Instance fields beyond the components are not allowed, because the generated equality would not know about them. A record can implement interfaces and carry generic components.\\n\\n**Version:** records became a final language feature in Java 16 (JEP 395). They are a good fit for DTOs, map keys and intermediate values; they are not a replacement for entities whose identity changes over time.",
        ),
        {
          id: "record-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "A record and its generated methods",
          source: `record Point(int x, int y) {\n    double distanceFromOrigin() {\n        return Math.hypot(x, y);\n    }\n}\n\nPoint p = new Point(3, 4);\nSystem.out.println(p.x());          // prints: 3\nSystem.out.println(p);              // prints: Point[x=3, y=4]\nSystem.out.println(p.equals(new Point(3, 4)));  // prints: true`,
        },
        question(
          "q-record",
          "record",
          "Which method does a record generate to read a component named x?",
          {
            accessor: "x()",
            getter: ["getX()", "record-mutable"],
            field: "Public field x",
          },
          "accessor",
          "Record accessors are named exactly after components.",
        ),
      ],
    },
    {
      id: "compact",
      title: "Validation and defensive copies",
      simpler: "A compact constructor is the checkpoint before the values are locked in. It can reject a bad input or replace it with a safe copy.",
      blocks: [
        text(
          "compact-text",
          "In a compact constructor you write only the checks; the compiler inserts the field assignments at the end. Parameters are effectively reassigned when you change them: `x = Math.abs(x);` changes the stored value.\\n\\nA record with a collection component is not deeply immutable. Copy in the compact constructor with `List.copyOf(names)` so the caller's list cannot change the record later. The accessor returns the immutable copy.\\n\\nAdd a canonical constructor explicitly when you need different parameter names or several construction paths; it must assign every field.",
        ),
        compare(
          "compact-compare",
          `record Bag(List<String> items) {}\n// caller can mutate the list after construction`,
          `record Bag(List<String> items) {\n    Bag {\n        items = List.copyOf(items);   // defensive copy\n    }\n}`,
          "The compact constructor enforces the invariant that the record cannot change.",
        ),
        question(
          "q-compact",
          "compact",
          "What does the compiler do at the end of a compact constructor?",
          {
            assign: "Assigns the parameters to the fields",
            call: ["Calls the default constructor", "record-extends"],
            nothing: "Nothing; the programmer assigns them",
          },
          "assign",
          "The checks run first, then the fields are assigned.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "limits",
      title: "What records cannot do",
      simpler: "A record is a fixed shape. You can add behaviour, but you cannot add hidden state or inherit implementation.",
      blocks: [
        text(
          "limits-text",
          "Records are implicitly final, so they cannot be extended. They cannot extend another class because the compiler already supplies their superclass. They can implement interfaces, including sealed ones.\\n\\nNo extra instance fields are allowed. A cache field would have to be static, or you use a normal class instead. A record with twenty components is a sign that a named class with invariants would read better.\\n\\nDo not use a record for a JPA entity: entities need identity and mutability, while records are value-based. Equality is generated from all components, which is usually wrong for a row whose id is its identity.",
        ),
        realCase(
          "record-case",
          "The generated equality that matched too much",
          "A team replaced an entity with a record containing a timestamp field.",
          "Two loads of the same row compared unequal because the timestamp changed between reads.",
          "Record equality compares every component; entity equality should use the stable id.",
          "Keep entities as classes with id-based equality and use records for query projections.",
        ),
        question(
          "q-limits",
          "limits",
          "Which of these can a record do?",
          {
            implement: "Implement an interface",
            extend: ["Extend a class", "record-extends"],
            fields: "Declare extra instance fields",
          },
          "implement",
          "Records are final and have only their declared components as fields.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "sealed",
      title: "Sealed types",
      simpler: "A sealed interface publishes a guest list. Only the names on that list may join the family, and each guest says whether its own door is open.",
      blocks: [
        text(
          "sealed-text",
          "A sealed interface or abstract class uses `permits` to list its direct subtypes. The compiler and JVM enforce that list. Each permitted type must be `final`, `sealed` (continuing the closed hierarchy) or `non-sealed` (opening it again).\\n\\nThe module system influences the rules: in a named module, permitted classes must be in the same module; without modules, they must be in the same package.\\n\\nSealed types are useful for algebraic data types such as `Shape = Circle | Rectangle | Triangle`, for expression trees, and for finite command or event hierarchies. They make illegal states unrepresentable instead of relying on runtime checks.",
        ),
        {
          id: "sealed-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "A closed shape hierarchy",
          source: `sealed interface Shape permits Circle, Rectangle {}\n\nrecord Circle(double radius) implements Shape {}\nfinal class Rectangle implements Shape {\n    final double width, height;\n    Rectangle(double w, double h) { width = w; height = h; }\n}\n\n// A new class implementing Shape must be added to permits`,
        },
        question(
          "q-sealed",
          "sealed",
          "Which modifier opens a permitted type to arbitrary subclasses again?",
          {
            non: "non-sealed",
            final: ["final", "sealed-everywhere"],
            abstract: "abstract",
          },
          "non",
          "non-sealed reverses the restriction for that branch.",
        ),
      ],
    },
    {
      id: "exhaustive",
      title: "Exhaustive switches",
      simpler: "If the guest list is closed, the compiler can check that every guest has a case. No catch-all branch is needed to silence it.",
      blocks: [
        text(
          "exhaustive-text",
          "A pattern switch over a sealed type can be exhaustive at compile time. The compiler checks that every permitted subtype is covered, including nested record patterns, so no `default` is required.\\n\\nIf someone adds a subtype to permits, the switch stops compiling until a new case is added. That turns a runtime surprise into a build error — the main reason to seal a hierarchy.\\n\\nA `default` branch is still allowed and can be useful for defensive code, but it defeats the compiler's reminder. With a sealed type, prefer explicit cases. If a switch expression is exhaustive at compile time but not at runtime, Java throws MatchException.",
        ),
        {
          id: "exhaustive-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "No default: the compiler checks coverage",
          source: `double area(Shape s) {\n    return switch (s) {\n        case Circle c -> Math.PI * c.radius() * c.radius();\n        case Rectangle r -> r.width * r.height;\n    };\n}\n// adding a permitted Triangle breaks this switch until a case is added`,
        },
        question(
          "q-exhaustive",
          "exhaustive",
          "What happens when a new permitted subtype is added?",
          {
            compile: "The exhaustive switch fails to compile until updated",
            runtime: ["It is handled by default at runtime", "sealed-everywhere"],
            ignore: "Nothing; sealed types are ignored by switches",
          },
          "compile",
          "That compile error is the safety benefit of sealing.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "versions",
      title: "Version timeline",
      simpler: "These features arrived in different JDK releases. Older LTS releases still need older syntax or a preview flag.",
      blocks: [
        text(
          "versions-text",
          "**Java 16:** records became final (JEP 395), and pattern matching for instanceof became final (JEP 394).\\n\\n**Java 17:** sealed classes became final (JEP 409).\\n\\n**Java 21:** record patterns (JEP 440) and pattern matching for switch (JEP 441) became final.\\n\\nA Java 21 project can use all six ideas on this page with no preview flag. On Java 11 or 17, replace record patterns with explicit casts and `instanceof` checks, and replace a sealed switch with a chain of `if`s or a visitor.",
        ),
        question(
          "q-versions",
          "versions",
          "Which JDK made record patterns final?",
          {
            twentyone: "Java 21",
            seventeen: ["Java 17", "sealed-everywhere"],
            sixteen: "Java 16",
          },
          "twentyone",
          "JEP 440 finalised record patterns in Java 21.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "records for immutable data carriers and query projections",
      "a compact constructor for validation or defensive copies",
      "sealed hierarchies for a finite set of variants",
      "exhaustive pattern switches over sealed types",
    ],
    avoid: [
      "records for mutable JPA entities",
      "adding mutable components without copying them",
      "sealing a hierarchy that plugin code must extend",
    ],
  },

  explain: {
    prompt: "Explain what a record generates, what a compact constructor is for, and how sealing makes a switch exhaustive.",
    modelAnswer:
      "A record declares components and Java generates final fields, accessors named after the components, and value-based equals, hashCode and toString. A compact constructor holds only validation or normalisation; the compiler assigns the fields at the end, and a collection component should be defensively copied there. Records are final, implement interfaces, and add no extra instance fields. A sealed interface or abstract class lists permitted direct subtypes, each final, sealed or non-sealed. Because the set is closed, a pattern switch over it can be exhaustive without a default, and adding a subtype becomes a compile error in every switch that handles the family. Records finalised in Java 16, sealed classes in Java 17, and record patterns and switch patterns in Java 21.",
  },

  reviewQuestions: [
    reviewQuestion("r-record", "record", "Which methods does a record generate?", { equals: "equals, hashCode, toString and accessors", setters: ["Setters for each component", "record-mutable"], clone: "A clone method" }, "equals", "The component list defines the value."),
    reviewQuestion("r-copy", "compact", "Why copy a List component in a compact constructor?", { immutable: "So later caller mutations cannot change the record", faster: ["Copies are faster", "record-extends"], required: "Records reject lists" }, "immutable", "Defensive copy keeps the record immutable."),
    reviewQuestion("r-sealed", "sealed", "Which modifier permits arbitrary subclasses of a permitted type?", { non: "non-sealed", open: ["open", "sealed-everywhere"], public: "public" }, "non", "It opens that branch again."),
    reviewQuestion("r-build", "exhaustive", "What is the practical benefit of an exhaustive switch over a sealed type?", { compile: "Adding a variant breaks the build", speed: ["Faster dispatch", "sealed-everywhere"], nothing: "There is no benefit" }, "compile", "The compiler reminds you to handle every case."),
  ],

  summary: [
    "Records generate fields, accessors, equals, hashCode and toString",
    "A compact constructor validates before fields are assigned",
    "Defensively copy mutable components",
    "Records are final, implement interfaces and add no instance fields",
    "Sealed types list their permitted direct subtypes",
    "Sealed hierarchies make pattern switches exhaustive at compile time",
    "Records: Java 16; sealed classes: Java 17; record patterns: Java 21",
  ],

  sources: [
    { label: "Oracle: Record Classes", url: "https://docs.oracle.com/en/java/javase/21/language/records.html" },
    { label: "Oracle: Sealed Classes", url: "https://docs.oracle.com/en/java/javase/21/language/sealed-classes-and-interfaces.html" },
    { label: "Oracle: Pattern Matching for switch", url: "https://docs.oracle.com/en/java/javase/21/language/pattern-matching-switch.html" },
    { label: "JEP 395: Records", url: "https://openjdk.org/jeps/395" },
    { label: "JEP 409: Sealed Classes", url: "https://openjdk.org/jeps/409" },
  ],
};
