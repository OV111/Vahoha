// Same shape as api-errors.js (learn_topics). A concept topic for the
// Express tracks; the error lane is covered in depth by api-errors.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "express-middleware",
  title: "Express middleware and next()",
  mystery: "The request logger was registered after the routes. The API worked perfectly — and not a single request was logged. Why?",
  minutes: 30,
  lang: "js",
  requires: ["http-basics", "js-promises"],

  shortAnswer:
    "Express runs handlers in the order they were registered. Each receives (req, res, next): calling next() hands the request to the next matching handler, while sending a response — or doing nothing — ends the chain. next(err) skips ahead to error-handling middleware, which has four arguments and must come after the routes. app.use matches path prefixes for every method; app.METHOD matches one method and one path.",

  ideas: [
    { id: "order", text: "Handlers run in registration order; the order of app.use calls is the run order" },
    { id: "handoff", text: "next() passes control forward; a handler that responds or calls nothing ends the chain" },
    { id: "match", text: "app.use matches path prefixes for every method; app.get matches one method and path" },
    { id: "err-lane", text: "next(err) skips to error middleware, which needs four arguments and is registered after the routes" },
    { id: "async-errors", text: "In Express 5 a rejected promise in a handler reaches the error middleware on its own; in Express 4 it hangs" },
  ],

  misconceptions: [
    {
      id: "use-exact",
      belief: "app.use('/users') only matches the exact path /users",
      correction: "app.use matches prefixes: /users, /users/7 and /users/7/posts all run it, for every HTTP method. Use app.get('/users') for one method and path.",
    },
    {
      id: "forgot-next",
      belief: "If a middleware forgets next(), Express figures it out or the route still runs",
      correction: "Nothing happens. The request sits until the client times out. Every middleware must call next() or send a response.",
    },
    {
      id: "send-then-next",
      belief: "You can send a response and still call next() to run more middleware",
      correction: "The response is already sent. If a later handler tries to write again, Express throws 'Cannot set headers'. One handler answers; the rest observe.",
    },
    {
      id: "error-anywhere",
      belief: "Error-handling middleware works wherever you register it",
      correction: "It must have four arguments (err, req, res, next) and sit after the routes, or errors never reach it.",
    },
  ],

  sections: [
    {
      id: "chain",
      title: "A pipeline of handlers",
      simpler:
        "An assembly line: each station inspects the item and either passes it on or stops the line. Nobody works ahead of their station.",
      blocks: [
        text(
          "chain-1",
          `Express does not have 'routes' and 'middleware' as separate things. It has **one ordered list of functions**, and every request walks the list from the top.

Each function gets the same three arguments: \`req\`, \`res\` and \`next\`. What it does with them decides what happens next:

- \`next()\` — pass the request to the next matching function.
- \`res.send(...)\` / \`res.json(...)\` — answer and end the walk.
- \`next(err)\` — skip to the error handlers (covered below).
- Nothing — the request hangs until the client gives up.

That is why **registration order is execution order**. A logger registered after the routes never sees a request, because the route answered first.`,
        ),
        {
          id: "chain-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A tiny version of Express's chain, in plain JS",
          source: `const stack = [];
const use = (fn) => stack.push(fn);
const handle = (req, res) => {
  let i = 0;
  const next = () => stack[i++]?.(req, res, next);
  next();
};

use((req, res, next) => { req.count = 1; next(); });
use((req, res, next) => { req.count++; next(); });
use((req, res) => res.json({ count: req.count }));

const res = { json: (body) => console.log("answered:", JSON.stringify(body)) };
handle({}, res);`,
          output: ['answered: {"count":2}'],
        },
        question(
          "q-order",
          "order",
          "You register the auth middleware after your routes. What happens to protected routes?",
          {
            never: "The middleware never runs for them — the routes answer first",
            always: "It still runs, Express sorts middleware before routes",
            error: "Express refuses to start",
          },
          "never",
          "There is one list, walked in order. Anything registered later only sees requests that reach it.",
        ),
        question(
          "q-run",
          "order",
          "Three middleware are registered: logger, then auth, then routes. A request arrives. What runs first?",
          {
            logger: "The logger — the first registered function that matches",
            auth: "Auth, because it is the most important",
            route: "The route handler, because routes run before middleware",
          },
          "logger",
          "Matching functions run in registration order, whatever their job.",
        ),
      ],
    },
    {
      id: "next",
      title: "next() is the handoff",
      simpler:
        "Each station on the line has three choices: stamp the form and pass it on, keep it and deal with it, or drop it in the reject bin.",
      blocks: [
        text(
          "next-1",
          `A middleware has exactly three ways to end its turn:

1. **\`next()\`** — I am done observing or modifying; continue down the chain.
2. **Send a response** — \`res.json(...)\`, \`res.send(...)\`. The request is over; later handlers never run.
3. **Do nothing** — a bug. The request hangs until the client times out.

The most common production bug in Express is a middleware that does its check, finds everything fine, and forgets \`next()\`. Every request that passes the check stalls forever while the failures get a clean answer — which makes it look like the middleware 'works'.

And once you answer, you are done. Calling \`next()\` after \`res.json()\` lets a later handler try to write a second response, which throws \`Cannot set headers after they are sent\`.`,
        ),
        {
          id: "next-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A handler that neither answers nor calls next leaves the request hanging",
          source: `function walk(stack, req) {
  let i = 0;
  let answered = false;
  const res = { send: () => { answered = true; } };
  const next = () => stack[i++]?.(req, res, next);
  next();
  return answered ? "answered" : "hung until timeout";
}

const good = [(req, res, next) => next(), (req, res) => res.send("ok")];
const bad = [(req, res, next) => { /* checked the token, forgot next() */ }];

console.log("good chain:", walk(good, {}));
console.log("bad chain:", walk(bad, {}));`,
          output: ["good chain: answered", "bad chain: hung until timeout"],
        },
        compare(
          "next-compare",
          `app.use((req, res, next) => {
  if (!req.user) return res.status(401).json({ error: "no auth" });
  // oops, forgot next() on the happy path
});`,
          `app.use((req, res, next) => {
  if (!req.user) return res.status(401).json({ error: "no auth" });
  next(); // pass the request down the chain
});`,
          "On the left, valid requests hang forever while invalid ones get a clean 401 — the worst kind of bug to notice. On the right, both paths end their turn properly.",
        ),
        realCase(
          "next-case",
          "The API that answered nothing",
          "An auth middleware checked the bearer token, sent a 401 when it was missing, and on success attached req.user — then simply ended.",
          "Every authenticated request hung until the load balancer timed out at 30 seconds. Only unauthenticated requests, which got the 401, ever completed.",
          "The middleware never called next() on the success path, so the chain stopped dead with the request unanswered.",
          "Adding next() fixed it instantly. The team then added a lint rule and a smoke test that asserts every protected endpoint answers, so a silent hang can't ship again.",
        ),
        question(
          "q-hang",
          "handoff",
          "A middleware attaches req.user and returns without calling next() or sending a response. What does the client see?",
          {
            hang: "The request hangs until it times out",
            next: "Express calls the next middleware automatically",
            error: "An immediate 500 error",
          },
          "hang",
          "Doing nothing is not an error Express can catch. The chain just stops.",
        ),
        question(
          "q-send-next",
          "handoff",
          "A handler calls res.json(order) and then next(). What can go wrong downstream?",
          {
            nothing: "Nothing, next() after a response is harmless",
            double: "A later handler may try to send a second response and Express throws 'Cannot set headers'",
            loop: "The chain restarts from the top",
          },
          "double",
          "Answering ends the request. next() after that invites a second write to a finished response.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "paths",
      title: "Paths decide who runs",
      simpler:
        "A security guard at the building entrance checks everyone. A guard inside the records room only checks people who walk in there.",
      blocks: [
        text(
          "paths-1",
          `Not every function runs for every request. The path decides:

- **\`app.use('/api', fn)\`** — runs for \`/api\`, \`/api/users\`, \`/api/users/7/posts\`... any path that starts with the mount point, and for **every HTTP method**. Inside \`fn\`, \`req.url\` is stripped of the mount prefix.
- **\`app.get('/users/:id', fn)\`** — runs only for \`GET\` on that one path pattern.
- **\`app.use('/api', router)\`** — mounts a whole \`express.Router()\`, a mini chain with its own middleware, under that prefix.

A common trap: \`app.use('/api', ...))\` does not match \`/apiary\` — Express matches on path segments, not raw string prefixes. And \`app.use((req, res, next) => ...)\` with no path matches everything.`,
        ),
        {
          id: "paths-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Prefix matching on path segments, not raw strings",
          source: `const mounted = (mount, url) =>
  url === mount || url.startsWith(mount + "/");

for (const url of ["/api", "/api/users", "/api/users/7", "/apiary", "/users"]) {
  console.log(url.padEnd(14), "->", mounted("/api", url) ? "runs" : "skips");
}`,
          output: [
            "/api           -> runs",
            "/api/users     -> runs",
            "/api/users/7   -> runs",
            "/apiary        -> skips",
            "/users         -> skips",
          ],
        },
        question(
          "q-use-prefix",
          "match",
          "app.use('/users', logger) is registered. Which requests run logger?",
          {
            all: "Every request to the app",
            prefix: "GET, POST, DELETE... on /users, /users/7, /users/7/posts — any method, any sub-path",
            exact: "Only GET /users exactly",
          },
          "prefix",
          "use matches path prefixes across all methods. For one method and path, use app.METHOD.",
        ),
        question(
          "q-router",
          "match",
          "You mount a router with app.use('/api', router), and inside it define router.get('/users'). What URL does it serve?",
          {
            joined: "/api/users",
            inner: "/users only — the mount prefix is ignored",
            both: "Both /api/users and /users",
          },
          "joined",
          "The mount prefix and the router's own paths combine. Inside the router, req.url has already lost the '/api' part.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "errors",
      title: "Errors take the express lane",
      simpler:
        "When something goes wrong on the line, the item doesn't go back to the start — it goes straight to the rejects table at the end, skipping every station in between.",
      blocks: [
        text(
          "errors-1",
          `Normal \`next()\` walks forward one step. **\`next(err)\` jumps**: Express skips every remaining normal middleware and route, and lands on the first **error-handling middleware** — a function with **four arguments**, \`(err, req, res, next)\`. The fourth argument is how Express knows it is for errors.

Two rules make it work:

1. **Register it last**, after all routes, or errors thrown earlier never reach it.
2. **Call \`next(err)\` or throw** from anywhere in the chain — middleware, route handlers, even inside \`next()\` callbacks.

In **Express 5**, a rejected promise in an async handler is forwarded to the error middleware automatically. In **Express 4** it was not, which is why older code wraps every async route in try/catch. This repo runs Express 5.`,
        ),
        {
          id: "errors-code",
          type: "code",
          lang: "js",
          runnable: false,
          caption: "The shape of an error lane",
          source: `app.use((req, res, next) => {
  if (!req.user) return next(new Error("no auth")); // jumps to error middleware
  next();
});

app.get("/orders/:id", async (req, res) => {
  const order = await findOrder(req.params.id); // a throw or rejection lands in the error lane too
  res.json(order);
});

// Last: four arguments is the signal that this one handles errors.
app.use((err, req, res, next) => {
  res.status(500).json({ code: "internal", message: "Something went wrong." });
});`,
        },
        realCase(
          "errors-case",
          "The error handler that never ran",
          "A team added a four-argument error middleware to return JSON errors, and tested it by calling next(new Error(...)) from a route.",
          "Some errors still produced Express's default HTML error page in production.",
          "The error middleware had been registered before the routes. Errors thrown in routes walked past it to the default handler.",
          "Moving the error middleware to the bottom of app.js — after every route — made every error take the JSON lane.",
        ),
        question(
          "q-err",
          "err-lane",
          "A route throws an error. Which middleware answers?",
          {
            four: "The first error-handling middleware after the routes — the one with four arguments",
            next: "The next normal middleware in line",
            none: "None; Express sends its default HTML page",
          },
          "four",
          "next(err) skips normal handlers and lands on the first function with the (err, req, res, next) signature.",
        ),
        question(
          "q-async",
          "async-errors",
          "An async route handler rejects in Express 5. What happens?",
          {
            auto: "Express forwards the rejection to the error middleware automatically",
            hang: "The request hangs, because promises are not handled",
            crash: "The whole process crashes",
          },
          "auto",
          "Express 5 detects rejected promises in handlers. Express 4 could not — that is why old code wraps every async route.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Ordering app.use calls so logging, parsing and auth run before routes",
      "Deciding between app.use (prefix, all methods) and app.METHOD (one path, one method)",
      "Sending errors down the four-argument lane with next(err)",
      "Debugging requests that hang with no error message",
    ],
    avoid: [
      "Registering middleware after the routes that need it",
      "Forgetting next() on the success path of a check",
      "Calling next() after sending a response",
    ],
  },

  explain: {
    prompt: "Explain how Express middleware works: what next() does, why order matters, and how errors reach the error handler.",
    modelAnswer:
      "Express keeps one ordered list of functions. Every request walks it from the top, and each function gets (req, res, next). Calling next() hands the request to the next matching function; sending a response ends the walk; doing nothing leaves the request hanging until timeout. That is why registration order is execution order — a logger or auth middleware registered after the routes never sees those requests. Paths decide who runs: app.use matches a path prefix for every method, app.get matches one method and path, and routers mount under a prefix. Errors are different: next(err) skips every normal handler and lands on the first error-handling middleware, which must have four arguments and be registered after all routes. In Express 5 a rejected promise in an async handler reaches it automatically; in Express 4 it hung, which is why older code wraps every async route.",
  },

  reviewQuestions: [
    reviewQuestion("r-order", "order", "What decides the order middleware runs in?", { register: "The order of app.use calls", path: "Alphabetical path order", method: "The HTTP method of the request" }, "register", "There is one list, walked top to bottom."),
    reviewQuestion("r-next", "handoff", "A middleware calls neither next() nor res.send(). What happens?", { hang: "The request hangs until the client times out", auto: "Express moves to the next middleware", error: "A 500 is sent" }, "hang", "Doing nothing is a silent bug, not an error Express can catch."),
    reviewQuestion("r-use", "match", "app.use('/api', fn) matches which requests?", { exact: "Only GET /api exactly", prefix: "Any method on /api and its sub-paths", post: "Only POST requests" }, "prefix", "use matches path prefixes across all methods; app.METHOD matches one method and path."),
    reviewQuestion("r-err", "err-lane", "How does Express know a function is error-handling middleware?", { name: "Its function name", args: "It takes four arguments, (err, req, res, next)", path: "It is registered under /errors" }, "args", "The arity is the signal, and it must sit after the routes."),
    reviewQuestion("r-ex5", "async-errors", "In Express 5, what happens when an async handler's promise rejects?", { auto: "It is forwarded to the error middleware automatically", hang: "The request hangs", wrap: "You must wrap every route in try/catch" }, "auto", "Express 5 handles rejections; Express 4 did not."),
  ],

  summary: [
    "Express runs one ordered list of functions; registration order is execution order",
    "next() hands the request forward; a response or silence ends the chain",
    "app.use matches path prefixes for all methods; app.METHOD matches one method and path",
    "next(err) skips to error middleware, which needs four arguments and comes last",
    "Express 5 forwards rejected promises to the error lane; Express 4 did not",
  ],

  sources: [
    { label: "Express — Using middleware", url: "https://expressjs.com/en/guide/using-middleware.html" },
    { label: "Express — Writing middleware", url: "https://expressjs.com/en/guide/writing-middleware.html" },
    { label: "Express — Error handling", url: "https://expressjs.com/en/guide/error-handling.html" },
  ],
};
