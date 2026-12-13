// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-exceptions",
  title: "Exceptions: catching, raising and the hierarchy",
  mystery: "A batch job wrapped everything in `except Exception` and logged 'failed'. When the database hiccuped, it logged the same message as a typo in a filename — and retried the typo forever. What should it have caught instead?",
  minutes: 35,
  lang: "python",
  requires: ["py-types-truthiness"],

  shortAnswer:
    "Exceptions are objects raised with raise and caught with try/except matching the class hierarchy — except ValueError catches ValueError and its subclasses. except* (3.11+) handles ExceptionGroup for concurrent code. Catch specific exceptions, keep try blocks small, and use else/finally for the paths that aren't errors.",

  ideas: [
    { id: "hierarchy-match", text: "except clauses match by class and subclasses — except Exception catches almost everything; specific types catch precisely" },
    { id: "raise-custom", text: "Subclass Exception with a descriptive name so callers can catch YOUR errors specifically" },
    { id: "try-else-finally", text: "else runs only if no exception; finally always runs — cleanup belongs in finally or context managers" },
    { id: "narrow-catch", text: "Catch the narrowest exception that covers the failure; bare except: catches even KeyboardInterrupt" },
    { id: "exception-group", text: "ExceptionGroup/except* (3.11+) handle multiple failures from TaskGroup and concurrent code" },
    { id: "exception-is-flow", text: "raise transfers control immediately — code after raise in the same block never runs" },
  ],

  misconceptions: [
    {
      id: "except-everything",
      belief: "except Exception is a safe catch-all",
      correction: "It swallows programming errors (TypeError, NameError) alongside real failures, hiding bugs. Catch the specific exceptions the block can raise; let the rest crash loudly.",
    },
    {
      id: "except-order",
      belief: "except clause order doesn't matter",
      correction: "Python checks except clauses top to bottom, first match wins. A broad except Exception before a specific except ValueError makes the specific one dead code.",
    },
    {
      id: "finally-vs-else",
      belief: "else and finally do the same thing",
      correction: "else runs ONLY when no exception occurred (post-try success path); finally ALWAYS runs (cleanup). Confusing them puts success logic in the always-path or cleanup in the success-path.",
    },
    {
      id: "custom-exception-message-only",
      belief: "Custom exceptions are just Exception with a different message",
      correction: "A named subclass lets callers catch precisely your error type — `except PaymentDeclined` — without catching unrelated ValueErrors. The class IS the contract.",
    },
  ],

  sections: [
    {
      id: "try-basics",
      title: "try/except/else/finally",
      simpler:
        "try runs the risky code; except catches named failures; else runs only on success; finally always runs — that's where cleanup goes.",
      blocks: [
        {
          id: "try-1",
          type: "text",
          body: `The full form has four clauses with distinct jobs:

\`\`\`python
try:
    risky()
except SpecificError as e:
    handle(e)          # only runs if SpecificError (or subclass) raised
else:
    on_success()       # runs ONLY if try completed without exception
finally:
    cleanup()          # ALWAYS runs — exception or not, even on return
\`\`\`

Matching is by exception CLASS: \`except ValueError\` catches ValueError and subclasses. Multiple excepts are checked top-down — put specific types before broad ones. \`as e\` binds the exception object for its message and attributes.`,
        },
        {
          id: "try-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def parse_age(raw):
    try:
        age = int(raw)
    except ValueError as e:
        print("not a number:", e)
        return None
    else:
        print("parsed ok:", age)
        return age
    finally:
        print("attempt finished")   # runs either way

print(parse_age("42"))   # parsed ok / attempt finished / 42
print(parse_age("xx"))   # not a number / attempt finished / None`,
        },
        {
          id: "try-order",
          type: "compare",
          wrong: `try:
    int(raw)
except Exception:
    print("bad")
except ValueError:
    print("not a number")   # DEAD CODE — Exception matched first`,
          right: `try:
    int(raw)
except ValueError:
    print("not a number")   # specific first
except Exception:
    print("other failure")  # catch-all last`,
          why: "Except clauses match top-down; the first matching class wins. Broad catches must come after specific ones or they shadow them.",
        },
        {
          id: "q-else-finally",
          type: "question",
          ideaId: "try-else-finally",
          kind: "predict",
          prompt: "try: pass / except: print('e') / else: print('ok') / finally: print('f'). What prints?",
          options: [
            { id: "okf", text: "ok then f" },
            { id: "ef", text: "e then f" },
            { id: "f", text: "f only" },
          ],
          answerId: "okf",
          why: "No exception → else runs (success path), then finally always runs. except is skipped.",
          difficulty: 1,
        },
        {
          id: "q-order",
          type: "question",
          ideaId: "hierarchy-match",
          kind: "find-bug",
          prompt: "AI wrote this handler. Which except actually catches a ValueError?",
          code: `try:
    int("x")
except Exception as e:
    print("generic")
except ValueError as e:
    print("specific")`,
          options: [
            { id: "generic", text: "The Exception clause — it matches first" },
            { id: "specific", text: "The ValueError clause" },
            { id: "both", text: "Both run" },
          ],
          answerId: "generic",
          why: "First match wins: Exception is a superclass of ValueError and sits first, so 'specific' is unreachable. Reorder.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "raise-custom",
      title: "Raising and custom exceptions",
      simpler:
        "raise Exception('msg') throws an object up the stack. Subclass Exception with your own name — InsufficientFunds, InvalidToken — and callers can catch exactly your failure without catching everything else.",
      blocks: [
        {
          id: "raise-1",
          type: "text",
          body: `\`raise ValueError("bad input")\` creates the exception and unwinds the stack until a matching except catches it — or it reaches the top and crashes the program with a traceback.

Custom exceptions are trivial:

\`\`\`python
class InsufficientFunds(Exception):
    """Raised when a withdrawal exceeds the balance."""
\`\`\`

Subclass \`Exception\` (not \`BaseException\`), give it a docstring, optionally a custom \`__init__\` storing structured fields (\`self.amount\`). The NAME is the API: callers write \`except InsufficientFunds\` and catch only your domain error — a ValueError from somewhere else sails past.`,
        },
        {
          id: "raise-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class InsufficientFunds(Exception):
    def __init__(self, balance, requested):
        self.balance = balance
        self.requested = requested
        super().__init__(f"need {requested}, have {balance}")

def withdraw(account, amount):
    if amount > account["balance"]:
        raise InsufficientFunds(account["balance"], amount)
    account["balance"] -= amount

try:
    withdraw({"balance": 50}, 100)
except InsufficientFunds as e:
    print(e.balance, e.requested)   # prints: 50 100 — structured fields!`,
        },
        {
          id: "raise-from",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def load_user(path):
    try:
        return json.load(open(path))
    except FileNotFoundError as e:
        raise ConfigError(f"missing {path}") from e
        # 'from e' chains: traceback shows BOTH — yours and the cause

# raise ... from None suppresses the context entirely`,
        },
        {
          id: "raise-case",
          type: "realCase",
          title: "The except that caught everything including bugs",
          situation: "A payment service wrapped its whole charge() in `except Exception` and returned {'status': 'error'}.",
          problem: "A TypeError from a refactor (wrong arg count) was reported to users as 'payment failed' — silently, for weeks.",
          cause: "The catch-all swallowed programming errors alongside real payment failures, and the generic handler couldn't distinguish them.",
          fix: "Catch specific exceptions: PaymentDeclined, NetworkError. Let TypeError/NameError crash — they're bugs, not payment outcomes.",
        },
        {
          id: "q-custom",
          type: "question",
          ideaId: "raise-custom",
          kind: "choice",
          prompt: "Why subclass Exception for domain errors instead of raising ValueError?",
          options: [
            { id: "precise", text: "Callers can catch exactly your error type without catching unrelated ValueErrors" },
            { id: "required", text: "Python requires custom exceptions for libraries" },
            { id: "speed", text: "Custom exceptions are faster" },
          ],
          answerId: "precise",
          why: "A named subclass is a precise contract: except InsufficientFunds catches your failure and nothing else.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "groups",
      title: "Exception groups and except*",
      simpler:
        "When several things fail at once — asyncio.TaskGroup cancels siblings and reports all failures — Python 3.11 wraps them in an ExceptionGroup. except* unwraps and matches each leaf.",
      blocks: [
        {
          id: "groups-1",
          type: "text",
          body: `Python 3.11 added **exception groups**: an \`ExceptionGroup\` (or \`BaseExceptionGroup\`) containing multiple exceptions. They arise naturally from concurrent code — \`asyncio.TaskGroup\` collects every task's failure into one group when the block exits.

\`except*\` (star) matches exceptions INSIDE groups: each \`except* ValueError\` clause handles all ValueErrors in the group, possibly across multiple clauses. Unmatched exceptions re-raise as a smaller group.`,
        },
        {
          id: "groups-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `try:
    raise ExceptionGroup("batch failed", [
        ValueError("bad row 3"),
        KeyError("missing col"),
        ValueError("bad row 7"),
    ])
except* ValueError as eg:
    print("value errors:", len(eg.exceptions))   # prints: value errors: 2
except* KeyError as eg:
    print("key errors:", eg.exceptions)          # prints: key errors: [KeyError(...)]`,
        },
        {
          id: "groups-taskgroup",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import asyncio

async def main():
    async with asyncio.TaskGroup() as tg:
        tg.create_task(fetch_a())   # raises ValueError
        tg.create_task(fetch_b())   # raises RuntimeError
    # on exit: ExceptionGroup with BOTH failures

try:
    asyncio.run(main())
except* ValueError:
    print("handle value errors specifically")
except* RuntimeError:
    print("handle runtime errors specifically")`,
        },
        {
          id: "q-except-star",
          type: "question",
          ideaId: "exception-group",
          kind: "choice",
          prompt: "A TaskGroup raises ExceptionGroup([ValueError, TypeError]). Which clause catches the ValueError inside?",
          options: [
            { id: "star", text: "except* ValueError" },
            { id: "plain", text: "except ValueError" },
            { id: "group", text: "except ExceptionGroup only" },
          ],
          answerId: "star",
          why: "Plain except doesn't look inside groups; except* unwraps and matches leaf exceptions, possibly splitting the group across clauses.",
          difficulty: 3,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "except SpecificError for each failure mode the block can produce",
      "Custom exception subclasses for domain errors callers must distinguish",
      "else for success-only logic; finally (or with) for guaranteed cleanup",
      "raise X from e to chain causes; except* for ExceptionGroup from TaskGroup",
    ],
    avoid: [
      "except Exception / bare except: as a routine catch-all",
      "Broad excepts placed before specific ones (dead code)",
      "try blocks wrapping whole functions — keep them around the risky line",
      "Using exceptions for expected control flow in hot loops",
    ],
  },

  explain: {
    prompt: "Explain why `except Exception` is dangerous, how custom exceptions help, and what except* does differently.",
    modelAnswer:
      "except Exception matches almost every failure including programming bugs (TypeError, NameError), so it converts crashes into silent wrong behavior — the batch job retried typos forever. Custom exception subclasses (InsufficientFunds, ConfigError) give callers a precise contract: except InsufficientFunds catches your domain failure and lets unrelated errors surface. try/except/else/finally separates the four paths: except for failures, else for success-only work, finally for guaranteed cleanup. For concurrent code, asyncio.TaskGroup raises ExceptionGroup containing every task's failure; except* unwraps groups and matches leaf exceptions, so you can handle ValueErrors specifically even when a TypeError rides along in the same group.",
  },

  reviewQuestions: [
    {
      id: "r-else-finally",
      ideaId: "try-else-finally",
      kind: "choice",
      prompt: "Cleanup that must run whether or not an exception occurred goes in:",
      options: [
        { id: "finally", text: "finally" },
        { id: "else", text: "else" },
        { id: "except", text: "except" },
      ],
      answerId: "finally",
      why: "finally always runs; else runs only on success; except only on failure.",
      difficulty: 1,
    },
    {
      id: "r-order",
      ideaId: "hierarchy-match",
      kind: "choice",
      prompt: "Correct except ordering is:",
      options: [
        { id: "specific-first", text: "Specific exceptions first, broad Exception last" },
        { id: "broad-first", text: "Exception first as a safety net" },
        { id: "any", text: "Order doesn't matter" },
      ],
      answerId: "specific-first",
      why: "First match wins; broad-first makes specific clauses unreachable.",
      difficulty: 1,
    },
    {
      id: "r-custom",
      ideaId: "raise-custom",
      kind: "choice",
      prompt: "The main benefit of `class PaymentDeclined(Exception)` over raising ValueError:",
      options: [
        { id: "precise", text: "Callers catch exactly this failure type" },
        { id: "required", text: "Libraries must define custom exceptions" },
        { id: "message", text: "It carries a better message" },
      ],
      answerId: "precise",
      why: "The class name is the contract — precise catching without catching unrelated errors.",
      difficulty: 1,
    },
    {
      id: "r-except-star",
      ideaId: "exception-group",
      kind: "choice",
      prompt: "except* differs from except because it:",
      options: [
        { id: "unwraps", text: "Matches exceptions inside ExceptionGroups, possibly across multiple clauses" },
        { id: "catches-all", text: "Catches everything including KeyboardInterrupt" },
        { id: "retries", text: "Retries the failed block" },
      ],
      answerId: "unwraps",
      why: "except* unwraps groups and handles leaf exceptions; unmatched ones re-raise as a smaller group.",
      difficulty: 3,
    },
  ],

  summary: [
    "try/except/else/finally: except catches, else is success-only, finally always runs",
    "Except matches by class hierarchy, top-down — specific before broad",
    "Custom Exception subclasses give callers a precise error contract",
    "raise ... from e chains causes; structured fields on the exception carry data",
    "ExceptionGroup + except* (3.11+) handle multiple concurrent failures",
  ],

  sources: [
    { label: "Python docs: 8. Errors and Exceptions", url: "https://docs.python.org/3/tutorial/errors.html" },
    { label: "Python docs: Exception groups and except*", url: "https://docs.python.org/3/library/exceptions.html#exception-groups" },
    { label: "PEP 654 — Exception Groups and except*", url: "https://peps.python.org/pep-0654/" },
    { label: "Real Python: Exceptions in Python", url: "https://realpython.com/python-exceptions/" },
  ],
};
