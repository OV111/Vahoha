// Same shape as js-closures.js (learn_topics).
export default {
  topicId: "js-promise-helpers",
  title: "Promise.withResolvers and Promise.try",
  mystery: "A request waited forever. The resolve function existed, but the code that needed it never received it. Why?",
  minutes: 25,
  lang: "js",
  requires: ["js-promises"],

  shortAnswer:
    "Promise.withResolvers gives you a promise together with its resolve and reject, so something else can settle it later. Promise.try runs a function and always gives a promise, turning a synchronous throw into a rejection.",

  ideas: [
    { id: "resolvers-pair", text: "withResolvers returns the promise and both functions that settle it" },
    { id: "external-settler", text: "It fits when an event, callback or queue settles the promise outside the executor" },
    { id: "try-catches-throw", text: "Promise.try turns a synchronous throw into a rejection, so one catch handles both cases" },
    { id: "not-default", text: "Return an existing promise when there is one; these helpers replace specific hand-written patterns" },
  ],

  misconceptions: [
    {
      id: "every-promise",
      belief: "withResolvers is now the best way to create every promise",
      correction: "It is for promises settled somewhere else. If the work already returns a promise, return that promise.",
    },
    {
      id: "try-same-as-then",
      belief: "Promise.try is exactly Promise.resolve().then(fn)",
      correction: "Both reject when fn throws, but then runs fn in a later microtask. Promise.try runs it immediately and wraps the result.",
    },
    {
      id: "pending-harmless",
      belief: "a promise that is never settled is harmless",
      correction: "It stays pending forever. Every await on it stops there, and the code and data around it are kept alive.",
    },
  ],

  sections: [
    {
      id: "resolvers",
      title: "A promise you settle later",
      simpler:
        "You make a ticket at the counter and keep the two stamps that say paid or refused. Someone else may do the work, but you hold the stamps.",
      blocks: [
        {
          id: "resolvers-1",
          type: "text",
          body: `Before ES2024, a promise that is settled later looked like this:

\`\`\`js
let resolve;
const promise = new Promise((r) => {
  resolve = r;
});
\`\`\`

It works, but the \`reject\` is easy to lose, and the code that settles the promise has to reach the variable. \`Promise.withResolvers()\` returns all three parts at once:

\`\`\`js
const { promise, resolve, reject } = Promise.withResolvers();
\`\`\`

The promise is pending. Whoever holds \`resolve\` or \`reject\` settles it, once. Later calls are ignored. Everything else is the same: \`then\`, \`await\`, errors and microtasks behave as before.

Current browsers and Node 22 support it.`,
        },
        { id: "resolvers-pic", type: "picture", diagram: "promise-states", alt: "The resolvers settle one pending promise as fulfilled or rejected, once" },
        {
          id: "resolvers-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: `const { promise, resolve } = Promise.withResolvers();

setTimeout(() => resolve("done"), 20);

promise.then((value) => console.log(value));
console.log("waiting");`,
          output: ["waiting", "done"],
        },
        {
          id: "q-resolvers",
          type: "question",
          ideaId: "resolvers-pair",
          kind: "choice",
          prompt: "What does `Promise.withResolvers()` return?",
          options: [
            { id: "promise", text: "Only a promise" },
            { id: "object", text: "An object with promise, resolve and reject" },
            { id: "array", text: "An array of [promise, resolve]" },
          ],
          answerId: "object",
          why: "The three parts are returned together, so the code that finishes the work can settle the promise.",
          difficulty: 1,
        },
        {
          id: "q-resolvers-private",
          type: "question",
          ideaId: "resolvers-pair",
          kind: "choice",
          prompt: "A helper uses `withResolvers`. Who should receive the `resolve` and `reject` functions?",
          options: [
            { id: "anyone", text: "Every caller, so anyone can settle the promise early" },
            { id: "settler", text: "Only the code that actually finishes or fails the work" },
            { id: "nobody", text: "They must be thrown away" },
          ],
          answerId: "settler",
          why: "Whoever holds the resolvers controls when the promise ends. Keep them with the work, not with every caller.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "later",
      title: "When the settler is somewhere else",
      simpler:
        "You give a friend the ticket and the stamps. They may finish the job now, later or never. You wait for the ticket to change.",
      blocks: [
        {
          id: "later-1",
          type: "text",
          body: `Use \`withResolvers\` when the thing that finishes the work is not the function that created the promise. Common cases:

- A callback from an upload, a socket or a queue.
- A one-off event, such as a message or a click the user may never make.
- Bridging an older callback API into promises.

\`\`\`js
function nextMessage(socket) {
  const { promise, resolve } = Promise.withResolvers();
  socket.addEventListener("message", (event) => resolve(event.data), { once: true });
  return promise;
}
\`\`\`

Keep the resolvers private. If you return them as well, any caller can settle your promise, and you lose control over when it ends.

A promise that is never settled stays pending **forever**. An \`await\` on it never continues. \`withResolvers\` makes that easy to do by accident, so make sure every path calls resolve or reject.`,
        },
        {
          id: "later-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: `const { promise, resolve, reject } = Promise.withResolvers();

function finish(ok) {
  if (ok) resolve("saved");
  else reject(new Error("disk full"));
}

finish(false);
promise.catch((err) => console.log(err.message));

// The promise is already settled, so this is ignored
finish(true);
console.log("settled already");`,
          output: ["settled already", "disk full"],
        },
        {
          id: "later-case",
          type: "realCase",
          title: "The job queue that stopped after one failure",
          situation: "A worker waits for jobs with a promise it creates by hand, and stores only the resolve function.",
          problem: "One job failed with a database error. The worker waited forever and the queue stopped, though the promise had a reject that nobody kept.",
          cause: "The hand-written deferred kept resolve but lost reject, so the failure path had no way to settle the promise.",
          fix: "The worker uses Promise.withResolvers and passes both functions to the job runner. On failure it calls reject, the await throws, and the loop logs the error and continues.",
        },
        {
          id: "q-later",
          type: "question",
          ideaId: "external-settler",
          kind: "choice",
          prompt: "A helper creates a promise with `withResolvers` and returns only the promise. A bug means its callback never calls resolve or reject. What do callers see?",
          options: [
            { id: "reject", text: "A rejection with a timeout error" },
            { id: "pending", text: "A promise that stays pending forever" },
            { id: "throw", text: "An immediate TypeError" },
          ],
          answerId: "pending",
          why: "Nothing settles it. There is no automatic timeout, and every await on it waits forever.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "try",
      title: "Promise.try: a throw becomes a rejection",
      simpler:
        "You hand a helper a task. If the task explodes before it even starts, the helper catches the pieces and gives you a failed ticket instead of an explosion.",
      blocks: [
        {
          id: "try-1",
          type: "text",
          body: `Some functions sometimes return a promise and sometimes throw before they return one. \`JSON.parse\`, a required argument check, a cache hit that answers synchronously.

\`Promise.try(fn)\` calls \`fn\` and always gives you a promise:

- fn returns a value: a fulfilled promise.
- fn returns a promise: a promise that follows it.
- fn throws: a **rejected** promise.

So one \`.catch\`, or one \`try/catch\` around an \`await\`, handles both kinds of failure. The function itself runs **synchronously**, as the executor of \`new Promise\` does. Only its result is wrapped.

\`Promise.try\` is new (ES2025). Current browsers have it. Node 22, the version this project runs, does not, so the example below uses the same idea as a small helper.`,
        },
        {
          id: "try-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: `const promiseTry = (fn) => {
  try {
    return Promise.resolve(fn());
  } catch (err) {
    return Promise.reject(err);
  }
};

promiseTry(() => JSON.parse("not json")).catch((err) => console.log(err.name));
promiseTry(() => "ok").then((value) => console.log(value));`,
          output: ["SyntaxError", "ok"],
        },
        {
          id: "try-native",
          type: "code",
          lang: "js",
          runnable: false,
          caption: "The built-in version, in a browser or a newer Node",
          source: `const user = await Promise.try(() => JSON.parse(input));
console.log(user.name);`,
        },
        {
          id: "try-case",
          type: "realCase",
          title: "The form that sometimes froze instead of showing an error",
          situation: "A submit handler parsed a settings field with `JSON.parse`, then awaited a save request. A `try/catch` wrapped only the `await`.",
          problem: "Invalid JSON made the page freeze with an uncaught SyntaxError. A failed save showed the error message correctly.",
          cause: "`JSON.parse` throws synchronously, before any promise exists, so the `try/catch` around the awaited call never saw it. Only the async failure took the promise path.",
          fix: "The handler runs parsing inside `Promise.try`, so both a synchronous throw and a rejected save become rejections. One `catch` shows the message for either case.",
        },
        {
          id: "q-try",
          type: "question",
          ideaId: "try-catches-throw",
          kind: "choice",
          prompt: "A function throws a SyntaxError before it can return a promise. What does `Promise.try(fn)` do?",
          options: [
            { id: "throw", text: "It throws the SyntaxError at the caller" },
            { id: "reject", text: "It returns a rejected promise with that error" },
            { id: "undefined", text: "It returns undefined" },
          ],
          answerId: "reject",
          why: "That is the point of try: synchronous and asynchronous failures arrive through the same rejection path.",
          difficulty: 1,
        },
        {
          id: "q-try-timing",
          type: "question",
          ideaId: "try-catches-throw",
          kind: "choice",
          prompt: "How does `Promise.try(fn)` differ from `Promise.resolve().then(fn)`?",
          options: [
            { id: "same", text: "They are the same: both run fn in a later microtask", misconceptionId: "try-same-as-then" },
            { id: "now", text: "try calls fn immediately and wraps the result or the throw" },
            { id: "faster", text: "try makes fn run on another thread" },
          ],
          answerId: "now",
          why: "try calls fn synchronously, as a Promise executor would, and only wraps what it returns or throws. then always defers fn to a microtask.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "limits",
      title: "When not to reach for them",
      simpler:
        "If someone already gave you a ticket, don't buy a second one and forget to use it.",
      blocks: [
        {
          id: "limits-1",
          type: "text",
          body: `Both helpers have a narrow job.

- **Already have a promise?** Return it. Wrapping it adds a second promise and a chance to forget to settle the first.
- **\`new Promise\`** is still right when the work starts inside the executor and settles the promise there.
- **\`withResolvers\` is not cancellation.** It gives you the functions to settle, not a way to stop work that is already running.
- **\`Promise.try\` is not a speed-up.** It doesn't move work off the stack. It only changes a throw into a rejection.

The test is simple. Does the existing code already have a promise, or a natural place to settle one? If yes, use that. If the resolver must travel to another function, \`withResolvers\` removes the hand-written deferred. If a function may throw before returning a promise, \`try\` gives it one error path.`,
        },
        {
          id: "limits-compare",
          type: "compare",
          wrong: `const { promise, resolve } = Promise.withResolvers();

fetch("/api/user").then(resolve);
return promise;`,
          right: `return fetch("/api/user");`,
          why: "fetch already returns a promise. The wrapper adds a second promise that stays pending forever when the request fails, because only resolve was passed on.",
        },
        {
          id: "q-limits",
          type: "question",
          ideaId: "not-default",
          kind: "choice",
          prompt: "A helper already receives a promise from `fetch`. What should it return?",
          options: [
            { id: "wrap", text: "A new promise from withResolvers around it", misconceptionId: "every-promise" },
            { id: "same", text: "The fetch promise itself" },
            { id: "await", text: "The result of awaiting it inside the helper only" },
          ],
          answerId: "same",
          why: "Returning the existing promise keeps the value and every error. A wrapper only adds a way to lose them.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "A promise settled by an event, callback or queue",
      "A library that must expose resolve and reject to other code",
      "A function that may throw before it returns a promise",
    ],
    avoid: [
      "Wrapping a promise you already have",
      "Returning resolvers to callers who should not settle it",
      "Using withResolvers as a substitute for cancellation",
    ],
  },

  explain: {
    prompt: "What does Promise.withResolvers return, when is it the right tool, and what does Promise.try add?",
    modelAnswer:
      "withResolvers returns one pending promise together with its resolve and reject, so the code that finishes the work can settle it without living inside the executor. I use it when an event handler, callback or queue is the real settler, and I keep the resolvers private because anyone holding them can end the promise. If I forget to settle it, it stays pending forever. Promise.try runs a function and always returns a promise, so a synchronous throw becomes a rejection and one catch handles both kinds of failure. But when a promise already exists I return it instead of wrapping it.",
  },

  reviewQuestions: [
    {
      id: "r-pair",
      ideaId: "resolvers-pair",
      kind: "predict",
      prompt: "What does this print?",
      code: `const { promise, resolve } = Promise.withResolvers();

promise.then((v) => console.log("then", v));
resolve("a");
resolve("b");
console.log("script");`,
      options: [
        { id: "ab", text: "then a, then b, script", misconceptionId: "every-promise" },
        { id: "script-a", text: "script, then a" },
        { id: "script-b", text: "script, then b" },
      ],
      answerId: "script-a",
      why: "The script runs first. The first resolve settles the promise, and the second is ignored.",
      difficulty: 2,
    },
    {
      id: "r-pending",
      ideaId: "external-settler",
      kind: "choice",
      prompt: "A promise created with withResolvers is never settled. What is the cost?",
      options: [
        { id: "none", text: "None: it is garbage collected at once", misconceptionId: "pending-harmless" },
        { id: "wait", text: "Everything awaiting it waits forever, and its references stay alive" },
        { id: "reject", text: "It rejects by itself after 30 seconds" },
      ],
      answerId: "wait",
      why: "There is no automatic timeout. A promise nobody settles is a permanent pause.",
      difficulty: 2,
    },
    {
      id: "r-try",
      ideaId: "try-catches-throw",
      kind: "choice",
      prompt: "Which problem does Promise.try solve?",
      options: [
        { id: "speed", text: "It makes a slow function run faster" },
        { id: "mixed", text: "It gives a sync throw and an async rejection one error path" },
        { id: "cancel", text: "It cancels work that is already running" },
      ],
      answerId: "mixed",
      why: "The function is wrapped in a promise, so a throw at the start and a rejected promise later both reach the same catch.",
      difficulty: 1,
    },
  ],

  summary: [
    "withResolvers returns a promise with its resolve and reject",
    "Use it when something outside the executor settles the promise",
    "A promise nobody settles stays pending forever",
    "Promise.try turns a synchronous throw into a rejection",
    "Return an existing promise instead of wrapping it",
  ],

  sources: [
    { label: "MDN: Promise.withResolvers()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/withResolvers" },
    { label: "MDN: Promise.try()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/try" },
    { label: "javascript.info: Promise API", url: "https://javascript.info/promise-api" },
  ],
};
