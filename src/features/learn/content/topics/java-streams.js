// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-streams",
  title: "Streams, collectors and Optional",
  mystery: "A pipeline prints nothing until findFirst() is added. Then it prints only three lines, though the source has a thousand elements. What controls when and how much work happens?",
  minutes: 35,
  lang: "java",
  requires: ["java-lambdas", "java-collections"],

  shortAnswer:
    "A stream pipeline is a source, intermediate operations and one terminal operation. Intermediate operations are lazy and only run when the terminal operation asks for values, which allows short-circuiting. collect turns a stream into a collection or a summary, flatMap flattens nested streams, and search operations return Optional rather than null.",

  ideas: [
    { id: "pipeline", text: "A stream has a source, zero or more intermediate operations and one terminal operation; it can be consumed only once" },
    { id: "lazy", text: "Intermediate operations run only when a terminal operation pulls values; short-circuiting stops early" },
    { id: "collect", text: "collect converts a stream with Collectors such as toList, toMap, groupingBy and counting" },
    { id: "flatmap", text: "flatMap maps each element to a stream and concatenates the results; map alone would nest streams" },
    { id: "optional", text: "Search terminals return Optional; use orElse, orElseGet or orElseThrow instead of get" },
    { id: "loops", text: "Streams suit declarative pipelines; loops suit mutation, complex early exit and checked exceptions" },
  ],

  misconceptions: [
    {
      id: "reuse",
      belief: "A stream can be reused after a terminal operation",
      correction: "A stream is consumed once. Calling a second terminal operation throws IllegalStateException; create a new stream from the source instead.",
    },
    {
      id: "eager",
      belief: "map and filter process all elements as soon as they are declared",
      correction: "They are lazy. Nothing happens until a terminal operation pulls values, and short-circuiting terminals may stop after a few.",
    },
    {
      id: "optional-get",
      belief: "Optional.get is the normal way to read a result",
      correction: "get throws NoSuchElementException when empty. Use orElse, orElseGet or orElseThrow, depending on what absence should mean.",
    },
  ],

  sections: [
    {
      id: "pipeline",
      title: "Sources, operations and terminals",
      simpler:
        "A stream is a conveyor belt. You attach stations to it, but nothing moves until someone at the end asks for a package.",
      blocks: [
        text(
          "pipeline-text",
          "A pipeline starts with a source such as a collection, an array, a file or a generator. Intermediate operations such as `filter`, `map`, `distinct`, `sorted` and `limit` return a new stream and do no work yet. A terminal operation such as `forEach`, `collect`, `count`, `findFirst` or `reduce` starts the flow and produces a result or a side effect.\n\nA stream is not a data structure. It holds the recipe, not the elements. After a terminal operation it is consumed and cannot be reused: build a new stream from the source for a second pass.\n\nStreams do not modify the source. `list.stream().filter(...)` leaves the list alone; collect the result if you need a new collection. Since Java 16, `stream.toList()` returns an unmodifiable list, while `collect(Collectors.toList())` returns a mutable one.",
        ),
        {
          id: "pipeline-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Nothing runs until the terminal operation",
          source: `List<String> names = List.of("Ada", "Ben", "Ada", "Cy");

Stream<String> s = names.stream()
    .filter(n -> { System.out.println("filter " + n); return n.length() > 2; });
System.out.println("nothing printed yet");

List<String> result = s.toList();
// prints: filter Ada, filter Ben, filter Ada, filter Cy
System.out.println(result);  // prints: [Ada, Ben, Ada, Cy]

// s.count();  // IllegalStateException: stream already consumed`,
        },
        question(
          "q-pipeline",
          "pipeline",
          "Why does calling a terminal operation a second time on the same stream fail?",
          {
            consumed: "The stream was consumed by the first terminal operation",
            empty: ["The source became empty", "reuse"],
            immutable: "Streams cannot hold more than one operation",
          },
          "consumed",
          "Build a fresh stream for a second pass.",
        ),
      ],
    },
    {
      id: "lazy",
      title: "Laziness and short-circuiting",
      simpler:
        "If the end of the belt only needs the first red box, the earlier stations never process the boxes after it.",
      blocks: [
        text(
          "lazy-text",
          "Because intermediate operations are lazy, the JVM can push values through the pipeline one at a time. A terminal such as `findFirst`, `findAny`, `anyMatch` or `limit` can stop once it has enough.\n\nOrdering affects how much work happens. `filter(...).limit(3)` applies the filter until three matches are found. `limit(3).filter(...)` takes three elements first and may return fewer than three results. Both are correct but mean different things.\n\n`sorted` is a stateful operation: it must see all elements before it can emit any, so it breaks short-circuiting. `distinct` on an ordered stream is also stateful. Keeping cheap filters before a sort reduces the work the sort has to do.",
        ),
        compare(
          "lazy-compare",
          `source.filter(this::expensive).limit(3).findFirst();
// expensive runs until a match is found`,
          `source.limit(3).filter(this::expensive).findFirst();
// expensive runs at most three times, on the first three elements`,
          "The order of filter and limit changes which elements are examined.",
        ),
        question(
          "q-lazy",
          "lazy",
          "Which terminal operation can stop before the whole source is processed?",
          {
            first: "findFirst",
            count: ["count", "eager"],
            tolist: "toList",
          },
          "first",
          "findFirst short-circuits once a value matches.",
        ),
      ],
    },
    {
      id: "collect",
      title: "collect and Collectors",
      simpler:
        "collect is the packing station at the end of the belt: it decides whether the packages go into a list, a set, groups or a single summary number.",
      blocks: [
        text(
          "collect-text",
          "`collect(Collector)` is the general terminal operation. `Collectors.toList()`, `toSet()` and `toMap(keyMapper, valueMapper)` produce collections. `joining(", ")` builds a string, `counting()` counts, and `summingInt` or `averagingDouble` compute summaries.\n\n`groupingBy(Classifier)` builds a Map from a key function to lists of matching elements, much like a SQL GROUP BY. `partitioningBy(predicate)` is a groupingBy with only true and false keys. A downstream collector can refine each group, for example `groupingBy(Department::name, counting())`.\n\n`toMap` throws `IllegalStateException` if two elements map to the same key. Provide a merge function such as `(a, b) -> a` when duplicates are expected. Also beware that `Collectors.toMap` does not accept null values; `HashMap::new` with a manual merge can.",
        ),
        {
          id: "collect-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Grouping into a map of lists",
          source: `import static java.util.stream.Collectors.*;

record Order(String customer, int amount) {}

List<Order> orders = List.of(
    new Order("Ada", 10), new Order("Ben", 7), new Order("Ada", 20));

Map<String, List<Integer>> byCustomer = orders.stream()
    .collect(groupingBy(Order::customer, mapping(Order::amount, toList())));

System.out.println(byCustomer.get("Ada"));  // prints: [10, 20]
Map<String, Long> counts = orders.stream()
    .collect(groupingBy(Order::customer, counting()));`,
        },
        question(
          "q-collect",
          "collect",
          "What does groupingBy produce?",
          {
            map: "A Map from key to collected values",
            list: ["A List of groups", "eager"],
            set: "A Set of distinct keys",
          },
          "map",
          "It groups elements under a computed key, with an optional downstream collector.",
        ),
      ],
    },
    {
      id: "flatmap",
      title: "flatMap for nested data",
      simpler:
        "map gives you a stack of boxes, one box per item. flatMap opens all the boxes and puts their contents on one belt.",
      blocks: [
        text(
          "flat-text",
          "If each element contains several values, `map` produces a stream of streams. `flatMap` asks each element for a stream and concatenates all of them into one flat stream.\n\nA typical case is orders with line items: `orders.stream().flatMap(o -> o.items().stream())` gives a stream of items directly. Without flatMap you would write nested loops or collect inner lists and then join them.\n\nThe lambda passed to flatMap must return a `Stream`, not a collection. Use `collection.stream()` inside it. A null result causes a NullPointerException, so return `Stream.empty()` when there is nothing to contribute.",
        ),
        compare(
          "flat-compare",
          `Stream<Stream<String>> nested =
    sentences.stream().map(s -> Arrays.stream(s.split(" ")));`,
          `Stream<String> words =
    sentences.stream().flatMap(s -> Arrays.stream(s.split(" ")));`,
          "map keeps one stream per sentence; flatMap produces one stream of every word.",
        ),
        question(
          "q-flat",
          "flatmap",
          "What must the lambda passed to flatMap return?",
          {
            stream: "A Stream",
            list: ["A List", "eager"],
            bool: "A boolean",
          },
          "stream",
          "flatMap concatenates the returned streams into one.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "optional",
      title: "Optional results",
      simpler:
        "Optional is a sealed envelope that either contains a value or says 'nothing'. It forces the caller to decide what to do when the envelope is empty.",
      blocks: [
        text(
          "optional-text",
          "`findFirst`, `findAny`, `min` and `max` return `Optional<T>` instead of null. That makes the possibility of no result part of the type. `isEmpty` and `isPresent` test it; `ifPresent` runs an action only when a value exists.\n\n`orElse(defaultValue)` evaluates the default eagerly, while `orElseGet(() -> expensive())` calls the supplier only when the Optional is empty. `orElseThrow()` throws when empty and is often the clearest choice when absence is a bug. Avoid `get()` in application code.\n\n`Optional.map` transforms a present value and `flatMap` transforms it with a function that already returns an Optional. Optional is meant for return values, not for fields, parameters or collection elements; using it there usually adds ceremony without benefit.",
        ),
        {
          id: "optional-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Handle absence explicitly",
          source: `Optional<String> found = List.of("Ada", "Ben").stream()
    .filter(n -> n.startsWith("Z"))
    .findFirst();

System.out.println(found.isEmpty());                       // prints: true
System.out.println(found.orElse("unknown"));               // prints: unknown
System.out.println(found.orElseGet(() -> buildDefault()));  // called only if empty
// found.get();  // NoSuchElementException`,
        },
        realCase(
          "optional-case",
          "The default that was computed for nothing",
          "A lookup used orElse(loadExpensiveDefault()) on every request, even when the value was present.",
          "Response times stayed high because the expensive default ran on every call.",
          "orElse evaluates its argument eagerly before it knows whether the Optional is empty.",
          "Use orElseGet with a supplier so the default is computed only when needed.",
        ),
        question(
          "q-optional",
          "optional",
          "Which call computes its default only when the Optional is empty?",
          {
            get: "orElseGet",
            else: ["orElse", "optional-get"],
            throw: "orElseThrow",
          },
          "get",
          "orElse evaluates its argument eagerly.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "loops",
      title: "Stream or for loop",
      simpler:
        "A stream describes what you want done. A loop describes each step of how to do it. Use the one that makes the intent clearer.",
      blocks: [
        text(
          "loop-text",
          "Streams shine for a clear pipeline of filtering, mapping and collecting, especially when the operations can be composed or parallelised. The code states the transformation rather than the iteration.\n\nLoops are better when the body mutates several variables, needs a checked exception, or exits on a condition that depends on accumulated state. A loop can also be faster for a small, simple pass because there is no pipeline setup.\n\nDebugging streams can be harder: intermediate values are not visible without inserting peek or breaking the pipeline into steps. Readability is the deciding factor. A long chain of ten operations is usually worse than two named methods with loops.",
        ),
        realCase(
          "loop-case",
          "The chain nobody could debug",
          "A pipeline grew to eleven chained operations with nested collectors. A reporting bug appeared only for one customer.",
          "No one could tell which stage produced the wrong value, and changes became risky.",
          "The pipeline hid intermediate state and had no names for its steps.",
          "Split it into two or three named methods that each return a collection, and keep the short filtering pipeline inside one of them.",
        ),
        question(
          "q-loop",
          "loops",
          "Which task is a better fit for a for loop than a stream?",
          {
            state: "Updating several variables with complex early exit",
            filter: ["Filtering then counting matches", "eager"],
            group: "Grouping records by a key",
          },
          "state",
          "Streams express pipelines; loops express control flow with state.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "a clear chain of filter, map and collect",
      "flatMap for collections nested inside elements",
      "Optional-returning search terminals instead of null",
      "orElseGet when the default is expensive",
    ],
    avoid: [
      "reusing a stream after a terminal operation",
      "get() on an Optional that may be empty",
      "long chains that hide intermediate values and state",
    ],
  },

  explain: {
    prompt: "Explain why stream operations are lazy, what collect and flatMap do, and how Optional should be handled.",
    modelAnswer:
      "A stream pipeline has a source, intermediate operations and one terminal operation. Intermediate operations are lazy: they describe the work, and the terminal operation pulls values through, so findFirst can stop early. Short-circuiting does not help after a stateful operation like sorted. A stream is consumed once and does not modify its source. collect uses a Collector to produce a list, map, groups or a summary; groupingBy works like SQL GROUP BY and toMap needs a merge function for duplicate keys. flatMap concatenates a stream from each element into one flat stream, while map would nest them. Search terminals return Optional. Handle it with orElse, orElseGet, ifPresent or orElseThrow rather than get, and prefer orElseGet when the default is expensive. Use a loop instead of a stream when the body mutates state or needs complex control flow.",
  },

  reviewQuestions: [
    reviewQuestion("r-lazy", "lazy", "When does filter actually run?", { terminal: "When a terminal operation pulls values", declare: ["When filter is called", "eager"], source: "When the stream is created" }, "terminal", "Intermediate operations are lazy."),
    reviewQuestion("r-once", "pipeline", "What happens on a second terminal call on the same stream?", { illegal: "IllegalStateException", rerun: ["It reruns", "reuse"], empty: "It returns an empty result" }, "illegal", "A stream can be consumed only once."),
    reviewQuestion("r-flat", "flatmap", "What does flatMap produce from several inner lists?", { flat: "One stream of all elements", nested: ["A stream of lists", "eager"], map: "A map" }, "flat", "The inner streams are concatenated."),
    reviewQuestion("r-default", "optional", "Which method avoids computing a default when a value is present?", { orelseget: "orElseGet", get: ["orElse", "optional-get"], throw: "orElseThrow" }, "orelseget", "orElse evaluates its argument eagerly."),
  ],

  summary: [
    "A stream is a source plus lazy intermediate operations and one terminal",
    "A stream can be consumed only once",
    "Short-circuiting terminals can stop before the whole source is read",
    "collect builds collections, groups and summaries",
    "flatMap concatenates nested streams into one",
    "Search terminals return Optional; prefer orElseGet over eager defaults",
    "Use a loop when the work is stateful or needs complex control flow",
  ],

  sources: [
    { label: "Oracle: Stream Operations and Pipelines", url: "https://docs.oracle.com/javase/tutorial/collections/streams/" },
    { label: "Oracle: Collectors", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/Collectors.html" },
    { label: "Oracle: Optional", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Optional.html" },
    { label: "dev.java: Streams", url: "https://dev.java/learn/streams/" },
  ],
};
