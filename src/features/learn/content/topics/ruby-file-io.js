import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ruby-file-io",
  title: "File I/O: IO, StringIO, File helpers and Pathname",
  mystery: "One object reads from a socket, another from a file, and a third from memory. They all answer read and each_line. A path joins itself without string concatenation. What are the real classes behind those calls?",
  minutes: 25,
  lang: "ruby",
  requires: ["ruby-object-model-basics", "ruby-hashes"],

  shortAnswer:
    "IO is the base class for byte streams; File and Socket inherit from it. StringIO is a separate in-memory stream with a similar API, available after require 'stringio'. File.read and File.write are one-call helpers; File.foreach streams lines without loading the file. Pathname wraps a path and gives you join, exist?, read and write as object methods.",

  ideas: [
    { id: "io", text: "IO is the stream base class; File is a subclass, so file handles share read, write and close" },
    { id: "blocks", text: "File.open with a block closes the handle automatically at the end" },
    { id: "stringio", text: "StringIO gives stream methods over an in-memory string after require 'stringio'" },
    { id: "helpers", text: "File.read, File.write and File.foreach cover whole-file and line-by-line work" },
    { id: "pathname", text: "Pathname makes path operations object methods: join, exist?, read, write and each_line" },
  ],

  misconceptions: [
    {
      id: "stringio-subclass",
      belief: "StringIO is a subclass of IO for strings",
      correction: "It is a separate class with a compatible stream API. Duck typing is what lets the same code use both.",
    },
    {
      id: "read-all",
      belief: "File.foreach loads the whole file into an array first",
      correction: "It yields one line at a time. File.readlines builds an array; use it only when the file is small.",
    },
    {
      id: "path-string",
      belief: "Pathname is just a string with a different name",
      correction: "It is an object with path-aware operations. path.join('config.yml') handles separators without manual string work.",
    },
  ],

  sections: [
    {
      id: "io",
      title: "IO is the stream shape",
      simpler: "A stream is a pipe with a read end and a write end. Files, sockets and pipes all behave like that pipe, so the same verbs work on each one.",
      blocks: [
        text(
          "io-1",
          `\`IO\` is the base class for readable and writable streams. \`File < IO\`, so a file handle has \`read\`, \`each_line\`, \`write\`, \`flush\` and \`close\`.\n\nOpen a file with a block and Ruby closes it when the block ends, even if the body raised. A bare \`File.open\` returns a handle you must close yourself.\n\nStreams have a position. \`read\` moves it forward; \`rewind\` returns it to the start.`,
        ),
        {
          id: "io-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Block form closes the handle",
          source: `File.write("notes.txt", "first\\nsecond\\n")

File.open("notes.txt", "r") do |file|
  puts file.class        # => File
  puts file.readline     # => "first\\n"
  puts file.read         # => "second\\n"
end
# file is closed here

puts File.open("notes.txt", &:read).lines.length  # => 2`,
        },
        question(
          "q-io",
          "io",
          "What is the relationship between File and IO?",
          { subclass: "File inherits from IO", same: ["They are unrelated", "stringio-subclass"], wrapper: "IO wraps File" },
          "subclass",
          "That is why file handles share stream methods.",
        ),
      ],
    },
    {
      id: "stringio",
      title: "StringIO for in-memory streams",
      simpler: "A pretend pipe made of string. Code that expects a stream can write into it or read from it without touching the disk.",
      blocks: [
        text(
          "stringio-1",
          `\`require "stringio"\` adds \`StringIO\`. It is not a subclass of IO, but it answers \`read\`, \`write\`, \`each_line\`, \`rewind\` and \`string\`.\n\nUse it in tests and libraries that accept an IO: pass a StringIO instead of a real file and no disk access happens.\n\nTo read from a string, create \`StringIO.new(text)\`. To capture output, create an empty one, pass it as \`$stdout\` with care, then read \`io.string\`.`,
        ),
        {
          id: "stringio-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "The same stream verbs, no file",
          source: `require "stringio"

input = StringIO.new("a\\nb\\n")
puts input.each_line.to_a.inspect  # => ["a\\n", "b\\n"]

output = StringIO.new
output.write("saved")
output.rewind
puts output.read          # => "saved"
puts output.string        # => "saved"`,
        },
        question(
          "q-stringio",
          "stringio",
          "Why can a library accept StringIO where it expects an IO?",
          { duck: "It implements the same stream methods", subclass: ["It inherits from IO", "stringio-subclass"], magic: "Ruby converts it automatically" },
          "duck",
          "Duck typing, not inheritance, makes the swap work.",
        ),
      ],
    },
    {
      id: "helpers",
      title: "One-call helpers and line streaming",
      simpler: "read is like carrying the whole box home. foreach is like taking one item off the truck at a time and setting it down before grabbing the next.",
      blocks: [
        text(
          "helpers-1",
          `\`File.read(path)\` returns the whole file as a String. \`File.write(path, text)\` replaces the file contents. \`File.foreach(path) { |line| ... }\` yields lines one at a time without keeping an array.\n\n\`File.readlines(path)\` does build an array, so it is easy to use but expensive on large files. Choose foreach for logs and exports.\n\nAll of these accept an encoding. Ruby strings carry an encoding, and reading bytes as the wrong one can produce invalid characters.`,
        ),
        {
          id: "helpers-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Whole file versus streamed lines",
          source: `File.write("scores.txt", "10\\n20\\n30\\n")

puts File.read("scores.txt").class   # => String
puts File.readlines("scores.txt").class  # => Array

total = 0
File.foreach("scores.txt") { |line| total += line.to_i }
puts total   # => 60

File.open("scores.txt", "a") { |f| f.puts("40") }`,
        },
        compare(
          "helpers-compare",
          `File.readlines("huge.log").each { |line| process(line) }`,
          `File.foreach("huge.log") { |line| process(line) }`,
          "The first holds the entire log in memory. The second yields one line at a time.",
        ),
        question(
          "q-foreach",
          "helpers",
          "Which method streams a large file line by line?",
          { foreach: "File.foreach", readlines: ["File.readlines", "read-all"], read: "File.read" },
          "foreach",
          "It yields lines without building an array.",
        ),
        realCase(
          "helpers-case",
          "The log parser that filled the disk",
          "An import job read a 4 GB log with File.readlines before filtering it.",
          "The process was killed for memory use halfway through the nightly run.",
          "readlines builds an array of every line; the filter only needed one line at a time.",
          "The job changed to File.foreach and now keeps only the matching lines in a small buffer.",
        ),
      ],
    },
    {
      id: "pathname",
      title: "Pathname treats paths as objects",
      simpler: "A path is not just text: it has a parent, an extension and rules about separators. Pathname knows those rules so you do not have to spell them out.",
      blocks: [
        text(
          "pathname-1",
          `\`require "pathname"\` adds \`Pathname\`. \`Pathname.new("/data") + "users.csv"\` returns a new path with the right separator, and \`root.join("users", "report.csv")\` works the same way.\n\nPathname also delegates stream helpers: \`path.read\`, \`path.write(text)\` and \`path.each_line\`. Predicates such as \`exist?\`, \`file?\` and \`directory?\` read naturally.\n\nUse the object when a path travels through several methods. Plain strings are fine for a one-off literal.`,
        ),
        {
          id: "pathname-code",
          type: "code",
          lang: "ruby",
          runnable: false,
          caption: "Path operations without string gluing",
          source: `require "pathname"

root = Pathname.new("/tmp/app")
report = root.join("reports", "today.csv")
puts report.to_s              # => "/tmp/app/reports/today.csv"
puts report.extname           # => ".csv"
puts report.dirname.to_s      # => "/tmp/app/reports"

Pathname.new("/tmp/app").mkpath
Pathname.new("/tmp/app/ok.txt").write("done")
puts Pathname.new("/tmp/app/ok.txt").read  # => "done"`,
        },
        question(
          "q-path",
          "pathname",
          "What does Pathname#join give you over string concatenation?",
          { separators: "Correct separators and path-aware operations", speed: ["Faster disk access", "path-string"], encoding: "Automatic encryption" },
          "separators",
          "It builds a path object, not a guessed string.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "File.open with a block so handles close automatically",
      "StringIO when a library needs an IO but no file should be touched",
      "File.read and File.write for small whole-file work",
      "File.foreach for large line-based files",
      "Pathname when paths are passed between methods",
    ],
    avoid: [
      "readlines on a file you only need to scan once",
      "File.open without a block when a block will do",
      "Assuming StringIO inherits from IO",
      "Building paths by concatenating strings with slashes",
    ],
  },

  explain: {
    prompt: "Explain the IO and File relationship, why StringIO works despite not inheriting from IO, when to use File.foreach, and what Pathname adds.",
    modelAnswer:
      "IO is the base stream class with read, write and close; File inherits from it, so file handles are IO objects. A block passed to File.open closes the handle even on an exception. StringIO is a separate class that implements the same stream methods, so duck typing lets the same code use it without touching disk. File.read returns the whole file, File.write replaces it, and File.foreach yields lines one at a time; readlines builds an array and should stay for small files. Pathname wraps a path and gives me join, extname, exist?, read and write as object methods instead of string manipulation.",
  },

  reviewQuestions: [
    reviewQuestion("r-io", "io", "File is a subclass of:", { io: "IO", stringio: "StringIO", path: "Pathname" }, "io", "Stream methods come from IO."),
    reviewQuestion("r-block", "io", "File.open with a block:", { closes: "Closes the handle at the end", leaks: "Leaves it open", fails: "Cannot write" }, "closes", "This also happens after an exception."),
    reviewQuestion("r-stringio", "stringio", "StringIO works where IO is expected because of:", { duck: "Matching stream methods", inherit: "Inheritance", convert: "Automatic conversion" }, "duck", "It is not an IO subclass."),
    reviewQuestion("r-lines", "helpers", "For a very large log, prefer:", { foreach: "File.foreach", readlines: "File.readlines", read: "File.read" }, "foreach", "It yields one line at a time."),
    reviewQuestion("r-path", "pathname", "Pathname#join:", { path: "Builds a path object", str: "Concatenates raw strings", net: "Opens a connection" }, "path", "It handles separators for you."),
  ],

  summary: [
    "IO is the stream base class and File inherits from it",
    "File.open with a block closes the handle on every path",
    "StringIO is a separate class with a compatible stream API",
    "File.read and File.write work on whole files; File.foreach streams lines",
    "File.readlines builds an array and is costly on large files",
    "Pathname gives path operations as object methods",
  ],

  sources: [
    { label: "Ruby docs: IO", url: "https://docs.ruby-lang.org/en/4.0/IO.html" },
    { label: "Ruby docs: File", url: "https://docs.ruby-lang.org/en/4.0/File.html" },
    { label: "Ruby docs: StringIO", url: "https://docs.ruby-lang.org/en/4.0/StringIO.html" },
    { label: "Ruby docs: Pathname", url: "https://docs.ruby-lang.org/en/4.0/Pathname.html" },
  ],
};
