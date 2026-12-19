import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-gem-ecosystem",
  title: "HTTP clients and the dry-rb ecosystem",
  mystery: "Two gems both fetch JSON. One needs a middleware stack and custom adapter; the other works in one include. Another set of gems replaces nil checks with typed values and result objects. What trade-off is each making?",
  minutes: 25,
  lang: "ruby",
  requires: ["ruby-bundler", "ruby-object-model-basics", "ruby-hashes"],

  shortAnswer:
    "Faraday is a composable HTTP client: requests pass through middleware and end at an adapter such as Net::HTTP. HTTParty is a small mixin for straightforward requests and parsing. dry-rb is a family of gems: dry-types defines coercible types, dry-validation validates structured input, and dry-monads models success and failure explicitly.",

  ideas: [
    { id: "faraday", text: "Faraday builds requests from a connection, middleware and an adapter" },
    { id: "httparty", text: "HTTParty is a mixin that gives a class get, post and automatic JSON parsing" },
    { id: "tradeoff", text: "Faraday fits shared cross-cutting behavior; HTTParty fits small direct clients" },
    { id: "drytypes", text: "dry-types defines coercible types that can be composed and reused" },
    { id: "dryvalid", text: "dry-validation validates structured input; dry-monads represents success and failure as values" },
  ],

  misconceptions: [
    {
      id: "httparty-no-middleware",
      belief: "HTTParty and Faraday are the same client with different names",
      correction: "Faraday exposes a middleware stack and adapter, so retries, auth and logging can be shared. HTTParty favors a small API for simple calls.",
    },
    {
      id: "dry-validation-forms",
      belief: "dry-validation is only for HTML forms in Rails",
      correction: "It validates any structured input, including API payloads and config hashes, and returns structured error objects.",
    },
    {
      id: "monads-exception",
      belief: "dry-monads is just a different syntax for raise and rescue",
      correction: "A Result value forces callers to handle failure explicitly in the return type instead of relying on an exception path.",
    },
  ],

  sections: [
    {
      id: "faraday",
      title: "Faraday: a pipeline for requests",
      simpler: "A request goes through a row of stations. One station adds headers, another logs, another retries, and the last one actually sends the request.",
      blocks: [
        text(
          "faraday-1",
          `A \`Faraday::Connection\` holds a base URL, default headers and a middleware stack. Each middleware can change the request or the response. The final adapter, often Net::HTTP, performs the network call.\n\nThat structure is useful when several clients need the same auth header, retry policy or instrumentation. You configure it once in the connection.\n\nFaraday does not parse JSON automatically in the core connection; a middleware or \`response.parsed\` can be configured for that.`,
        ),
        {
          id: "faraday-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "One connection, shared behavior",
          source: `require "faraday"

conn = Faraday.new(url: "https://api.example.com") do |f|
  f.request :authorization, :bearer, ENV.fetch("API_TOKEN")
  f.request :retry, max: 2
  f.response :logger
  f.adapter :net_http
end

response = conn.get("/users", { page: 1 })
puts response.status   # => 200
puts response.body     # => response body as a String`,
        },
        question(
          "q-faraday",
          "faraday",
          "What does Faraday middleware give you?",
          { stack: "A chain that can change requests and responses", parser: ["Only JSON parsing", "httparty-no-middleware"], cache: "Only disk caching" },
          "stack",
          "Auth, logging and retries can be configured in one connection.",
        ),
      ],
    },
    {
      id: "httparty",
      title: "HTTParty: a small client mixin",
      simpler: "You include it in a class and get simple verbs. It is handy when the whole client is one URL and a JSON response.",
      blocks: [
        text(
          "httparty-1",
          `\`include HTTParty\` adds class methods such as \`get\`, \`post\` and \`put\`. Set \`base_uri\` and headers at the class level, then call them from your methods.\n\nHTTParty parses JSON responses into Hashes when the content type says JSON, so a small client can be a few lines long. There is no shared middleware stack by default.\n\nChoose it when the client is simple. Move to Faraday when auth, retries or instrumentation have to be shared across many endpoints.`,
        ),
        {
          id: "httparty-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A client in a few lines",
          source: `require "httparty"

class UserClient
  include HTTParty
  base_uri "https://api.example.com"

  def find(id)
    self.class.get("/users/#{id}").parsed_response
  end
end

puts UserClient.new.find(1)  # => {"id"=>1, "name"=>"Ada"}`,
        },
        compare(
          "httparty-compare",
          `class Client
  include HTTParty
  base_uri "https://api.example.com"
end`,
          `conn = Faraday.new(url: "https://api.example.com") do |f|
  f.request :retry, max: 2
  f.response :logger
  f.adapter :net_http
end`,
          "The first is shorter for one simple endpoint. The second gives every call the same retry and logging behavior.",
        ),
        question(
          "q-httparty",
          "httparty",
          "Which gem is the smaller fit for a single straightforward API client?",
          { httparty: "HTTParty", faraday: ["Faraday", "httparty-no-middleware"], dry: "dry-types" },
          "httparty",
          "Its mixin and automatic parsing keep the client short.",
        ),
        realCase(
          "httparty-case",
          "Three clients, three retry policies",
          "A service added HTTParty clients for billing, search and email, then implemented retry logic in each one.",
          "The billing client retried a non-idempotent POST and duplicated an invoice.",
          "Cross-cutting retry rules lived in separate client classes and drifted apart.",
          "The clients moved to one Faraday connection with a shared retry middleware that only retries safe methods.",
        ),
      ],
    },
    {
      id: "drytypes",
      title: "dry-types: reusable definitions",
      simpler: "A type is a stamp that says what shape a value must have and how to turn raw input into it. You make the stamp once and reuse it everywhere.",
      blocks: [
        text(
          "dry-types-1",
          `\`Dry::Types["strict.string"]\` accepts only Strings. \`Types::Params::Integer\` coerces a string from HTTP params into an Integer and fails when that is impossible.\n\nTypes compose: an array of integers, a hash with a required key, or a constrained string with a minimum length. Defining them once keeps coercion rules in one place.\n\ndry-types does not validate an entire form by itself. It describes values and how to build them; dry-validation builds on top of that.`,
        ),
        {
          id: "drytypes-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A type is a reusable coercion rule",
          source: `require "dry-types"

module Types
  include Dry.Types()
end

positive = Types::Params::Integer.constrained(gt: 0)
puts positive.call("42")   # => 42, coerced from params-style input

list = Types::Array.of(Types::String)
puts list.call(["a", "b"]) # => ["a", "b"]`,
        },
        question(
          "q-drytypes",
          "drytypes",
          "What does a dry-types definition give you?",
          { reusable: "A reusable coercion and shape rule", http: ["An HTTP client", "dry-validation-forms"], job: "A background queue" },
          "reusable",
          "Types compose into larger structures and fail on impossible coercions.",
        ),
      ],
    },
    {
      id: "dryvalid",
      title: "dry-validation and dry-monads",
      simpler: "Validation turns messy input into either a clean hash or a list of errors. A Result object makes the same either-or choice visible in the method's return value.",
      blocks: [
        text(
          "dry-validation",
          `A dry-validation contract declares a schema with keys and types, then rules that check relationships between fields. Calling it returns a result with \`success?\`, \`to_h\` and \`errors\`.\n\ndry-monads adds values such as \`Success(value)\` and \`Failure(error)\`. A method returning a Result forces its caller to handle both branches instead of hoping no exception is raised.\n\nThese gems fit service objects and non-Rails apps where you want explicit data boundaries without a full framework.`,
        ),
        {
          id: "dryvalid-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Errors as data, results as values",
          source: `require "dry-validation"
require "dry-monads"

class UserContract < Dry::Validation::Contract
  params do
    required(:email).filled(:string)
    required(:age).filled(:integer, gt?: 0)
  end
end

result = UserContract.new.call(email: "", age: 0)
puts result.success?   # => false
puts result.errors.to_h.inspect
# => {:email=>["must be filled"], :age=>["must be greater than 0"]}

include Dry::Monads[:result]
puts Success(1).bind { |n| Success(n + 1) }  # => Success(2)`,
        },
        question(
          "q-dryvalid",
          "dryvalid",
          "What does a dry-validation contract return?",
          { result: "An object with success?, to_h and errors", bool: ["Only true or false", "dry-validation-forms"], exception: "Always an exception" },
          "result",
          "Errors are structured data the caller can inspect.",
        ),
        question(
          "q-monads",
          "dryvalid",
          "A Result value mainly changes:",
          { flow: "How failure is represented and handled", speed: ["HTTP speed", "monads-exception"], parsing: "JSON syntax" },
          "flow",
          "Success and Failure are values callers must handle.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Faraday when auth, retries, logging or instrumentation must be shared",
      "HTTParty for a small client with simple requests",
      "dry-types to define coercion rules once and reuse them",
      "dry-validation for structured API payloads and config input",
      "dry-monads when failure should be part of a method's return type",
    ],
    avoid: [
      "Adding Faraday middleware when a one-line HTTParty call is enough",
      "Retrying non-idempotent requests without an idempotency key",
      "Using dry-types where a plain constructor would do",
      "Treating a Result as if it removed the need for tests",
    ],
  },

  explain: {
    prompt: "Compare Faraday and HTTParty, then explain what dry-types, dry-validation and dry-monads each add.",
    modelAnswer:
      "Faraday builds a connection with middleware and an adapter, so auth, retries and logging can be shared across clients. HTTParty is a mixin that adds get and post to a class and parses common responses, which is enough for a small direct client. dry-types defines reusable coercible types that compose; dry-validation uses that idea to validate structured input and return success, a clean hash or structured errors; dry-monads represents success and failure as values such as Success and Failure, so the caller handles the failure branch explicitly. I pick the simpler HTTP client unless cross-cutting request behavior needs a pipeline.",
  },

  reviewQuestions: [
    reviewQuestion("r-faraday", "faraday", "Faraday middleware sits:", { pipeline: "Between the call and the adapter", disk: "Only on disk", db: "In the database" }, "pipeline", "It can change requests and responses."),
    reviewQuestion("r-httparty", "httparty", "HTTParty is included into a class to get:", { verbs: "HTTP verbs and parsing", types: "Type classes", jobs: "Job queues" }, "verbs", "It is a small mixin."),
    reviewQuestion("r-types", "drytypes", "dry-types is mainly for:", { coerce: "Reusable type definitions and coercion", http: "HTTP middleware", ci: "CI pipelines" }, "coerce", "Types compose into larger shapes."),
    reviewQuestion("r-validation", "dryvalid", "dry-validation returns:", { result: "A result with errors or a clean hash", bool: "A boolean", raise: "Only exceptions" }, "result", "Errors are structured data."),
    reviewQuestion("r-monad", "dryvalid", "dry-monads makes failure:", { value: "A value callers handle", hidden: "Silently ignored", fatal: "Always fatal" }, "value", "Success and Failure are explicit."),
  ],

  summary: [
    "Faraday uses connections, middleware and an adapter for shared request behavior",
    "HTTParty is a small mixin for simple clients",
    "Faraday fits cross-cutting auth, retry and logging rules",
    "dry-types defines reusable coercible types",
    "dry-validation validates structured input and returns structured errors",
    "dry-monads represents success and failure as values",
  ],

  sources: [
    { label: "Faraday documentation", url: "https://github.com/lostisland/faraday" },
    { label: "HTTParty documentation", url: "https://github.com/jnunemaker/httparty" },
    { label: "dry-rb documentation", url: "https://dry-rb.org" },
    { label: "dry-validation documentation", url: "https://dry-rb.org/gems/dry-validation/" },
  ],
};
