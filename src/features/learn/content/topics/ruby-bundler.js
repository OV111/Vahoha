import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-bundler",
  title: "Bundler: require, Gemfile, Gemfile.lock, bundle exec and semver",
  mystery: "A script works in IRB but fails under bundle exec. Two developers install the same gem names and get different versions. One patch update breaks callers who expected it to be safe. Which parts of the dependency chain are responsible?",
  minutes: 30,
  lang: "ruby",
  requires: ["ruby-tooling", "ruby-object-model-basics"],

  shortAnswer:
    "require loads a file from $LOAD_PATH once. The Gemfile declares dependencies and Gemfile.lock pins the exact versions Bundler resolved. bundle exec runs a command with only that bundle active. Gems use semantic versioning: patch for fixes, minor for compatible features, major for breaking changes. The pessimistic ~> operator allows a constrained range.",

  ideas: [
    { id: "require", text: "require loads a library once by name from $LOAD_PATH; require_relative loads by file path" },
    { id: "gemfile", text: "Gemfile lists dependencies; Gemfile.lock records the exact resolved versions and sources" },
    { id: "exec", text: "bundle exec activates the locked bundle so the right gem versions load" },
    { id: "semver", text: "MAJOR.MINOR.PATCH means breaking, compatible features and fixes" },
    { id: "pessimistic", text: "~> 2.4 allows 2.x updates below 3.0; ~> 2.4.1 allows patch updates below 2.5" },
  ],

  misconceptions: [
    {
      id: "gemfile-lock-ignore",
      belief: "Gemfile.lock is a build artifact that can be ignored for applications",
      correction: "Applications commit the lock file so every machine and deployment uses the same versions. Libraries usually ship a gemspec and may omit it.",
    },
    {
      id: "exec-optional",
      belief: "bundle exec only changes the command name",
      correction: "It activates the bundle and its gem versions before running the command. Without it, RubyGems may pick a newer installed version.",
    },
    {
      id: "minor-safe",
      belief: "Any minor update is guaranteed safe",
      correction: "Semver promises backward compatible features when authors follow it. A lock file still makes the exact version explicit, and tests catch mistakes.",
    },
  ],

  sections: [
    {
      id: "require",
      title: "require and the load path",
      simpler: "$LOAD_PATH is the list of folders Ruby searches when you ask for a library by name. require looks there once and remembers what it loaded.",
      blocks: [
        text(
          "require-1",
          `\`require "json"\` searches \`$LOAD_PATH\` for a matching file and loads it. Calling require again with the same resolved path returns false and does not run the file twice.\n\nBundler manages the load path for gems. \`require_relative "../support/helper"\` skips the search and resolves from the current file, which is useful for your own code layout.\n\nA bare \`gem "name"\` in a script activates a gem's version but does not load its files; you still call require.`,
        ),
        {
          id: "require-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Two ways to load code",
          source: `require "json"
puts JSON.generate({ a: 1 })  # => {"a":1}

puts $LOAD_PATH.first          # => a path Bundler or Ruby added
puts require("json")           # => false, already loaded

# require_relative "../lib/my_app" loads a file next to this one`,
        },
        question(
          "q-require",
          "require",
          "What happens when require loads the same file a second time?",
          { no: "It returns false and skips execution", again: ["It runs the file again", "gemfile-lock-ignore"], error: "It raises LoadError" },
          "no",
          "Loaded features are recorded by resolved path.",
        ),
        question(
          "q-relative",
          "require",
          "Which call loads a file by its path relative to the current file?",
          { relative: "require_relative", plain: "require", load: "load" },
          "relative",
          "require_relative does not search $LOAD_PATH.",
        ),
      ],
    },
    {
      id: "gemfile",
      title: "Gemfile versus Gemfile.lock",
      simpler: "The Gemfile is a wish list. The lock file is the receipt that says exactly which versions were chosen on the day the list was resolved.",
      blocks: [
        text(
          "gemfile-1",
          `\`Gemfile\` declares groups and constraints: \`gem "rspec", "~> 3.13"\`. \`bundle install\` resolves those constraints and writes \`Gemfile.lock\` with exact versions and dependencies.\n\nOn later runs, Bundler uses the lock file so a patch release does not silently change your app. \`bundle update gemname\` deliberately moves that gem within its constraint.\n\nCommit the lock file for applications. A library gem normally declares dependencies in its gemspec and keeps its own lock out of the published package.`,
        ),
        {
          id: "gemfile-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Constraints in the Gemfile, exact versions in the lock",
          source: `# Gemfile
source "https://rubygems.org"

gem "rack", "~> 3.0"
gem "rspec", "~> 3.13", group: :test

# Gemfile.lock (excerpt)
#   rack (3.0.11)
#   rspec (3.13.0)
#   BUNDLED WITH
#     2.6.2`,
        },
        compare(
          "gemfile-compare",
          `gem "rack"`,
          `gem "rack", "~> 3.0"`,
          "The first accepts any future major version. The second keeps the app on the 3.x line until someone chooses an upgrade.",
        ),
        question(
          "q-lock",
          "gemfile",
          "What does Gemfile.lock record?",
          { exact: "Exact resolved versions and dependencies", wish: ["Only the gem names", "gemfile-lock-ignore"], cache: "Downloaded source code" },
          "exact",
          "That is what makes installs reproducible.",
        ),
        realCase(
          "gemfile-case",
          "The deploy that loaded a new gem version",
          "An app committed its Gemfile but not Gemfile.lock, and production installed a newer patch release overnight.",
          "A changed default argument broke one endpoint with no code deploy.",
          "Without a lock file, resolution happened again at deploy time and selected the newest matching version.",
          "The team committed Gemfile.lock and added bundle check to CI so installs match the recorded versions.",
        ),
      ],
    },
    {
      id: "exec",
      title: "bundle exec activates one truth",
      simpler: "Several versions of the same tool can be installed. bundle exec points the command at the exact version this project locked, like choosing the right key before opening the door.",
      blocks: [
        text(
          "exec-1",
          `\`bundle exec rspec\` runs rspec in the context of this project's bundle. Without it, the shell may find a globally installed rspec of a different version.\n\nA missing executable usually means the gem is in the wrong group or not installed for this Ruby. Run \`bundle install\` first, then \`bundle exec which rspec\` to see what will run.\n\nBundler also sets up the load path for the child process, so require resolves to locked gems.`,
        ),
        {
          id: "exec-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Checks you can run in a terminal",
          source: `bundle install
bundle check
bundle exec ruby -e 'puts Gem.loaded_specs["rack"]&.version'
bundle exec rspec
bundle update rack`,
        },
        question(
          "q-exec",
          "exec",
          "Why run tests with bundle exec?",
          { versions: "To activate the versions in Gemfile.lock", speed: ["To make tests faster", "exec-optional"], logs: "To write a log file" },
          "versions",
          "It also puts those gems on the load path.",
        ),
      ],
    },
    {
      id: "semver",
      title: "Semantic versioning and ~>",
      simpler: "A version number is a promise. The first number says a rewrite may break you, the second says new features were added safely, the third says bugs were fixed.",
      blocks: [
        text(
          "semver-1",
          `\`MAJOR.MINOR.PATCH\` means breaking changes, compatible features and fixes. A gem at 0.x is still unstable, so minor releases there may break things.\n\nBundler turns a requirement into a range. \`~> 2.4\` means at least 2.4 and less than 3.0. \`~> 2.4.1\` means at least 2.4.1 and less than 2.5. The extra digit narrows the range.\n\nRead release notes before a major update, and let the lock file make ordinary updates explicit rather than implicit.`,
        ),
        {
          id: "semver-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "What each requirement allows",
          source: `Gem::Requirement.new("~> 2.4").satisfied_by?(Gem::Version.new("2.9"))   # => true
Gem::Requirement.new("~> 2.4").satisfied_by?(Gem::Version.new("3.0"))   # => false
Gem::Requirement.new("~> 2.4.1").satisfied_by?(Gem::Version.new("2.4.9")) # => true
Gem::Requirement.new("~> 2.4.1").satisfied_by?(Gem::Version.new("2.5"))   # => false`,
        },
        question(
          "q-semver",
          "semver",
          "Which update is allowed by ~> 2.4?",
          { twonine: "2.9.0", three: ["3.0.0", "minor-safe"], two: "1.9.0" },
          "twonine",
          "~> 2.4 allows versions below 3.0.",
        ),
        question(
          "q-pessimistic",
          "pessimistic",
          "Which requirement allows only patch updates from 2.4.1?",
          { narrow: "~> 2.4.1", wide: "~> 2.4", exact: "= 2.4.1" },
          "narrow",
          "The third digit caps the range below 2.5.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "require for libraries by name and require_relative for local files",
      "Commit Gemfile.lock in applications",
      "bundle exec for every command that touches project gems",
      "bundle check in CI before running tests",
      "~> constraints to state the compatible range you support",
    ],
    avoid: [
      "Assuming the latest installed gem is the one the project uses",
      "Deleting the lock file to fix a conflict without understanding it",
      "Unpinned major upgrades during routine maintenance",
      "Calling gem activation and require as if they were the same step",
    ],
  },

  explain: {
    prompt: "Explain require and $LOAD_PATH, the difference between Gemfile and Gemfile.lock, why bundle exec matters, and how ~> relates to semver.",
    modelAnswer:
      "require loads a library once from $LOAD_PATH; require_relative loads a file by path. The Gemfile declares constraints, while Gemfile.lock records the exact versions Bundler resolved, so an application keeps the same gems on every machine and deploy. bundle exec activates that locked bundle before running a command, which prevents a globally installed version from being used. Semantic versioning makes MAJOR a breaking change, MINOR a compatible feature and PATCH a fix. The pessimistic operator ~> 2.4 allows 2.x below 3.0, while ~> 2.4.1 allows only patches below 2.5.",
  },

  reviewQuestions: [
    reviewQuestion("r-require", "require", "require returns false when:", { loaded: "The file was already loaded", missing: "The file is missing", empty: "The file is empty" }, "loaded", "It tracks resolved paths."),
    reviewQuestion("r-lock", "gemfile", "Gemfile.lock holds:", { exact: "Exact versions", wishes: "Only constraints", gems: "Gem source code" }, "exact", "Applications commit it."),
    reviewQuestion("r-exec", "exec", "bundle exec rspec uses:", { locked: "Locked gem versions", global: "The newest global version", random: "A random version" }, "locked", "It activates the bundle."),
    reviewQuestion("r-semver", "semver", "A breaking change requires a bump in:", { major: "MAJOR", minor: "MINOR", patch: "PATCH" }, "major", "That is the semver contract."),
    reviewQuestion("r-pess", "pessimistic", "~> 2.4.1 allows:", { patch: "Patch updates only", minor: "All 2.x versions", major: "Any version" }, "patch", "The third digit narrows the range."),
  ],

  summary: [
    "require loads by name from $LOAD_PATH once; require_relative loads by path",
    "Gemfile declares constraints; Gemfile.lock pins exact versions",
    "Applications commit Gemfile.lock for reproducibility",
    "bundle exec activates the locked bundle for a command",
    "Semver uses MAJOR for breaks, MINOR for features, PATCH for fixes",
    "~> 2.4 allows 2.x; ~> 2.4.1 allows patches below 2.5",
  ],

  sources: [
    { label: "Ruby docs: Kernel#require", url: "https://docs.ruby-lang.org/en/4.0/Kernel.html#method-i-require" },
    { label: "Bundler: Gemfile", url: "https://bundler.io/man/gemfile.5.html" },
    { label: "Bundler: bundle exec", url: "https://bundler.io/man/bundle-exec.1.html" },
    { label: "RubyGems: semantic versioning patterns", url: "https://guides.rubygems.org/patterns/#semantic-versioning" },
  ],
};
