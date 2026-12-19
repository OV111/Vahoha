// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-enums-records",
  title: "Enums, records and generated boilerplate",
  mystery: "Two Point objects with the same coordinates are equal, but two mutable Point classes with the same fields are not. What did the compiler add for one and not the other?",
  minutes: 30,
  lang: "java",
  requires: ["java-oop-basics", "java-types"],

  shortAnswer:
    "An enum is a fixed set of singleton instances and can carry fields and methods. A record, final since Java 16, declares components and has the compiler generate private final fields, accessors, equals, hashCode and toString. Lombok annotations such as @Data, @Builder and @Value generate similar boilerplate at compile time, but they are a library, not part of the JDK.",

  ideas: [
    { id: "enum", text: "Each enum constant is one instance; an enum can have fields, methods and constructors and works with switch" },
    { id: "record", text: "A record is a transparent carrier: components become private final fields with generated accessors, equals, hashCode and toString" },
    { id: "record-limits", text: "Records cannot extend a class or declare extra instance fields, and their components are only shallowly immutable" },
    { id: "lombok", text: "@Data, @Builder and @Value are Lombok annotations processed at compile time, not Java language features" },
    { id: "generated", text: "Generated equals and hashCode keep value objects usable as map keys; mutable fields break that promise" },
  ],

  misconceptions: [
    {
      id: "record-mutable",
      belief: "A record's fields are final, so the record cannot change at all",
      correction: "The component references are final, but a mutable object behind a component can still change. A record with a List component is only shallowly immutable.",
    },
    {
      id: "lombok-jdk",
      belief: "@Data and @Builder are part of the Java standard library",
      correction: "They come from Lombok, which must be on the annotation processor path. Without it the annotations do nothing and the generated methods are missing.",
    },
    {
      id: "enum-strings",
      belief: "An enum is just a list of strings",
      correction: "Each constant is a real object with identity, type safety and its own state. Compared with strings, a typo becomes a compile error.",
    },
  ],

  sections: [
    {
      id: "enums",
      title: "Enums are real objects",
      simpler:
        "An enum is a numbered list where each entry is a full participant with its own data, not just a label on a piece of paper.",
      blocks: [
        text(
          "enum-text",
          "An `enum` declares a fixed set of constants. Each constant is a single instance of the enum class, created when the class is initialized. `==` is the normal way to compare enum values because there is only one instance per constant.\n\nAn enum can have fields, a private constructor and methods. The constructor runs once per constant, which makes an enum a clean way to attach data such as a display name or a multiplier. A switch over an enum is checked for exhaustiveness when it is used as an expression: adding a constant makes the compiler point at every switch that forgot it.\n\nBecause enums are real classes, they can implement interfaces. They cannot extend a class, since every enum already extends `java.lang.Enum`.",
        ),
        {
          id: "enum-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Each constant carries its own data",
          source: `enum Size {
    SMALL(1), LARGE(3);

    private final int units;
    Size(int units) { this.units = units; }
    int units() { return units; }
}

Size s = Size.LARGE;
System.out.println(s.units());     // prints: 3
System.out.println(s == Size.LARGE); // prints: true

String label = switch (s) {
    case SMALL -> "one";
    case LARGE -> "three";
};  // exhaustive: no default needed`,
        },
        question(
          "q-enum",
          "enum",
          "Why can enum values be compared with ==?",
          {
            singleton: "Each constant is one instance, created once",
            strings: ["Enums are optimized strings", "enum-strings"],
            cache: "The compiler caches every object comparison",
          },
          "singleton",
          "There is exactly one object per constant, so identity and value are the same.",
        ),
      ],
    },
    {
      id: "records",
      title: "Records",
      simpler:
        "A record is a suitcase with a fixed list of named pockets. The maker supplies the pockets, a fair comparison rule and a readable description, so you only declare what goes inside.",
      blocks: [
        text(
          "record-text",
          "A `record`, final in Java 16, is a transparent carrier for a fixed set of values. `record Point(int x, int y) {}` makes the compiler generate private final fields, accessor methods named `x()` and `y()`, a canonical constructor, and `equals`, `hashCode` and `toString` based on both components.\n\nBecause those methods exist, two Points with the same coordinates are equal and work as map keys. Without a record you would write the same code by hand, and a missed field in `equals` would be easy to overlook.\n\nYou can add validation in a **compact constructor** by writing a constructor without a parameter list. Assignments to the components at the end are implicit. A record can implement interfaces and have static members and instance methods, but it cannot extend a class or declare extra instance fields.",
        ),
        compare(
          "record-compare",
          `class Point {
    final int x, y;
    Point(int x, int y) { this.x = x; this.y = y; }
    // equals, hashCode and toString must be written by hand
}`,
          `record Point(int x, int y) {}

// Compiler supplies accessors, equals, hashCode and toString.
System.out.println(new Point(1, 2).equals(new Point(1, 2))); // true`,
          "Both hold the same data; the record removes the boilerplate and the chance of an inconsistent equals.",
        ),
        question(
          "q-record",
          "record",
          "Which methods does the compiler generate for a record?",
          {
            all: "Accessors, a canonical constructor, equals, hashCode and toString",
            getters: ["Only getters", "lombok-jdk"],
            none: "None; a record is only a syntax shortcut",
          },
          "all",
          "That generated set is what makes a record a value carrier.",
        ),
        question(
          "q-shallow",
          "record-limits",
          "A record has a List<Integer> component. Is the record fully immutable?",
          {
            shallow: "No; the list reference is final but its contents can change",
            yes: ["Yes; records are always deeply immutable", "record-mutable"],
            compile: "The compiler forbids collection components",
          },
          "shallow",
          "Final fields protect the reference, not the object it points to.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "lombok",
      title: "Lombok-generated code",
      simpler:
        "Lombok is an assistant who writes repetitive code into your file just before compilation. The source stays short; the compiled class is the same shape as before.",
      blocks: [
        text(
          "lombok-text",
          "Lombok is a third-party library that runs during compilation. `@Data` generates getters, setters, a required-args constructor, `equals`, `hashCode` and `toString` for a class. `@Value` makes a class immutable: fields become private and final, no setters are generated, and the class is final. `@Builder` adds a fluent builder with a `build()` method.\n\nNone of these are Java language features. The annotations need Lombok on the annotation processor path and IDE support, or the IDE shows errors even though the build succeeds. Generated code is visible with a decompiler and in compiler diagnostics, which helps when debugging.\n\nTwo traps are common. `@Data` on a class with mutable fields produces a mutable object with generated `equals` and `hashCode`, so using it as a map key and then changing a field breaks the map. `@Builder` ignores field initializers unless the field is marked `@Builder.Default`.",
        ),
        realCase(
          "lombok-case",
          "The map key that disappeared",
          "A team used a @Data class as a key in a HashMap and changed one of its fields after insertion.",
          "get(key) returned null even though the key object was still held by the caller.",
          "Lombok generated equals and hashCode from mutable fields. Changing a field changed the hash bucket, so lookup searched the wrong bucket.",
          "Use @Value or a record for keys, or never mutate a field that participates in hashCode.",
        ),
        question(
          "q-lombok",
          "lombok",
          "What is required for @Data to generate methods?",
          {
            processor: "Lombok must be on the annotation processor path",
            jdk: ["It is built into Java 21", "lombok-jdk"],
            runtime: "Only the compiled class needs Lombok",
          },
          "processor",
          "The code is generated at compile time, so the processor must be present then.",
        ),
      ],
    },
    {
      id: "choosing",
      title: "Choosing a carrier",
      simpler:
        "Pick the container by how much it must protect: a record for plain data, an enum for a closed set, Lombok for a conventional bean, and a hand-written class when the rules are unusual.",
      blocks: [
        text(
          "choosing-text",
          "Use a **record** for a small, immutable group of values that crosses a boundary: a coordinate, a money amount, a query result. Java 21 records give equals and hashCode for free.\n\nUse an **enum** when the set of values is fixed in the program and each value may carry data or behaviour, such as a state machine's states.\n\nUse a **@Value class or Lombok builder** when working with frameworks that expect a conventional JavaBean with a no-args constructor and setters, or when construction has many optional fields. Be aware that adding setters gives up immutability.\n\nWrite the class by hand when the invariant is complex or when construction must enforce rules across several fields. Generated code is a shortcut for boilerplate, not a replacement for deciding what the object means.",
        ),
        realCase(
          "choosing-case",
          "The builder that lost its default",
          "A @Builder class had a field initialized to a default value. Built objects sometimes had null in that field.",
          "Only objects created through the builder were affected; code using the constructor was fine.",
          "The builder ignored the field initializer and used the type's default value. Lombok requires @Builder.Default on such fields.",
          "Mark the field with @Builder.Default, or move the default into the build method where it is explicit.",
        ),
        question(
          "q-choose",
          "generated",
          "Which is the best fit for an immutable value with two fields and no framework requirement?",
          {
            record: "A record",
            data: ["A @Data class with setters", "lombok-jdk"],
            enum: "An enum",
          },
          "record",
          "A record gives immutability and value equality without a library.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "enums for a fixed set of values that may carry data or behaviour",
      "records for immutable value carriers, on Java 16 or later",
      "@Value or a record when an object is used as a map key",
    ],
    avoid: [
      "treating a record with a collection component as deeply immutable",
      "using @Data keys in a map if any field can change",
      "depending on Lombok annotations without configuring the processor and IDE",
    ],
  },

  explain: {
    prompt: "What does a record generate, how does an enum differ from a set of strings, and what do Lombok's @Data, @Builder and @Value add?",
    modelAnswer:
      "An enum declares a closed set of constants; each is one instance of the enum class and can carry fields and methods. A switch over an enum can be checked for exhaustiveness. A record, final in Java 16, declares components that become private final fields with accessors, a canonical constructor and generated equals, hashCode and toString. That makes records good immutable value carriers, though a mutable component is still mutable. Records cannot extend a class or add instance fields. Lombok is not part of the JDK: @Data generates getters, setters and value methods, @Builder generates a fluent builder, and @Value makes a final class with private final fields and no setters. Generated equals and hashCode over mutable fields break map keys, and @Builder ignores field initializers unless @Builder.Default is present.",
  },

  reviewQuestions: [
    reviewQuestion("r-enum", "enum", "What is each enum constant?", { object: "One instance of the enum class", string: ["A String constant", "enum-strings"], method: "A static method" }, "object", "That is why == is safe for enums."),
    reviewQuestion("r-jep", "record", "In which Java version did records become final?", { v16: "Java 16", v21: ["Java 21", "lombok-jdk"], v8: "Java 8" }, "v16", "JEP 395 delivered records in JDK 16."),
    reviewQuestion("r-fields", "record-limits", "Can a record declare extra instance fields?", { no: "No", yes: ["Yes, if final", "record-mutable"], static: "Only instance fields" }, "no", "Only the declared components become instance fields."),
    reviewQuestion("r-lombok", "lombok", "Which annotation makes a Lombok class immutable by default?", { value: "@Value", data: ["@Data", "lombok-jdk"], builder: "@Builder" }, "value", "@Value makes fields private final and generates no setters."),
  ],

  summary: [
    "Enum constants are singleton objects that can carry data and methods",
    "A record generates fields, accessors, equals, hashCode and toString",
    "Records became final in Java 16; they cannot extend a class",
    "Record immutability is shallow: components can still reference mutable objects",
    "Lombok's @Data, @Builder and @Value generate code at compile time",
    "Mutable fields in generated equals or hashCode break map keys",
  ],

  sources: [
    { label: "Oracle: Enum Types", url: "https://docs.oracle.com/javase/tutorial/java/javaOO/enum.html" },
    { label: "OpenJDK: JEP 395 Records", url: "https://openjdk.org/jeps/395" },
    { label: "dev.java: Records", url: "https://dev.java/learn/using-record-classes/" },
    { label: "Project Lombok: @Data", url: "https://projectlombok.org/features/Data" },
    { label: "Project Lombok: @Builder", url: "https://projectlombok.org/features/Builder" },
  ],
};
