// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-oop-basics",
  title: "Encapsulation, inheritance and dispatch",
  mystery: "A List<Shape> holds Circle and Square objects. One call to draw() produces two different pictures. The variable type is the same for both. Who decided which method runs?",
  minutes: 35,
  lang: "java",
  requires: ["java-types"],

  shortAnswer:
    "Encapsulation keeps fields private so methods protect the object's rules. Access modifiers decide who may see a member. Inheritance gives an is-a relationship and one superclass; composition gives a has-a relationship and is often easier to change. A call to an overridden instance method is dispatched at run time to the receiver's actual class.",

  ideas: [
    { id: "encapsulation", text: "Private fields plus public methods keep an object's invariants in one place" },
    { id: "access", text: "public, protected, package-private and private control visibility; the default needs no keyword" },
    { id: "inheritance", text: "extends gives an is-a relationship, one superclass and inherited members; overrides replace behaviour" },
    { id: "composition", text: "A has-a field delegates work to another object and is easier to swap than a superclass" },
    { id: "dispatch", text: "An overridden instance method is chosen at run time from the receiver's actual class" },
  ],

  misconceptions: [
    {
      id: "public-fields",
      belief: "Fields should be public so other code can read objects easily",
      correction: "Public fields let callers set any value at any time. Private fields and methods keep the rules in one place and let you change the representation later.",
    },
    {
      id: "reference-type-dispatch",
      belief: "The variable's declared type decides which overridden method runs",
      correction: "The declared type decides which methods are callable. At run time the JVM dispatches to the override on the receiver's actual class.",
    },
    {
      id: "default-public",
      belief: "A member with no modifier is public",
      correction: "No modifier means package-private: only classes in the same package can use it.",
    },
  ],

  sections: [
    {
      id: "encapsulation",
      title: "Private fields, public rules",
      simpler:
        "A bank account does not hand out its balance ledger. It offers deposit and withdraw, and it alone decides whether an amount is allowed.",
      blocks: [
        text(
          "encap-text",
          "An object's **invariants** are the rules that must always hold: a balance is never negative, an email is valid, a list is sorted. If fields are public, any caller can break those rules directly.\n\nEncapsulation means keeping fields `private` and exposing methods that change them. The methods validate input and keep the object consistent. Callers depend on the behaviour, not on how the data is stored, so the representation can change later without touching them.\n\nA getter that returns a mutable object can undo this: returning the internal `List` lets a caller clear it. Return an unmodifiable copy, or an unmodifiable view, when the object owns the collection.",
        ),
        {
          id: "encap-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "The class, not the caller, decides what a valid amount is",
          source: `public class Account {
    private int balance;

    public void deposit(int amount) {
        if (amount <= 0) throw new IllegalArgumentException("amount must be positive");
        balance += amount;
    }

    public int balance() { return balance; }
}

Account a = new Account();
a.deposit(50);
// a.balance = -10;   // compile error: private
System.out.println(a.balance());  // prints: 50`,
        },
        question(
          "q-encap",
          "encapsulation",
          "Why keep a field private when a caller only needs to read it?",
          {
            invariant: "It keeps the rules for changing the value in one place",
            speed: ["Private fields are faster", "public-fields"],
            syntax: "Java requires a getter for every field",
          },
          "invariant",
          "Encapsulation is about control and the freedom to change representation, not speed.",
        ),
        question(
          "q-getter",
          "encapsulation",
          "A getter returns the internal ArrayList. What is the risk?",
          {
            mutate: "A caller can clear the list and break the object's invariant",
            copy: "The list becomes immutable automatically",
            compiler: "Java forbids returning collections",
          },
          "mutate",
          "Returning the real collection lets callers bypass every method on the owning object.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "access",
      title: "Four levels of visibility",
      simpler:
        "Access modifiers are signs on four doors: anyone, the neighbourhood, the family, or only this room.",
      blocks: [
        text(
          "access-text",
          "Java has four access levels. `public` means any class. `protected` means the same package plus subclasses, even in another package. No modifier means **package-private**: the same package only. `private` means the declaring class only.\n\nClasses can be public or package-private; a top-level class cannot be protected or private. A common design is a public interface with a package-private implementation: callers program against the interface and never depend on the concrete class.\n\n`protected` is easy to overuse. If a subclass only needs to call a method, keep the field private and add a protected accessor; that keeps the invariant with the owner.",
        ),
        compare(
          "access-compare",
          `public class Account {
    public int balance;   // any caller can set -100
}`,
          `public class Account {
    private int balance;
    protected int safeBalance() { return balance; }
}`,
          "The right version keeps the field private and gives subclasses a read-only route.",
        ),
        question(
          "q-access",
          "access",
          "Which modifier means 'same package only' when written on a member?",
          {
            none: "No modifier",
            prot: ["protected", "default-public"],
            priv: "private",
          },
          "none",
          "Package-private is the default; protected also allows subclasses outside the package.",
        ),
      ],
    },
    {
      id: "inheritance-composition",
      title: "Inheritance and composition",
      simpler:
        "Inheritance says a Dog is an Animal. Composition says a Car has an Engine. The first changes what the object is; the second changes a part it can use.",
      blocks: [
        text(
          "inherit-text",
          "`extends` creates an is-a relationship. A subclass inherits fields and methods, can add its own, and can override methods with `@Override`. A class has exactly one superclass. A subclass is also assignable to its superclass type, which is what makes collections of mixed shapes possible.\n\nComposition is a has-a relationship: a class holds a field of another type and delegates work to it. It does not inherit the other class's interface, so callers cannot mistake the class for something it is not.\n\nFavour composition when the relationship is about reuse rather than identity. A superclass is a long-term promise: every future change to it reaches all subclasses, including ones you do not control. Replacing a field's type is usually a local change.",
        ),
        question(
          "q-inherit",
          "inheritance",
          "Which statement is true of a Java class?",
          {
            one: "It has exactly one direct superclass",
            many: ["It can extend several classes", "default-public"],
            none: "It must extend a class explicitly",
          },
          "one",
          "Java allows one superclass but any number of interfaces.",
        ),
        question(
          "q-composition",
          "composition",
          "A class needs the behaviour of a logger but is not a logger. Which design fits?",
          {
            field: "Hold a Logger field and delegate to it",
            extend: ["Extend Logger", "public-fields"],
            copy: "Copy the Logger source into the class",
          },
          "field",
          "Has-a is composition; the class keeps its own identity and can swap the logger later.",
          { difficulty: 2 },
        ),
        realCase(
          "inherit-case",
          "The base class that changed under a library upgrade",
          "A team extended a library class and relied on a protected method to compute a value. An upgrade changed that method's behaviour.",
          "All subclasses produced different results, and the change only appeared after deployment.",
          "A subclass had coupled itself to an implementation detail of the superclass, not to a stable contract.",
          "Replace the inheritance with a field holding the library object and delegate explicitly. Depend on the public interface you control.",
        ),
      ],
    },
    {
      id: "dispatch",
      title: "Dynamic dispatch",
      simpler:
        "The invitation says 'bring a musical instrument'. The guest decides what they actually bring, and that is the sound you hear.",
      blocks: [
        text(
          "dispatch-text",
          "A call such as `s.draw()` is compiled against the **declared type** `Shape`. The compiler checks that `Shape` has a `draw` method. At run time the JVM looks at the object in `s` and invokes the most specific override on its **actual class**. That is dynamic dispatch, and it applies to instance methods.\n\nIt does not apply to `static`, `private` or `final` methods, or to constructors: those are chosen from the declared type at compile time. Fields are not polymorphic either; two classes can each have a field named `x` and a reference of the superclass type reads the superclass field.\n\n`@Override` asks the compiler to check that a real method is being replaced. It catches misspellings and signature mistakes that would otherwise create a new method and silently break dispatch.",
        ),
        {
          id: "dispatch-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "The declared type picks the method; the object picks the implementation",
          source: `class Shape {
    void draw() { System.out.println("generic"); }
}
class Circle extends Shape {
    @Override void draw() { System.out.println("circle"); }
}
class Square extends Shape {
    @Override void draw() { System.out.println("square"); }
}

Shape s = new Circle();
s.draw();                 // prints: circle
s = new Square();
s.draw();                 // prints: square

// Shape[] shapes = { new Circle(), new Square() };
// for (Shape shape : shapes) shape.draw();
// prints: circle, then square`,
        },
        realCase(
          "dispatch-case",
          "The override that quietly stopped overriding",
          "A developer updated a method in a subclass but changed the parameter type from int to Integer. The subclass appeared to handle the new case.",
          "Production still ran the superclass behaviour, with no error or warning.",
          "The new signature created an overload, not an override. The call sites still passed int, so dispatch never reached the new method.",
          "Add @Override to every intended override. The compiler then rejects a method that does not replace anything.",
        ),
        question(
          "q-dispatch",
          "dispatch",
          "Shape s = new Circle(); s.draw(). Which implementation runs?",
          {
            actual: "Circle's draw, because the object is a Circle",
            declared: ["Shape's draw, because s is declared Shape", "reference-type-dispatch"],
            both: "Both, in declaration order",
          },
          "actual",
          "The declared type controls what compiles; the actual object controls what runs.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "private fields and methods to keep object rules in one place",
      "@Override on every intended override",
      "composition when the relationship is has-a, not is-a",
    ],
    avoid: [
      "public fields that let callers set invalid values",
      "extending a class only to reuse one method",
      "expecting static methods, private methods or fields to dispatch polymorphically",
    ],
  },

  explain: {
    prompt: "Explain encapsulation, when to prefer composition over inheritance, and how a virtual method call is resolved.",
    modelAnswer:
      "Encapsulation means private fields and public methods, so one class owns the rules that keep an object valid. Callers cannot put an Account into a negative balance. The four access levels are public, protected, package-private and private; with no modifier a member is package-private. Inheritance gives an is-a relationship, one superclass and overrides. Composition gives a has-a relationship: the class holds another object and delegates, which is easier to change and does not promise that the class is another type. A virtual call is checked against the declared type at compile time, then dispatched at run time to the override on the receiver's actual class. Static, private and final methods and fields are resolved from the declared type, and @Override makes the compiler verify an intended override.",
  },

  reviewQuestions: [
    reviewQuestion("r-private", "encapsulation", "Why are fields usually private?", { rules: "To keep the invariants in one class", speed: ["For speed", "public-fields"], syntax: "Java forbids public fields" }, "rules", "Methods can validate changes; arbitrary callers cannot."),
    reviewQuestion("r-package", "access", "Which modifier is written as no keyword at all?", { none: "Package-private", prot: ["Protected", "default-public"], pub: "Public" }, "none", "Only classes in the same package can access it."),
    reviewQuestion("r-extends", "inheritance", "How many direct superclasses can a Java class have?", { one: "One", many: ["Several", "default-public"], zero: "None" }, "one", "Multiple type inheritance comes from interfaces."),
    reviewQuestion("r-virtual", "dispatch", "Which kind of method is dispatched at run time?", { instance: "An overridden instance method", static: ["A static method", "reference-type-dispatch"], field: "A field" }, "instance", "Static methods and fields are resolved from the declared type."),
  ],

  summary: [
    "Private fields and public methods keep invariants in one class",
    "No modifier means package-private; protected also reaches subclasses",
    "extends gives is-a with one superclass; composition gives has-a",
    "Prefer composition when the relationship is about reuse, not identity",
    "Overridden instance methods dispatch to the receiver's actual class",
    "@Override turns a signature mistake into a compile error",
  ],

  sources: [
    { label: "Oracle: Object-Oriented Programming Concepts", url: "https://docs.oracle.com/javase/tutorial/java/concepts/" },
    { label: "Oracle: Controlling Access to Members", url: "https://docs.oracle.com/javase/tutorial/java/javaOO/accesscontrol.html" },
    { label: "Oracle: Inheritance", url: "https://docs.oracle.com/javase/tutorial/java/IandI/subclasses.html" },
    { label: "dev.java: Object-oriented programming", url: "https://dev.java/learn/object-oriented/" },
  ],
};
