// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-generics",
  title: "Generics, erasure and wildcards",
  mystery: "A method accepts List<String> and another accepts List<Integer>. At run time both see the same class. Why can the compiler stop one kind of mistake but not the other?",
  minutes: 35,
  lang: "java",
  requires: ["java-collections", "java-oop-basics"],

  shortAnswer:
    "Generics add compile-time type checks and inserted casts. Erasure removes the type arguments, so List<String> and List<Integer> share one runtime class. Bounds such as T extends Number limit what T can be; wildcards let a method accept a family of types, with ? extends for reading and ? super for writing.",

  ideas: [
    { id: "safety", text: "Generics move casts into the compiler: a List<String> cannot silently hold an Integer" },
    { id: "erasure", text: "Type arguments are erased at run time, so different parameterisations share one class and instanceof List<String> is illegal" },
    { id: "bounds", text: "T extends Number restricts a type parameter and makes Number's methods available inside the generic code" },
    { id: "wildcards", text: "? extends T is for reading values; ? super T is for writing values; PECS tells them apart" },
    { id: "raw", text: "Raw types and unchecked casts bypass the checks and can fail later with ClassCastException" },
  ],

  misconceptions: [
    {
      id: "reified",
      belief: "List<String> and List<Integer> are different classes at run time",
      correction: "Erasure leaves List in both cases. The type arguments exist only in the compiler's view and in signatures, not as runtime objects.",
    },
    {
      id: "wildcard-same",
      belief: "List<?> and List<Object> mean the same thing",
      correction: "List<Object> is a list specifically of Object. List<?> is a list of some unknown type; you may read Object from it but cannot add anything except null.",
    },
    {
      id: "extends-write",
      belief: "? extends Number lets you add a Number to the list",
      correction: "It may be a List<Integer>, so adding a Double would break it. Read from ? extends, write to ? super.",
    },
  ],

  sections: [
    {
      id: "safety",
      title: "What generics buy",
      simpler:
        "A generic list is a labelled box. The label tells the compiler what may go in, so it refuses the wrong item before you ever open the box.",
      blocks: [
        text(
          "safety-text",
          "Before generics, a collection held `Object`, and every read needed a cast that could fail at run time. `List<String>` tells the compiler the element type, so `list.add(42)` is a compile error and `String s = list.get(0)` needs no cast.\n\nThe compiler still inserts casts in the bytecode where needed; you simply do not write them. A generic method such as `<T> T first(List<T> xs)` links the argument type to the return type, which is how a helper can stay type-safe for any element type.\n\nGenerics do not check the runtime type of an object placed through a raw reference. Mixing generic and legacy code reopens the hole, and the failure appears later as a `ClassCastException` at the point of the inserted cast.",
        ),
        {
          id: "safety-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "The compiler inserts the cast that used to be written by hand",
          source: `List<String> names = new ArrayList<>();
names.add("Ada");
// names.add(42);            // compile error
String first = names.get(0);  // no cast in source

static <T> T first(List<T> xs) {
    return xs.isEmpty() ? null : xs.get(0);
}
Integer n = first(List.of(1, 2, 3));  // T inferred as Integer`,
        },
        question(
          "q-safety",
          "safety",
          "What is the main benefit of List<String> over a pre-generics List?",
          {
            check: "Wrong element types are rejected at compile time",
            speed: ["Elements are stored faster", "reified"],
            size: "The list has a fixed size",
          },
          "check",
          "The cast is still there in bytecode, but the compiler now guards it.",
        ),
      ],
    },
    {
      id: "erasure",
      title: "Erasure",
      simpler:
        "The compiler writes the type label in the source and uses it while checking, but removes the label from the finished product. At run time, all labelled boxes look alike.",
      blocks: [
        text(
          "erasure-text",
          "The JVM did not gain a new type system when generics were added. The compiler erases type parameters: `List<String>` and `List<Integer>` both become `List`. Method type parameters become their bound, or `Object` when there is no bound, and casts are inserted at use sites.\n\nThat is why `if (x instanceof List<String>)` does not compile, why you cannot create `new T[10]` inside a generic method, and why a generic class cannot have a static field of type T. The runtime class does not carry T.\n\nMethod overloading also has limits: `void f(List<String>)` and `void f(List<Integer>)` erase to the same signature and cannot coexist. A raw type such as `List` skips the checks entirely and produces an unchecked warning.",
        ),
        compare(
          "erasure-compare",
          `// Illegal: both erase to void f(List)
void f(List<String> xs) { }
void f(List<Integer> xs) { }

// Illegal: no runtime class for T
// T[] a = new T[10];`,
          `// Legal: erasure gives different signatures
void f(List<String> xs) { }
void f(Set<String> xs) { }

// Legal: ask for the runtime type explicitly
List<?> raw = xs;  // unknown element type`,
          "The erased signatures must differ, and the compiler cannot allocate an array of an erased type parameter.",
        ),
        question(
          "q-erasure",
          "erasure",
          "Why is instanceof List<String> illegal?",
          {
            gone: "The type argument is erased, so no runtime class carries it",
            syntax: ["Java forbids instanceof with generics of any kind", "reified"],
            null: "String cannot be used in instanceof",
          },
          "gone",
          "You can test instanceof List, but not which parameterisation it had.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "bounds",
      title: "Bounds and wildcards",
      simpler:
        "A bound is a job requirement: the type must be at least a Number. A wildcard is an open invitation that says which direction information may travel.",
      blocks: [
        text(
          "bounds-text",
          "`T extends Number` is an upper bound: the caller may choose Number or any subtype, and the method body may call Number methods on T. Multiple bounds are allowed, with a class first: `<T extends Number & Comparable<T>>`.\n\nWildcards are different from type parameters. `List<? extends Number>` means some unknown subtype of Number, so reading gives a Number but adding is not safe. `List<? super Integer>` means some unknown supertype of Integer, so adding an Integer is safe but reading gives only Object.\n\nThe mnemonic is **PECS**: Producer Extends, Consumer Super. If a method only takes values out of the collection, use extends. If it only puts values in, use super. If it does both, use the exact type T.",
        ),
        {
          id: "bounds-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Read from extends, write to super",
          source: `static double sum(List<? extends Number> xs) {
    double total = 0;
    for (Number n : xs) total += n.doubleValue();
    return total;
}
// sum works for List<Integer> and List<Double>

static void addOnes(List<? super Integer> xs) {
    xs.add(1);   // safe: the list holds Integer or a supertype
}
// addOnes works for List<Integer>, List<Number>, List<Object>

List<Object> objects = new ArrayList<>();
addOnes(objects);`,
        },
        question(
          "q-bounds",
          "bounds",
          "What does <T extends Number> allow inside a generic method?",
          {
            methods: "Calling Number methods on a T value",
            any: ["Using T as any class at all", "reified"],
            sub: "Only the exact Number class",
          },
          "methods",
          "The compiler knows T is at least a Number.",
        ),
        question(
          "q-pecs",
          "wildcards",
          "A method copies numbers out of a list and never adds to it. Which parameter fits?",
          {
            extends: "List<? extends Number>",
            sup: ["List<? super Number>", "extends-write"],
            exact: "List<Number>",
          },
          "extends",
          "The list is a producer, so extends is the right wildcard.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "raw",
      title: "Raw types and unchecked warnings",
      simpler:
        "A raw type is taking the label off the box. The compiler can no longer tell whether the contents match, so it warns and the mistake shows up later.",
      blocks: [
        text(
          "raw-text",
          "A raw type is a generic type used without arguments, such as `List` instead of `List<String>`. Java allows it for compatibility with pre-generics code, but it disables the checks and produces an unchecked warning.\n\nAn unchecked cast such as `(List<String>) rawList` does not verify the elements. The failure occurs at the first read that inserts a cast, often far from the line that caused it. `@SuppressWarnings(\"unchecked\")` hides the warning; it does not make the cast safe. Use it only when you have checked the contents yourself.\n\nGeneric varargs can cause **heap pollution** because arrays of a type parameter cannot be created at run time. The compiler emits a warning at the declaration. Marking a method `@SafeVarargs` promises that it does not store elements into the array, which is why the annotation is restricted to final, static or private methods on Java 21.",
        ),
        realCase(
          "raw-case",
          "The ClassCastException in an unrelated method",
          "Legacy code passed a raw List into a modern service. A value was read from it three calls later.",
          "The service crashed with a ClassCastException in code that had no casts and had passed review.",
          "The compiler had inserted the cast for the generic read. The raw list had allowed a wrong element type to enter earlier, and the failure surfaced at the read.",
          "Parameterise every collection at the boundary, fix the unchecked warning at its source, and avoid suppressing it without an explicit check.",
        ),
        realCase(
          "raw-case-2",
          "The suppressed warning that hid a real bug",
          "A cast from a raw map to Map<String, Integer> was annotated with @SuppressWarnings(\"unchecked\") to keep the build quiet.",
          "Production logged a NumberFormatException when a String value reached a calculation.",
          "The suppression removed the warning but kept the cast unchecked, so a String value entered a map declared to hold Integers.",
          "Validate and convert values at the boundary instead of suppressing the warning, then remove the annotation.",
        ),
        question(
          "q-raw",
          "raw",
          "What does suppressing an unchecked warning do?",
          {
            hides: "It hides the warning but leaves the cast unchecked",
            fixes: ["It makes the cast safe", "reified"],
            checks: "It inserts a runtime check",
          },
          "hides",
          "Safety comes from validating the values, not from silencing the compiler.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "generic types and methods for compile-time safety",
      "? extends when reading, ? super when writing",
      "bounds when the body needs methods of the bound type",
    ],
    avoid: [
      "raw types and unchecked casts in new code",
      "instanceof or array creation with a type parameter",
      "suppressing unchecked warnings without checking the values",
    ],
  },

  explain: {
    prompt: "Explain erasure, the difference between a bound and a wildcard, and why raw types can fail far from their cause.",
    modelAnswer:
      "Generics move casts into the compiler, so a List<String> rejects an Integer at compile time. Erasure removes type arguments: List<String> and List<Integer> are both List at run time, which is why instanceof List<String> and new T[10] are illegal and why two overloads differing only in type arguments clash. A bound such as T extends Number limits the caller and lets the method body call Number methods. A wildcard accepts a family of types: use ? extends when the method reads from the argument and ? super when it writes to it, which is the PECS rule. A raw type disables the checks, so a wrong element can enter early and the inserted cast fails later with ClassCastException. Suppressing the warning hides the signal without adding safety.",
  },

  reviewQuestions: [
    reviewQuestion("r-erase", "erasure", "What class is a List<String> at run time?", { list: "List", stringlist: ["List<String>", "reified"], object: "Object" }, "list", "The type argument is erased."),
    reviewQuestion("r-bound", "bounds", "What does T extends Number provide?", { methods: "Number methods on T", exact: ["Only Number itself", "reified"], fields: "Number's private fields" }, "methods", "The compiler knows the upper bound."),
    reviewQuestion("r-pecs", "wildcards", "Which wildcard allows xs.add(1) on a List?", { sup: "List<? super Integer>", ext: ["List<? extends Integer>", "extends-write"], any: "List<?>" }, "sup", "A consumer of Integer values uses super."),
    reviewQuestion("r-raw", "raw", "Which type disables generic checks?", { raw: "List", generic: ["List<String>", "reified"], wild: "List<?>" }, "raw", "Raw types exist only for legacy compatibility."),
  ],

  summary: [
    "Generics turn potential runtime casts into compile-time checks",
    "Erasure removes type arguments; all parameterisations share one class",
    "instanceof List<String> and new T[10] are impossible for that reason",
    "T extends Number bounds a type parameter and exposes Number methods",
    "PECS: ? extends for producers, ? super for consumers",
    "Raw types and unchecked casts fail far from the line that caused them",
  ],

  sources: [
    { label: "Oracle: Generics", url: "https://docs.oracle.com/javase/tutorial/java/generics/index.html" },
    { label: "Oracle: Type Erasure", url: "https://docs.oracle.com/javase/tutorial/java/generics/erasure.html" },
    { label: "Oracle: Wildcards and Subtyping", url: "https://docs.oracle.com/javase/tutorial/java/generics/subtyping.html" },
    { label: "dev.java: Generics", url: "https://dev.java/learn/generics/" },
  ],
};
