import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-test-data",
  title: "Test data: fixtures, factories, sequences, transactions and database cleaning",
  mystery: "Two tests pass alone but fail together. A third test collides with a unique email because every record uses the same address. A browser test cannot see rows created inside the test transaction. How should test data be built and cleaned?",
  minutes: 30,
  lang: "ruby",
  requires: ["ruby-rspec", "ruby-hashes", "db-transactions"],

  shortAnswer:
    "Fixtures are YAML defaults loaded before tests. FactoryBot builds objects with build, create, build_stubbed and attributes_for; sequences and traits keep values unique and setups small. Rails wraps normal tests in a transaction and rolls it back. System tests that use another connection need truncation or deletion cleanup instead of that transaction.",

  ideas: [
    { id: "fixtures", text: "Rails fixtures are YAML records loaded as default data before tests" },
    { id: "factories", text: "FactoryBot strategies choose saved, unsaved, stubbed or hash-only objects" },
    { id: "sequence", text: "Sequences supply unique values and traits bundle named variations" },
    { id: "transaction", text: "Rails wraps ordinary tests in a transaction and rolls it back after each one" },
    { id: "cleaning", text: "DatabaseCleaner truncation or deletion is for tests whose data crosses connections" },
  ],

  misconceptions: [
    {
      id: "fixtures-everything",
      belief: "Fixtures should define every object a test suite will ever need",
      correction: "Rails docs recommend them for default common data. Factories are clearer when a test needs a specific variation.",
    },
    {
      id: "build-create",
      belief: "build and create both save records to the database",
      correction: "build creates an unsaved object; create saves it. build_stubbed looks persisted without database writes.",
    },
    {
      id: "transaction-browser",
      belief: "A transaction in the test process is visible to a browser driving the app in another process",
      correction: "A separate connection cannot see uncommitted rows. Those tests need data committed and then cleaned by deletion or truncation.",
    },
  ],

  sections: [
    {
      id: "fixtures",
      title: "Fixtures for shared defaults",
      simpler: "Fixtures are a small starter set of records placed on the table before the tests begin. Good for the common background, not for every special case.",
      blocks: [
        text(
          "fixtures-1",
          "Rails stores fixtures as YAML files in `test/fixtures`, one file per model. They are loaded before tests and can reference each other by fixture name instead of hard-coded ids.\n\nFixture rows are available as Active Record objects through helpers such as `users(:ada)`. Keep them for default data that many tests share.\n\nLoading fixtures removes existing rows from those tables, so a separate test database is essential.",
        ),
        {
          id: "fixtures-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Named records, referenced by name",
          source: `# test/fixtures/users.yml
# ada:
#   email: ada@example.com
# grace:
#   email: grace@example.com

# test/fixtures/projects.yml
# demo:
#   name: Demo
#   owner: ada

class ProjectTest < ActiveSupport::TestCase
  test "demo has an owner" do
    assert_equal users(:ada), projects(:demo).owner
  end
end`,
        },
        question(
          "q-fixtures",
          "fixtures",
          "What are Rails fixtures mainly good for?",
          { defaults: "Default data shared by many tests", every: ["Every possible test object", "fixtures-everything"], logs: "Application logs" },
          "defaults",
          "Specific variations are easier to build with factories.",
        ),
      ],
    },
    {
      id: "factories",
      title: "FactoryBot strategies",
      simpler: "A factory is a recipe. You can ask for the mixed object, the baked object, a fake baked object, or just the ingredient list.",
      blocks: [
        text(
          "factories-1",
          "`build(:user)` returns an unsaved object. `create(:user)` saves it. `build_stubbed(:user)` gives an object that looks persisted without writing to the database, and `attributes_for(:user)` returns a Hash for form or request params.\n\nPick the cheapest strategy that still tests the behavior. A presenter that only reads a name does not need a database row.\n\nFactories can override attributes: `build(:user, name: \"Grace\")`.",
        ),
        {
          id: "factories-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Four ways to use one factory",
          source: `FactoryBot.define do
  factory :user do
    name { "Ada" }
    email { "ada@example.com" }
  end
end

user = build(:user)          # unsaved
saved = create(:user)        # saved
stubbed = build_stubbed(:user) # looks persisted
attrs = attributes_for(:user) # => { name: "Ada", email: "ada@example.com" }`,
        },
        compare(
          "factories-compare",
          `let(:user) { create(:user) }
let(:label) { Presenter.new(user).label }`,
          `let(:user) { build_stubbed(:user) }
let(:label) { Presenter.new(user).label }`,
          "The presenter only reads attributes, so a saved row adds database work without adding confidence.",
        ),
        question(
          "q-factories",
          "factories",
          "Which strategy saves a record to the database?",
          { create: "create", build: ["build", "build-create"], attrs: "attributes_for" },
          "create",
          "build is unsaved and build_stubbed avoids writes.",
        ),
        realCase(
          "factories-case",
          "The slow presenter spec",
          "Every presenter example created three database records even though the code only read names and emails.",
          "The suite spent most of its time inserting rows that no assertion inspected.",
          "The tests used create by habit rather than by need.",
          "Pure presentation examples moved to build_stubbed, and only integration examples still create rows.",
        ),
      ],
    },
    {
      id: "sequence",
      title: "Sequences and traits",
      simpler: "A sequence hands out a fresh number for values that must be unique. A trait is a named bundle of changes to the base recipe.",
      blocks: [
        text(
          "sequence-1",
          "`sequence(:email) { |n| \"user#{n}@example.com\" }` avoids collisions with unique indexes. Without it, a hard-coded email fails when a second record is created.\n\nA `trait :admin do ... end` groups related attributes. Call it with `create(:user, :admin)` and combine it with overrides.\n\nKeep the base factory small. Too many traits on one factory usually means the test is hiding what it actually needs.",
        ),
        {
          id: "sequence-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Unique emails and a named variation",
          source: `FactoryBot.define do
  factory :user do
    sequence(:email) { |n| "user#{n}@example.com" }
    name { "Ada" }

    trait :admin do
      role { "admin" }
    end
  end
end

a = create(:user)
b = create(:user, :admin, name: "Grace")
puts [a.email, b.email, b.role].inspect
# => ["user1@example.com", "user2@example.com", "admin"]`,
        },
        question(
          "q-sequence",
          "sequence",
          "Why use a sequence for email values?",
          { unique: "Each call gets a fresh, unique value", faster: ["It is faster than a string", "build-create"], random: "It makes values random and unrepeatable" },
          "unique",
          "Sequences are deterministic, so failures stay reproducible.",
        ),
      ],
    },
    {
      id: "transaction",
      title: "Transactional tests",
      simpler: "Rails puts each ordinary test in a bubble: the changes live during the test and disappear afterwards, so the next test starts clean.",
      blocks: [
        text(
          "transaction-1",
          "Rails wraps each test in a database transaction and rolls it back at the end. Rows created by one test are invisible to the next one.\n\nThis is fast and automatic. It also means code running on another connection, such as a browser-driven system test, cannot see the uncommitted rows.\n\nA test can opt out with `self.use_transactional_tests = false` when it needs committed data.",
        ),
        {
          id: "transaction-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Rollback is the default",
          source: `class UserTest < ActiveSupport::TestCase
  test "created users do not leak" do
    User.create!(email: "one@example.com")
    assert_equal 1, User.count
  end

  test "the next example starts clean" do
    assert_equal 0, User.count
  end
end`,
        },
        question(
          "q-transaction",
          "transaction",
          "What happens to rows created in a normal Rails test?",
          { rollback: "They are rolled back after the test", commit: ["They are committed for later tests", "transaction-browser"], delete: "They stay until the next suite run" },
          "rollback",
          "Each test gets an isolated database state.",
        ),
      ],
    },
    {
      id: "cleaning",
      title: "Cleaning across connections",
      simpler: "When another process must see the data, the bubble cannot stay closed. You commit the data and then sweep the table clean after the test.",
      blocks: [
        text(
          "cleaning-1",
          "System tests drive a real browser that reaches the app through another connection. Data inside the test transaction is not visible there. Those tests need committed data and a cleanup strategy after each example.\n\nDatabaseCleaner offers `transaction`, `deletion` and `truncation`. Use transaction for ordinary tests and deletion or truncation where multiple connections must see the rows.\n\nTruncation is often faster on large tables but can break foreign keys or sequence state; deletion is gentler. Clean only the test database.",
        ),
        {
          id: "cleaning-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "One cleaner, two strategies",
          source: `RSpec.configure do |config|
  config.before(:suite) do
    DatabaseCleaner.clean_with(:truncation)
  end

  config.around(:each) do |example|
    strategy = example.metadata[:js] ? :deletion : :transaction
    DatabaseCleaner.strategy = strategy
    DatabaseCleaner.cleaning { example.run }
  end
end`,
        },
        question(
          "q-cleaning",
          "cleaning",
          "Why do browser system tests often avoid the test transaction?",
          { visible: "The browser's connection cannot see uncommitted rows", speed: ["Transactions are too slow", "fixtures-everything"], syntax: "Ruby forbids transactions in tests" },
          "visible",
          "They need committed data, then deletion or truncation cleanup.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Fixtures for small sets of shared default records",
      "build_stubbed for objects whose attributes are only read",
      "create only when the example needs persisted data",
      "Sequences for columns with unique constraints",
      "Deletion or truncation when a browser or second connection must see the data",
    ],
    avoid: [
      "Fixtures as a substitute for every specific test scenario",
      "create in unit tests that do not touch the database",
      "Hard-coded unique values in factories",
      "Running cleanup strategies against a development or production database",
    ],
  },

  explain: {
    prompt: "Explain when to use fixtures, factory strategies, sequences, transactional tests and explicit database cleaning.",
    modelAnswer:
      "Fixtures are YAML default records loaded before tests and accessed with helpers like users(:ada). FactoryBot gives me build for unsaved objects, create for saved rows, build_stubbed for persisted-looking objects without writes, and attributes_for for parameter hashes. Sequences provide unique values for columns with indexes, and traits name common variations. Rails wraps normal tests in a transaction and rolls it back, so examples stay isolated. A browser system test uses another connection and cannot see uncommitted rows, so it needs committed data and a deletion or truncation cleanup strategy on the test database only.",
  },

  reviewQuestions: [
    reviewQuestion("r-fixtures", "fixtures", "Fixtures are stored as:", { yaml: "YAML files", json: "JSON logs", ruby: "Compiled Ruby" }, "yaml", "They are best for shared default data."),
    reviewQuestion("r-build", "factories", "build(:user):", { unsaved: "Creates an unsaved object", saved: "Saves a row", hash: "Returns a hash" }, "unsaved", "Use create when persistence matters."),
    reviewQuestion("r-seq", "sequence", "A sequence gives:", { unique: "A fresh unique value", random: "A random unrepeatable value", fixed: "The same value every time" }, "unique", "Failures stay reproducible."),
    reviewQuestion("r-tx", "transaction", "Rails test transactions are:", { rollback: "Rolled back after each test", committed: "Committed", shared: "Shared across tests" }, "rollback", "That is the default isolation."),
    reviewQuestion("r-clean", "cleaning", "System tests need explicit cleaning because:", { conn: "Another connection cannot see uncommitted rows", slow: "Transactions are slow", syntax: "Transactions are forbidden" }, "conn", "They commit data and clean it afterwards."),
  ],

  summary: [
    "Fixtures provide shared default records in YAML",
    "build is unsaved, create saves, build_stubbed avoids writes, attributes_for returns a hash",
    "Sequences create unique values and traits name factory variations",
    "Rails rolls back ordinary tests in a transaction",
    "Browser tests use another connection and need committed data",
    "Use deletion or truncation cleanup on the test database only",
  ],

  sources: [
    { label: "Rails Guides: testing applications", url: "https://guides.rubyonrails.org/testing.html" },
    { label: "factory_bot README", url: "https://github.com/thoughtbot/factory_bot/blob/main/README.md" },
    { label: "factory_bot getting started", url: "https://github.com/thoughtbot/factory_bot/blob/main/GETTING_STARTED.md" },
    { label: "DatabaseCleaner README", url: "https://github.com/DatabaseCleaner/database_cleaner/blob/main/README.md" },
  ],
};
