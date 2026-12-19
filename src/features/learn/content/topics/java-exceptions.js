// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-exceptions",
  title: "Checked exceptions, chaining and resources",
  mystery: "A log line says 'failed to save order' but shows no reason. The original error is still inside the exception. How do you keep it without printing twice?",
  minutes: 30,
  lang: "java",
  requires: ["java-oop-basics"],

  shortAnswer:
    "Checked exceptions extend Exception and must be handled or declared; unchecked ones extend RuntimeException. Chaining stores the original failure as a cause so the stack trace keeps both layers. Custom exceptions add domain meaning, and try-with-resources closes AutoCloseable values in reverse order while preserving suppressed close failures.",

  ideas: [
    { id: "checked", text: "Checked exceptions are part of a method's contract: the caller must catch or declare them" },
    { id: "unchecked", text: "RuntimeException and its subclasses need no declaration and usually signal a programming error" },
    { id: "chaining", text: "An exception can carry a cause, keeping the original failure in the stack trace" },
    { id: "custom", text: "A custom exception names a domain failure and should keep the cause and useful context" },
    { id: "resources", text: "try-with-resources closes AutoCloseable values in reverse order and attaches close failures as suppressed" },
  ],

  misconceptions: [
    {
      id: "catch-all",
      belief: "Catching Exception everywhere makes an application safe",
      correction: "It hides bugs and leaves the program in an unknown state. Catch the specific failures you can handle and let the rest propagate.",
    },
    {
      id: "discard-cause",
      belief: "throw new ServiceException(\"failed\") preserves the original error",
      correction: "It creates a new exception with no cause. Pass the original as the second argument so both stack traces survive.",
    },
    {
      id: "finally-close",
      belief: "Closing resources in finally is always the safest choice",
      correction: "A close in finally can overwrite the original exception if it also throws. try-with-resources keeps close failures as suppressed exceptions.",
    },
  ],

  sections: [
    {
      id: "checked",
      title: "Checked and unchecked",
      simpler:
        "A checked exception is a note the method hands you: deal with it or pass it along. An unchecked exception is a surprise caused by a mistake in the program.",
      blocks: [
        text(
          "checked-text",
          "A checked exception extends `Exception` but not `RuntimeException`. The compiler forces you to catch it with a `catch` block or announce it with `throws`. `IOException` is checked: a file may be missing or unreadable, and the caller has to decide what to do.\n\nAn unchecked exception extends `RuntimeException`. `NullPointerException`, `IllegalArgumentException` and `IndexOutOfBoundsException` are unchecked. They usually mean the code violated a precondition, so adding `throws` everywhere would only spread the noise.\n\nUse checked exceptions when a caller can reasonably recover: retry, use a fallback, or report an error to the user. Use unchecked exceptions for violated invariants and programmer mistakes. `Error` and its subclasses are for conditions the application cannot handle, such as `OutOfMemoryError`.",
        ),
        {
          id: "checked-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "The compiler requires a decision for a checked exception",
          source: `import java.nio.file.*;

// Option 1: handle it here
try {
    Files.readString(Path.of("missing.txt"));
} catch (java.io.IOException e) {
    System.out.println("could not read: " + e.getMessage());
}

// Option 2: pass it up
static String read(Path p) throws java.io.IOException {
    return Files.readString(p);
}`,
        },
        question(
          "q-checked",
          "checked",
          "Which statement about a checked exception is true?",
          {
            compiler: "The compiler requires it to be caught or declared",
            runtime: ["It is checked only at run time", "catch-all"],
            error: "It always comes from a programming mistake",
          },
          "compiler",
          "The throws clause is part of the compile-time contract.",
        ),
      ],
    },
    {
      id: "chaining",
      title: "Keeping the cause",
      simpler:
        "A wrapped parcel should keep the note from the warehouse inside. If you throw away the note, you can see that delivery failed but not why.",
      blocks: [
        text(
          "chain-text",
          "Most exception classes have a constructor taking a message and a `Throwable cause`. `getCause()` returns it, and the JVM prints the whole chain in the stack trace, with 'Caused by' sections for each layer.\n\nChaining matters at boundaries. A low-level JDBC call fails with a SQL exception; the service turns it into an order exception. Without the cause, the log shows only the domain message and the real reason is lost.\n\n`initCause` can attach a cause later, for exceptions whose constructor did not accept one. The call must happen before the cause is set, and it can only be done once. Avoid logging and rethrowing the same exception at every layer: log once, at the boundary where the decision is made.",
        ),
        compare(
          "chain-compare",
          `try { save(order); }
catch (IOException e) {
    throw new OrderException("could not save order");
    // cause lost: stack trace starts here`,
          `try { save(order); }
catch (IOException e) {
    throw new OrderException("could not save order", e);
    // stack trace shows "Caused by: IOException: ..."`,
          "Passing the cause keeps both the domain message and the underlying failure.",
        ),
        question(
          "q-chain",
          "chaining",
          "What does the second argument to an exception constructor usually represent?",
          {
            cause: "The underlying failure that caused this one",
            message: ["A second log message", "discard-cause"],
            retry: "The number of retry attempts",
          },
          "cause",
          "It is the cause, printed in the Caused by section of the stack trace.",
        ),
      ],
    },
    {
      id: "custom",
      title: "Domain exceptions",
      simpler:
        "A generic error says 'something broke'. A domain exception says 'this payment was declined', so the caller can respond to that specific failure.",
      blocks: [
        text(
          "custom-text",
          "A custom exception gives a failure a name the business understands. `PaymentDeclinedException` is more useful than `RuntimeException` because a caller can catch exactly that case.\n\nChoose the base class deliberately: extend `Exception` if callers should be forced to handle the failure, and `RuntimeException` if it signals a violated rule. Add fields for context, such as an order id, and expose them with accessors. Include the cause whenever another exception led to this one.\n\nDo not create an exception per message. One class with a clear name and a useful message is usually enough. End the name with `Exception`, and avoid catching your own custom exception just to translate it into another with no extra information.",
        ),
        question(
          "q-custom",
          "custom",
          "Why create a domain-specific exception?",
          {
            specific: "Callers can handle that exact failure and see its context",
            shorter: ["It makes stack traces shorter", "catch-all"],
            compiler: "Java requires one per package",
          },
          "specific",
          "The type carries meaning that a generic message cannot.",
        ),
      ],
    },
    {
      id: "resources",
      title: "try-with-resources",
      simpler:
        "A try-with-resources statement is a coat-check that returns every borrowed item automatically, in reverse order, even when something goes wrong inside.",
      blocks: [
        text(
          "resource-text",
          "A resource is anything implementing `AutoCloseable`. In `try (resource declaration) { ... }`, Java calls `close()` at the end of the block, whether the body succeeds or throws. Resources declared together are closed in reverse order.\n\nIf the body throws and `close()` also throws, the body's exception is the primary one and the close failure is attached with `addSuppressed`. `getSuppressed()` returns those extra exceptions, and the stack trace prints them under 'Suppressed'. This is why try-with-resources is safer than a `finally` block that can replace the original failure.\n\nSince Java 9, an effectively final resource can be named in the try clause without redeclaring it. The resource variable is scoped to the try block, so it cannot be used afterwards.",
        ),
        {
          id: "resource-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Close failures are suppressed, not lost or promoted",
          source: `import java.nio.file.*;
import java.io.*;

try (BufferedReader r = Files.newBufferedReader(Path.of("data.txt"))) {
    System.out.println(r.readLine());
} catch (IOException e) {
    System.out.println(e.getMessage());
    for (Throwable t : e.getSuppressed()) {
        System.out.println("also failed to close: " + t.getMessage());
    }
}
// r.close() runs even when readLine() throws`,
        },
        realCase(
          "resource-case",
          "The real error hidden by finally",
          "A service closed a stream in a finally block. A parse error occurred, and close threw as well.",
          "Logs showed only the close failure, so the team spent hours investigating the stream instead of the malformed input.",
          "An exception thrown from finally replaced the exception thrown by the try body. The original was discarded.",
          "Move the stream into try-with-resources. The parse error stays primary and the close failure is recorded as suppressed.",
        ),
        realCase(
          "resource-case-2",
          "The exception in a log line with no reason",
          "A log entry said 'could not save order' with no Caused by section.",
          "On-call could not tell whether the database, the network or validation had failed.",
          "The service threw a new domain exception with only a message, discarding the caught exception.",
          "Pass the original as the cause and log the chain once at the request boundary.",
        ),
        question(
          "q-resource",
          "resources",
          "What happens when both the try body and close() throw?",
          {
            suppressed: "The body's exception is primary; the close failure is suppressed",
            replace: ["The close failure replaces the body's exception", "finally-close"],
            ignore: "Both are discarded",
          },
          "suppressed",
          "The original failure stays primary and the close failure is attached to it.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "checked exceptions for failures a caller can recover from",
      "a cause on every wrapped exception",
      "try-with-resources for anything AutoCloseable",
    ],
    avoid: [
      "catching Exception or Throwable just to keep the code compiling",
      "logging the same exception at every layer",
      "closing resources in finally when try-with-resources is available",
    ],
  },

  explain: {
    prompt: "Explain checked versus unchecked exceptions, why causes matter, and how try-with-resources handles a close failure.",
    modelAnswer:
      "A checked exception extends Exception and is part of the method contract: the caller must catch it or declare it. An unchecked exception extends RuntimeException and usually signals a programming error, so no declaration is required. Use checked exceptions when the caller can recover. Chaining stores the original failure as a cause, so the stack trace shows both the domain message and the reason under Caused by. A custom exception should have a meaningful name, context fields and the original cause. try-with-resources calls close on AutoCloseable resources in reverse order, including when the body throws. If close also throws, that failure is attached as a suppressed exception instead of replacing the original, which is the main advantage over finally.",
  },

  reviewQuestions: [
    reviewQuestion("r-checked", "checked", "Which exception must be caught or declared?", { io: "IOException", npe: ["NullPointerException", "catch-all"], iae: "IllegalArgumentException" }, "io", "IOException is checked; the others extend RuntimeException."),
    reviewQuestion("r-cause", "chaining", "How do you keep the original failure when wrapping an exception?", { cause: "Pass it as the cause", message: ["Put it in the message", "discard-cause"], suppress: "Call addSuppressed" }, "cause", "The cause is printed in the Caused by section."),
    reviewQuestion("r-order", "resources", "In which order are two try-with-resources resources closed?", { reverse: "Reverse declaration order", same: ["Declaration order", "finally-close"], random: "Any order" }, "reverse", "The last declared resource is closed first."),
    reviewQuestion("r-suppressed", "resources", "Where is a close failure recorded when the body also throws?", { suppressed: "As a suppressed exception on the primary one", cause: ["As the cause", "finally-close"], log: "In a separate log only" }, "suppressed", "getSuppressed returns it."),
  ],

  summary: [
    "Checked exceptions are part of the contract; unchecked ones signal mistakes",
    "Catch only failures you can handle",
    "Pass the original failure as the cause when wrapping",
    "Custom exceptions carry domain meaning and context",
    "try-with-resources closes AutoCloseable in reverse order",
    "Close failures are attached as suppressed exceptions",
  ],

  sources: [
    { label: "Oracle: Exceptions", url: "https://docs.oracle.com/javase/tutorial/essential/exceptions/index.html" },
    { label: "Oracle: try-with-resources", url: "https://docs.oracle.com/javase/tutorial/essential/exceptions/tryResourceClose.html" },
    { label: "Oracle: Throwable.getSuppressed", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Throwable.html#getSuppressed()" },
    { label: "dev.java: Exceptions", url: "https://dev.java/learn/exceptions/" },
  ],
};
