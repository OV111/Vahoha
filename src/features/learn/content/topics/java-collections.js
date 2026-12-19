// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-collections",
  title: "Collections, factory methods and sequenced views",
  mystery: "Switching a list from ArrayList to LinkedList made a loop over its elements much slower, even though the loop did not change. What did the change affect?",
  minutes: 35,
  lang: "java",
  requires: ["java-oop-basics", "java-enums-records"],

  shortAnswer:
    "ArrayList stores elements in an array, so indexed reads are fast and middle insertions are costly. LinkedList stores nodes, so traversal is slower and each element costs more memory. Pick by operation: Set for uniqueness, Map for keys, ArrayDeque for queues. List.of and Map.of build immutable collections, and Java 21's sequenced interfaces add first/last and reversed views.",

  ideas: [
    { id: "arraylist", text: "ArrayList wraps an array: indexed access is O(1), append is amortized O(1), middle insertion is O(n)" },
    { id: "linkedlist", text: "LinkedList stores doubly linked nodes: traversal is O(n) and each element carries extra references" },
    { id: "choosing", text: "Choose by operation: Set for uniqueness, Map for keys, ArrayDeque for stacks and queues, EnumSet for enums" },
    { id: "factories", text: "List.of and Map.of build compact immutable collections that reject null; Collections has algorithms and wrappers" },
    { id: "sequenced", text: "Java 21's sequenced interfaces add getFirst, getLast, addFirst, addLast and reversed to lists, sets and maps" },
  ],

  misconceptions: [
    {
      id: "linked-insert",
      belief: "LinkedList is always faster for insertions than ArrayList",
      correction: "Only insertion at a known node or at the ends is cheap. Finding the position is O(n), and a plain indexed loop over a LinkedList is much slower than over an ArrayList.",
    },
    {
      id: "of-mutable",
      belief: "List.of returns a mutable list with nicer syntax",
      correction: "It returns an immutable collection. add, set and remove throw UnsupportedOperationException, and even null elements are rejected.",
    },
    {
      id: "collections-class",
      belief: "Collections and Collection are the same type",
      correction: "Collection is the interface a group implements. Collections is a utility class of static algorithms and wrappers.",
    },
  ],

  sections: [
    {
      id: "lists",
      title: "ArrayList and LinkedList",
      simpler:
        "ArrayList is a row of numbered seats: find seat 50 immediately, but adding a seat in the middle shifts everyone. LinkedList is a chain of notes: each note points to the next, so walking to note 50 takes fifty steps.",
      blocks: [
        text(
          "list-text",
          "An `ArrayList` holds an internal array. `get(i)` is a single index calculation, and adding at the end is usually constant time because the array grows by copying occasionally. Inserting or removing in the middle shifts every later element, which is O(n).\n\nA `LinkedList` is a chain of nodes. Each node holds a value plus links to its neighbours. Insertion at the head or tail is constant time once you have the node, but reaching index i walks the chain, so `get(i)` is O(n). A foreach loop uses an iterator and avoids repeated indexing, but still follows one pointer per element.\n\nFor a queue or stack, `ArrayDeque` is usually better than either: it is array-backed, avoids node overhead, and has constant-time operations at both ends. LinkedList is mainly useful when you already hold a list iterator and need to insert at that position.",
        ),
        compare(
          "list-compare",
          `List<String> xs = new LinkedList<>();
for (int i = 0; i < xs.size(); i++) {
    consume(xs.get(i));   // walks the chain every time
}`,
          `List<String> xs = new ArrayList<>();
for (String x : xs) {
    consume(x);           // one pass through the array
}`,
          "Indexed access is cheap on an array-backed list and expensive on a linked one.",
        ),
        realCase(
          "list-case",
          "The queue that got slower under load",
          "A team used LinkedList as a work queue. Under load, workers spent more time walking the queue than doing work.",
          "Throughput dropped as the queue grew, and CPU time was dominated by traversal rather than processing.",
          "Workers called get(0) and removed by index. Each call walked the chain from the head on an O(n) structure, while a deque offers constant-time access at the ends.",
          "Replace the LinkedList with ArrayDeque and use removeFirst() and addLast().",
        ),
        question(
          "q-arraylist",
          "arraylist",
          "Which operation is costly on an ArrayList?",
          {
            middle: "Inserting an element in the middle",
            index: ["Reading by index", "linked-insert"],
            append: "Appending at the end",
          },
          "middle",
          "Later elements must be shifted; indexing and appends are cheap.",
        ),
        question(
          "q-linked",
          "linkedlist",
          "Why is a plain indexed loop over a LinkedList slow?",
          {
            walk: "Each get(i) walks the chain from the start",
            array: ["It converts to an array each time", "linked-insert"],
            sort: "Its elements are unsorted",
          },
          "walk",
          "Use an iterator, or choose an array-backed list for indexed traversal.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "choosing",
      title: "Choosing the right collection",
      simpler:
        "You do not pick a box by its colour. You pick it by what you need to do: keep unique things, look things up by name, or take the next item in line.",
      blocks: [
        text(
          "choose-text",
          "`List` keeps an order and allows duplicates. `Set` enforces uniqueness: `HashSet` is fast but unordered, `LinkedHashSet` keeps insertion order, and `TreeSet` keeps elements sorted. `Map` associates keys with values; `HashMap` is the general choice, and `TreeMap` maintains key order.\n\n`EnumSet` is compact and fast for enum values because it uses a bit vector internally. For a stack or queue, prefer `ArrayDeque` over `Stack` or LinkedList.\n\nAsk three questions: do I need uniqueness, do I need lookup by key, and do I need ordering? Then choose the smallest interface that expresses the need. Accepting a `List` parameter when any `Collection` would do makes the method harder to reuse and locks in an implementation choice.",
        ),
        question(
          "q-choose",
          "choosing",
          "Which collection enforces uniqueness while preserving insertion order?",
          {
            linked: "LinkedHashSet",
            hash: ["HashSet", "linked-insert"],
            array: "ArrayList",
          },
          "linked",
          "HashSet does not promise order; LinkedHashSet does.",
        ),
      ],
    },
    {
      id: "utilities",
      title: "Collections utilities and immutable factories",
      simpler:
        "One toolkit holds common jobs such as sorting and reversing. A second, shorter tool builds a sealed box whose contents can never be changed.",
      blocks: [
        text(
          "utils-text",
          "`Collections` is a utility class, not a collection type. It offers `sort`, `reverse`, `shuffle`, `binarySearch`, `max` and `min`, plus wrappers such as `unmodifiableList` and `synchronizedList`. The wrappers hide the underlying collection; they do not copy it, so changes through the original reference still show through.\n\nSince Java 9, `List.of`, `Set.of` and `Map.of` build small immutable collections in one line. They reject null elements and keys, and any mutating method throws `UnsupportedOperationException`. Use `new ArrayList<>(List.of(...))` when you need to change the result.\n\n`Map.of` takes up to ten key-value pairs and has `Map.ofEntries` for larger maps. These factories are compact but not a replacement for a builder when entries are computed at run time.",
        ),
        compare(
          "utils-compare",
          `List<String> a = List.of("x", "y");
a.add("z");  // UnsupportedOperationException
List.of("x", null);  // NullPointerException`,
          `List<String> b = new ArrayList<>(List.of("x", "y"));
b.add("z");  // works
// b is mutable because it is a different object`,
          "Factory collections are immutable and null-hostile by design.",
        ),
        question(
          "q-of",
          "factories",
          "What happens when you call add on a List.of result?",
          {
            throws: "UnsupportedOperationException",
            works: ["It adds the element", "of-mutable"],
            null: "It returns null",
          },
          "throws",
          "The factory returns an immutable collection.",
        ),
      ],
    },
    {
      id: "sequenced",
      title: "Sequenced collections (Java 21)",
      simpler:
        "Before Java 21, each collection had its own way of saying 'the first one'. Java 21 gave them all the same two doors: first and last.",
      blocks: [
        text(
          "seq-text",
          "Java 21 added `SequencedCollection`, `SequencedSet` and `SequencedMap` (JEP 431). `List` already had first and last positions, but `Set` and `Map` had no uniform way to ask for them. A `LinkedHashSet` could get its first element only by iterating, and a `HashMap` had no defined first entry at all.\n\nA sequenced collection provides `getFirst`, `getLast`, `addFirst`, `addLast`, `removeFirst`, `removeLast` and `reversed()`. `SequencedSet` adds `reversed()` returning a set view; `SequencedMap` adds first and last entries and `reversed()` returning a map view.\n\n`reversed()` is a **view**, not a copy: changes through it are visible in the original. It makes reverse iteration readable without an index or a manual stack. Calling first or last on an empty collection throws `NoSuchElementException`.",
        ),
        {
          id: "seq-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Java 21: the same first/last API on a list and an ordered set",
          source: `List<String> names = new ArrayList<>(List.of("Ada", "Ben", "Cy"));
System.out.println(names.getFirst());          // prints: Ada
System.out.println(names.getLast());           // prints: Cy
names.addFirst("Zoe");
System.out.println(names.reversed());          // prints: [Cy, Ben, Ada, Zoe]

SequencedSet<String> seen = new LinkedHashSet<>(names);
System.out.println(seen.getFirst());           // prints: Zoe
// HashMap is not a SequencedMap: it has no defined order.`,
        },
        realCase(
          "seq-case",
          "The 'last event' helper that only worked for lists",
          "A helper read the most recent event with list.get(size - 1). A refactor changed the field to a LinkedHashSet to remove duplicates.",
          "The helper stopped compiling, and an interim version iterated the whole set on every request.",
          "Sets had no first/last API before Java 21, so callers invented their own traversal.",
          "On Java 21, accept a SequencedCollection and call getLast(). It works for lists and ordered sets without traversal.",
        ),
        question(
          "q-seq",
          "sequenced",
          "What does reversed() return on a sequenced collection in Java 21?",
          {
            view: "A view backed by the original collection",
            copy: ["A new independent collection", "of-mutable"],
            iterator: "An Iterator that can only be used once",
          },
          "view",
          "It is a live view, so changes through either side are visible.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "ArrayList for ordered data that is read by index",
      "ArrayDeque for queues and stacks",
      "List.of and Map.of for small, immutable values",
      "getFirst, getLast and reversed from Java 21 for ordered data",
    ],
    avoid: [
      "indexed loops over a LinkedList",
      "mutating a factory collection or using null with List.of",
      "expecting HashMap to have a defined first or last entry",
    ],
  },

  explain: {
    prompt: "Compare ArrayList and LinkedList, explain how to choose a collection, and describe Java 21's sequenced extensions.",
    modelAnswer:
      "ArrayList keeps elements in an array, so indexed reads are constant time and appends are amortized constant time, but middle insertions shift elements. LinkedList uses nodes: insertion at a known end is cheap, but reaching an index walks the chain and each node costs extra memory. Choose by operation: Set for uniqueness, Map for keys, ArrayDeque for queues, EnumSet for enum values. Collections is a utility class for algorithms and wrappers; its wrappers are views, not copies. List.of and Map.of create immutable collections that reject null. Java 21's SequencedCollection, SequencedSet and SequencedMap add getFirst, getLast and a reversed view, giving lists and ordered sets one API where previously each type had its own approach.",
  },

  reviewQuestions: [
    reviewQuestion("r-index", "arraylist", "Which list gives constant-time get(i)?", { array: "ArrayList", linked: ["LinkedList", "linked-insert"], deque: "ArrayDeque" }, "array", "ArrayList stores elements in an array."),
    reviewQuestion("r-unique", "choosing", "Which Set keeps insertion order?", { linked: "LinkedHashSet", hash: ["HashSet", "linked-insert"], tree: "TreeSet" }, "linked", "HashSet does not promise an order; TreeSet sorts."),
    reviewQuestion("r-of", "factories", "What does List.of(\"x\", null) do?", { throw: "Throws NullPointerException", allow: ["Adds null", "of-mutable"], skip: "Skips null" }, "throw", "Factory collections reject null."),
    reviewQuestion("r-seq", "sequenced", "Which release added SequencedCollection?", { v21: "Java 21", v8: ["Java 8", "of-mutable"], v11: "Java 11" }, "v21", "JEP 431 delivered sequenced collections in JDK 21."),
  ],

  summary: [
    "ArrayList is fast for indexed reads; LinkedList is slow for them",
    "ArrayDeque is usually the best queue or stack",
    "Choose by operation: uniqueness, key lookup, ordering",
    "Collections holds algorithms and view wrappers",
    "List.of and Map.of are immutable and reject null",
    "Java 21 adds getFirst, getLast and reversed to ordered collections",
  ],

  sources: [
    { label: "Oracle: Collections Framework Overview", url: "https://docs.oracle.com/javase/tutorial/collections/intro/" },
    { label: "Oracle: The List Interface", url: "https://docs.oracle.com/javase/tutorial/collections/interfaces/list.html" },
    { label: "OpenJDK: JEP 431 Sequenced Collections", url: "https://openjdk.org/jeps/431" },
    { label: "dev.java: Collections", url: "https://dev.java/learn/collections/" },
  ],
};
