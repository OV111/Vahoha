// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-pattern-matching",
  title: "Pattern matching for instanceof and switch",
  mystery: "A method starts with `if (o instanceof Circle) { Circle c = (Circle) o; ... }` four times. None of the casts can fail, but each one is a chance to mistype the variable. Can the compiler do both the check and the binding?",
  minutes: 30,
  lang: "java",
  requires: ["java-records-sealed", "java-types"],

  shortAnswer:
    "Pattern matching combines a type test with a binding. `if (o instanceof String s)` creates s only when the test succeeds. Switch patterns select by type and shape, with `when` guards and a `case null`. Record patterns destructure components in one step: `case Circle(double r)`. Instanceof patterns are final in Java 16, switch and record patterns in Java 21, and unnamed patterns in Java 22.",

  ideas: [
    { id: "instanceof", text: "An instanceof pattern tests a type and declares a scoped binding variable in one expression" },
    { id: "switch", text: "Switch patterns use type or record labels instead of constants and can be exhaustive over a sealed type" },
    { id: "recordpattern", text: "A record pattern matches a record and binds its components directly, including nested patterns" },
    { id: "guards", text: "A when clause adds a boolean guard to a case label; case null handles null explicitly" },
    { id: "unnamed", text: "The underscore names a value or component that is deliberately unused; final in Java 22" },
    { id: "versions", text: "Instanceof patterns are final in Java 16, switch and record patterns in Java 21, unnamed patterns in Java 22" },
  ],

  misconceptions: [
    {
      id: "always-cast",
      belief: "An instanceof pattern still requires an explicit cast before using the variable",
      correction: "The pattern variable is already typed as the matched type; casting again is redundant.",
    },
    {
      id: "null-switch",
      belief: "A switch pattern always throws NullPointerException on null",
      correction: "Use case null to handle it. Without a null case, a pattern switch throws NullPointerException before checking other labels.",
    },
    {
      id: "unnamed-wildcard",
      belief: "An unnamed variable stores the value for later use",
      correction: "It discards the value deliberately and cannot be read. It documents that the value is unused.",
    },
  ],

  sections: [
    {
      id: "instanceof",
      title: "Pattern variables",
      simpler: "One question asks two things at once: 'is this a string?' and, if so, 'call it s'. There is nothing to cast afterwards.",
      blocks: [
        text(
          "instanceof-text",
          "`if (value instanceof String s)` declares `s` only when the test succeeds. Its scope is the true branch, so code in the else branch cannot use it. This removes the classic `if (x instanceof T) { T t = (T) x; }` duplication.\\n\\nPattern variables work with `&&`: `if (o instanceof String s && s.length() > 3)` is safe because the right side runs only after the match. With `||`, the variable is not definitely assigned in the whole expression.\\n\\nA pattern variable is effectively final. Reassigning it fails to compile. Shadowing a field with a pattern name is allowed but confusing; choose a name that describes the role.",
        ),
        {
          id: "instanceof-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Test and bind in one step",
          source: `Object value = "hello";\n\nif (value instanceof String s && s.length() > 3) {\n    System.out.println(s.toUpperCase());  // prints: HELLO\n} else if (value instanceof Integer i) {\n    System.out.println(i + 1);\n}\n// s is not in scope here`,
        },
        question(
          "q-instanceof",
          "instanceof",
          "Where is a pattern variable from instanceof in scope?",
          {
            truebranch: "In the true branch of the condition",
            everywhere: ["Everywhere in the method", "always-cast"],
            elsewhere: "Only in the else branch",
          },
          "truebranch",
          "The binding exists only where the match is known to have succeeded.",
        ),
      ],
    },
    {
      id: "switch",
      title: "Switching on types",
      simpler: "Instead of a ladder of ifs, the switch asks 'what is this?' and jumps to the right recipe. It can even say it has covered every recipe in a closed family.",
      blocks: [
        text(
          "switch-text",
          "A switch pattern uses labels such as `case Integer i ->` and `case String s ->`. The arrow form avoids fall-through. Unlike a switch on an enum or String, a pattern switch does not require every label to be a compile-time constant.\\n\\nCase order matters: a more specific pattern must come before one that also matches it, or the compiler reports that a label is dominated and unreachable. `case Object o ->` after specific cases is fine; before them it would swallow everything.\\n\\nWith a sealed type, a switch expression can be exhaustive without a `default`. With an open type, add `default`. If an exhaustive-at-compile-time switch has no matching case at runtime, Java throws MatchException.",
        ),
        compare(
          "switch-compare",
          `if (o instanceof Circle c) return c.radius();\nelse if (o instanceof Rectangle r) return r.width();\nelse throw new IllegalArgumentException();`,
          `return switch (o) {\n    case Circle c -> c.radius();\n    case Rectangle r -> r.width();\n    default -> throw new IllegalArgumentException();\n};`,
          "Both are correct; the switch reads as one decision with named cases.",
        ),
        question(
          "q-switch",
          "switch",
          "When can a pattern switch omit default?",
          {
            sealed: "When the selector is a sealed type and every case is covered",
            always: ["Always in Java 21", "null-switch"],
            enum: "Only when it switches on an enum",
          },
          "sealed",
          "The compiler checks coverage over a closed hierarchy.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "recordpattern",
      title: "Record patterns",
      simpler: "A record pattern unpacks a value in one sentence: 'this is a point with coordinates x and y', without two separate getter calls.",
      blocks: [
        text(
          "recordpattern-text",
          "`case Point(int x, int y)` tests that the value is a Point and binds both components. Patterns can nest: `case Line(Point(int x, _), Point(int _, int y2))` matches a line of points. Type arguments can be inferred with `var` in the pattern when the component type is generic.\\n\\nRecord patterns do not call accessors one by one; they are a language-level deconstruction. They require the record to be accessible and match its exact component types.\\n\\nRecord patterns became final in Java 21 (JEP 440). Before that, write `case Point p ->` and call `p.x()` inside the branch.",
        ),
        {
          id: "recordpattern-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Destructuring in a switch",
          source: `record Point(int x, int y) {}\n\nString quadrant(Object value) {\n    return switch (value) {\n        case Point(int x, int y) when x > 0 && y > 0 -> "upper right";\n        case Point(int x, int y) -> "somewhere else";\n        case null -> "none";\n        default -> "not a point";\n    };\n}`,
        },
        question(
          "q-recordpattern",
          "recordpattern",
          "What does case Point(int x, int y) do?",
          {
            bind: "Matches a Point and binds its two components",
            create: ["Creates a new Point", "always-cast"],
            check: "Only checks the type, without binding anything",
          },
          "bind",
          "The components are available directly in the case body.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "guards",
      title: "Guards and null cases",
      simpler: "A guard is an extra condition on a case: 'a string, but only if it is empty'. An explicit null case catches the missing value.",
      blocks: [
        text(
          "guards-text",
          "A guarded pattern label uses `when`: `case String s when s.isEmpty() -> ...`. The pattern is tested first, then the guard, so the guard can use the pattern variable. A more general pattern without a guard should follow the guarded one, or it will dominate it.\\n\\nA switch pattern checks `case null` before type patterns if it is written first, and Java 21 also allows `case null, default ->`. Without any null case, a null selector throws NullPointerException even if `case Object o` is present.\\n\\nGuards finalised with pattern matching for switch in Java 21 (JEP 441). They are not the same as `&&` in an if condition: a failed guard moves to the next case instead of skipping the whole switch.",
        ),
        compare(
          "guards-compare",
          `case String s -> s.isEmpty() ? "empty" : s;`,
          `case String s when s.isEmpty() -> "empty";\ncase String s -> s;`,
          "Guards let the switch choose a separate branch for the special case.",
        ),
        question(
          "q-guards",
          "guards",
          "What happens when a guard evaluates to false?",
          {
            next: "The switch tries the next matching case",
            throw: ["It throws NullPointerException", "null-switch"],
            stop: "The whole switch exits without a result",
          },
          "next",
          "A guard filters a pattern label rather than ending the switch.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "unnamed",
      title: "Unnamed variables and patterns",
      simpler: "Sometimes you need to say 'there is a value here, but I do not care what it is'. The underscore says exactly that and cannot be read by mistake.",
      blocks: [
        text(
          "unnamed-text",
          "A single underscore is an unnamed variable or pattern component. `case Point(int x, int _) -> x` ignores y. `for (var _ : items)` counts items without using them. In a try-with-resources, `_` can name a resource whose value is not needed.\\n\\nAn unnamed variable cannot be read. That is the point: no one can accidentally use the discarded value later. It also documents intent better than `ignored` or `unused1`.\\n\\n**Versions:** unnamed variables were a preview in Java 21 (JEP 443) and became final in Java 22 (JEP 456). On Java 21 use `--enable-preview`; on Java 21 without the flag, keep a named variable and ignore it.",
        ),
        realCase(
          "unnamed-case",
          "The variable that was never read",
          "A record pattern bound four components, but a case only used two of them. Static analysis warned about the unused names.",
          "Readers could not tell whether the unused values were intentional or a missed check.",
          "The names existed only to satisfy the pattern's arity.",
          "Use `_` for the unused components so intent is explicit and the warning disappears.",
        ),
        question(
          "q-unnamed",
          "unnamed",
          "Which statement about `_` is true?",
          {
            discard: "It discards a value and cannot be read",
            store: ["It stores the value under a special name", "unnamed-wildcard"],
            java21: "It is final in Java 21",
          },
          "discard",
          "It is final in Java 22 and was preview in Java 21.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "versions",
      title: "Version timeline",
      simpler: "Some of these tools are finished in Java 21; one arrived in Java 22 as a preview in Java 21. Check the target JDK before copying an example.",
      blocks: [
        text(
          "versions-text",
          "**Java 16:** instanceof patterns final (JEP 394).\\n\\n**Java 21:** switch patterns with guards and case null final (JEP 441), record patterns final (JEP 440). Unnamed patterns are preview (JEP 443).\\n\\n**Java 22:** unnamed variables and patterns final (JEP 456).\\n\\nThis track targets Java 21, so instanceof, switch and record patterns need no flag. To use `_` on Java 21, compile and run with `--enable-preview`; on Java 22 or newer, no flag is needed.",
        ),
        question(
          "q-versions",
          "versions",
          "Which pattern feature needs --enable-preview on Java 21?",
          {
            unnamed: "Unnamed variables and patterns",
            switchpat: ["Switch patterns", "null-switch"],
            instance: "Instanceof patterns",
          },
          "unnamed",
          "JEP 443 was preview in Java 21 and final in Java 22.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "instanceof patterns instead of test-then-cast pairs",
      "a switch expression over a sealed hierarchy",
      "record patterns to destructure nested data",
      "when guards for special cases of a pattern",
      "_ for components you deliberately ignore",
    ],
    avoid: [
      "re-casting a pattern variable",
      "placing a general pattern before a guarded one",
      "assuming `_` works on Java 21 without --enable-preview",
    ],
  },

  explain: {
    prompt: "Explain instanceof patterns, switch patterns, record patterns, guards and the version status of unnamed patterns.",
    modelAnswer:
      "An instanceof pattern tests and binds in one expression: `if (o instanceof String s)` makes s available in the true branch with no cast. Switch patterns generalise this to labels such as `case Integer i`, allow `when` guards and `case null`, and can be exhaustive when the selector is sealed. A record pattern such as `case Point(int x, int y)` matches and destructures components, and patterns can nest. Put specific or guarded cases before general ones or they are dominated. A false guard moves on to the next case. The underscore deliberately discards a bound value and cannot be read. Instanceof patterns finalised in Java 16, switch and record patterns in Java 21, and unnamed patterns in Java 22, where they were preview in Java 21.",
  },

  reviewQuestions: [
    reviewQuestion("r-instance", "instanceof", "Is a cast needed after `if (o instanceof String s)`?", { no: "No, s is already a String", yes: ["Yes, always", "always-cast"], maybe: "Only in the else branch" }, "no", "The pattern variable is typed by the match."),
    reviewQuestion("r-order", "switch", "Why must a guarded case come before a general one?", { dominated: "Otherwise the general case dominates it", speed: ["Guards are faster", "null-switch"], compile: "Guards cannot be after any case" }, "dominated", "Java reports dominated labels as errors."),
    reviewQuestion("r-null", "guards", "Which label handles a null selector in a pattern switch?", { nullcase: "case null", object: ["case Object o", "null-switch"], default: "Only default" }, "nullcase", "Without it, null throws NullPointerException."),
    reviewQuestion("r-unnamed", "unnamed", "Which JDK made unnamed patterns final?", { java22: "Java 22", java21: ["Java 21", "unnamed-wildcard"], java17: "Java 17" }, "java22", "They were preview as JEP 443 in Java 21."),
  ],

  summary: [
    "instanceof patterns test and bind without a cast",
    "Switch patterns select by type and can be exhaustive over sealed types",
    "Record patterns destructure components and can nest",
    "when guards filter a case; case null handles null",
    "_ deliberately discards a value and cannot be read",
    "Instanceof: Java 16; switch and record patterns: Java 21; unnamed: Java 22",
  ],

  sources: [
    { label: "Oracle: Pattern Matching for instanceof", url: "https://docs.oracle.com/en/java/javase/21/language/pattern-matching-instanceof.html" },
    { label: "Oracle: Pattern Matching for switch", url: "https://docs.oracle.com/en/java/javase/21/language/pattern-matching-switch.html" },
    { label: "Oracle: Unnamed Variables and Patterns", url: "https://docs.oracle.com/en/java/javase/22/language/unnamed-variables-and-patterns.html" },
    { label: "JEP 441: Pattern Matching for switch", url: "https://openjdk.org/jeps/441" },
    { label: "JEP 456: Unnamed Variables and Patterns", url: "https://openjdk.org/jeps/456" },
  ],
};
