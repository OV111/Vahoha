import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-gem-publishing",
  title: "Gem structure, gemspec, rake release and gem push",
  mystery: "A gem installs locally but rubygems.org rejects the upload because the version already exists. A release workflow stores an API token in secrets. What files describe the gem, and what does a modern release actually push?",
  minutes: 25,
  lang: "ruby",
  requires: ["ruby-bundler", "ruby-tooling"],

  shortAnswer:
    "A gem is a folder with lib/, a version file and a gemspec. The gemspec declares name, version, authors, files, dependencies and required Ruby version. Bundler's rake release builds the .gem, tags the git version and pushes it to RubyGems. gem push uploads a built .gem directly. Trusted publishing uses short-lived OIDC tokens instead of stored API keys.",

  ideas: [
    { id: "structure", text: "A gem has lib/<name>.rb, a version constant and a .gemspec at the root" },
    { id: "gemspec", text: "The gemspec declares metadata, files, dependencies and required_ruby_version" },
    { id: "release", text: "rake release builds the gem, creates a git tag and pushes the .gem file" },
    { id: "push", text: "gem push uploads an already built .gem; the version must be new" },
    { id: "trusted", text: "Trusted publishing exchanges a GitHub OIDC identity for a short-lived RubyGems token" },
  ],

  misconceptions: [
    {
      id: "gemspec-gemfile",
      belief: "A published gem's dependencies come from its Gemfile",
      correction: "Consumers use the gemspec. Gemfile is for developing the gem; add runtime dependencies with add_dependency in the gemspec.",
    },
    {
      id: "version-reuse",
      belief: "Pushing the same version again updates a gem",
      correction: "RubyGems versions are immutable. Increment the version, build again and release that new version.",
    },
    {
      id: "token-secret",
      belief: "A long-lived API token in CI secrets is the only way to publish",
      correction: "RubyGems trusted publishing uses OIDC and short-lived tokens. Configure a trusted publisher and grant id-token: write in the workflow.",
    },
  ],

  sections: [
    {
      id: "structure",
      title: "The shape of a gem",
      simpler: "A gem is a small package with one main file, a place for the version number and a label that tells RubyGems what is inside.",
      blocks: [
        text(
          "structure-1",
          `A minimal gem has \`lib/my_gem.rb\`, \`lib/my_gem/version.rb\` and \`my_gem.gemspec\`. The main file requires the version and any other sources.\n\n\`bundle gem my_gem\` creates that layout, a Gemfile, a Rakefile and a git repository. Build the gem with \`gem build my_gem.gemspec\` and inspect the result with \`gem specification my_gem-0.1.0.gem\`.\n\nKeep generated files and secrets out of the gem. The gemspec's \`files\` list decides what ships.`,
        ),
        {
          id: "structure-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "The smallest useful layout",
          source: `# lib/my_gem/version.rb
module MyGem
  VERSION = "0.1.0"
end

# lib/my_gem.rb
require_relative "my_gem/version"

module MyGem
  def self.greet
    "hello from #{VERSION}"
  end
end

# Terminal:
#   gem build my_gem.gemspec
#   gem specification my_gem-0.1.0.gem files`,
        },
        question(
          "q-structure",
          "structure",
          "Where does a gem's main Ruby file normally live?",
          { lib: "lib/<gem_name>.rb", bin: ["bin/<gem_name>", "gemspec-gemfile"], spec: "In the gemspec" },
          "lib",
          "lib is on the load path when the gem is activated.",
        ),
      ],
    },
    {
      id: "gemspec",
      title: "The gemspec is the contract",
      simpler: "The gemspec is the label on the package. It says who made it, which version it is, which files count and which other packages it needs.",
      blocks: [
        text(
          "gemspec-1",
          `\`Gem::Specification.new\` declares the public contract. Consumers read it, not your Gemfile. Runtime dependencies use \`add_dependency\`; development tools use \`add_development_dependency\`.\n\n\`required_ruby_version\` tells installers which interpreters can run the gem. \`files\` should come from a tracked file list so forgotten or temporary files do not ship.\n\nA version constant in lib/ and the gemspec must agree. Read the constant in the gemspec instead of typing the number twice.`,
        ),
        {
          id: "gemspec-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "One source of truth for the version",
          source: `require_relative "lib/my_gem/version"

Gem::Specification.new do |spec|
  spec.name = "my_gem"
  spec.version = MyGem::VERSION
  spec.summary = "A small example gem"
  spec.authors = ["Example"]
  spec.email = ["dev@example.com"]
  spec.files = Dir["lib/**/*.rb", "LICENSE", "README.md"]
  spec.require_paths = ["lib"]
  spec.required_ruby_version = ">= 3.2"

  spec.add_dependency "json"
  spec.add_development_dependency "rspec", "~> 3.13"
end`,
        },
        question(
          "q-gemspec",
          "gemspec",
          "Where should a published gem declare its runtime dependencies?",
          { spec: "In the gemspec with add_dependency", gemfile: ["In the Gemfile", "gemspec-gemfile"], readme: "In the README" },
          "spec",
          "Consumers never read your development Gemfile.",
        ),
        realCase(
          "gemspec-case",
          "The gem that worked only on the author's machine",
          "A gem used a helper gem in its tests but did not list it as a development dependency.",
          "Contributors could run the test suite only after reading the author's Gemfile and installing the helper by hand.",
          "The development dependency existed in the local Gemfile but not in the gemspec that contributors checked out.",
          "The helper moved into add_development_dependency, and CI now installs from the gemspec with no extra step.",
        ),
      ],
    },
    {
      id: "release",
      title: "rake release and gem push",
      simpler: "One command packages, tags and uploads. The other only uploads a package you already built.",
      blocks: [
        text(
          "release-1",
          `\`bundle exec rake release\` runs the release tasks: build the .gem, create a git tag for the version, push the tag and upload the gem. It checks that the working tree is clean first.\n\n\`gem build my_gem.gemspec\` then \`gem push my_gem-0.1.0.gem\` does the build and upload manually, without the git tag.\n\nRubyGems versions are immutable. If a version already exists, bump \`VERSION\`, rebuild and release again. Never try to overwrite a published version.`,
        ),
        {
          id: "release-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Release paths",
          source: `# Bundler release task
bundle exec rake release

# Manual build and upload
gem build my_gem.gemspec
gem push my_gem-0.1.1.gem

# Check a built package before uploading
gem specification my_gem-0.1.1.gem files`,
        },
        compare(
          "release-compare",
          `gem push my_gem-0.1.0.gem`,
          `bundle exec rake release`,
          "gem push only uploads an existing file. rake release also builds it and creates the version tag in git.",
        ),
        question(
          "q-release",
          "release",
          "A version is already on RubyGems. What is the correct next step?",
          { bump: "Increment the version and build again", overwrite: ["Push the same file again", "version-reuse"], rename: "Rename the gem" },
          "bump",
          "Published versions cannot be replaced.",
        ),
      ],
    },
    {
      id: "trusted",
      title: "Trusted publishing instead of stored tokens",
      simpler: "CI proves who it is with a short-lived badge issued for that one run. There is no permanent password sitting in repository settings to steal.",
      blocks: [
        text(
          "trusted-1",
          `Trusted publishing uses OpenID Connect. GitHub Actions requests an identity token, RubyGems verifies the repository and workflow, and exchanges it for a short-lived API token scoped to that gem.\n\nConfigure a trusted publisher on RubyGems with the owner, repository, workflow filename and an optional environment. The workflow needs \`id-token: write\`; \`contents: write\` is needed when rake release pushes the git tag.\n\nThis replaces long-lived API tokens in repository secrets. Pin release actions to a commit SHA when you want supply-chain protection against a moved tag.`,
        ),
        {
          id: "trusted-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Workflow permissions for a release job",
          source: `# .github/workflows/release.yml (YAML, shown as Ruby comments)
# on:
#   push:
#     tags: ["v*"]
# jobs:
#   release:
#     permissions:
#       id-token: write
#       contents: write
#     steps:
#       - uses: actions/checkout@v5
#       - uses: ruby/setup-ruby@v1
#       - uses: rubygems/release-gem@v1`,
        },
        question(
          "q-trusted",
          "trusted",
          "What permission lets GitHub Actions prove its identity to RubyGems?",
          { idtoken: "id-token: write", contents: ["contents: write", "token-secret"], packages: "packages: read" },
          "idtoken",
          "The OIDC token is exchanged for a short-lived RubyGems token.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "bundle gem to start a conventional gem layout",
      "A gemspec as the single source of dependency metadata",
      "rake release for a full tagged release",
      "gem build and gem push when you need manual control",
      "Trusted publishing for CI releases",
    ],
    avoid: [
      "Listing runtime dependencies only in the Gemfile",
      "Reusing a version that is already published",
      "Storing long-lived RubyGems tokens when OIDC is available",
      "Including temporary files through a broad files glob",
    ],
  },

  explain: {
    prompt: "Describe a gem's file layout, what a gemspec declares, how rake release differs from gem push, and what trusted publishing changes.",
    modelAnswer:
      "A gem has lib/<name>.rb, a version file and a .gemspec at the root; bundle gem generates this. The gemspec declares name, version, files, dependencies, required Ruby version and authors, and consumers read it rather than the development Gemfile. rake release builds the package, creates a git tag, pushes it and uploads the gem; gem push only uploads a .gem you already built. RubyGems versions are immutable, so a new release needs a new version. Trusted publishing uses OIDC: a GitHub Actions job with id-token: write gets a short-lived token scoped to the gem, which removes the need to store a long-lived API token.",
  },

  reviewQuestions: [
    reviewQuestion("r-layout", "structure", "The version constant usually lives in:", { lib: "lib/<gem>/version.rb", root: "The Gemfile", ci: "A workflow" }, "lib", "The gemspec reads it from there."),
    reviewQuestion("r-spec", "gemspec", "Runtime dependencies belong in:", { spec: "add_dependency in the gemspec", gemfile: "The Gemfile", readme: "The README" }, "spec", "Consumers read the gemspec."),
    reviewQuestion("r-release", "release", "rake release also:", { tag: "Creates a git tag", cache: "Clears the gem cache", db: "Creates a database" }, "tag", "gem push alone does not tag."),
    reviewQuestion("r-version", "push", "RubyGems versions are:", { immutable: "Immutable", editable: "Editable", temporary: "Temporary" }, "immutable", "Increment the version before a new push."),
    reviewQuestion("r-oidc", "trusted", "Trusted publishing relies on:", { oidc: "Short-lived OIDC tokens", secret: "A stored API password", ssh: "An SSH key" }, "oidc", "The workflow needs id-token: write."),
  ],

  summary: [
    "A gem has lib/, a version file and a .gemspec",
    "The gemspec declares files, metadata, dependencies and required Ruby version",
    "rake release builds, tags and uploads; gem push only uploads",
    "RubyGems versions are immutable",
    "Trusted publishing uses short-lived OIDC tokens instead of stored API keys",
    "Pin release actions to a commit SHA for supply-chain safety",
  ],

  sources: [
    { label: "Bundler: creating a gem", url: "https://bundler.io/guides/creating_gem.html" },
    { label: "RubyGems: publishing", url: "https://guides.rubygems.org/publishing/" },
    { label: "RubyGems: trusted publishing", url: "https://guides.rubygems.org/trusted-publishing/" },
    { label: "RubyGems: gem specification patterns", url: "https://guides.rubygems.org/specification-reference/" },
  ],
};
