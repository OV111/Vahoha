import { text, question, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, source, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable: false,
  ...(caption ? { caption } : {}),
});

const jsModel = (id, caption, source, output) => ({
  id,
  type: "code",
  lang: "js",
  runnable: true,
  caption,
  source,
  output,
});

const terminal = (id, title, steps, expect) => ({ id, type: "terminal", title, steps, expect });

export default {
  topicId: "c-make",
  title: "C Makefiles: rules, targets, prerequisites, variables",
  mystery:
    "You add a new .c file and run make — but the old objects aren't rebuilt even though they all include the new header. The build 'succeeds' with stale objects and the bug only shows in production. What does make check, and why didn't it know the header changed?",
  minutes: 30,
  lang: "c",
  requires: ["c-compilation", "c-tooling"],

  shortAnswer:
    "Make rebuilds a target when any prerequisite is newer than the target's timestamp. Rules map targets to prerequisites and recipes; pattern rules (%.o: %.c) handle every file. Automatic variables ($@, $<, $^, $?) keep recipes generic. The catch: make only knows dependencies you declare — -MMD generates .d files listing header dependencies so editing a .h rebuilds the right objects.",

  ideas: [
    { id: "rules-prereq", text: "Target: prerequisites — make rebuilds when any prerequisite is newer than the target" },
    { id: "pattern-rules", text: "%.o: %.c pattern rules handle every source file with one rule" },
    { id: "auto-vars", text: "$@ target, $< first prerequisite, $^ all prerequisites, $? newer prerequisites" },
    { id: "mmd-deps", text: "-MMD writes .d files of header dependencies — without them make can't see .h changes" },
    { id: "phony", text: ".PHONY marks targets that aren't files (clean, all) so they always run" },
  ],

  misconceptions: [
    {
      id: "make-all",
      belief: "make rebuilds everything every time",
      correction: "Make rebuilds only targets whose prerequisites are newer — it's incremental by timestamp comparison.",
    },
    {
      id: "headers-auto",
      belief: "Make automatically knows .c files depend on .h files",
      correction: "Make only knows declared prerequisites — header deps need -MMD-generated .d files or manual -include.",
    },
    {
      id: "phony-optional",
      belief: ".PHONY is optional decoration",
      correction: "Without .PHONY, a file named 'clean' would make the clean target 'up to date' and skip the recipe.",
    },
    {
      id: "vars-shell",
      belief: "Makefile variables work like shell variables",
      correction: "Make variables are make's own — expanded by make, not the shell. $$ escapes to a literal $ for the recipe's shell.",
    },
  ],

  sections: [
    {
      id: "basics",
      title: "Rules and timestamps",
      simpler: "Make is a timestamp-checking robot: for each target it asks 'is anything I depend on newer than me?' If yes, redo the recipe; if no, skip. You describe the dependencies; it figures out the order.",
      blocks: [
        text(
          "basic-text",
          "A rule has a target, prerequisites, and a recipe: target: prereq1 prereq2 / TAB recipe. Make builds prerequisites first, then checks if the target is older than any of them — if so it runs the recipe. Files are the default currency: 'app: main.o util.o' means app depends on those objects. The first target in the file is the default goal. Recipes run in the shell, one line at a time.",
        ),
        code(
          "basic-code",
          "makefile",
          `app: main.o util.o
\t$(CC) -o $@ $^ $(LDFLAGS)

main.o: main.c main.h
\t$(CC) $(CFLAGS) -c $< -o $@

util.o: util.c main.h
\t$(CC) $(CFLAGS) -c $< -o $@`,
          "Explicit rules — every dependency listed",
        ),
        jsModel(
          "basic-model",
          "Make's timestamp rule",
          `// Model: rebuild target if any prerequisite is newer.
const files = { "main.c": 100, "main.h": 150, "main.o": 180, "app": 200 };
function isStale(target, prereqs) {
  return prereqs.some((p) => files[p] > files[target]);
}
console.log(["main.o stale?", isStale("main.o", ["main.c", "main.h"])].join(" "));
console.log(["app stale?", isStale("app", ["main.o"])].join(" "));
// touch main.h -> 190: main.o(180) < 190 -> rebuild, then app rebuilds
files["main.h"] = 190;
console.log(["after touch main.h: main.o stale?", isStale("main.o", ["main.c", "main.h"])].join(" "));`,
          ["main.o stale? false", "app stale? false", "after touch main.h: main.o stale? true"],
        ),
        question(
          "q-stale",
          "rules-prereq",
          "Make rebuilds a target when…",
          { always: "Every time", newer: "Any prerequisite has a newer timestamp than the target", clean: "After make clean", manual: "Only with -B" },
          "newer",
          "Make compares timestamps: prerequisite newer than target means the target is stale.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-default",
          "rules-prereq",
          "The default goal is…",
          { last: "The last target", first: "The first target in the Makefile", all: "All targets", none: "None" },
          "first",
          "Make builds the first target unless you name another — put your main binary first.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "patterns-vars",
      title: "Pattern rules and variables",
      simpler: "Pattern rules are the assembly line — %.o: %.c says 'for any .o, its recipe is compile the matching .c'. Automatic variables are the conveyor belt's hands: $@ is the product, $< is the ingredient.",
      blocks: [
        text(
          "pat-text",
          "Pattern rules use % as a wildcard: %.o: %.c compiles any .c to .o. Automatic variables inside recipes: $@ = the target being built, $< = the first prerequisite, $^ = all prerequisites, $? = prerequisites newer than target, $(@D)/$(@F) = target's dir/file. Variables (CC = gcc) are make-expanded before the shell sees them; $$ becomes a literal $ for shell use. .PHONY targets (clean) aren't files and always run.",
        ),
        code(
          "pat-code",
          "makefile",
          `CC = gcc
CFLAGS = -std=c17 -Wall -Wextra -g
SRCS = main.c util.c parse.c
OBJS = $(SRCS:.c=.o)

app: $(OBJS)
\t$(CC) $(CFLAGS) -o $@ $^ -lm

%.o: %.c
\t$(CC) $(CFLAGS) -MMD -c $< -o $@

.PHONY: clean
clean:
\trm -f app $(OBJS) *.d

-include $(OBJS:.o=.d)`,
          "A real Makefile in 15 lines",
        ),
        jsModel(
          "pat-model",
          "Automatic variables expanded",
          `// Model: $@ target, $< first prereq, $^ all prereqs.
function expand(rule, target, prereqs) {
  return rule
    .replaceAll("$(CC)", "gcc")
    .replaceAll("$@", target)
    .replaceAll("$<", prereqs[0])
    .replaceAll("$^", prereqs.join(" "));
}
console.log(expand("$(CC) -o $@ $^ -lm", "app", ["main.o", "util.o"]));
console.log(expand("$(CC) -c $< -o $@", "main.o", ["main.c"]));
// $(SRCS:.c=.o) substitution:
const srcs = ["main.c", "util.c", "parse.c"];
console.log(["objs:", srcs.map((s) => s.replace(/\\.c$/, ".o")).join(" ")].join(" "));`,
          ["gcc -o app main.o util.o -lm", "gcc -c main.c -o main.o", "objs: main.o util.o parse.o"],
        ),
        question(
          "q-auto",
          "auto-vars",
          "$< in a recipe refers to…",
          { target: "The target", first: "The first prerequisite", all: "All prerequisites", dir: "The directory" },
          "first",
          "$< is the first prerequisite — the one file you're compiling in a %.o: %.c rule.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-pattern",
          "pattern-rules",
          "%.o: %.c means…",
          { literal: "A file literally named %.o", any: "Any .o target is built from the matching .c", none: "Nothing", error: "Syntax error" },
          "any",
          "% is the wildcard — make applies this rule to every .o/.c pair automatically.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-phony",
          "phony",
          "Why mark clean as .PHONY?",
          { style: "Style", file: "So a file named 'clean' doesn't make the target look up-to-date", speed: "Speed", std: "Required" },
          "file",
          ".PHONY tells make the target isn't a real file — it always runs regardless of timestamps or same-named files.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "mmd",
      title: "Header dependencies with -MMD",
      simpler: "Make only rebuilds what you tell it about. If main.c includes util.h and you edit util.h, make doesn't know main.o depends on it — unless you generate the dependency list. -MMD writes a .d file listing every header each .o uses.",
      blocks: [
        text(
          "mmd-text",
          "The problem: 'main.o: main.c' doesn't mention main.h — edit main.h and make sees main.o as up-to-date, linking stale code. The fix: compile with -MMD (or -MD) so gcc writes main.d containing 'main.o: main.c main.h ...'. Then '-include *.d' (or $(OBJS:.o=.d)) makes make read those deps. -MMD excludes system headers (use -MD for all). This is the difference between 'make works' and 'make is correct'.",
        ),
        code(
          "mmd-code",
          "makefile",
          `%.o: %.c
\t$(CC) $(CFLAGS) -MMD -c $< -o $@

# gcc generates main.d alongside main.o:
# main.o: main.c main.h util.h

-include $(OBJS:.o=.d)   # teach make the header deps`,
          "Generating dependency files",
        ),
        terminal(
          "mmd-terminal",
          "See it work",
          [
            "make                    # builds with .d files",
            "touch util.h && make    # rebuilds every .o that includes util.h",
            "cat main.d              # shows: main.o: main.c main.h util.h",
          ],
          "Without -MMD, touch util.h rebuilds nothing — the classic stale-build bug",
        ),
        realCase(
          "mmd-case",
          "The header that didn't trigger a rebuild",
          "A shared header gains a new struct field; make rebuilds only the .c that 'owns' it.",
          "Other files using the old layout link fine but crash — they were compiled against the stale header.",
          "Make didn't know those .o files depended on the header — no .d files were generated.",
          "Add -MMD to CFLAGS and -include the .d files; every header edit now rebuilds all dependents.",
        ),
        jsModel(
          "mmd-model",
          "Dependency graph from .d files",
          `// Model: .d files add header edges to the dep graph.
const deps = {
  "main.o": ["main.c", "main.h"],
  "util.o": ["util.c", "main.h", "util.h"],
};
const times = { "main.c": 100, "main.h": 150, "util.h": 200, "main.o": 180, "util.o": 190 };
// edit util.h -> 250
for (const [target, prereqs] of Object.entries(deps)) {
  const stale = prereqs.some((p) => times[p] > times[target]);
  console.log(target + " rebuilds: " + (stale ? "yes" : "no"));
}
console.log("without .d files, util.h wouldn't appear in any prereq list");`,
          ["main.o rebuilds: no", "util.o rebuilds: yes", "without .d files, util.h wouldn't appear in any prereq list"],
        ),
        question(
          "q-mmd",
          "mmd-deps",
          "-MMD makes the compiler…",
          { dep: "Write a .d file listing the headers each object depends on", obj: "Build objects only", merge: "Merge files", debug: "Enable debug info" },
          "dep",
          "-MMD generates make-style dependency files so header edits trigger rebuilds of dependents.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-why-stale",
          "mmd-deps",
          "Without .d files, editing a .h file…",
          { rebuild: "Rebuilds everything", stale: "May not rebuild dependent .o files — they look up-to-date", clean: "Runs make clean", err: "Errors" },
          "stale",
          "Make only knows declared deps; without .d files it can't see header dependencies and links stale objects.",
          { kind: "predict", difficulty: 2 },
        ),
      ],
    },
    {
      id: "advanced",
      title: "Makefiles that scale",
      simpler: "Real Makefiles use variables for everything, pattern rules for every file type, and include generated deps — so adding a file means adding it to SRCS, nothing else.",
      blocks: [
        text(
          "adv-text",
          "Scalable Makefile habits: collect sources in a variable (SRCS = $(wildcard src/*.c)) so new files are picked up automatically; derive objects with substitution ($(SRCS:.c=.o)); use CFLAGS/CPPFLAGS/LDFLAGS consistently; mark phony targets; include .d files. wildcards and shell functions ($(shell ...)) exist but keep them minimal — explicit lists are easier to debug. For bigger projects, CMake generates this for you (next topic).",
        ),
        code(
          "adv-code",
          "makefile",
          `CC = gcc
CFLAGS = -std=c17 -Wall -Wextra -O2 -MMD
CPPFLAGS = -Isrc -Iinclude
LDLIBS = -lm

SRCS = $(wildcard src/*.c)
OBJS = $(SRCS:src/%.c=build/%.o)

app: $(OBJS)
\t$(CC) $(CFLAGS) -o $@ $^ $(LDLIBS)

build/%.o: src/%.c
\t$(CC) $(CFLAGS) $(CPPFLAGS) -c $< -o $@

.PHONY: all clean test
all: app
test: app
\t./app --test
clean:
\trm -rf build app

-include $(OBJS:.o=.d)`,
          "Directory-aware Makefile",
        ),
        jsModel(
          "adv-model",
          "wildcard + substitution as code",
          `const fs = ["src/main.c", "src/util.c", "src/parse.c", "src/README.md"];
const srcs = fs.filter((f) => f.endsWith(".c"));         // $(wildcard src/*.c)
const objs = srcs.map((s) => s.replace("src/", "build/").replace(/\\.c$/, ".o"));
console.log(["SRCS:", srcs.join(", ")].join(" "));
console.log(["OBJS:", objs.join(", ")].join(" "));
// new file appears automatically — no Makefile edit needed`,
          ["SRCS: src/main.c, src/util.c, src/parse.c", "OBJS: build/main.o, build/util.o, build/parse.o"],
        ),
        realCase(
          "adv-case",
          "The Makefile nobody could read",
          "A 500-line Makefile hardcodes every object file and rule; adding a source means editing three places.",
          "New files get forgotten in one list — they compile but aren't linked, or link but don't get flags.",
          "Manual lists drift out of sync; the build 'works' until someone adds a file and misses a spot.",
          "Switch to wildcard sources + derived objects + one pattern rule — one place to add files, none to forget.",
        ),
        question(
          "q-wildcard",
          "pattern-rules",
          "$(wildcard src/*.c) lets you…",
          { manual: "List files manually", auto: "Pick up new .c files automatically without editing the Makefile", fast: "Compile faster", none: "Nothing" },
          "auto",
          "wildcard expands to matching files at parse time — new sources are included without Makefile changes.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-subst",
          "auto-vars",
          "$(SRCS:.c=.o) does…",
          { copy: "Copies files", subst: "Substitutes .c→.o in each word — derives object list from source list", rename: "Renames files", none: "Nothing" },
          "subst",
          "The substitution reference transforms each word — src list becomes obj list with one expression.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Every C project — a Makefile is the minimum build system",
      "Debugging stale builds — check .d files and prerequisites",
      "Adding files — wildcard sources + derived objects scale",
    ],
    avoid: [
      "Hand-maintained object lists — they drift and cause stale builds",
      "Complex Makefile logic — that's what CMake is for",
      "Assuming make sees header deps — it doesn't without -MMD",
    ],
  },

  explain: {
    prompt: "Explain how make decides what to rebuild, the role of pattern rules and automatic variables, and why -MMD matters.",
    modelAnswer:
      "Make rebuilds a target when any prerequisite's timestamp is newer than the target's — it's purely timestamp-driven. Rules map targets to prerequisites with recipes; pattern rules (%.o: %.c) generalize to every file pair, and automatic variables ($@ target, $< first prereq, $^ all prereqs) keep recipes generic. The critical gap: make doesn't know .c files depend on .h files unless told — -MMD makes gcc emit .d dependency files listing headers, and -include loads them so header edits rebuild dependents. Without it you get stale objects and 'works on my machine' bugs.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-stale",
      "rules-prereq",
      "Make rebuilds when…",
      { always: "Always", newer: "A prerequisite is newer than the target", clean: "After clean", manual: "With -B" },
      "newer",
      "Timestamp comparison: newer prerequisite means stale target.",
    ),
    reviewQuestion(
      "rq-first",
      "rules-prereq",
      "The default make target is…",
      { last: "The last rule", first: "The first target in the file", all: "All targets", none: "None" },
      "first",
      "Make builds the first target unless you specify another.",
    ),
    reviewQuestion(
      "rq-dollar",
      "auto-vars",
      "$^ expands to…",
      { first: "First prerequisite", all: "All prerequisites", target: "The target", dir: "The directory" },
      "all",
      "$^ is every prerequisite — handy for linking all objects.",
    ),
    reviewQuestion(
      "rq-phony",
      "phony",
      ".PHONY is needed because…",
      { style: "Style", file: "A same-named file would make the target look up-to-date", speed: "Speed", std: "Standard requires" },
      "file",
      "PHONY targets aren't files — they always run regardless of timestamps.",
    ),
    reviewQuestion(
      "rq-mmd",
      "mmd-deps",
      "-MMD generates…",
      { objs: "Object files", deps: ".d files listing header dependencies", debug: "Debug info", merge: "Merged files" },
      "deps",
      "It writes make-style dependency files so header edits trigger rebuilds.",
    ),
    reviewQuestion(
      "rq-stale2",
      "mmd-deps",
      "Without .d files, header edits…",
      { rebuild: "Rebuild everything", stale: "May leave stale objects — make can't see the dep", clean: "Clean build", err: "Error" },
      "stale",
      "Undeclared header deps mean make thinks objects are up-to-date.",
    ),
  ],

  summary: [
    "Make rebuilds targets with newer prerequisites — timestamp-driven",
    "Pattern rules (%.o: %.c) + automatic vars ($@ $< $^) keep it generic",
    "-MMD generates .d header deps — without them builds go stale",
    ".PHONY for non-file targets like clean",
    "wildcard sources + derived objects scale without manual lists",
  ],

  sources: [
    { label: "GNU Make manual", url: "https://www.gnu.org/software/make/manual/make.html" },
    { label: "GCC: -MMD option", url: "https://gcc.gnu.org/onlinedocs/gcc/Preprocessor-Options.html" },
    { label: "make(1) man page", url: "https://man7.org/linux/man-pages/man1/make.1.html" },
  ],
};
