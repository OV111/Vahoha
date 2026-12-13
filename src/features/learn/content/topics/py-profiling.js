// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-profiling",
  title: "Performance profiling: cProfile and tracemalloc",
  mystery: "A data pipeline took 6 minutes. A developer 'optimized' the obvious loop — saved 3 seconds. cProfile showed the real cost was 400 identical database queries inside a function called once. What was actually slow?",
  minutes: 30,
  lang: "python",
  requires: ["py-pytest-basics"],

  shortAnswer:
    "cProfile records per-function call counts and cumulative time — sort by cumulative or tottime to find the real hotspot. tracemalloc snapshots memory allocations with source locations — find what's actually holding RAM. Profile before optimizing: intuition about bottlenecks is usually wrong.",

  ideas: [
    { id: "cprofile", text: "cProfile times every function call — ncalls, tottime (self), cumtime (incl. children)" },
    { id: "sort-order", text: "Sort by cumtime for 'who's responsible overall', tottime for 'who burns CPU itself'" },
    { id: "profile-first", text: "Profile before optimizing — the bottleneck is rarely where intuition says" },
    { id: "tracemalloc", text: "tracemalloc snapshots allocations by source line — finds memory leaks and bloat" },
    { id: "snapshot-diff", text: "Take tracemalloc snapshots before/after suspect code — the diff shows net allocations" },
    { id: "overhead", text: "Profilers add overhead — cProfile slows code ~2x; use it for relative ranking, not absolute timing" },
  ],

  misconceptions: [
    {
      id: "guess-optimize",
      belief: "The slow part is the obvious loop — optimize it first",
      correction: "Profiling routinely reveals the bottleneck is elsewhere (I/O, a library call, an accidental O(n²)). Guessing wastes effort on code that wasn't the problem.",
    },
    {
      id: "cumtime-everything",
      belief: "Sort by cumtime and optimize the top function",
      correction: "cumtime includes children — the top entry is often main() or a wrapper. Look at tottime for self-cost, and follow the call tree down to where time is actually spent.",
    },
    {
      id: "tracemalloc-leaks-only",
      belief: "tracemalloc only finds leaks",
      correction: "It finds ALL allocation sites — big transient allocations (loading a whole file) show up the same as leaks. It's a memory profiler, not just a leak detector.",
    },
  ],

  sections: [
    {
      id: "cprofile",
      title: "cProfile: where does the time go?",
      simpler:
        "cProfile wraps your code and records every function call with counts and timings. Sort the report and the real hotspot surfaces — usually not where you guessed.",
      blocks: [
        {
          id: "cp-1",
          type: "text",
          body: `Run it three ways:\n\n  python -m cProfile -s cumtime script.py        # sort by cumulative time\n  python -m cProfile -s tottime script.py        # sort by self time\n  python -m cProfile -o out.prof script.py        # save for later analysis\n\nOr programmatically:\n\n  import cProfile, pstats\n  cProfile.run('main()', 'out.prof')\n  pstats.Stats('out.prof').sort_stats('cumtime').print_stats(15)\n\nReading the report:\n\n- **ncalls** — call count; high counts on cheap functions can still dominate\n- **tottime** — time in the function EXCLUDING subcalls — 'who burns CPU itself'\n- **cumtime** — time including everything it called — 'who's responsible overall'\n- The top cumtime row is usually main()/your entry — descend the call tree to find the actual work\n\nClassic finds:\n\n- A 'helper' called 50,000 times at 0.1ms each = 5 seconds — invisible without ncalls\n- json.loads on a huge payload inside an innocent-looking parse() — cumtime exposes it\n- An O(n²) loop shows as ONE function with huge tottime and no children\n\nInteractive exploration: ` + "`python -m pstats out.prof`" + ` gives a prompt — strip N, callees N, callers N navigate the call graph.`,
        },
        {
          id: "cp-terminal",
          type: "terminal",
          title: "Profile output (trimmed)",
          steps: ["python -m cProfile -s tottime pipeline.py"],
          command: "python -m cProfile -s tottime pipeline.py",
          expect: "A table sorted by tottime: ncalls, tottime, percall, cumtime, filename:lineno(function). The top rows are the biggest self-time consumers — e.g. parse_row at 4.21s across 500000 calls, then main and the db fetch helper.",
        },
        {
          id: "q-cprofile",
          type: "question",
          ideaId: "sort-order",
          kind: "choice",
          prompt: "You want to find which function burns the most CPU itself (excluding time spent in functions it calls). Sort by:",
          options: [
            { id: "tottime", text: "tottime — self time per function" },
            { id: "cumtime", text: "cumtime — includes children" },
            { id: "ncalls", text: "ncalls — call count" },
          ],
          answerId: "tottime",
          why: "tottime excludes subcalls — it's the function's own CPU cost. cumtime answers 'who's responsible overall'.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "tracemalloc",
      title: "tracemalloc: where does the memory go?",
      simpler:
        "tracemalloc traces every allocation back to its source line. Snapshot before and after suspect code, diff them, and the biggest net allocations name themselves.",
      blocks: [
        {
          id: "tm-1",
          type: "text",
          body: `Basic usage:\n\n  import tracemalloc\n  tracemalloc.start()\n\n  # ... run suspect code ...\n\n  snapshot = tracemalloc.take_snapshot()\n  for stat in snapshot.statistics('lineno')[:10]:\n      print(stat)\n\nSnapshot-diff pattern (finds growth, not just totals):\n\n  tracemalloc.start()\n  before = tracemalloc.take_snapshot()\n  process_batch()\n  after = tracemalloc.take_snapshot()\n\n  for stat in after.compare_to(before, 'lineno')[:10]:\n      print(stat)   # size_diff, count_diff per source line\n\nWhat the output tells you:\n\n- ` + "`size_diff`" + ` — net bytes added/removed at that line\n- ` + "`count_diff`" + ` — net allocation count — distinguishes 'one huge alloc' from 'a million small ones'\n- Tracebacks: ` + "`snapshot.statistics('traceback')`" + ` groups by call stack — finds WHICH caller allocated, not just where\n\nTypical finds:\n\n- ` + "`data = f.read()`" + ` on a 2GB log — one line, 2GB, obvious once named\n- A cache dict that only grows — count_diff keeps rising across snapshots\n- String concatenation in a loop — many small allocs at the same line\n\ntracemalloc adds ~10-30% overhead and traces Python allocations — C-level allocations inside libraries may not appear. For those, check the library's own docs or use a C-level tool.`,
        },
        {
          id: "tm-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import tracemalloc\n\ntracemalloc.start()\n\nbefore = tracemalloc.take_snapshot()\n\nresults = []\nfor row in huge_csv:          # 1M rows\n    results.append(parse_row(row))   # keeps EVERYTHING in RAM\n\nafter = tracemalloc.take_snapshot()\n\nfor stat in after.compare_to(before, "lineno")[:5]:\n    print(stat)\n# pipeline.py:88: size_diff=512 MiB, count_diff=1000000 — the list itself`,
        },
        {
          id: "q-tracemalloc",
          type: "question",
          ideaId: "snapshot-diff",
          kind: "choice",
          prompt: "Memory grows during process_batch(). Best tracemalloc approach?",
          options: [
            { id: "diff", text: "Snapshot before and after, compare_to — shows net new allocations by line" },
            { id: "total", text: "One snapshot of totals — shows biggest allocations ever" },
            { id: "gc", text: "gc.collect() and count objects" },
          ],
          answerId: "diff",
          why: "compare_to isolates what THIS code added — totals include unrelated baseline allocations.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "practice",
      title: "Profile, then optimize — in that order",
      simpler:
        "The workflow: reproduce the slowness → cProfile for time → tracemalloc for memory → fix the measured hotspot → re-profile to confirm. Never optimize on intuition alone.",
      blocks: [
        {
          id: "pr-1",
          type: "text",
          body: `The discipline:\n\n1. **Reproduce** — a script or test that runs the slow path; timing must be repeatable\n2. **Profile time** — cProfile, sort tottime AND cumtime; read down the call tree\n3. **Profile memory** — if RSS grows, tracemalloc snapshots around the suspect section\n4. **Hypothesis** — 'X allocates Y per call, called Z times' — numbers from the profile, not guesses\n5. **Fix the hotspot** — algorithmic fix > caching > micro-optimization, in that order\n6. **Re-profile** — confirm the fix moved the metric; watch for regressions elsewhere\n\nWhat profiles can't see:\n\n- I/O wait inside C extensions (database drivers, numpy internals) — use driver-level timing or logs\n- Wall-clock vs CPU time — ` + "`time.perf_counter()`" + ` around sections isolates waits\n- Production-only behavior — profile a representative dataset, not toy input\n\nMicro-optimizations (local variable lookups, avoiding attribute access) rarely beat fixing an O(n²) or an N+1 query — the profile tells you which game you're playing.`,
        },
        {
          id: "pr-case",
          type: "realCase",
          title: "The 6-minute pipeline and the 3-second 'fix'",
          situation: "A CSV pipeline took 6 minutes. The developer rewrote the row-parsing loop with a 'faster' approach — saved 3 seconds. cProfile showed parse_row called fetch() per row: 400 identical SELECT queries, 5.8 minutes of the total.",
          problem: "Intuition targeted CPU in Python code; the real cost was N+1 database round-trips hidden inside a 'simple' helper.",
          cause: "fetch() looked cheap per call — cumtime only revealed it when aggregated across 400 calls.",
          fix: "Batch the query (one IN clause or a JOIN) — pipeline dropped to 40 seconds. The 'optimized' parse loop stayed unchanged.",
        },
        {
          id: "q-workflow",
          type: "question",
          ideaId: "profile-first",
          kind: "choice",
          prompt: "Endpoint is slow. Correct first step?",
          options: [
            { id: "profile", text: "Profile it — cProfile/tracemalloc or timing decorators — find the measured hotspot" },
            { id: "optimize", text: "Optimize the most complex-looking function" },
            { id: "cache", text: "Add caching everywhere" },
          ],
          answerId: "profile",
          why: "Measurement beats intuition — the bottleneck is usually not where it looks like it is.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "cProfile when code is slow — sort tottime for self-cost, cumtime for responsibility",
      "tracemalloc when memory grows — snapshot diffs around suspect sections",
      "time.perf_counter() for wall-clock sections and I/O waits",
      "pstats interactive mode for call-graph exploration",
      "Profile representative data — toy inputs lie",
    ],
    avoid: [
      "Optimizing before profiling — intuition targets the wrong code",
      "Trusting absolute times under cProfile — ~2x overhead; compare relative costs",
      "Micro-optimizing before fixing algorithmic problems (O(n²), N+1)",
      "Expecting tracemalloc to see inside C extensions",
    ],
  },

  explain: {
    prompt: "Explain how cProfile and tracemalloc work, the difference between tottime and cumtime, and why profiling must precede optimization.",
    modelAnswer:
      "cProfile instruments every Python function call recording ncalls, tottime (self time excluding subcalls) and cumtime (including them). Sorting by tottime finds who burns CPU itself; cumtime shows who's responsible overall — the top row is usually your entry point, so you descend the call tree. tracemalloc traces allocations to source lines; take_snapshot before/after suspect code and compare_to('lineno') shows net size/count diffs — distinguishing one huge allocation from a million small ones. Both add overhead (cProfile ~2x, tracemalloc 10-30%), so they rank costs rather than measure absolute performance. Profiling must precede optimization because intuition about bottlenecks is systematically wrong — the real cost is typically I/O waits, library calls, or algorithmic issues (O(n²), N+1 queries) invisible from reading code. The workflow: reproduce, profile time and memory, form a numeric hypothesis, fix the measured hotspot, re-profile to confirm.",
  },

  reviewQuestions: [
    {
      id: "r-cprofile",
      ideaId: "cprofile",
      kind: "choice",
      prompt: "cProfile's cumtime for a function includes:",
      options: [
        { id: "children", text: "Time in the function plus all functions it called" },
        { id: "self", text: "Only the function's own bytecode" },
        { id: "wait", text: "Only I/O wait time" },
      ],
      answerId: "children",
      why: "cumtime = cumulative including subcalls; tottime = self only.",
      difficulty: 2,
    },
    {
      id: "r-tracemalloc",
      ideaId: "tracemalloc",
      kind: "choice",
      prompt: "To find what allocated memory during a specific operation, tracemalloc needs:",
      options: [
        { id: "snapshots", text: "Snapshots before and after + compare_to — the diff isolates new allocations" },
        { id: "one", text: "One snapshot at the end" },
        { id: "gc", text: "gc.disable() first" },
      ],
      answerId: "snapshots",
      why: "Diffing snapshots attributes growth to the code between them.",
      difficulty: 2,
    },
    {
      id: "r-first",
      ideaId: "profile-first",
      kind: "choice",
      prompt: "Why profile before optimizing?",
      options: [
        { id: "wrong-guess", text: "The measured hotspot is usually not the intuitively obvious one" },
        { id: "required", text: "It's required by Python" },
        { id: "speed", text: "Profiling makes code faster" },
      ],
      answerId: "wrong-guess",
      why: "Bottlenecks hide in calls and I/O — measurement finds them, guessing doesn't.",
      difficulty: 1,
    },
    {
      id: "r-overhead",
      ideaId: "overhead",
      kind: "choice",
      prompt: "cProfile slows execution ~2x. Does that invalidate its timings?",
      options: [
        { id: "relative", text: "No — overhead is roughly uniform; relative costs still rank correctly" },
        { id: "yes", text: "Yes — all numbers are wrong" },
        { id: "prod", text: "Only in production" },
      ],
      answerId: "relative",
      why: "Profilers distort absolute time but preserve which functions dominate.",
      difficulty: 2,
    },
  ],

  summary: [
    "cProfile: ncalls + tottime (self) + cumtime (incl. children) per function",
    "Sort tottime for CPU burners, cumtime for responsibility — descend the call tree",
    "tracemalloc: snapshot diffs attribute memory growth to source lines",
    "Profile before optimizing — intuition targets the wrong code",
    "Fix algorithmic problems first; micro-opts are last resort",
  ],

  sources: [
    { label: "Python docs: cProfile and pstats", url: "https://docs.python.org/3/library/profile.html" },
    { label: "Python docs: tracemalloc", url: "https://docs.python.org/3/library/tracemalloc.html" },
    { label: "Real Python: Profiling and Performance", url: "https://realpython.com/python-profiling/" },
  ],
};
