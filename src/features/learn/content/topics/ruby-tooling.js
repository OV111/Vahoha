import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-tooling",
  title: "Ruby tooling: versions, REPLs, RuboCop and idiomatic code",
  mystery: "A script passes on your laptop and fails in CI with a syntax error. RuboCop then flags a line you copied from the docs. Nothing in the file changed. What are the tools actually checking?",
  minutes: 25,
  lang: "ruby",
  requires: ["ruby-object-model-basics"],

  shortAnswer:
    "rbenv chooses which Ruby interpreter a project sees, usually from .ruby-version. IRB ships with Ruby; Pry adds source browsing and debugging at a binding. RuboCop parses source and applies rules from .rubocop.yml without running the program. Idiomatic Ruby uses the language's own tools: each, map, predicate methods and keyword arguments.",

  ideas: [
    { id: "versions", text: "rbenv selects the interpreter and gem set through .ruby-version and PATH shims" },
    { id: "repl", text: "IRB ships with Ruby; Pry adds source browsing, ls and debugging from a binding" },
    { id: "rubocop", text: "RuboCop parses source and applies cops from .rubocop.yml; it does not execute the code" },
    { id: "idiom", text: "Idiomatic Ruby uses enumerable methods, predicate methods and keyword arguments" },
    { id: "repo-config", text: "Version and lint settings live in the repo so every machine sees the same rules" },
  ],

  misconceptions: [
    {
      id: "gem-changes-version",
      belief: "Installing a gem changes which Ruby version is active",
      correction: "Gems are libraries installed into one interpreter's gem home. rbenv chooses the interpreter; gem install only adds code to the selected one.",
    },
    {
      id: "rubocop-runs-code",
      belief: "RuboCop runs your code to find bugs",
      correction: "It parses the source and matches patterns. It catches many mistakes, but it cannot know runtime values; tests and a REPL do that.",
    },
    {
      id: "idiom-formatting",
      belief: "Idiomatic Ruby is only about indentation and formatting",
      correction: "It is about using the language's abstractions: each instead of a counted loop, methods ending in ?, keyword arguments and block-based APIs.",
    },
  ],

  sections: [
    {
      id: "versions",
      title: "Which Ruby actually runs",
      simpler:
        "A project has a label saying which kitchen it cooks in. A small dispatcher on your PATH reads that label and hands your command to the right kitchen.",
      blocks: [
        text(
          "ver-1",
          `rbenv does not replace Ruby. It puts a **shim** early on your PATH. When you type \`ruby\`, that shim reads \`.ruby-version\` from the current directory, walks up if needed, and forwards the command to the matching installed interpreter.\n\nTwo directories can therefore use two Ruby versions without environment variables in every shell. Gems are installed per version, so a missing gem after a version switch is normal.\n\nCommit \`.ruby-version\` and install the same version in CI. A version only written in a README is not a tool input.`,
        ),
        {
          id: "ver-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Ask the running interpreter, not the shell",
          source: `puts RUBY_VERSION                 # => "4.0.0"
puts RbConfig::CONFIG["ruby_version"]  # => "4.0.0"
puts Gem.path.first           # => the gem home of this Ruby

# rbenv local 4.0.0 writes .ruby-version in the current directory`,
        },
        question(
          "q-version",
          "versions",
          "A gem works locally but is missing in CI. What is the first thing to check?",
          {
            version: "Both machines select the same Ruby version and gem home",
            syntax: ["The gem source has a syntax error", "gem-changes-version"],
            path: "The README mentions the gem",
          },
          "version",
          "Gems are installed per interpreter; a different selected Ruby has a different gem home.",
        ),
      ],
    },
    {
      id: "repl",
      title: "IRB and Pry: asking the object directly",
      simpler:
        "A workbench where you can pick up an object, press its buttons and see the result immediately, instead of editing a file and waiting for a full run.",
      blocks: [
        text(
          "repl-1",
          `**IRB** is the interactive shell that ships with Ruby. Type an expression, see its value and the class of that value. It is enough for checking a method name or a coercion.\n\n**Pry** is a gem that adds navigation: \`ls\` shows methods, \`show-source\` prints a method's definition, and \`binding.pry\` drops you into the running program at that line. The binding is the important part — you get the real locals and real \`self\` of that moment.`,
        ),
        {
          id: "repl-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "A binding.pry opens a REPL with these locals in scope",
          source: `require "pry"

def price(total, tax_rate)
  binding.pry   # IRB/Pry prompt: total is 100, tax_rate is 0.2
  total * (1 + tax_rate)
end

price(100, 0.2)   # => 120.0`,
        },
        question(
          "q-binding",
          "repl",
          "What does binding.pry give you that a fresh IRB session does not?",
          {
            scope: "The current locals and self from inside the running method",
            speed: ["A faster parser", "idiom-formatting"],
            gems: "A different Ruby version",
          },
          "scope",
          "A binding captures the execution context at that exact line.",
        ),
      ],
    },
    {
      id: "rubocop",
      title: "RuboCop: a reader that never runs your code",
      simpler:
        "A proofreader who reads the page and compares it to a rulebook. It can spot a sentence that says the wrong thing, but it has never lived the story.",
      blocks: [
        text(
          "lint-1",
          `RuboCop parses your files and runs **cops** from \`.rubocop.yml\`. A cop is a rule such as "prefer \`each\` over a counted loop" or "avoid rescuing \`Exception\`". Running \`rubocop\` prints offenses with file and line numbers; \`rubocop -a\` can fix the safe ones.\n\nBecause it reads source, it cannot know which branch ran in production. It is a fast second reader, not a test suite. Keep the config in the repo, and enable a cop only when the team agrees with the rule.`,
        ),
        {
          id: "lint-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Same behavior, one shape the linter accepts",
          source: `names = ["Ada", "Grace"]

for i in 0...names.length   # offense: Style/For
  puts names[i]
end

names.each { |name| puts name }   # => Ada then Grace`,
        },
        compare(
          "lint-compare",
          `begin
  work
rescue Exception => e
  log(e)
end`,
          `begin
  work
rescue StandardError => e
  log(e)
end`,
          "Rescuing Exception also catches SystemExit and Interrupt, so Ctrl-C can be swallowed. StandardError is the normal default.",
        ),
        realCase(
          "lint-case",
          "The autocorrect that changed behavior",
          "A team ran rubocop -A on a large file just before a release.",
          "Two changes altered control flow, and one endpoint started returning nil instead of a value.",
          "The -A flag applies unsafe autocorrections; a cop can rewrite a guard clause into a form with different early-return behavior.",
          "They reverted the unsafe edits, kept safe corrections with -a, and ran the full test suite before merging.",
        ),
        question(
          "q-rubocop",
          "rubocop",
          "What does RuboCop check?",
          {
            source: "Source patterns against the configured cops",
            runtime: ["Runtime values while the program runs", "rubocop-runs-code"],
            network: "Network responses from production",
          },
          "source",
          "It parses files; it never executes the program.",
        ),
      ],
    },
    {
      id: "idiom",
      title: "Idiomatic Ruby and shared config",
      simpler:
        "Instead of translating a recipe from another language, you cook the way this kitchen is built: use its tools, name things the way it names them.",
      blocks: [
        text(
          "idiom-1",
          `Idiomatic code uses what the language already gives you. Iterate with \`each\`, transform with \`map\`, select with \`select\`. Name a true/false method with a trailing \`?\`, a command with a trailing \`!\` when it is dangerous. Pass options as keyword arguments so callers do not count positions.\n\nThese are not formatting rules. They make calls readable at the use site and they work with the block-based APIs of the standard library and gems.\n\nPut the rulebook in the repo: \`.ruby-version\`, \`.rubocop.yml\` and the Gemfile. A newcomer should get the same environment from a checkout.`,
        ),
        {
          id: "idiom-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Options read at the call site",
          source: `def fetch(path, retries: 2, verbose: false)
  puts path if verbose
  retries
end

puts fetch("/users")                    # => 2
puts fetch("/users", retries: 5)        # => 5
puts %w[Ada Grace].map(&:downcase)      # => ["ada", "grace"]
puts [].empty?                          # => true`,
        },
        question(
          "q-idiom",
          "idiom",
          "Which change makes this Ruby more idiomatic?",
          {
            keyword: "Replace a trailing options hash with keyword arguments",
            vars: ["Rename locals to shorter names", "idiom-formatting"],
            loop: "Replace each with a while loop",
          },
          "keyword",
          "Keyword arguments state the option name at the call site.",
        ),
        question(
          "q-config",
          "repo-config",
          "Where should the Ruby version and lint rules live?",
          {
            repo: "In files committed to the repository",
            head: ["In each developer's shell profile", "gem-changes-version"],
            chat: "In a message in the team chat",
          },
          "repo",
          "Tool settings must travel with the code, including into CI.",
        ),
        realCase(
          "idiom-case",
          "The options hash nobody could read",
          "A service method took one hash with seven optional keys.",
          "Callers passed misspelled keys, and the method silently used defaults.",
          "A hash accepts any key, so a typo never raised an error; positions and names were unchecked.",
          "The method moved to keyword arguments with explicit defaults, and unknown keywords now raise ArgumentError.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Commit .ruby-version so local and CI runs select the same interpreter",
      "Use IRB for a quick check and binding.pry when you need the real locals",
      "Run RuboCop in CI with a config the team owns",
      "Prefer each, map, predicate methods and keyword arguments",
    ],
    avoid: [
      "Trusting a README as the version setting; tools cannot read it",
      "rubocop -A on a large diff right before a release",
      "Treating a clean RuboCop run as proof the code works",
      "Translating loops and flags from another language into Ruby",
    ],
  },

  explain: {
    prompt: "Describe how rbenv chooses a Ruby, what a binding.pry session gives you, what RuboCop can and cannot check, and what idiomatic Ruby looks like.",
    modelAnswer:
      "rbenv puts a shim on PATH that reads .ruby-version and forwards ruby and gem commands to the matching installed interpreter, so gems are installed per version and CI must use the same file. IRB ships with Ruby and is good for checking values; Pry adds ls and show-source, and binding.pry opens a REPL at a line with the real locals and self. RuboCop parses source and applies cops from .rubocop.yml; it never runs the program, so it finds patterns and some mistakes but cannot replace tests. Idiomatic Ruby uses each, map, predicate methods ending in ?, bang methods for dangerous variants and keyword arguments so callers name their options. I keep .ruby-version, .rubocop.yml and the Gemfile in the repository so every machine gets the same setup.",
  },

  reviewQuestions: [
    reviewQuestion("r-shim", "versions", "How does rbenv choose an interpreter?", { file: "By reading .ruby-version from the directory tree", env: "By setting RUBY_VERSION", gem: "By the newest installed gem" }, "file", "The shim walks up to find the version file."),
    reviewQuestion("r-pry", "repl", "binding.pry gives access to:", { local: "The current method's locals and self", global: "Only global variables", source: "Only the source file" }, "local", "A binding captures that execution context."),
    reviewQuestion("r-cop", "rubocop", "RuboCop works by:", { parse: "Parsing source and matching configured cops", exec: "Executing every branch", debug: "Attaching to a running process" }, "parse", "That is why it is fast but cannot see runtime values."),
    reviewQuestion("r-options", "idiom", "Keyword arguments are preferred because:", { name: "Callers see the option name at the call site", short: "They are shorter than every alternative", type: "They add static types" }, "name", "They also reject unknown names."),
  ],

  summary: [
    "rbenv shims read .ruby-version and forward commands to the chosen interpreter",
    "Gems belong to one interpreter's gem home, so versions must match across machines",
    "IRB ships with Ruby; Pry adds source tools and binding.pry opens a live context",
    "RuboCop parses source and applies cops; it never executes the program",
    "Idiomatic Ruby uses enumerable methods, predicate methods and keyword arguments",
    "Keep version and lint settings in the repository",
  ],

  sources: [
    { label: "rbenv: official README", url: "https://github.com/rbenv/rbenv" },
    { label: "Ruby docs: IRB", url: "https://docs.ruby-lang.org/en/4.0/IRB.html" },
    { label: "Pry: official site", url: "https://pry.github.io/" },
    { label: "RuboCop: official docs", url: "https://docs.rubocop.org/rubocop/" },
  ],
};
