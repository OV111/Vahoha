// Same shape as ts-keyof-indexed.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-variance",
  title: "Variance: who may substitute for whom",
  mystery: "A function expecting `Animal[]` accepted a `Dog[]` without complaint — and then someone pushed a Cat into it through the Animal[] reference. The array was 'compatible' but not really. What rule was broken?",
  minutes: 35,
  lang: "ts",
  requires: ["ts-generics"],

  shortAnswer:
    "Variance describes whether a generic type may substitute a narrower type for a wider one. Covariant (out) positions — return types — allow it; contravariant (in) positions — parameters — forbid it. TypeScript measures this automatically for interfaces and type aliases, marks method parameters bivariant for convenience, and lets you annotate variance explicitly with in/out since 4.7.",

  ideas: [
    { id: "covariance", text: "Covariant (out) positions — returns — allow a narrower type where a wider one is expected" },
    { id: "contravariance", text: "Contravariant (in) positions — parameters — require the wider type where a narrower is passed" },
    { id: "invariance", text: "Invariant positions allow neither direction; most mutable containers are invariant for writes" },
    { id: "measured", text: "The compiler measures variance from how T is used; methods get bivariant parameters under strictFunctionTypes" },
    { id: "annotations", text: "in/out variance annotations (TS 4.7+) make generic interfaces declare their variance explicitly" },
  ],

  misconceptions: [
    {
      id: "arrays-safe",
      belief: "because Dog[] is assignable to Animal[], arrays are safe to share",
      correction: "Array<T> is covariant for reads but the same reference allows writes: pushing a Cat into an Animal[] alias of Dog[] corrupts it. The assignability is unsound by design for convenience.",
    },
    {
      id: "params-covariant",
      belief: "function parameters work the same as return types for subtyping",
      correction: "They are flipped: a function that accepts Animal can be used where one accepting Dog is expected (contravariance), not the other way.",
    },
    {
      id: "variance-choice",
      belief: "you can declare any variance you like on a type parameter",
      correction: "Since TS 4.7 you can annotate in/out, but the annotation must match how T is actually used — a wrong annotation is an error, not a preference.",
    },
  ],

  sections: [
    {
      id: "idea",
      title: "What variance answers",
      simpler:
        "A 'dog food' label promises dog food. A 'pet food' label promises food any pet can eat. Which label can you put on a bag of dog food — and which bag can you pour dog food into? Direction matters.",
      blocks: [
        text(
          "idea-1",
          `Generics create a question: if \`Dog\` is a subtype of \`Animal\`, what about \`Box<Dog>\` vs \`Box<Animal>\`? The answer depends on **where T appears** inside Box:

- **Output positions** (return types, readonly fields): \`Box<Dog>\` IS a \`Box<Animal>\` — you can read an Animal out of it. This is **covariance** (\`out\`).
- **Input positions** (parameters of methods that consume T): it flips — a \`Box<Animal>\` consumer can be used where \`Box<Dog>\` is expected, because it accepts anything. This is **contravariance** (\`in\`).
- **Both, or mutable storage**: neither direction is safe, so the type is **invariant**.

TypeScript computes this automatically: it looks at every use of T in the type and combines the variances. You rarely annotate it — you mostly need to understand why \`string[]\` is assignable to \`unknown[]\` (covariant read) yet \`Box<Dog>\` may not be assignable to \`Box<Animal>\` (invariant write).`,
        ),
        {
          id: "idea-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `class Animal { name = ""; }
class Dog extends Animal { bark() {} }

// covariance: reading is safe
function feedAll(animals: Animal[]) {}
const dogs: Dog[] = [new Dog()];
feedAll(dogs); // ok — Array<Dog> assignable to Array<Animal>

// ...but the same reference allows the unsafe write:
const alias: Animal[] = dogs;
alias.push(new Animal()); // compiles! dogs[1] is now an Animal, not a Dog
dogs[1].bark();           // runtime crash — the type system was fooled`,
        },
        question(
          "q-direction",
          "covariance",
          "Why is `Dog[]` assignable to `Animal[]`?",
          {
            covariant: "Array's element type sits in a covariant (output/read) position",
            any: "Arrays are typed any",
            structural: "Because Dog and Animal have the same shape",
          },
          "covariant",
          "Reading an Animal from a Dog[] is always safe; TypeScript allows the covariance even though writes through the alias are unsound.",
        ),
        question(
          "q-write",
          "invariance",
          "After `const alias: Animal[] = dogs`, why does `alias.push(new Animal())` compile?",
          {
            covariant: "Array<T> is covariant, so the write is permitted even though it can corrupt dogs",
            checked: "The compiler checks element types at run time",
            method: "push is exempt from checking",
          },
          "covariant",
          "The classic unsoundness: covariance helps reads but the same alias permits writes of the wider type into the narrower array.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "functions",
      title: "Function parameter variance",
      simpler:
        "A slot machine that accepts any coin works anywhere a 'quarters only' machine is expected — it accepts quarters too. The reverse fails: a quarters-only machine cannot take a dollar.",
      blocks: [
        text(
          "functions-1",
          `Functions flip the direction: parameters are **input** positions, so they are contravariant.

\`\`\`ts
type Handler = (a: Animal) => void;
const dogHandler: (d: Dog) => void = (d) => d.bark();

const h: Handler = dogHandler;
// Error under strictFunctionTypes: (d: Dog) => void is NOT assignable to (a: Animal) => void
// the handler might be called with a Cat, which has no bark()
\`\`\`\`

But the reverse works:

\`\`\`ts
const animalHandler: (a: Animal) => void = (a) => console.log(a.name);
const d: (d: Dog) => void = animalHandler; // ok — accepts Dog (an Animal)
\`\`\`\`

A function that accepts the **wider** type can be used wherever a narrower-parameter function is expected: it will never receive something it can't handle. \`strictFunctionTypes\` enforces this for function type positions — with one carve-out: **method** parameters remain bivariant for practicality, which is why \`interface\` methods are more permissive than function-typed properties.`,
        ),
        {
          id: "functions-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface Animal { name: string }
interface Dog extends Animal { bark(): void }

type Fn = (a: Animal) => void;

// contravariance: wider param is assignable to narrower expectation
declare const wide: (a: Animal) => void;
const narrow: (d: Dog) => void = wide;   // ok

// the unsafe direction errors:
declare const narrowFn: (d: Dog) => void;
const wideSlot: (a: Animal) => void = narrowFn;
// Error: Types of parameters 'a' and 'd' are incompatible.
//   Type 'Animal' is not assignable to type 'Dog'.

// methods are bivariant — this compiles (a known unsoundness):
interface Box {
  set(item: Animal): void;   // method syntax = bivariant params
}
interface DogBox {
  set(item: Dog): void;
}
const db: DogBox = { set: (d) => d.bark() };
const b: Box = db;           // allowed under method bivariance`,
        },
        question(
          "q-contravariant",
          "contravariance",
          "Why can `(a: Animal) => void` be assigned to `(d: Dog) => void` but not the reverse?",
          {
            wider: "The Animal handler accepts anything a Dog slot could receive; the Dog handler might get a Cat",
            same: "They are interchangeable",
            return: "Because void returns are special",
          },
          "wider",
          "Parameters flip: a function is substitutable where its parameter type is a supertype of what will be passed.",
        ),
        question(
          "q-bivariant",
          "measured",
          "Why does the method-syntax `set(item: Dog)` slip past strictFunctionTypes?",
          {
            bivariant: "Method parameters are checked bivariantly (either direction) for practicality",
            bug: "It is a compiler bug",
            overload: "Methods are always overloaded",
          },
          "bivariant",
          "strictFunctionTypes applies to function-type positions; method shorthand keeps the older bivariant check — a deliberate, documented looseness.",
          { difficulty: 3 },
        ),
      ],
    },
    {
      id: "measured",
      title: "How the compiler measures it",
      simpler:
        "The compiler reads your type like an auditor: every place T is produced is marked 'out', every place it is consumed is marked 'in'. The audit result is the variance — you never fill the form yourself (until 4.7 let you).",
      blocks: [
        text(
          "measured-1",
          `For interfaces and type aliases, TypeScript **measures** variance structurally: it scans every occurrence of the type parameter and combines the results.

- \`interface Box<out T> { get(): T }\` — T only appears in return position → covariant.
- \`interface Sink<in T> { put(x: T): void }\` — T only in parameter position → contravariant.
- \`interface Cell<T> { get(): T; set(x: T): void }\` — both → invariant.

Since TS 4.7 you can also **annotate** variance explicitly with \`in\`/\`out\` on the type parameter. The annotation must agree with measured usage — write \`out T\` on a type that consumes T in a parameter and the compiler errors. Annotations matter for complex generic types where measurement is expensive or where you want the contract stated.

The practical takeaway: you do not compute variance by hand. You learn to read the errors — 'Type X is not assignable to type Y' on generics almost always means a variance conflict: something is being used in a position its variance forbids.`,
        ),
        {
          id: "measured-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// measured covariance: T only returned
interface Producer<out T> {
  make(): T;
}
// Producer<Dog> assignable to Producer<Animal> — safe

// measured contravariance: T only consumed
interface Consumer<in T> {
  eat(x: T): void;
}
// Consumer<Animal> assignable to Consumer<Dog> — safe

// invariant: T in both positions
interface Cell<T> {
  get(): T;
  set(x: T): void;
}
// Cell<Dog> NOT assignable to Cell<Animal> — the set() would accept Cats

// explicit annotation must match reality:
interface Bad<out T> {
  take(x: T): void;  // Error: 'out' annotation but T is used in a parameter
}`,
        },
        question(
          "q-variance-of",
          "measured",
          "What variance does `interface Cell<T> { get(): T; set(x: T): void }` have?",
          {
            invariant: "Invariant — T appears in both output and input positions",
            covariant: "Covariant — it has a getter",
            contra: "Contravariant — it has a setter",
          },
          "invariant",
          "Both directions present means neither substitution is safe; the type is invariant.",
        ),
        question(
          "q-annotation",
          "annotations",
          "You write `interface Bad<out T> { take(x: T): void }`. What happens?",
          {
            error: "A compile error: 'out' does not match T's actual (contravariant) use",
            ok: "It compiles; annotations are free choice",
            warn: "A warning only",
          },
          "error",
          "Variance annotations must agree with measured usage; a mismatch is an error.",
          { difficulty: 3 },
        ),
        realCase(
          "measured-case",
          "The generic repo that rejected valid code",
          "A generic Repository<T> interface had findAll(): T[] and save(x: T). Code tried to use Repository<Dog> where Repository<Animal> was expected.",
          "The compiler rejected it, and the team 'fixed' it by typing everything as any.",
          "Repository is invariant in T: save(x: T) consumes T, so Repository<Dog> cannot stand in for Repository<Animal> — a save through the Animal reference could write a Cat.",
          "The code was split: a read-only Reader<out T> for queries (covariant, shareable) and a Writer<in T> for mutations. Each variance now matched its use.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Understanding variance errors on generic types before reaching for any",
      "Readonly/covariant interfaces (out T) for shareable read APIs",
      "Contravariant consumer interfaces (in T) for handlers that accept wider types",
      "in/out annotations on complex generic types where the contract should be explicit",
    ],
    avoid: [
      "Assuming Array<T> covariance makes writes through aliases safe",
      "Using any to silence a variance error — split the interface instead",
      "Annotating variance that contradicts actual usage",
  ],
  },

  explain: {
    prompt: "What is variance, which positions are covariant versus contravariant, and why is Array<T> assignable across subtypes yet still unsafe?",
    modelAnswer:
      "Variance describes whether a generic type may substitute a narrower type for a wider one. Covariant (out) positions — return types and readonly reads — allow Dog where Animal is expected; contravariant (in) positions — parameters — require the wider type, because a function accepting Animal can serve a Dog slot but not vice versa. TypeScript measures variance automatically from how the type parameter is used, combining positions; both directions present means invariant. Method parameters are bivariant under strictFunctionTypes for practicality. Since TS 4.7, in/out annotations let interfaces declare variance explicitly, but they must match measured usage. Array<T> is covariant for reads, which is why Dog[] assigns to Animal[] — but that same alias permits pushing an Animal into the Dog array, the classic unsoundness that makes mutable generic containers effectively unsafe to share across the subtype boundary.",
  },

  reviewQuestions: [
    reviewQuestion("r-covariant", "covariance", "T in a return-type position makes the generic...", { covariant: "Covariant — narrower assignable to wider", contravariant: "Contravariant", invariant: "Invariant" }, "covariant", "Outputs allow substitution in the safe direction."),
    reviewQuestion("r-contravariant", "contravariance", "A function parameter position makes the generic...", { contravariant: "Contravariant — wider parameter type is substitutable", covariant: "Covariant", invariant: "Invariant" }, "contravariant", "Inputs flip the direction: accept-more is assignable to accept-less."),
    reviewQuestion("r-array", "invariance", "Why is Dog[] assignable to Animal[] yet unsafe?", { unsound: "Covariance permits reads, but the alias also allows writes of Animal into the Dog array", safe: "It is fully safe", runtime: "Runtime checks prevent it" }, "unsound", "The write side of covariance is the hole."),
    reviewQuestion("r-bivariant", "measured", "Method-syntax parameters under strictFunctionTypes are...", { bivariant: "Checked bivariantly — either direction allowed", strict: "Fully strict", any: "Ignored" }, "bivariant", "A deliberate looseness for method ergonomics."),
    reviewQuestion("r-invariant", "measured", "A type with T in both get() and set(x: T) positions is...", { invariant: "Invariant", covariant: "Covariant", contravariant: "Contravariant" }, "invariant", "Both directions present means neither substitution is safe."),
    reviewQuestion("r-annotation", "annotations", "An 'out T' annotation on a type that consumes T in parameters...", { error: "Errors — annotation must match measured variance", ok: "Compiles fine", warn: "Warns only" }, "error", "Annotations are checked against actual usage."),
  ],

  summary: [
    "Variance decides if a generic may substitute narrower for wider types",
    "Covariant (out) positions are returns/reads; contravariant (in) are parameters",
    "Both directions present means invariant — most mutable containers",
    "The compiler measures variance; TS 4.7+ allows in/out annotations that must match",
    "strictFunctionTypes makes function params contravariant; methods stay bivariant",
    "Array<T> covariance is unsound for writes through the wider alias",
  ],

  sources: [
    { label: "TypeScript Handbook: Generics — variance annotations", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-7.html#variance-annotations-for-type-parameters" },
    { label: "TypeScript Handbook: Generic Types", url: "https://www.typescriptlang.org/docs/handbook/2/generics.html" },
    { label: "TypeScript docs: strictFunctionTypes", url: "https://www.typescriptlang.org/tsconfig/#strictFunctionTypes" },
    { label: "TypeScript Handbook: Type Compatibility", url: "https://www.typescriptlang.org/docs/handbook/type-compatibility.html" },
    { label: "TypeScript 4.7 release notes", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-7.html" },
  ],
};
