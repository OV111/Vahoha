// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-production-ops",
  title: "Logging, profiling and Docker packaging",
  mystery: "A service is slow only in production. Adding log statements makes it slower, and a heap dump shows plenty of free memory. How can you find out where the time goes without changing the code?",
  minutes: 35,
  lang: "java",
  requires: ["java-jvm-basics", "java-build-tools"],

  shortAnswer:
    "SLF4J is a logging facade and Logback a common backend; parameterized messages and MDC keep logs useful and cheap. Java Flight Recorder records low-overhead JVM events already in the JDK, while async-profiler samples native and Java stacks for flame graphs. Docker packaging uses a small runtime image, a non-root user and layered builds; container memory limits must be matched to heap and JVM settings.",

  ideas: [
    { id: "slf4j", text: "SLF4J is a facade; one backend such as Logback or Log4j2 does the actual writing, configured through application code or config files" },
    { id: "logging", text: "Parameterized logging defers string building until a level is enabled; MDC adds context such as request id without changing every message" },
    { id: "privacy", text: "Logs must not contain secrets, tokens or unnecessary personal data; retention and log levels are operational decisions" },
    { id: "jfr", text: "JFR records JVM and application events with low overhead and is built into the JDK; recordings are analysed with JDK Mission Control" },
    { id: "profiler", text: "async-profiler samples Java and native stacks using perf_events and AsyncGetCallTrace, and produces flame graphs for CPU, allocation or lock profiles" },
    { id: "docker", text: "A multi-stage image builds with a JDK and runs on a slim JRE, as a non-root user, with JVM memory settings aligned to the container limit" },
  ],

  misconceptions: [
    {
      id: "concat-log",
      belief: "String concatenation in a log call costs nothing when the level is disabled",
      correction: "The string is built before the logger sees it. Parameterized forms such as log.debug(\"id={}\", id) defer the work.",
    },
    {
      id: "heap-limit",
      belief: "A container memory limit is the same as -Xmx",
      correction: "The JVM also uses metaspace, threads, code cache and native memory. Set heap as a fraction of the container limit with MaxRAMPercentage.",
    },
    {
      id: "jfr-external",
      belief: "JFR requires installing a separate profiling agent",
      correction: "It is part of the JDK. Start a recording with jcmd or JVM flags and open the .jfr file in Mission Control.",
    },
  ],

  sections: [
    {
      id: "slf4j",
      title: "SLF4J and a backend",
      simpler: "SLF4J is the universal socket; Logback is the appliance plugged into it. Application code uses the socket so the appliance can change.",
      blocks: [
        text(
          "slf4j-text",
          "SLF4J defines the API: `LoggerFactory.getLogger(Class)`, levels from trace to error, and parameterized messages. A binding such as Logback or the SLF4J-to-Log4j2 bridge implements it. A library should depend on the API only; the application chooses the backend.\\n\\nLogback configures appenders, layouts and levels in `logback.xml` or `logback-spring.xml`. An appender writes to console, file or a structured sink; a pattern layout decides the fields on each line.\\n\\nSpring Boot's default starter includes Logback. Adding another binding without excluding the old one usually produces a multiple-bindings warning and unpredictable output.",
        ),
        {
          id: "slf4j-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Parameterized logging with context",
          source: `import org.slf4j.Logger;\nimport org.slf4j.LoggerFactory;\nimport org.slf4j.MDC;\n\nLogger log = LoggerFactory.getLogger(OrderService.class);\nMDC.put("requestId", requestId);\nlog.info("Charged {} for order {}", amount, orderId);\n// DEBUG is not enabled -> the message is not formatted\nlog.debug("Raw payload: {}", payload);`,
        },
        question(
          "q-slf4j",
          "slf4j",
          "What role does Logback play",
          {
            backend: "It is a logging backend behind SLF4J",
            api: ["It is the logging API used by libraries", "concat-log"],
            jdk: "It is part of the JDK",
          },
          "backend",
          "Libraries use SLF4J; applications choose a backend.",
        ),
      ],
    },
    {
      id: "logging",
      title: "Useful logs",
      simpler: "Log the values a debugger would want, not a sentence that costs time to build and says nothing when something breaks.",
      blocks: [
        text(
          "logging-text",
          "`log.info(\"Order {} created\", id)` passes the value separately, so formatting happens only if the level is enabled. Avoid building JSON or concatenating fields in the call.\\n\\nMDC puts context such as a request id, tenant or trace id on the logging thread. A layout includes `%X{requestId}` so every line from that request carries it. Clear MDC in a finally block or let a web filter do it; a pooled thread otherwise carries the last request's context into the next one.\\n\\nChoose levels by audience: info for lifecycle events, warn for recoverable problems, error for failures needing attention. Log an exception object so the stack trace is retained, not just its message.",
        ),
        question(
          "q-logging",
          "logging",
          "Why use log.debug(\"payload={}\", payload) instead of concatenation?",
          {
            defer: "Formatting is skipped when debug is disabled",
            shorter: ["It uses fewer characters", "concat-log"],
            thread: "It writes on another thread",
          },
          "defer",
          "The values are passed as arguments and formatted only when needed.",
        ),
      ],
    },
    {
      id: "privacy",
      title: "Secrets and personal data",
      simpler: "A log line can travel to systems you do not control. Treat it as a place where secrets and personal details must never land.",
      blocks: [
        text(
          "privacy-text",
          "Never log passwords, API keys, session tokens, full card numbers or complete request bodies from authenticated endpoints. A debug flag switched on in production has leaked credentials this way many times.\\n\\nMask or hash identifiers when the full value is not needed, and set retention periods for log storage. Structured logging makes it easier to exclude fields at the sink, but it cannot remove a secret already written.\\n\\nReview logging on error paths too: exception messages and stack traces can include URLs with tokens or serialized request objects. Add tests that assert a secret never appears in captured logs.",
        ),
        realCase(
          "privacy-case",
          "The token in the error log",
          "A debug statement logged the full Authorization header when a downstream call failed.",
          "The token appeared in a shared log system with a broad audience and had to be revoked.",
          "The log statement treated a header as ordinary diagnostic data.",
          "Log only the header name and a short masked suffix; add a test that checks for the secret value.",
        ),
        question(
          "q-privacy",
          "privacy",
          "Which value should never appear in an application log?",
          {
            token: "A bearer token",
            id: ["An order id", "concat-log"],
            level: "The log level",
          },
          "token",
          "Logs are retained and read widely; credentials must not be copied into them.",
        ),
      ],
    },
    {
      id: "jfr",
      title: "Java Flight Recorder",
      simpler: "The JVM keeps a cheap flight recorder running. When something goes wrong, you read the recording to see what happened before it did.",
      blocks: [
        text(
          "jfr-text",
          "JFR is built into the JDK and records events with low overhead: CPU samples, allocations, locks, GC pauses, class loading and I/O. Start it with JVM flags such as `-XX:StartFlightRecording=duration=120s,filename=app.jfr`, or attach at runtime with `jcmd <pid> JFR.start`.\\n\\nOpen the resulting `.jfr` file in JDK Mission Control. The Flight Recorder view shows hot methods, allocation pressure, lock contention and GC pauses on a timeline, which makes it easier to connect a latency spike to a cause.\\n\\nJFR is safe enough to enable in production with a modest settings profile. Keep recordings short and control who can access them, since event data can include method names and values.",
        ),
        question(
          "q-jfr",
          "jfr",
          "Which tool opens a .jfr recording?",
          {
            jmc: "JDK Mission Control",
            jstack: ["jstack", "jfr-external"],
            javac: "javac",
          },
          "jmc",
          "JFR is in the JDK; Mission Control analyses its recordings.",
        ),
      ],
    },
    {
      id: "profiler",
      title: "async-profiler and flame graphs",
      simpler: "A profiler takes frequent snapshots of what each thread is doing. Piling the snapshots into a flame graph shows which call paths consume the most time.",
      blocks: [
        text(
          "profiler-text",
          "async-profiler samples stacks with `perf_events` and the JVM's AsyncGetCallTrace rather than using a JVMTI callback at every method entry. That keeps overhead low enough for production use over short windows.\\n\\nIt can profile CPU time, allocations, lock contention and native calls. `-e cpu -d 60 -f cpu.html` produces a flame graph: width shows time spent, and height shows the call stack. Wide plateaus point at hot methods; tall towers show deep call chains.\\n\\nasync-profiler is not part of the JDK, so check availability and permissions in the deployment environment. Combine it with JFR: JFR gives rich event context, while a flame graph gives a fast visual answer to 'where is the time?'",
        ),
        compare(
          "profiler-compare",
          `jcmd <pid> JFR.start duration=60s filename=app.jfr\n// rich events, analysed in Mission Control`,
          `./profiler.sh -d 60 -e cpu -f cpu.html <pid>\n// sampled stacks, shown as a flame graph`,
          "Both are low-overhead sampling tools with different views of the same process.",
        ),
        question(
          "q-profiler",
          "profiler",
          "What does the width of a flame in a flame graph represent?",
          {
            time: "Time or samples spent in that path",
            depth: ["The number of parameters", "jfr-external"],
            memory: "Heap size at that moment",
          },
          "time",
          "Wider flames mean more samples and more time.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "docker",
      title: "Packaging a JVM service",
      simpler: "Build with the full JDK, copy only the artifact into a small runtime image, and tell the JVM that it lives inside a memory-limited box.",
      blocks: [
        text(
          "docker-text",
          "A multi-stage Dockerfile compiles in a JDK stage and copies the JAR into a slim JRE stage. Run as a non-root user, set a working directory, and expose only the service port. Order layers so dependency-heavy steps are cached and source changes do not invalidate everything.\\n\\nContainers impose memory and CPU limits. Modern JVMs are container-aware, but `-Xmx` and `-XX:MaxRAMPercentage` still need reviewing: heap is only part of resident memory. Leave room for metaspace, thread stacks, code cache and native allocations.\\n\\nGraceful shutdown matters: forward SIGTERM, let the framework stop accepting requests, and give the process time to drain. A container that receives SIGKILL after a fixed grace period loses in-flight work.",
        ),
        realCase(
          "docker-case",
          "The container that was killed at 512 MB",
          "A service set -Xmx512m inside a container with a 512 MB limit.",
          "The JVM was OOM-killed even though the heap was below its maximum.",
          "Metaspace, threads and native memory were counted against the same limit.",
          "Use -XX:MaxRAMPercentage=60 and measure total RSS, not just heap usage.",
        ),
        question(
          "q-docker",
          "docker",
          "Why should heap be smaller than the container memory limit?",
          {
            native: "Metaspace, threads and native memory also need space",
            faster: ["Smaller heaps are always faster", "heap-limit"],
            disk: "Docker stores the heap on disk",
          },
          "native",
          "Total resident memory exceeds the heap alone.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "SLF4J with one backend and parameterized messages",
      "MDC for request context with safe clearing",
      "JFR for low-overhead JVM event recordings",
      "async-profiler flame graphs for CPU or allocation hotspots",
      "multi-stage container images with aligned memory settings",
    ],
    avoid: [
      "concatenating expensive values into disabled log calls",
      "logging tokens or personal data",
      "setting Xmx equal to the container limit",
      "treating a profiler sample as proof without checking the event context",
    ],
  },

  explain: {
    prompt: "Explain SLF4J with Logback, safe logging practices, JFR, async-profiler and container memory considerations.",
    modelAnswer:
      "SLF4J is a facade: libraries log through its API while the application chooses a backend such as Logback. Parameterized messages defer formatting when a level is disabled, and MDC adds request context that must be cleared on pooled threads. Never log credentials or unnecessary personal data, including values embedded in exception messages. JFR is built into the JDK and records low-overhead events that Mission Control can show on a timeline. async-profiler samples Java and native stacks with low overhead and renders flame graphs where width means samples spent in that path. A container image should build with a JDK, run on a slim JRE as a non-root user, and set heap with MaxRAMPercentage or a value below the memory limit because metaspace, threads and native memory also count.",
  },

  reviewQuestions: [
    reviewQuestion("r-log", "logging", "Which log call avoids formatting when debug is disabled?", { param: "log.debug(\"x={}\", x)", concat: ["log.debug(\"x=\" + x)", "concat-log"], print: "System.out.println(x)" }, "param", "Arguments are formatted only for enabled levels."),
    reviewQuestion("r-mission", "jfr", "Which JDK tool analyses a recording?", { jmc: "JDK Mission Control", javadoc: ["javadoc", "jfr-external"], jar: "jar" }, "jmc", "JFR recordings open in Mission Control."),
    reviewQuestion("r-flame", "profiler", "What does a wide flame indicate?", { samples: "Many samples in that call path", users: ["Many users", "jfr-external"], threads: "Many threads in the JVM" }, "samples", "Width is proportional to sampled time."),
    reviewQuestion("r-memory", "docker", "Why leave memory outside Xmx?", { native: "The JVM uses native memory too", disk: ["Heap is swapped to disk", "heap-limit"], cache: "Docker caches the heap" }, "native", "Metaspace, threads and code cache count toward the limit."),
  ],

  summary: [
    "SLF4J is a facade; Logback is a common backend",
    "Parameterized logging and MDC keep logs cheap and contextual",
    "Never put secrets or personal data in logs",
    "JFR is built into the JDK and analysed in Mission Control",
    "async-profiler flame graphs show sampled hot call paths",
    "Container memory limits must cover heap plus native JVM memory",
  ],

  sources: [
    { label: "SLF4J manual", url: "https://www.slf4j.org/manual.html" },
    { label: "Logback documentation", url: "https://logback.qos.ch/manual/" },
    { label: "Oracle: Java Flight Recorder", url: "https://docs.oracle.com/en/java/javase/21/jfcl/JFR.html" },
    { label: "async-profiler", url: "https://github.com/async-profiler/async-profiler" },
    { label: "Docker: Java images", url: "https://hub.docker.com/_/openjdk" },
  ],
};
