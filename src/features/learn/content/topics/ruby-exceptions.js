import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-exceptions",
  title: "Exceptions: StandardError, else, ensure, retry and custom errors",
  mystery: "One rescue block swallows Ctrl-C. Another runs its cleanup twice. A third re-sends a payment three times because retry sat in the wrong place. What does each part of begin/rescue actually do?",
  minutes: 30,
  lang: "ruby",
  requires: ["ruby-method-lookup", "ruby-blocks"],

  shortAnswer:
    "rescue with no class catches StandardError, not Exception. It skips fatal errors such as SystemExit and Interrupt. else runs only when the body raised nothing; ensure always runs, even on return or exception. retry inside a rescue restarts the begin block. Define custom errors as subclasses of StandardError so normal rescue catches them.",

  ideas: [
    { id: "hierarchy", text: "StandardError is the normal rescue default; Exception also includes SystemExit, Interrupt and NoMemoryError" },
    { id: "else", text: "else runs after the body only when no exception was raised" },
    { id: "ensure", text: "ensure always runs, including on return, break and exceptions; it is for cleanup" },
    { id: "retry", text: "retry in a rescue restarts the begin body; count attempts to avoid infinite loops" },
    { id: "custom", text: "Custom errors subclass StandardError and add context for callers" },
  ],

  misconceptions: [
    {
      id: "rescue-all",
      belief: "rescue catches every exception",
      correction: "A bare rescue catches StandardError. Rescuing Exception also catches SystemExit and Interrupt, so Ctrl-C and process shutdown can be swallowed.",
    },
    {
      id: "ensure-else",
      belief: "else and ensure both mean 'run after the body'",
      correction: "else runs only on success. ensure runs on every path, including early return and exceptions.",
    },
    {
      id: "retry-loop",
      belief: "retry continues from the line after the failure",
      correction: "It restarts the whole begin body. Side effects before the failure happen again, so retries need limits and care.",
    },
  ],

  sections: [
    {
      id: "hierarchy",
      title: "Rescue the right class",
      simpler: "There are ordinary problems a program can recover from, and there are signals that the process itself is stopping. Ruby separates them so a rescue does not swallow the stop signal.",
      blocks: [
        text(
          "hierarchy-1",
          `Exception is the root. StandardError is beneath it and is what a bare \`rescue\` catches. SystemExit, Interrupt, NoMemoryError and SignalException sit outside StandardError.\n\nRescue the narrowest class you can handle. \`rescue KeyError, Timeout::Error => e\` says what you understand and lets anything else propagate with its original trace.\n\nRescuing Exception is for special cases such as logging before shutdown, and should re-raise the exception afterward.`,
        ),
        {
          id: "hierarchy-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Bare rescue does not stop Ctrl-C",
          source: `begin
  raise "boom"
rescue => e
  puts e.class   # => RuntimeError
end

begin
  raise SystemExit.new(1)
rescue StandardError
  puts "not caught"
else
  puts "not caught"
ensure
  puts "ensure still runs"
end
# SystemExit propagates after the ensure`,
        },
        question(
          "q-hierarchy",
          "hierarchy",
          "What does a bare rescue catch?",
          { std: "StandardError and its subclasses", all: ["Every Exception", "rescue-all"], none: "Only explicit classes" },
          "std",
          "SystemExit and Interrupt are not caught.",
        ),
        realCase(
          "hierarchy-case",
          "The worker that ignored shutdown",
          "A queue worker wrapped its main loop in rescue Exception and logged the error.",
          "Kubernetes sent SIGTERM, Ruby raised SystemExit, and the worker kept processing jobs until it was killed.",
          "Rescuing Exception swallowed the process shutdown signal.",
          "The rescue became rescue StandardError and the ensure block now closes the connection on shutdown.",
        ),
      ],
    },
    {
      id: "else-ensure",
      title: "else for success, ensure for cleanup",
      simpler: "else is the thank-you note sent only when everything worked. ensure is the coat you put on before leaving, no matter how the visit ended.",
      blocks: [
        text(
          "else-1",
          `\`else\` runs after the begin body if no exception was raised, and before \`ensure\`. It is useful for work that should not be protected by the rescue, such as publishing a success metric.\n\n\`ensure\` runs on every path: success, rescue, \`return\`, \`break\` and exceptions. Use it to close files, sockets and locks.\n\nDo not \`return\` from ensure unless you mean to override the method's earlier return value; that behavior is easy to miss.`,
        ),
        {
          id: "else-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Order: body, else or rescue, then ensure",
          source: `def load(path)
  begin
    contents = File.open(path) { |file| file.read }
  rescue Errno::ENOENT => e
    puts "missing: #{e.message}"
    nil
  else
    puts "read succeeded"
    contents
  ensure
    puts "cleanup"
  end
end

puts load("/tmp/report.txt").inspect`,
        },
        question(
          "q-else",
          "else",
          "When does an else clause run?",
          { success: "Only if the body raised nothing", always: ["On every path", "ensure-else"], failure: "Only after a rescue" },
          "success",
          "It runs after the body on success, before ensure.",
        ),
        question(
          "q-ensure",
          "ensure",
          "A method returns from inside begin. Does ensure still run?",
          { yes: "Yes, before the method returns", no: ["No, return skips it", "ensure-else"], twice: "Only if an exception occurred" },
          "yes",
          "ensure runs on every exit path.",
        ),
        compare(
          "else-compare",
          `begin
  result = work
  publish_success(result)
rescue StandardError
  publish_failure
end`,
          `begin
  result = work
rescue StandardError
  publish_failure
else
  publish_success(result)
ensure
  close_connection
end`,
          "In the first version, an exception from publish_success is caught as if work had failed. The else clause keeps success reporting outside the rescue.",
        ),
      ],
    },
    {
      id: "retry",
      title: "retry restarts the begin",
      simpler: "retry is like pressing the start button again on the same recipe, not continuing from the step that failed.",
      blocks: [
        text(
          "retry-1",
          `Inside a \`rescue\`, \`retry\` runs the \`begin\` body again from its first line. Outside rescue it is a syntax error in current Ruby.\n\nBecause the whole body reruns, any side effects before the failure happen again. Count attempts in a local variable, use a backoff delay, and only retry errors that are likely to be temporary.\n\nFor simpler cases, a loop with a bounded counter is easier to read than retry.`,
        ),
        {
          id: "retry-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Bounded retries only",
          source: `attempts = 0
begin
  attempts += 1
  fetch_from_api
rescue Timeout::Error
  raise if attempts >= 3
  sleep(2 ** attempts)
  retry
end

# A side effect before fetch_from_api would run again on each retry.`,
        },
        question(
          "q-retry",
          "retry",
          "What does retry do in a rescue block?",
          { restart: "Restarts the begin body", continue: ["Continues after the failing line", "retry-loop"], exit: "Exits the method" },
          "restart",
          "The whole begin body runs again, so side effects repeat.",
          { difficulty: 2 },
        ),
        realCase(
          "retry-case",
          "The payment sent three times",
          "A payment method retried its whole begin block after a timeout, but the charge had already been submitted before the timeout.",
          "Three charges reached the processor for one order.",
          "retry restarts the begin body, and the body was not idempotent.",
          "The charge moved to a job keyed by order id, and the retry now happens only around the idempotent submit call.",
        ),
      ],
    },
    {
      id: "custom",
      title: "Custom exceptions carry context",
      simpler: "A generic error says something broke. A named error says which kind of thing broke and what the caller can do about it.",
      blocks: [
        text(
          "custom-1",
          `Subclass \`StandardError\` for application errors. That way a normal \`rescue\` catches them without also catching process-level exceptions.\n\nAdd useful fields, such as a status code or the failed id, and pass a plain message to \`super\`. Raise with \`raise MyError.new("message", code: 422)\`, then rescue the specific class where you can recover.\n\nDo not use exceptions for ordinary control flow such as a missing optional key; return nil or use fetch with a default there.`,
        ),
        {
          id: "custom-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A named error with data",
          source: `class ApiError < StandardError
  attr_reader :status

  def initialize(message, status:)
    super(message)
    @status = status
  end
end

begin
  raise ApiError.new("rate limited", status: 429)
rescue ApiError => e
  puts [e.message, e.status].inspect  # => ["rate limited", 429]
end`,
        },
        question(
          "q-custom",
          "custom",
          "Why should an application error subclass StandardError?",
          { caught: "Normal rescue catches it", fatal: ["It becomes a fatal error", "rescue-all"], silent: "It is never raised" },
          "caught",
          "It stays inside the recoverable branch of the hierarchy.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Rescue the narrowest exception class you can actually handle",
      "else for success-only work and ensure for cleanup",
      "Bounded retry only for temporary, safe-to-repeat failures",
      "Custom StandardError subclasses with useful context",
      "Re-raise the exception when you cannot recover from it",
    ],
    avoid: [
      "rescue Exception in normal application code",
      "return from ensure",
      "Unbounded retry around side effects",
      "Exceptions as normal control flow for expected missing values",
    ],
  },

  explain: {
    prompt: "Explain the StandardError hierarchy, the roles of else and ensure, what retry does, and how to define a custom error.",
    modelAnswer:
      "A bare rescue catches StandardError and its subclasses, not SystemExit or Interrupt, so the process can still shut down cleanly. else runs only when the begin body raised nothing and before ensure; ensure runs on every path, including return and exceptions, so it belongs to cleanup. retry inside a rescue restarts the whole begin body, which repeats side effects, so I bound the attempts and retry only safe operations. Application errors subclass StandardError and can carry fields such as a status code; I rescue the specific class where recovery is real and re-raise everything else.",
  },

  reviewQuestions: [
    reviewQuestion("r-std", "hierarchy", "A bare rescue catches:", { std: "StandardError", all: "Exception", none: "Nothing" }, "std", "SystemExit and Interrupt are outside it."),
    reviewQuestion("r-else", "else", "else runs when:", { ok: "The body did not raise", always: "Always", fail: "A rescue ran" }, "ok", "It runs before ensure."),
    reviewQuestion("r-ensure", "ensure", "ensure runs on:", { all: "Success, failure and return", fail: "Failure only", ok: "Success only" }, "all", "It is cleanup code."),
    reviewQuestion("r-retry", "retry", "retry restarts:", { begin: "The begin body", next: "The next line", method: "The method" }, "begin", "Side effects before the failure repeat."),
    reviewQuestion("r-custom", "custom", "A custom application error should inherit from:", { se: "StandardError", ex: "Exception", io: "IO" }, "se", "Normal rescue then catches it."),
  ],

  summary: [
    "Bare rescue catches StandardError, not SystemExit or Interrupt",
    "else runs only on success; ensure runs on every path",
    "retry in a rescue restarts the whole begin body",
    "Bound retries and avoid retrying non-idempotent side effects",
    "Custom errors subclass StandardError and carry context",
    "Rescue narrowly and re-raise what you cannot handle",
  ],

  sources: [
    { label: "Ruby docs: Exception", url: "https://docs.ruby-lang.org/en/4.0/Exception.html" },
    { label: "Ruby docs: StandardError", url: "https://docs.ruby-lang.org/en/4.0/StandardError.html" },
    { label: "Ruby syntax: exceptions", url: "https://docs.ruby-lang.org/en/4.0/syntax/exceptions_rdoc.html" },
    { label: "Ruby docs: Kernel#raise", url: "https://docs.ruby-lang.org/en/4.0/Kernel.html#method-i-raise" },
  ],
};
