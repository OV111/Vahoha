// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-context-managers",
  title: "Context managers: __enter__/__exit__ and @contextmanager",
  mystery: "A test suite leaked 400 database connections because each test opened one and 'remembered' to close it — except the ones that failed. Who closed them? Nobody. What protocol was designed exactly for this?",
  minutes: 30,
  lang: "python",
  requires: ["py-files-pathlib"],

  shortAnswer:
    "A context manager is any object with __enter__ and __exit__; `with cm as x` calls __enter__ on entry and __exit__ on every exit path — that's how files, locks and connections guarantee cleanup. @contextmanager turns a generator function into one: yield the resource, and code after yield runs as cleanup.",

  ideas: [
    { id: "enter-exit-protocol", text: "__enter__ runs on with-entry and its return binds to `as`; __exit__ always runs on exit" },
    { id: "exit-suppress", text: "__exit__ returning True suppresses the exception; returning False/None lets it propagate" },
    { id: "contextmanager-decorator", text: "@contextmanager wraps a generator: code before yield = setup, code after = cleanup" },
    { id: "yield-in-try", text: "The yield must sit inside try/finally in the generator so cleanup runs on exceptions too" },
    { id: "with-multiple", text: "with a() as x, b() as y enters left-to-right and exits right-to-left" },
  ],

  misconceptions: [
    {
      id: "exit-only-on-success",
      belief: "__exit__ only runs when the with block finishes normally",
      correction: "__exit__ runs on EVERY exit — normal, exception, return, break. That's the entire point: cleanup is guaranteed, not conditional.",
    },
    {
      id: "contextmanager-no-finally",
      belief: "Code after yield in a @contextmanager always runs",
      correction: "Only if the yield is inside try/finally (or try/except). If the with-body raises, the exception is thrown INTO the generator at the yield point — code after a bare yield never runs.",
    },
    {
      id: "enter-is-init",
      belief: "__enter__ is the same as __init__",
      correction: "__init__ runs at construction; __enter__ runs when the with block starts. A context manager can be created once and entered many times — setup/teardown per entry.",
    },
  ],

  sections: [
    {
      id: "protocol",
      title: "The __enter__/__exit__ protocol",
      simpler:
        "with asks two questions: 'set yourself up' (__enter__) and 'clean yourself up' (__exit__). The second is guaranteed to be asked, whatever happens inside.",
      blocks: [
        {
          id: "proto-1",
          type: "text",
          body: `A **context manager** implements two methods:

- \`__enter__(self)\` — called when the with block starts; its return value binds to \`as var\`
- \`__exit__(self, exc_type, exc, tb)\` — called when the block exits for ANY reason, receiving exception info (all None on success); return True to suppress the exception

\`with cm as x\` is roughly \`x = cm.__enter__(); try: <block> finally: cm.__exit__(...)\`. Files, locks (threading.Lock), connections and pytest fixtures all use this protocol — which is why \`with\` appears everywhere in Python.`,
        },
        {
          id: "proto-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class Timer:
    def __enter__(self):
        self.start = __import__("time").monotonic()
        return self

    def __exit__(self, exc_type, exc, tb):
        print(f"took {__import__('time').monotonic() - self.start:.3f}s")
        return False   # don't suppress exceptions

with Timer() as t:
    sum(range(1000000))
# __exit__ prints elapsed even if the block raised`,
        },
        {
          id: "proto-multi",
          type: "code",
          lang: "python",
          runnable: false,
          source: `with open("a.txt") as fa, open("b.txt") as fb:
    data = fa.read() + fb.read()

# enters left-to-right: fa then fb
# exits right-to-left: fb closes, then fa — reverse order`,
        },
        {
          id: "q-enter-exit",
          type: "question",
          ideaId: "enter-exit-protocol",
          kind: "choice",
          prompt: "When does __exit__ run?",
          options: [
            { id: "always", text: "On every exit: normal, exception, return, break" },
            { id: "success", text: "Only when the block completes without error" },
            { id: "manual", text: "Only when you call it yourself" },
          ],
          answerId: "always",
          why: "That's the guarantee — cleanup can't be skipped by an exception, which is why locks and connections use it.",
          difficulty: 1,
        },
        {
          id: "q-suppress",
          type: "question",
          ideaId: "exit-suppress",
          kind: "choice",
          prompt: "An __exit__ that returns True does what?",
          options: [
            { id: "suppress", text: "Suppresses the exception — the with block 'recovers'" },
            { id: "raises", text: "Re-raises the exception" },
            { id: "logs", text: "Logs the exception" },
          ],
          answerId: "suppress",
          why: "Returning truthy from __exit__ tells Python 'handled' — the exception doesn't propagate. Rarely what you want for files.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "contextmanager",
      title: "@contextmanager: generators as managers",
      simpler:
        "Write a generator that yields the resource; everything after the yield is cleanup. @contextmanager wraps it so with does the rest — as long as the yield sits in try/finally.",
      blocks: [
        {
          id: "cm-1",
          type: "text",
          body: `Writing __enter__/__exit__ by hand is verbose. \`@contextmanager\` from \`contextlib\` converts a generator function:

\`\`\`python
@contextmanager
def timer():
    start = time.monotonic()
    try:
        yield {}              # the 'as' value — runs setup before, cleanup after
    finally:
        print(time.monotonic() - start)
\`\`\`

Code BEFORE yield = setup; the yielded value binds to \`as\`; code AFTER yield = cleanup. The yield MUST be inside try/finally — when the with-body raises, Python throws the exception INTO the generator at the yield point, so only finally (or except) runs the cleanup.`,
        },
        {
          id: "cm-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from contextlib import contextmanager

@contextmanager
def temporary_file(content):
    import tempfile, os
    fd, path = tempfile.mkstemp()
    try:
        with os.fdopen(fd, "w") as f:
            f.write(content)
        yield path                  # caller uses the path
    finally:
        os.unlink(path)             # ALWAYS deleted — even on error

with temporary_file("hello") as p:
    print(open(p).read())   # prints: hello
# file deleted here regardless`,
        },
        {
          id: "cm-no-finally",
          type: "compare",
          wrong: `@contextmanager
def cm():
    setup()
    yield resource
    cleanup()        # NEVER runs if the with-body raised!`,
          right: `@contextmanager
def cm():
    setup()
    try:
        yield resource
    finally:
        cleanup()    # runs on success AND on exception`,
          why: "An exception in the with-body is thrown into the generator at yield. Without try/finally, cleanup is skipped — the exact leak the protocol exists to prevent.",
        },
        {
          id: "q-cm-finally",
          type: "question",
          ideaId: "yield-in-try",
          kind: "find-bug",
          prompt: "AI wrote this @contextmanager. What leaks when the with-body raises ValueError?",
          code: `@contextmanager
def session():
    conn = connect()
    yield conn
    conn.close()`,
          options: [
            { id: "leaks", text: "The connection — exception thrown at yield skips conn.close()" },
            { id: "fine", text: "Nothing — cleanup always runs" },
            { id: "partial", text: "Half the cleanup" },
          ],
          answerId: "leaks",
          why: "The exception is raised AT the yield statement inside the generator; code after yield only runs if the generator is resumed normally. try/finally is required.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "stdlib-cms",
      title: "contextlib helpers and real uses",
      simpler:
        "contextlib ships ready-made managers: suppress() swallows named exceptions, redirect_stdout captures print output, nullcontext is a no-op manager for optional resources, ExitStack manages a dynamic number of resources.",
      blocks: [
        {
          id: "lib-1",
          type: "text",
          body: `Useful contextlib tools:

- \`suppress(*exceptions)\` — with-block that ignores named exceptions: \`with suppress(FileNotFoundError): os.remove(p)\`
- \`redirect_stdout(f)\` / \`redirect_stderr(f)\` — capture print output into a file/StringIO
- \`nullcontext(value)\` — a no-op manager yielding value; for optional resources: \`with (open(p) if cond else nullcontext()) as f\`
- \`ExitStack\` — enter MULTIPLE managers dynamically, all exited LIFO on close
- \`closing(thing)\` — wrap any object with a close() method

You also write your own for: temporary files, DB transactions, timing blocks, feature flags, test fixtures.`,
        },
        {
          id: "lib-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from contextlib import suppress, redirect_stdout, nullcontext, ExitStack
import io

with suppress(FileNotFoundError):
    os.remove("maybe-there.tmp")   # no error if missing

buf = io.StringIO()
with redirect_stdout(buf):
    print("captured!")
print(buf.getvalue())               # prints: captured!

# ExitStack: open N files, all closed on exit
with ExitStack() as stack:
    files = [stack.enter_context(open(p)) for p in paths]`,
        },
        {
          id: "lib-case",
          type: "realCase",
          title: "The transaction that committed on error",
          situation: "A payment function did conn.begin(); work(); conn.commit() with manual close in a finally — but commit ran even when work() raised.",
          problem: "Failed payments were committed as successful half-states.",
          cause: "Manual begin/commit/rollback has three exit paths to get right; exceptions took the wrong one.",
          fix: "A @contextmanager db_transaction() that yields the connection and does commit on clean exit, rollback in finally-on-exception. One correct implementation, every caller safe.",
        },
        {
          id: "q-exitstack",
          type: "question",
          ideaId: "with-multiple",
          kind: "choice",
          prompt: "You must open a dynamic number of files (unknown until runtime). Best tool?",
          options: [
            { id: "exitstack", text: "contextlib.ExitStack — enter each, all closed LIFO" },
            { id: "loop", text: "A for-loop with manual close()" },
            { id: "null", text: "nullcontext" },
          ],
          answerId: "exitstack",
          why: "ExitStack manages a runtime-sized set of context managers and exits them all in reverse order on close.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "with for every resource: files, locks, connections, transactions",
      "@contextmanager for your own setup/teardown logic — remember try/finally around yield",
      "suppress() for intentional exception swallowing",
      "ExitStack for a dynamic number of resources",
      "nullcontext() for optional resources in a uniform with",
    ],
    avoid: [
      "Cleanup code after yield without try/finally — it leaks on exceptions",
      "__exit__ returning True casually — it swallows exceptions silently",
      "Manual close() patterns — the protocol exists precisely to replace them",
    ],
  },

  explain: {
    prompt: "Explain the __enter__/__exit__ protocol and how @contextmanager implements it with a generator.",
    modelAnswer:
      "A context manager implements __enter__ (runs at with-entry, return binds to `as`) and __exit__ (runs on EVERY exit path with exception info; returning True suppresses). `with cm as x` is sugar for enter + try/finally-exit. @contextmanager wraps a generator function: code before yield is setup, the yielded value is the `as` binding, and code after yield is cleanup. The catch: when the with-body raises, the exception is thrown INTO the generator at the yield point — so cleanup only runs if yield sits inside try/finally. That's why every correct @contextmanager has try: yield ... finally: cleanup().",
  },

  reviewQuestions: [
    {
      id: "r-exit-paths",
      ideaId: "enter-exit-protocol",
      kind: "choice",
      prompt: "__exit__ receives (exc_type, exc, tb). On a clean exit these are:",
      options: [
        { id: "nones", text: "All None" },
        { id: "false", text: "False, None, None" },
        { id: "zero", text: "0, 0, 0" },
      ],
      answerId: "nones",
      why: "No exception → all three args are None; on exception they carry the type, value and traceback.",
      difficulty: 2,
    },
    {
      id: "r-cm-finally",
      ideaId: "yield-in-try",
      kind: "find-bug",
      prompt: "@contextmanager def db(): conn=connect(); yield conn; conn.close() — the with-body raises. Result?",
      options: [
        { id: "leak", text: "conn.close() never runs — exception thrown at yield" },
        { id: "close", text: "conn closes anyway" },
        { id: "retry", text: "The block retries" },
      ],
      answerId: "leak",
      why: "Without try/finally the cleanup after yield is skipped when the exception enters the generator at the yield point.",
      difficulty: 2,
    },
    {
      id: "r-suppress",
      ideaId: "exit-suppress",
      kind: "choice",
      prompt: "with suppress(FileNotFoundError): os.remove(p) does what when p is missing?",
      options: [
        { id: "ignore", text: "Ignores the FileNotFoundError; other exceptions still propagate" },
        { id: "all", text: "Ignores ALL exceptions" },
        { id: "crash", text: "Crashes anyway" },
      ],
      answerId: "ignore",
      why: "suppress only swallows the named exception types — everything else propagates normally.",
      difficulty: 1,
    },
    {
      id: "r-order",
      ideaId: "with-multiple",
      kind: "choice",
      prompt: "with a() as x, b() as y: — exit order is:",
      options: [
        { id: "reverse", text: "b's __exit__ first, then a's (LIFO)" },
        { id: "same", text: "a then b, same as entry" },
        { id: "random", text: "Unspecified" },
      ],
      answerId: "reverse",
      why: "Context managers exit in reverse order of entry — like nested with blocks.",
      difficulty: 1,
    },
  ],

  summary: [
    "__enter__ sets up and binds `as`; __exit__ cleans up on EVERY exit path",
    "__exit__ returning True suppresses the exception — use deliberately",
    "@contextmanager: yield inside try/finally; code after yield is cleanup",
    "Exceptions are thrown INTO the generator at yield — bare yield leaks",
    "contextlib: suppress, redirect_stdout, nullcontext, ExitStack, closing",
  ],

  sources: [
    { label: "Python docs: 8.5. The with statement", url: "https://docs.python.org/3/reference/datamodel.html#with-statement-context-managers" },
    { label: "Python docs: contextlib — Utilities for with-statement contexts", url: "https://docs.python.org/3/library/contextlib.html" },
    { label: "PEP 343 — The 'with' statement", url: "https://peps.python.org/pep-0343/" },
    { label: "Real Python: Context Managers in Python", url: "https://realpython.com/python-with-statement/" },
  ],
};
