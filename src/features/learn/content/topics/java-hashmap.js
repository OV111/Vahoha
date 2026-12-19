// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-hashmap",
  title: "HashMap internals",
  mystery: "A key is inserted into a HashMap, then one of its fields changes. The key object is still there, but get(key) returns null. Where did the value go?",
  minutes: 30,
  lang: "java",
  requires: ["java-collections", "java-oop-basics"],

  shortAnswer:
    "HashMap stores entries in buckets chosen from the key's hash code. Collisions form a chain, which becomes a tree once a bucket gets large. The map doubles its capacity when the load factor is exceeded. Lookup calls hashCode and then equals, so a key that changes while in the map becomes unreachable.",

  ideas: [
    { id: "buckets", text: "A hash is mixed and mapped to a bucket index; the table size is a power of two" },
    { id: "collision", text: "Keys with the same bucket form a chain, and a large chain is converted to a balanced tree" },
    { id: "resize", text: "The default capacity is 16 and the load factor 0.75; crossing it doubles the table" },
    { id: "contract", text: "Lookup uses hashCode to find the bucket and equals to confirm the key; equal keys must have equal hashes" },
    { id: "keys", text: "A mutable key breaks the contract after insertion, so use immutable keys such as String or a record" },
  ],

  misconceptions: [
    {
      id: "no-collisions",
      belief: "A HashMap gives each key its own slot and never has collisions",
      correction: "Different keys can produce the same bucket index. HashMap handles that with a chain, and with a tree when the chain grows.",
    },
    {
      id: "hash-only",
      belief: "HashMap compares keys using hashCode only",
      correction: "hashCode picks the bucket; equals decides which entry in that bucket is the key. Equal hashes do not mean equal keys.",
    },
    {
      id: "ordered",
      belief: "A HashMap returns entries in insertion order",
      correction: "It promises no order. Use LinkedHashSet or LinkedHashMap when you need insertion order, or TreeMap for key order.",
    },
  ],

  sections: [
    {
      id: "buckets",
      title: "From hash code to bucket",
      simpler:
        "A hash code is a rough address. HashMap mixes it and uses the low bits to choose a numbered bucket, like a cloakroom with many similarly numbered hooks.",
      blocks: [
        text(
          "bucket-text",
          "Each key has an `int hashCode()`. HashMap mixes the high bits of that value back into the low bits, then uses the low bits to pick a bucket: `index = (table.length - 1) & hash`. The table length is always a power of two, which makes that mask a cheap alternative to division.\n\nThe mixing step matters because the table is small. If hashes differed only in high bits, every key would land in the same bucket. Spreading those bits makes a poor hash function less harmful.\n\nThe value is stored in a node alongside the key. The map never stores your key object twice: `put` replaces the value when `equals` says the key is already present.",
        ),
        {
          id: "bucket-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "The hash picks a bucket; equals picks the entry inside it",
          source: `Map<String, Integer> scores = new HashMap<>();
scores.put("Ada", 10);
scores.put("Ben", 7);
scores.put("Ada", 12);   // same key: value is replaced

System.out.println(scores.size());      // prints: 2
System.out.println(scores.get("Ada"));  // prints: 12
// "Ada".hashCode() is fixed, so get finds the same bucket.`,
        },
        question(
          "q-bucket",
          "buckets",
          "Why is the table size a power of two?",
          {
            mask: "So the bucket index can be computed with a bit mask",
            order: ["So entries stay in sorted order", "ordered"],
            tree: "So collisions are impossible",
          },
          "mask",
          "The mask (length - 1) picks the low bits instead of doing division.",
        ),
      ],
    },
    {
      id: "collisions",
      title: "What happens on a collision",
      simpler:
        "When two coats go on the same hook, they hang in a chain. If the chain grows too long, the cloakroom reorganises it into a sorted rack so finding a coat stays quick.",
      blocks: [
        text(
          "collision-text",
          "When two keys land in the same bucket, HashMap stores their nodes in a linked chain. Lookup walks the chain and calls `equals` on each key. With a good hash function chains stay short, so the average cost is constant.\n\nA deliberately bad hash function, or many colliding keys, makes a chain long. Since Java 8, when a bucket has at least eight nodes and the table holds at least 64 buckets, HashMap converts the chain into a balanced tree. Lookup in that bucket becomes logarithmic instead of linear. If entries are removed and the count falls to six, the tree becomes a chain again.\n\nTreeification is a defence, not a reason to write a bad `hashCode`. The threshold also depends on table size: a small table resizes before it treeifies.",
        ),
        compare(
          "collision-compare",
          `// Bad key: every instance lands in the same bucket
class Key {
    public int hashCode() { return 1; }
    public boolean equals(Object o) { return o instanceof Key; }
}`,
          `// Good key: immutable fields produce a spread-out hash
record Key(int id, String name) {}

// Or rely on String and Integer, which already do this well.`,
          "HashMap can defend against collisions with a tree, but a well-distributed immutable key avoids the cost entirely.",
        ),
        question(
          "q-collision",
          "collision",
          "What does HashMap do with a bucket whose chain grows past eight nodes on a table of at least 64 buckets?",
          {
            tree: "Converts the chain to a balanced tree",
            new: ["Creates a second map", "no-collisions"],
            sort: "Sorts the whole table",
          },
          "tree",
          "Treeification bounds the cost of a badly colliding bucket.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "resize",
      title: "Capacity and resizing",
      simpler:
        "A cloakroom with too many coats per hook doubles its number of hooks before it runs out of space, then moves the coats to the new hooks.",
      blocks: [
        text(
          "resize-text",
          "HashMap's default initial capacity is 16 and its default load factor is 0.75. When the number of entries exceeds capacity times load factor, the table is resized to twice the size and entries are redistributed.\n\nBecause the size doubles and starts at a power of two, an entry's index either stays the same or moves by exactly the old capacity. The old bucket splits into a low and a high half, which makes resizing cheaper than hashing every key again from scratch.\n\nYou can pass an initial capacity to the constructor. Doing so avoids several resizes when you know roughly how many entries you will add. `new HashMap<>(expected / 0.75f + 1)` is the usual estimate. Resizing is not free, so a wildly oversized map wastes memory instead.",
        ),
        question(
          "q-resize",
          "resize",
          "With the defaults, at which insertion does a HashMap first resize?",
          {
            v13: "On adding the 13th entry",
            v16: ["On adding the 16th entry", "no-collisions"],
            v12: "On adding the 12th entry",
          },
          "v13",
          "16 times 0.75 is 12, so the 13th insertion crosses the threshold.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "contract",
      title: "hashCode, equals and mutable keys",
      simpler:
        "The map files your letter under a postcode and checks the name on the envelope. If you move house after filing, the letter is still in the old postcode's pile.",
      blocks: [
        text(
          "contract-text",
          "The contract is simple: if `a.equals(b)` is true, then `a.hashCode()` and `b.hashCode()` must be equal. The reverse is not required: unequal objects may share a hash and then land in the same bucket.\n\n`put` first uses the hash to find a bucket, then `equals` to see whether the key is already there. `get` follows the same two steps. If a key is mutated after insertion so that its hash changes, `get` looks in a different bucket and finds nothing. The entry is still in the map, but unreachable by that key.\n\nImmutable keys avoid this. `String` and the wrapper classes are safe; a record is safe when its components are immutable. If a class must be a mutable key, never change any field used by `hashCode` or `equals` while it is in a map.",
        ),
        realCase(
          "key-case",
          "The cache entry that could not be found",
          "A cache used a mutable User object as its key. Code inserted a user, then updated the user's email field on the next request.",
          "Cache hits dropped to zero for updated users, and memory use grew because old entries were never retrieved or removed.",
          "Email was part of hashCode. Changing it moved the key to a different bucket, so lookup missed the entry still stored in the old one.",
          "Use an immutable id as the key, or make the key class immutable and create a new key when the data changes.",
        ),
        realCase(
          "key-case-2",
          "hashCode without equals",
          "A class overrode hashCode from its id field but left equals as the default identity comparison.",
          "Two objects representing the same id were stored as two entries, and get with a fresh object returned null.",
          "HashMap used equals to compare entries in a bucket. Identity equals never matched, so equal ids produced duplicate entries.",
          "Override hashCode and equals together, from the same fields, or use a record which does both.",
        ),
        question(
          "q-contract",
          "contract",
          "Which statement about hashCode and equals is required?",
          {
            both: "Equal objects must have equal hash codes",
            reverse: ["Equal hash codes must mean equal objects", "hash-only"],
            neither: "The two methods are unrelated",
          },
          "both",
          "The reverse is allowed: collisions are normal.",
        ),
        question(
          "q-mutable",
          "keys",
          "Why does mutating a key after insertion break lookup?",
          {
            bucket: "The hash changes, so get searches a different bucket",
            delete: "HashMap removes the key automatically",
            equals: "equals is no longer called",
          },
          "bucket",
          "The entry remains in the old bucket, unreachable through the changed key.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "immutable keys such as String, Integer or records",
      "an initial capacity when the entry count is roughly known",
      "LinkedHashMap when iteration order matters",
    ],
    avoid: [
      "mutating any field used by hashCode or equals after insertion",
      "overriding hashCode without equals, or the reverse",
      "relying on HashMap's iteration order",
    ],
  },

  explain: {
    prompt: "Describe how HashMap finds an entry, how it handles collisions and growth, and why mutable keys cause missing lookups.",
    modelAnswer:
      "HashMap mixes the key's hashCode, masks it with the table size minus one to choose a bucket, and uses equals to find the matching entry in that bucket. The table is a power of two, so the index is a cheap bit mask. Colliding keys form a chain, and since Java 8 a bucket with at least eight nodes on a table of at least 64 becomes a balanced tree. The default capacity is 16 with a load factor of 0.75, so the table doubles after the twelfth entry. Because the size doubles, entries split into low and high halves rather than being fully rehashed. Equal objects must have equal hashes, but equal hashes need not mean equal objects. If a key changes after insertion, its hash points to a different bucket and get misses the entry that is still stored in the old one.",
  },

  reviewQuestions: [
    reviewQuestion("r-mask", "buckets", "How is a bucket index computed from a hash?", { mask: "(length - 1) & hash", mod: ["hash % length", "no-collisions"], div: "hash / 2" }, "mask", "The table size is a power of two, so a mask replaces division."),
    reviewQuestion("r-tree", "collision", "Which change bounds the cost of a long collision chain?", { tree: "Treeification into a balanced tree", sort: ["Sorting the table", "no-collisions"], cache: "Caching the hash" }, "tree", "Java 8 added tree bins for large buckets."),
    reviewQuestion("r-threshold", "resize", "What is the default resize threshold of an empty HashMap?", { twelve: "12 entries", sixteen: ["16 entries", "no-collisions"], eight: "8 entries" }, "twelve", "Capacity 16 times load factor 0.75 equals 12."),
    reviewQuestion("r-equal", "contract", "If two objects are equal, what must be true?", { hash: "Their hash codes are equal", same: ["They are the same object", "hash-only"], bucket: "They share a bucket by accident" }, "hash", "equals implies equal hashCode, not the reverse."),
  ],

  summary: [
    "hashCode picks a bucket; equals finds the key inside it",
    "The table size is a power of two, so a bit mask picks the index",
    "Collisions form chains; large chains become trees since Java 8",
    "Defaults are capacity 16 and load factor 0.75",
    "Equal objects must have equal hash codes, not the reverse",
    "A key mutated after insertion becomes unreachable",
  ],

  sources: [
    { label: "Oracle: HashMap", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html" },
    { label: "Oracle: Object.hashCode", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html#hashCode()" },
    { label: "Oracle: Implementing equals and hashCode", url: "https://docs.oracle.com/javase/tutorial/java/javaOO/objectcreation.html" },
    { label: "dev.java: Collections", url: "https://dev.java/learn/collections/" },
  ],
};
