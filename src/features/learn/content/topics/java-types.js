// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-types",
  title: "Primitive and reference types",
  mystery: "Two String variables hold the same word. One comparison is true and the other is false. Nothing about the text changed — what is being compared?",
  minutes: 35,
  lang: "java",
  requires: ["java-jvm-basics"],

  shortAnswer:
    "A primitive variable holds the value itself; a reference variable holds the address of an object. That is why == compares values for primitives but identity for objects. Strings are immutable and pooled, arrays have a fixed length, and casts either widen a value safely or narrow it with an explicit check.",

  ideas: [
    { id: "primitives", text: "The eight primitive types hold values directly; they cannot be null and have fixed sizes" },
    { id: "references", text: "A reference variable holds an object's address, so == compares identity, not contents" },
    { id: "wrappers", text: "Wrapper classes let primitives be used as objects; autoboxing hides the conversion but not its cost" },
    { id: "strings", text: "String is immutable and literals are pooled, so concatenation creates a new object" },
    { id: "arrays", text: "An array has a fixed length and holds either primitive values or references to objects" },
    { id: "casting", text: "Widening casts are implicit and safe; narrowing casts are explicit and can fail at run time" },
  ],

  misconceptions: [
    {
      id: "int-null",
      belief: "An int can be null when no value has been assigned yet",
      correction: "Primitives always hold a value. An unassigned local int is a compile error; a field defaults to 0. Only reference types can be null.",
    },
    {
      id: "string-primitive",
      belief: "String is a primitive because it can be written with quotes",
      correction: "String is a class. The quotes are a literal that creates or reuses a String object, which is why it has methods and can be null.",
    },
    {
      id: "equals-identity",
      belief: "== compares the text inside two Strings",
      correction: "For reference types == compares whether both variables point to the same object. Use equals for value comparison.",
    },
  ],

  sections: [
    {
      id: "primitives",
      title: "Values, not objects",
      simpler:
        "A primitive variable is a box that holds the number itself. There is no separate object to point at, so the box is never empty.",
      blocks: [
        text(
          "primitive-text",
          "Java has eight primitive types: `boolean`, `byte`, `short`, `int`, `long`, `float`, `double` and `char`. A primitive variable stores its value directly. `int x = 5;` puts the number 5 in x; there is no object behind it.\n\nBecause of that, primitives cannot be null, and `==` compares their actual values. Their sizes are fixed by the language: an `int` is always 32 bits and a `long` always 64, on every JVM. That predictability is one reason Java behaves the same across platforms.\n\nA local primitive must be assigned before it is read. A field that is never assigned gets a default value instead, which is 0 for numeric types and false for `boolean`.",
        ),
        {
          id: "primitive-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Primitives compare by value; the compiler catches an unread assignment",
          source: `int a = 5;
int b = a;      // copies the value, not an object
b = 9;
System.out.println(a);  // prints: 5

// int missing;            // compile error if read:
// System.out.println(missing);

class Counter {
    int value;  // field defaults to 0
}
System.out.println(new Counter().value);  // prints: 0`,
        },
        question(
          "q-primitive",
          "primitives",
          "What does assigning one primitive to another do?",
          {
            value: "Copies the value into the new variable",
            ref: ["Copies a reference to the same object", "equals-identity"],
            alias: "Makes both names point to one storage cell",
          },
          "value",
          "Primitive assignment copies the bits. Changing one variable never changes the other.",
        ),
      ],
    },
    {
      id: "references",
      title: "References and identity",
      simpler:
        "A reference variable is a note with an address on it. Two notes can carry the same address, or different addresses that lead to identical houses.",
      blocks: [
        text(
          "ref-text",
          "For a reference type, the variable holds an address, not the object. `Person p = new Person(\"Ada\");` creates a `Person` on the heap and stores its address in p. Assigning `Person q = p;` copies the address, so both names reach the same object.\n\n`==` on references asks: are these two addresses equal? `equals` asks the objects to decide whether they represent the same value. Classes that model values, such as `String`, `Integer` and the records you will meet later, override `equals` and `hashCode` so value comparison works.\n\nNull means the reference holds no address. Calling a method on it throws `NullPointerException`, which is why code that accepts nullable references has to check them.",
        ),
        compare(
          "ref-compare",
          `String a = new String("cat");
String b = new String("cat");
if (a == b) { /* not entered */ }
// two objects, two addresses`,
          `String a = new String("cat");
String b = new String("cat");
if (a.equals(b)) { /* entered */ }
// same text, so equal values`,
          "== compares addresses. equals asks the object whether the values match.",
        ),
        question(
          "q-ref",
          "references",
          "Two different String objects contain the same text. Which expression is true?",
          {
            equals: "a.equals(b)",
            same: ["a == b", "equals-identity"],
            null: "a == null",
          },
          "equals",
          "Different objects can hold equal values; only equals compares the text.",
        ),
        question(
          "q-alias",
          "references",
          "List a is assigned to List b, then b.add(\"x\"). What does a see?",
          {
            sees: "The change, because both names point to the same list",
            none: ["Nothing; assignment copied the list", "equals-identity"],
            copy: "An error, because lists cannot be shared",
          },
          "sees",
          "Reference assignment shares the object. Copying the contents requires a separate copy operation.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "wrappers",
      title: "Wrappers and autoboxing",
      simpler:
        "Sometimes a number needs to be carried as an object, like putting a coin in a box so a machine that only accepts boxes can use it.",
      blocks: [
        text(
          "wrapper-text",
          "Collections and generics work with objects, not primitives. Each primitive has a wrapper class: `Integer`, `Long`, `Double`, `Boolean` and so on. Writing `List<Integer>` lets the compiler insert the conversion for you: this is **autoboxing**.\n\n`int n = list.get(0);` unboxes the `Integer` back to an `int`. The conversion is real work, even though the syntax hides it, and unboxing a null wrapper throws `NullPointerException`.\n\n`==` has a trap here. It compares wrapper references, and small `Integer` values are cached, so `Integer.valueOf(5) == Integer.valueOf(5)` happens to be true while the same expression with 1000 is false. Always use `equals` to compare wrapper values.",
        ),
        realCase(
          "wrapper-case",
          "The cache that made a test pass",
          "A test compared two Integer identifiers with == and passed in development, where ids were small.",
          "In production, ids grew past the cache range and the comparison started failing only for long-lived accounts.",
          "Autoboxing returns cached objects for a small range of values, so == compared the same reference by accident. Larger values produced distinct objects.",
          "Compare wrapper values with equals, or unbox both to int when a null check is not needed.",
        ),
        question(
          "q-wrapper",
          "wrappers",
          "Why should two Integer values be compared with equals rather than ==?",
          {
            value: "== compares references, and only small values are cached",
            speed: ["equals is faster", "equals-identity"],
            impossible: "Integer values cannot be compared with ==",
          },
          "value",
          "Autoboxing can reuse cached objects, so == gives different answers in different ranges.",
          { difficulty: 3 },
        ),
      ],
    },
    {
      id: "strings",
      title: "Strings are immutable and pooled",
      simpler:
        "A String is carved in stone. You cannot change the letters, so every edit produces a new stone with the new word on it.",
      blocks: [
        text(
          "string-text",
          "A `String` cannot be changed after it is created. Methods like `replace` or `toUpperCase` return a new String; the original stays as it was.\n\nString literals are **interned**: the JVM keeps one object for each literal value, so two literals with the same text are the same object and `==` is true for them. A String built at run time, for example with `new String(...)` or concatenation of variables, is a new object. That is the puzzle in the mystery.\n\nRepeated concatenation in a loop creates a new object every time, because each `+` builds another String. Use `StringBuilder` when the result is assembled in several steps; the compiler already does this for a single expression with several `+` operators.",
        ),
        {
          id: "string-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Literal pooling and a new object with the same text",
          source: `String a = "cat";
String b = "cat";
System.out.println(a == b);       // prints: true (same pooled literal)

String c = new String("cat");
System.out.println(a == c);       // prints: false (different object)
System.out.println(a.equals(c));  // prints: true (same text)

String d = a + "s";
System.out.println(d);            // prints: cats
System.out.println(a);            // prints: cat - unchanged`,
        },
        question(
          "q-string",
          "strings",
          "Why is a + \"s\" not a modification of a?",
          {
            newobj: "String is immutable, so + builds a new object",
            mutate: ["Strings can change, but only in a loop", "string-primitive"],
            copy: "The compiler adds a null check first",
          },
          "newobj",
          "No String method changes the original object.",
        ),
      ],
    },
    {
      id: "arrays-casts",
      title: "Arrays and casting",
      simpler:
        "An array is a fixed row of slots. A cast is a label change: some labels are accepted automatically, others need an explicit request and can be refused.",
      blocks: [
        text(
          "array-text",
          "An array has a fixed length chosen at creation. `new int[3]` gives three slots that default to 0; `new String[3]` gives three slots that default to null, because each slot holds a reference.\n\nWidening conversions are safe and implicit: an `int` can become a `long`. Narrowing conversions lose information, so Java requires a cast: `(int) 3.9` gives 3. For object references, a cast is checked at run time and can throw `ClassCastException`; `instanceof` tests first.\n\nCasting an array does not copy it. `Object[] o = names;` then `o[0] = 42;` compiles but throws `ArrayStoreException`, because the array is really a `String[]` and remembers its component type.",
        ),
        question(
          "q-array",
          "arrays",
          "What is in the three slots of a new String[3]?",
          {
            nulls: "Three null references",
            empty: ["Three empty String objects", "string-primitive"],
            error: "Nothing; the array cannot be created",
          },
          "nulls",
          "Reference arrays default to null; primitive arrays default to the type's zero value.",
        ),
        question(
          "q-cast",
          "casting",
          "Which conversion requires an explicit cast because it can lose information?",
          {
            narrow: "long to int",
            wide: ["int to long", "int-null"],
            up: "String to Object",
          },
          "narrow",
          "Widening is implicit; narrowing needs a cast and can truncate the value.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "primitives for values that must never be null",
      "equals for value comparison, == for identity",
      "StringBuilder when assembling a String in a loop",
    ],
    avoid: [
      "== on objects when you mean to compare their contents",
      "comparing wrapper values with ==",
      "concatenating inside a loop when the result grows large",
    ],
  },

  explain: {
    prompt: "Explain why == gives different results for primitives and objects, what immutability means for String, and when a cast can fail.",
    modelAnswer:
      "A primitive variable holds the value, so == compares values. A reference variable holds an address, so == asks whether two names point to the same object. Use equals for value comparison; wrapper classes add the trap that small values are cached, so == can appear to work for some numbers and fail for others. String is immutable, so every change creates a new object. Literals are pooled, which makes == true for two identical literals but false for a newly built String with the same text. Arrays have a fixed length and remember their component type. Widening conversions are implicit, while narrowing conversions need a cast and may truncate or throw at run time.",
  },

  reviewQuestions: [
    reviewQuestion("r-primitive", "primitives", "Which type can never be null?", { int: "int", string: "String", list: "List" }, "int", "Primitives hold values directly."),
    reviewQuestion("r-identity", "references", "What does == compare for two objects?", { address: "Whether they are the same object", text: "Their field values", size: "Their class names" }, "address", "Use equals for value comparison."),
    reviewQuestion("r-immutable", "strings", "What does s.replace(\"a\", \"b\") do?", { new: "Returns a new String", change: ["Changes s in place", "string-primitive"], fail: "Throws an exception" }, "new", "String objects never change."),
    reviewQuestion("r-wrapper", "wrappers", "Which comparison is safe for Integer values?", { equals: "a.equals(b)", same: ["a == b", "equals-identity"], is: "a === b" }, "equals", "== compares references, and caching makes its result range-dependent."),
  ],

  summary: [
    "Primitives hold values; reference variables hold addresses",
    "== compares identity for objects; equals compares values",
    "Wrappers enable autoboxing but reintroduce reference traps",
    "String is immutable and its literals are pooled",
    "Arrays have a fixed length and a remembered component type",
    "Widening is implicit; narrowing needs a cast and can fail",
  ],

  sources: [
    { label: "Oracle: Primitive Data Types", url: "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/datatypes.html" },
    { label: "Oracle: Strings", url: "https://docs.oracle.com/javase/tutorial/java/data/strings.html" },
    { label: "Oracle: Arrays", url: "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/arrays.html" },
    { label: "dev.java: Learn Java", url: "https://dev.java/learn/" },
  ],
};
