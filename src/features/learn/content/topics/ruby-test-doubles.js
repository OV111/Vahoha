import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-test-doubles",
  title: "RSpec doubles: stubs, message expectations, verifying doubles and spies",
  mystery: "One test replaces a payment gateway with an object that accepts any method. Another fails after a rename that never should have passed. A third checks what happened only after the code ran. Which tool fits which job?",
  minutes: 30,
  lang: "ruby",
  requires: ["ruby-rspec", "ruby-blocks", "ruby-method-lookup"],

  shortAnswer:
    "A double is a stand-in object. allow(obj).to receive(:name) stubs a return value; expect(obj).to receive(:name) requires the call to happen before the example ends. instance_double and class_double verify method names and arity against the real class. A spy records messages and is checked after the action with have_received.",

  ideas: [
    { id: "double", text: "double creates a strict stand-in; unexpected messages raise an error" },
    { id: "stub", text: "allow(...).to receive(...) returns a chosen value and does not require a call" },
    { id: "expect", text: "expect(...).to receive(...) sets a message expectation that must be met by the example end" },
    { id: "verify", text: "instance_double and class_double check stubbed names and argument shapes against real objects" },
    { id: "spy", text: "A spy records calls so assertions can use have_received after the action" },
  ],

  misconceptions: [
    {
      id: "double-loose",
      belief: "A double silently returns nil for any method",
      correction: "RSpec doubles are strict by default. An unallowed message raises an error, which is what makes typos visible.",
    },
    {
      id: "stub-expect",
      belief: "allow and expect both check that a method was called",
      correction: "allow only supplies a response. expect sets a requirement and fails the example if the call never happens.",
    },
    {
      id: "verifying-slow",
      belief: "Verifying doubles are only slower aliases for double",
      correction: "They compare against the real class when it is loaded, so a stale method name or wrong arity fails the test.",
    },
  ],

  sections: [
    {
      id: "double",
      title: "Strict stand-ins",
      simpler: "A double is a cardboard version of a collaborator. It only knows the moves you give it, and complains if you ask for something else.",
      blocks: [
        text(
          "double-1",
          "`double(\"Gateway\")` creates an object with no behavior. Calling an unallowed method raises an error, so a typo in the test does not quietly pass.\n\nA hash can declare allowed messages and return values at creation time: `double(\"Gateway\", charge: :ok)`. That is a stub, not a requirement that charge was called.\n\nUse doubles for collaborators you want to control completely, such as a remote API client.",
        ),
        {
          id: "double-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A strict double rejects unknown messages",
          source: `RSpec.describe "a gateway double" do
  it "returns configured values" do
    gateway = double("Gateway", charge: :ok)
    expect(gateway.charge).to eq(:ok)
  end

  it "rejects unexpected messages" do
    gateway = double("Gateway")
    gateway.refund  # RSpec raises: received unexpected message :refund
  end
end`,
        },
        question(
          "q-double",
          "double",
          "What happens when a strict double receives an unallowed message?",
          { error: "It raises an error", nilv: ["It returns nil", "double-loose"], pass: "It silently passes" },
          "error",
          "Strict doubles make typos and accidental calls visible.",
        ),
      ],
    },
    {
      id: "stub",
      title: "allow supplies a response",
      simpler: "A stub is a rehearsed answer. When the object is asked a question, it gives the answer you wrote, whether or not the question was important.",
      blocks: [
        text(
          "stub-1",
          "`allow(obj).to receive(:price).and_return(10)` replaces one method with a known response. An allowed message without a return value answers `nil`.\n\nUse `receive_messages` to configure several methods, and `and_raise` or `and_yield` to model errors and callbacks.\n\nA stub does not verify interaction. If the production code never asks for price, the test still passes.",
        ),
        {
          id: "stub-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Responses, errors and yielded blocks",
          source: `RSpec.describe Checkout do
  it "uses a stubbed price" do
    catalog = double("Catalog")
    allow(catalog).to receive(:price).and_return(10)

    expect(Checkout.new(catalog).total).to eq(10)
  end

  it "models a raised error" do
    client = double("Client")
    allow(client).to receive(:fetch).and_raise(Timeout::Error)

    expect { client.fetch }.to raise_error(Timeout::Error)
  end
end`,
        },
        compare(
          "stub-compare",
          `allow(gateway).to receive(:charge).and_return(:ok)
order.pay
# no check that charge happened`,
          `expect(gateway).to receive(:charge).and_return(:ok)
order.pay
# fails if charge was never called`,
          "allow only provides an answer. expect also requires the interaction.",
        ),
        question(
          "q-stub",
          "stub",
          "What does allow(obj).to receive(:foo) do by itself?",
          { response: "Supplies a response; the call is optional", require: ["Requires the call", "stub-expect"], verify: "Checks the real class" },
          "response",
          "Use expect when the call itself is part of the behavior.",
        ),
      ],
    },
    {
      id: "expect",
      title: "expect sets a required message",
      simpler: "A message expectation is a promise that a specific call must happen during the test. If it never happens, the example fails at the end.",
      blocks: [
        text(
          "expect-1",
          "`expect(mailer).to receive(:welcome).with(user)` requires that call before the example finishes. `.with` constrains the arguments; `.once`, `.twice` and `.exactly(n).times` constrain the count.\n\nSet the expectation before the action. RSpec checks it after the example body runs.\n\nPrefer expectations on side effects that matter, such as sending email or recording an event. Do not specify every internal call; that locks the test to one implementation.",
        ),
        {
          id: "expect-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A required interaction",
          source: `RSpec.describe Registration do
  it "sends a welcome email once" do
    user = User.new("ada@example.com")
    mailer = double("Mailer", welcome: true)

    expect(mailer).to receive(:welcome).with(user).once

    Registration.new(mailer).call(user)
  end
end`,
        },
        realCase(
          "expect-case",
          "The email that was never sent",
          "A test stubbed mailer.deliver and then checked only the returned value from registration.",
          "A refactor removed the email call and every test stayed green.",
          "The test used a stub where the behavior under test was the side effect itself.",
          "The side effect became an expect(...).to receive(...).with(...) message expectation.",
        ),
        question(
          "q-expect",
          "expect",
          "When does RSpec fail an unmet message expectation?",
          { end: "After the example body runs", start: ["Before the example starts", "stub-expect"], never: "It never fails" },
          "end",
          "That is why the expectation is set up before the action.",
        ),
      ],
    },
    {
      id: "verify",
      title: "Verifying doubles catch stale names",
      simpler: "A verifying double asks the real class what methods it has. If you stub a name that does not exist, or pass the wrong number of arguments, the test fails.",
      blocks: [
        text(
          "verify-1",
          "`instance_double(\"Gateway\", charge: :ok)` checks that Gateway instances answer `charge`. `class_double(\"Gateway\")` checks class methods, and `object_double(obj)` checks one object.\n\nWhen the real class is loaded, RSpec also checks method arity and keyword arguments. That turns a renamed method into a test failure instead of a synthetic success.\n\nSet `mocks.verify_doubled_constant_names = true` in a full spec helper so misspelled class names raise immediately.",
        ),
        {
          id: "verify-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A typo becomes a failure",
          source: `class Gateway
  def charge(amount:, currency: "USD"); end
end

RSpec.describe Checkout do
  it "uses a verifying double" do
    gateway = instance_double("Gateway")
    expect(gateway).to receive(:charge).with(amount: 10)

    Checkout.new(gateway).call
  end

  it "rejects a method the class does not have" do
    gateway = instance_double("Gateway")
    allow(gateway).to receive(:refund)  # fails when Gateway is loaded
  end
end`,
        },
        question(
          "q-verify",
          "verify",
          "What does instance_double check when the real class is loaded?",
          { shape: "Method names, arity and keywords", speed: ["Only call speed", "verifying-slow"], nothing: "Nothing at all" },
          "shape",
          "It keeps a double from drifting away from the real API.",
        ),
      ],
    },
    {
      id: "spy",
      title: "Spies check after the action",
      simpler: "A spy takes notes while the code runs. You look at the notes afterwards and decide whether the right call happened.",
      blocks: [
        text(
          "spy-1",
          "`spy(\"Mailer\")` creates a null-object double that accepts messages and records them. After the action, `expect(mailer).to have_received(:welcome).with(user)` checks the record.\n\n`instance_spy(\"Gateway\")` adds verifying-double checks. A partial double on a real object uses `allow(obj).to receive(:foo)` and then `have_received`.\n\nSpies read well in arrange-act-assert style: the action is not interrupted by setup that describes the assertion.",
        ),
        {
          id: "spy-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Assert after the action",
          source: `RSpec.describe Notifier do
  it "records the notification" do
    mailer = spy("Mailer")
    notifier = Notifier.new(mailer)

    notifier.alert("disk full")

    expect(mailer).to have_received(:send).with("disk full")
  end
end`,
        },
        question(
          "q-spy",
          "spy",
          "Where is a spy's message checked?",
          { after: "After the action, with have_received", before: ["Before the action, with receive", "stub-expect"], inside: "Inside the production method" },
          "after",
          "The spy records calls while the action runs.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "double for a small, fully controlled collaborator",
      "allow when the test only needs a known response",
      "expect when the call itself is the behavior being tested",
      "instance_double or class_double to catch stale API names",
      "spies for arrange-act-assert style and post-action checks",
    ],
    avoid: [
      "receive_message_chain as a substitute for designing the collaborator",
      "allow_any_instance_of when a real object can be injected",
      "Expectations on every internal call of an implementation",
      "Plain doubles when the real class is available to verify against",
    ],
  },

  explain: {
    prompt: "Explain when to use a stub, a message expectation, a verifying double and a spy in RSpec.",
    modelAnswer:
      "A double is a strict stand-in; unexpected messages fail. allow(...).to receive(...) is a stub: it returns a chosen value but does not require a call. expect(...).to receive(...) sets a message expectation, checked after the example, so the example fails if the call never happened. instance_double and class_double verify method names, arity and keywords against the real class when it is loaded, which catches renames. A spy records calls and is checked after the action with have_received, which fits arrange-act-assert style. I avoid receive_message_chain and allow_any_instance_of because they hide the collaborator design and make tests brittle.",
  },

  reviewQuestions: [
    reviewQuestion("r-double", "double", "A strict double receiving an unknown message:", { error: "Raises an error", nilv: "Returns nil", pass: "Passes" }, "error", "Strictness exposes typos."),
    reviewQuestion("r-stub", "stub", "allow(...).to receive(:foo):", { optional: "Makes the call optional", required: "Requires the call", verify: "Checks arity" }, "optional", "Use expect for required interactions."),
    reviewQuestion("r-expect", "expect", "An unmet message expectation fails:", { after: "After the example body", before: "Before it starts", never: "Never" }, "after", "It is verified at example end."),
    reviewQuestion("r-verify", "verify", "instance_double verifies against:", { real: "The real class", fake: "Another double", config: "The Gemfile" }, "real", "It catches stale method names."),
    reviewQuestion("r-spy", "spy", "have_received is used:", { after: "After the action", before: "Before setup", never: "Never" }, "after", "The spy records calls during the action."),
  ],

  summary: [
    "RSpec doubles are strict by default",
    "allow stubs a response without requiring a call",
    "expect sets a message expectation checked at example end",
    "instance_double and class_double verify against real objects when loaded",
    "Spies record calls for post-action have_received assertions",
    "Avoid receive_message_chain and allow_any_instance_of where injection works",
  ],

  sources: [
    { label: "RSpec Mocks: test doubles", url: "https://rspec.info/features/3-13/rspec-mocks/basics/test-doubles/" },
    { label: "RSpec Mocks: allowing messages", url: "https://rspec.info/features/3-13/rspec-mocks/basics/allowing-messages/" },
    { label: "RSpec Mocks: verifying doubles", url: "https://rspec.info/features/3-13/rspec-mocks/verifying-doubles/" },
    { label: "RSpec Mocks: README", url: "https://rspec.info/documentation/3.13/rspec-mocks/" },
  ],
};
