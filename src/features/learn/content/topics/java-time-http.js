// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-time-http",
  title: "java.time and the HTTP client",
  mystery: "A meeting is stored as 'tomorrow at 09:00'. After the clocks change, it moves by an hour for some users. What kind of time was stored?",
  minutes: 35,
  lang: "java",
  requires: ["http-basics", "java-exceptions"],

  shortAnswer:
    "java.time replaced Date and Calendar with immutable value types: Instant for a point on the UTC timeline, LocalDateTime for a wall-clock time with no zone, and ZonedDateTime when zone rules matter. Duration measures seconds, Period measures calendar days. The Java 11 HttpClient sends requests synchronously or asynchronously and handles timeouts and redirects.",

  ideas: [
    { id: "time", text: "java.time types are immutable and ISO-8601 based; LocalDate, LocalTime and LocalDateTime have no zone" },
    { id: "instant", text: "Instant is a point on the UTC timeline; ZonedDateTime combines an instant with a time zone's rules" },
    { id: "amounts", text: "Duration is time-based seconds and nanos; Period is date-based days, months and years" },
    { id: "format", text: "DateTimeFormatter parses and formats values and is immutable, so one instance can be shared" },
    { id: "http", text: "HttpClient and HttpRequest arrived in Java 11; send blocks, sendAsync returns a CompletableFuture" },
  ],

  misconceptions: [
    {
      id: "local-utc",
      belief: "LocalDateTime stores a moment in time",
      correction: "It stores a date and clock reading with no zone or offset, so the same value means different moments in different places.",
    },
    {
      id: "old-date",
      belief: "Date and Calendar are the recommended types for new code",
      correction: "They are mutable, zero-based for months and awkward across zones. java.time replaced them in Java 8.",
    },
    {
      id: "async-threads",
      belief: "sendAsync creates a new thread for every request",
      correction: "It returns a CompletableFuture and uses the client's executor and internal selectors; you do not manage threads per request.",
    },
  ],

  sections: [
    {
      id: "time",
      title: "The java.time model",
      simpler:
        "A calendar date, a clock reading and a moment in time are three different things. java.time gives each its own type instead of mixing them in one Date.",
      blocks: [
        text(
          "time-text",
          "Java 8 introduced `java.time` to replace the mutable `Date` and `Calendar`. Its types are immutable value objects with clear names and ISO-8601 formatting.\n\n`LocalDate` is a date such as 2026-12-19. `LocalTime` is a clock reading such as 18:30. `LocalDateTime` combines both and still has no zone. Those types are right for birthdays, recurring meetings and anything that means the same wall-clock reading everywhere.\n\n`Instant` is a point on the UTC timeline, suitable for timestamps in logs and events. `OffsetDateTime` adds a fixed offset such as +02:00. `ZonedDateTime` adds a named zone and its rules, including daylight saving changes.\n\nParsing uses `DateTimeFormatter`, which is immutable and thread-safe. Reuse one formatter rather than creating one per call.",
        ),
        {
          id: "time-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Different types answer different questions",
          source: `import java.time.*;
import java.time.format.DateTimeFormatter;

LocalDate day = LocalDate.parse("2026-12-19");
LocalDateTime start = day.atTime(9, 0);          // no zone
Instant logged = Instant.parse("2026-12-19T05:00:00Z");
ZonedDateTime inBerlin = logged.atZone(ZoneId.of("Europe/Berlin"));

DateTimeFormatter F = DateTimeFormatter.ofPattern("dd MMM yyyy");
System.out.println(day.format(F));               // prints: 19 Dec 2026
// start.plusDays(1).withHour(10) returns a new object`,
        },
        question(
          "q-local",
          "time",
          "Which type represents a wall-clock reading with no time zone?",
          {
            local: "LocalDateTime",
            instant: ["Instant", "local-utc"],
            zoned: "ZonedDateTime",
          },
          "local",
          "The same LocalDateTime means different moments in different zones.",
        ),
      ],
    },
    {
      id: "zones",
      title: "Instants, zones and daylight saving",
      simpler:
        "An instant is a photograph of a moment everywhere. A zoned time is that photograph plus the local rulebook, which changes when clocks move.",
      blocks: [
        text(
          "zones-text",
          "An `Instant` is measured from the epoch on the UTC timeline. Two systems in different countries agree on an Instant. A `ZonedDateTime` adds a `ZoneId` such as `Europe/Berlin`, so the same instant can be shown as a local time.\n\nThe zone rulebook creates two awkward cases. In spring a local time may not exist because the clock jumps forward; in autumn one local time occurs twice. `ZonedDateTime.of` resolves these using an offset, and the result can differ from what you wrote. Storing only a `LocalDateTime` loses the information needed to resolve the ambiguity later.\n\nUse `Instant` for event timestamps. Use `ZonedDateTime` when showing a time in a particular place or scheduling against local rules. Use `LocalDateTime` for a recurring wall-clock time such as 'every day at 09:00'.",
        ),
        compare(
          "zones-compare",
          `// Wrong for a global event: no offset or zone
LocalDateTime when = LocalDateTime.of(2026, 3, 29, 2, 30);`,
          `// A moment on the timeline, then shown in a zone
Instant moment = Instant.parse("2026-03-29T00:30:00Z");
ZonedDateTime local = moment.atZone(ZoneId.of("Europe/Berlin"));`,
          "The first value has no defined moment; the second is unambiguous and can be rendered anywhere.",
        ),
        question(
          "q-zone",
          "instant",
          "Why is an Instant safe for timestamps shared between services?",
          {
            utc: "It is a point on the UTC timeline, independent of zones",
            local: ["It stores the local clock reading", "local-utc"],
            format: "It stores only a formatted string",
          },
          "utc",
          "Every system agrees on an Instant; local readings need a zone.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "amounts",
      title: "Duration and Period",
      simpler:
        "A duration is an exact number of seconds on a stopwatch. A period is a calendar phrase like 'one month', whose length depends on which month you are in.",
      blocks: [
        text(
          "amount-text",
          "`Duration` measures time between instants in seconds and nanoseconds. `Duration.ofHours(24)` is exactly 86,400 seconds. `Period` measures an amount of date: `Period.ofMonths(1)` means one calendar month, which can be 28, 29, 30 or 31 days.\n\nThis matters for retries and subscriptions. Adding a `Duration` of 24 hours to an Instant is exact. Adding a `Period` of one month to a LocalDate follows calendar rules, and January 31 plus one month resolves to the last valid day of February.\n\nBoth types are immutable and their `plus`, `minus` and `between` methods return new objects. The `ChronoUnit` enum is useful when the unit itself must be chosen at run time, such as `ChronoUnit.MINUTES.between(start, end)`.",
        ),
        question(
          "q-amount",
          "amounts",
          "Which type should represent a retry timeout of 500 milliseconds?",
          {
            duration: "Duration.ofMillis(500)",
            period: "Period.ofDays(1)",
            local: "LocalTime.of(0, 0, 0, 500)",
          },
          "duration",
          "A timeout is an exact amount of elapsed time, not a calendar amount.",
        ),
      ],
    },
    {
      id: "http",
      title: "The Java 11 HttpClient",
      simpler:
        "The client is a reusable phone line. You write a request, choose whether to wait or get a callback, and the line can be shared for many calls.",
      blocks: [
        text(
          "http-text",
          "`java.net.http` became final in Java 11. `HttpClient` is immutable and reusable; build one and share it, because it manages connections and a selector internally. `HttpRequest` describes the URI, method, headers, a timeout and an optional body. `HttpResponse` gives the status code, headers and body.\n\n`client.send(request, BodyHandlers.ofString())` blocks until the response arrives. `client.sendAsync(request, BodyHandlers.ofString())` returns a `CompletableFuture<HttpResponse<String>>`, so work can continue while the request is in flight. Both throw or complete exceptionally on timeouts and connection failures.\n\nSet `HttpClient.connectTimeout` and `HttpRequest.timeout` explicitly. `followRedirects` is `NEVER` by default. Body handlers decide how bytes are turned into a result: `ofString`, `ofByteArray`, `ofInputStream` or a file handler.",
        ),
        {
          id: "http-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "One shared client, synchronous and asynchronous calls",
          source: `import java.net.URI;
import java.net.http.*;
import java.time.Duration;

HttpClient client = HttpClient.newBuilder()
    .connectTimeout(Duration.ofSeconds(2))
    .followRedirects(HttpClient.Redirect.NORMAL)
    .build();

HttpRequest request = HttpRequest.newBuilder(URI.create("https://example.com/api"))
    .timeout(Duration.ofSeconds(5))
    .GET()
    .build();

HttpResponse<String> r = client.send(request, HttpResponse.BodyHandlers.ofString());
System.out.println(r.statusCode() + " " + r.body());

// client.sendAsync(request, HttpResponse.BodyHandlers.ofString())
//       .thenApply(HttpResponse::body)
//       .thenAccept(System.out::println);`,
        },
        realCase(
          "http-case",
          "The request with no deadline",
          "A service called another API with the default HttpClient settings. One dependency hung and never responded.",
          "All request threads eventually blocked, and the service stopped answering its own clients.",
          "The request had no timeout, so a stalled connection held a thread indefinitely.",
          "Set a request timeout and a connect timeout, and handle the resulting exception with a fallback or a circuit breaker.",
        ),
        realCase(
          "http-case-2",
          "The meeting that moved after a clock change",
          "A scheduler stored meeting starts as LocalDateTime values. Users in one zone saw a one-hour shift after daylight saving changed.",
          "Invitations sent before and after the transition disagreed, though the stored value was identical.",
          "A LocalDateTime has no zone, so resolving it to an instant used the current offset at each point in time.",
          "Store an Instant for the moment and a ZoneId for display, or store a ZonedDateTime when the local rule matters.",
        ),
        question(
          "q-http",
          "http",
          "What does sendAsync return?",
          {
            future: "A CompletableFuture holding the response",
            response: "The response itself, after blocking",
            stream: "An InputStream of the body",
          },
          "future",
          "The caller can attach continuations with thenApply and thenAccept.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Instant for timestamps, LocalDateTime for wall-clock readings",
      "ZonedDateTime when daylight saving rules matter",
      "Duration for timeouts and retry delays",
      "one shared HttpClient with explicit timeouts",
    ],
    avoid: [
      "Date and Calendar in new code",
      "LocalDateTime when you need a unique moment across zones",
      "creating an HttpClient per request or leaving timeouts unset",
    ],
  },

  explain: {
    prompt: "Explain when to use Instant, LocalDateTime and ZonedDateTime, the difference between Duration and Period, and what Java 11's HttpClient provides.",
    modelAnswer:
      "java.time replaced Date and Calendar with immutable, ISO-8601 types. LocalDate, LocalTime and LocalDateTime describe a date and clock reading with no zone, so they suit recurring wall-clock events. Instant is an unambiguous point on the UTC timeline and is the right choice for timestamps. ZonedDateTime adds a named zone and its daylight saving rules, which resolves gaps and overlaps. Duration is an exact amount of elapsed time in seconds and nanos; Period is a calendar amount whose length depends on the month. DateTimeFormatter parses and formats and is safe to share. Java 11 made java.net.http final: a reusable HttpClient, an HttpRequest with method, headers and timeout, and a synchronous send or an asynchronous sendAsync returning a CompletableFuture. Timeouts should always be set explicitly.",
  },

  reviewQuestions: [
    reviewQuestion("r-instant", "instant", "Which type is a point on the UTC timeline?", { instant: "Instant", local: ["LocalDateTime", "local-utc"], date: "LocalDate" }, "instant", "Instant is unambiguous across zones."),
    reviewQuestion("r-period", "amounts", "Which type represents one calendar month?", { period: "Period", duration: "Duration", instant: "Instant" }, "period", "A month has a variable number of days."),
    reviewQuestion("r-format", "format", "Is DateTimeFormatter safe to share between threads?", { yes: "Yes, it is immutable", no: "No, it is mutable", only: "Only within one thread" }, "yes", "One formatter instance can be reused."),
    reviewQuestion("r-client", "http", "In which Java version did java.net.http become final?", { v11: "Java 11", v8: "Java 8", v17: "Java 17" }, "v11", "JEP 321 delivered the HttpClient in JDK 11."),
  ],

  summary: [
    "java.time types are immutable and ISO-8601 based",
    "LocalDateTime has no zone; Instant is a point on the UTC timeline",
    "ZonedDateTime applies a zone's daylight saving rules",
    "Duration is elapsed seconds; Period is calendar units",
    "DateTimeFormatter is immutable and can be shared",
    "Java 11's HttpClient offers send, sendAsync, redirects and timeouts",
  ],

  sources: [
    { label: "Oracle: Date and Time API", url: "https://docs.oracle.com/javase/tutorial/datetime/index.html" },
    { label: "Oracle: HttpClient", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.net.http/java/net/http/HttpClient.html" },
    { label: "OpenJDK: JEP 321 HTTP Client", url: "https://openjdk.org/jeps/321" },
    { label: "dev.java: Date and Time", url: "https://dev.java/learn/datetime/" },
  ],
};
