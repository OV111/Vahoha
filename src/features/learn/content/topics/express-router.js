// Same shape as express-middleware.js (learn_topics). Routers are the same
// chain as middleware, scoped to one resource.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "express-router",
  title: "Express routers",
  mystery: "GET /api/users returned the admin list to normal users. Both routers had a /users route; the bug was two lines of mount order. How?",
  minutes: 30,
  lang: "js",
  requires: ["http-basics", "express-middleware"],

  shortAnswer:
    "express.Router() is a mini middleware chain for one resource: it has its own use/get/post and its own next(). You define its routes, then mount it with app.use('/api/users', router), and the prefix joins the router's own paths. Inside the router, req.url loses the mount prefix and req.baseUrl keeps it. One router per resource keeps files small, and mount order matters because the first match wins.",

  ideas: [
    { id: "mini-chain", text: "A Router is its own middleware chain with use/get/post and its own next()" },
    { id: "mount", text: "app.use('/api', router) joins the prefix with the router's paths; req.url inside loses the prefix" },
    { id: "per-resource", text: "One router per resource keeps each file focused and lets teams own files" },
    { id: "thin-routes", text: "Routes stay thin: parse input, call a controller or service, send the response" },
    { id: "order-shadow", text: "Mount order matters: a broad router mounted first can shadow a specific one" },
  ],

  misconceptions: [
    {
      id: "url-kept",
      belief: "Inside a mounted router, req.url still contains the mount prefix",
      correction: "Express strips it: for app.use('/api', router), a request to /api/users arrives inside the router as req.url '/users' and req.baseUrl '/api'.",
    },
    {
      id: "order-free",
      belief: "The order you mount routers doesn't matter",
      correction: "The first router with a matching route answers. Mount specific paths before broad ones, or the broad one shadows them.",
    },
    {
      id: "fat-route",
      belief: "Putting all the logic inside the route handler is fine while the file is small",
      correction: "Fat handlers can't be tested without HTTP and grow into 200-line functions. Keep routes thin and push logic into controllers or services.",
    },
  ],

  sections: [
    {
      id: "what",
      title: "A router is a mini chain",
      simpler:
        "A department store doesn't keep one giant directory for the whole building. Each floor has its own, and you check the floor's directory once you're inside.",
      blocks: [
        text(
          "what-1",
          `\`express.Router()\` gives you the same machinery as \`app\` — \`use\`, \`get\`, \`post\`, \`param\`, \`route\` — in a small object you can mount anywhere:

\`\`\`js
const router = express.Router();

router.use(requireAuth);          // runs for every route in this router
router.get("/", listOrders);
router.get("/:id", getOrder);
router.post("/", createOrder);

app.use("/api/orders", router);   // now serves /api/orders, /api/orders/42...
\`\`\`\n
Inside the router, \`next()\` works exactly like app-level middleware: the router is itself middleware, so a router-level \`next()\` can even pass control back out to the app. The same \`req\` and \`res\` objects flow through — a router is not a separate app.`,
        ),
        {
          id: "what-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Route matching: method, path segments, first match wins",
          source: `const match = (pattern, url) => {
  const p = pattern.split("/");
  const u = url.split("/");
  return p.length === u.length && p.every((s, i) => s.startsWith(":") || s === u[i]);
};

const routes = [
  { method: "GET", path: "/users", fn: () => "user list" },
  { method: "GET", path: "/users/:id", fn: () => "one user" },
];

const handle = (method, url) => {
  const hit = routes.find((r) => r.method === method && match(r.path, url));
  return hit ? hit.fn() : "404";
};

console.log(handle("GET", "/users"));
console.log(handle("GET", "/users/7"));
console.log(handle("POST", "/users"));`,
          output: ["user list", "one user", "404"],
        },
        question(
          "q-mini",
          "mini-chain",
          "What is express.Router()?",
          {
            app: "A separate Express app with its own server",
            chain: "A mini middleware chain for one resource, mounted into the app",
            fn: "A single middleware function",
          },
          "chain",
          "It has its own routes and middleware but shares the app's req and res. Mounting it is what connects it.",
        ),
        question(
          "q-router-next",
          "mini-chain",
          "router.use(authCheck) is registered, then router.get('/orders'). What runs for GET /api/orders?",
          {
            both: "authCheck first, then the route — the router walks its own chain in order",
            route: "Only the route; router.use applies to other routers",
            app: "The app-level middleware runs again inside the router",
          },
          "both",
          "A router is a chain like the app's. Its middleware run for every request that reaches it, in order.",
        ),
      ],
    },
    {
      id: "mount",
      title: "Mounting joins the paths",
      simpler:
        "The '/api' sign at the door is part of the address, not the room number. Once you're inside, you just say 'orders, third door'.",
      blocks: [
        text(
          "mount-1",
          `Mounting is string joining plus prefix stripping:

\`\`\`js
app.use("/api", apiRouter);       // apiRouter.get("/users")  ->  GET /api/users
app.use("/api", require("./routes/orders")); // router.get("/:id") -> GET /api/123
\`\`\`

Inside the router, Express has already **stripped the mount prefix**: \`req.url\` is \`/users\`, and \`req.baseUrl\` is \`/api\`. That is why routers can be mounted at different prefixes — \`/api/v1\` and \`/internal\` — without changing their code.

Two edge cases: a request to exactly \`/api\` arrives with \`req.url === "/"\`, and \`app.use(router)\` with no path mounts at \`/\`, matching everything.`,
        ),
        {
          id: "mount-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "What the router sees: prefix stripped, kept in baseUrl",
          source: `const mount = "/api";
const seen = (reqUrl) => {
  const url = reqUrl === mount ? "/" : reqUrl.slice(mount.length);
  return { url, baseUrl: mount };
};

for (const raw of ["/api/users", "/api/users/7", "/api"]) {
  const { url, baseUrl } = seen(raw);
  console.log(raw, "-> url:", url, "| baseUrl:", baseUrl);
}`,
          output: ["/api/users -> url: /users | baseUrl: /api", "/api/users/7 -> url: /users/7 | baseUrl: /api", "/api -> url: / | baseUrl: /api"],
        },
        question(
          "q-mount",
          "mount",
          "router.get('/orders') is mounted with app.use('/api/v1', router). Which URL does it serve?",
          {
            joined: "/api/v1/orders",
            inner: "/orders",
            double: "/api/v1/api/v1/orders",
          },
          "joined",
          "The mount prefix and the router's path are concatenated. The router's code stays the same wherever it is mounted.",
        ),
        question(
          "q-baseurl",
          "mount",
          "Inside the router, a request to /api/users/7 arrives. What are req.url and req.baseUrl?",
          {
            full: "req.url is /api/users/7",
            split: "req.url is /users/7 and req.baseUrl is /api",
            empty: "req.url is empty and req.baseUrl is /api/users/7",
          },
          "split",
          "Express strips the mount into baseUrl so the router only matches its own paths.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "organize",
      title: "One router per resource",
      simpler:
        "Each department keeps its own filing cabinet. When the orders team needs a new form, they open the orders cabinet — not the one drawer that holds everything.",
      blocks: [
        text(
          "organize-1",
          `The point of routers is not shorter files — it is **ownership**. A typical layout:

\`\`\`
routes/
  users.js     -> /api/users
  orders.js    -> /api/orders
  auth.js      -> /api/auth
controllers/   -> the logic each route calls
services/      -> the business rules and DB calls
\`\`\`

\`\`\`js
// routes/orders.js — thin: parse, delegate, respond
router.get("/:id", validate(paramsSchema), async (req, res) => {
  const order = await ordersService.getById(req.params.id);
  if (!order) throw new HttpError(404, "order_not_found", "No such order.");
  res.json(order);
});
\`\`\`

Rules of thumb: **one router per resource**, mounted once in \`app.js\`; **routes stay thin** — validation middleware in, controller or service call, response out; **shared router middleware** (auth, rate limits) goes on the router or the mount, not copied into every route.`,
        ),
        compare(
          "organize-compare",
          `router.get("/:id", async (req, res) => {
  const order = await db.collection("orders").findOne({ _id: new ObjectId(req.params.id) });
  if (!order) return res.status(404).send("not found");
  const user = await db.collection("users").findOne({ _id: order.userId });
  // ...40 more lines of queries and formatting
  res.json({ ...order, userName: user.name });
});`,
          `router.get("/:id", async (req, res) => {
  res.json(await ordersService.getOrderView(req.params.id));
});`,
          "The left route does validation, three queries and formatting inline — untestable without HTTP and impossible to reuse. The right one delegates; the service can be unit-tested directly.",
        ),
        realCase(
          "organize-case",
          "The 900-line app.js",
          "A solo project grew to 60 endpoints, all in one app.js with inline database calls. Every change risked breaking an unrelated route, and onboarding a second developer meant reading the whole file.",
          "Bug fixes shipped late because nobody could predict which route a shared helper touched. Code review became 'read all of it'.",
          "Routes, queries and response shaping lived in one file, so there was no boundary to test or own.",
          "The app was split into one router per resource plus controllers and a service layer. app.js shrank to mounts and middleware; each resource became a small file a teammate could own.",
        ),
        question(
          "q-resource",
          "per-resource",
          "Why one router per resource instead of one router for everything?",
          {
            size: "Smaller files are easier to read, and each resource gets its own middleware, tests and owner",
            speed: "It makes requests faster",
            required: "Express requires one router per resource",
          },
          "size",
          "The win is organization and ownership, not performance. Express does not care how you split them.",
        ),
        question(
          "q-thin",
          "thin-routes",
          "What should a route handler contain?",
          {
            all: "All the business logic — that keeps it in one place",
            thin: "Input validation, a call to a controller or service, and the response",
            none: "Nothing; routes should only call middleware",
          },
          "thin",
          "Thin handlers are testable without HTTP and reusable. The logic lives in services that any caller can use.",
        ),
      ],
    },
    {
      id: "order",
      title: "Mount order can shadow routes",
      simpler:
        "If two signs point to the same door, the first one you read wins — even if it was the wrong one.",
      blocks: [
        text(
          "order-1",
          `Routers answer in mount order, and **the first matching route wins**. Two mounts that overlap create a trap:

\`\`\`js
app.use("/api", adminRouter);        // has GET /users -> admin list
app.use("/api", userRouter);         // has GET /users -> normal list
// GET /api/users always hits adminRouter first
\`\`\`

Overlap comes from shared prefixes: \`/api\` and \`/api/users\`, or \`/\` mounted early with a catch-all. The fix is ordering — **specific mounts before broad ones** — and keeping paths unique across routers. When in doubt, log \`req.baseUrl + req.url\` in a debug middleware to see which router actually answered.`,
        ),
        realCase(
          "order-case",
          "The admin list for everyone",
          "An admin panel was added as a second router mounted at /api/admin. A week later, normal users reported seeing admin fields in the user list.",
          "GET /api/users started returning the admin projection for everyone. Nothing in the user router had changed.",
          "The admin router had been mounted at /api with its own /users route for convenience, one line above the real user router. Its route matched first and shadowed it.",
          "The admin router moved to /api/admin only, and a test now asserts each public endpoint returns the public shape. Mount order in app.js is documented: specific prefixes first.",
        ),
        question(
          "q-shadow",
          "order-shadow",
          "Two routers mounted at /api both define GET /users. Which answers?",
          {
            first: "The one mounted first",
            last: "The one mounted last",
            merge: "Both run and their responses merge",
          },
          "first",
          "The chain walks mounts in order and the first matching route sends the response. Later matches never run.",
        ),
        question(
          "q-fix",
          "order-shadow",
          "How do you prevent one router from shadowing another's routes?",
          {
            order: "Mount specific prefixes before broad ones and keep paths unique across routers",
            rename: "Give every router a completely different prefix",
            merge: "Merge all routers into one giant router",
          },
          "order",
          "Ordering plus unique paths removes the overlap. Merging everything recreates the problem the routers were meant to solve.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Grouping routes by resource: users, orders, auth each get a router",
      "Applying shared middleware to one resource without repeating it per route",
      "Keeping route files thin by delegating to controllers and services",
      "Mounting the same router at different prefixes like /api/v1 and /internal",
    ],
    avoid: [
      "One giant router or one giant app.js as the app grows",
      "Fat route handlers with queries and formatting inline",
      "Overlapping mounts without thinking about which one answers first",
    ],
  },

  explain: {
    prompt: "How do you organize a growing Express API? Explain routers, mounting, and why order matters.",
    modelAnswer:
      "express.Router() is a mini middleware chain for one resource — it has its own use/get/post and its own next(), but shares the app's req and res. You define routes in a per-resource file, then mount it with app.use('/api/orders', router); the prefix joins the router's paths, so router.get('/:id') serves /api/orders/42. Inside the router, req.url loses the prefix and req.baseUrl keeps it, which is what lets the same router mount at different prefixes. Routes stay thin — validate input, call a controller or service, send the response — so the logic is testable without HTTP. Mount order matters because the chain walks mounts in order and the first matching route wins: overlapping prefixes like /api and /api/users can shadow each other, so mount specific paths first and keep paths unique across routers.",
  },

  reviewQuestions: [
    reviewQuestion("r-router", "mini-chain", "What is express.Router()?", { app: "A separate server", chain: "A mini middleware chain for one resource, mounted into the app", mw: "A single middleware function" }, "chain", "It has its own routes and middleware but shares req and res."),
    reviewQuestion("r-mount", "mount", "router.get('/users') mounted at app.use('/api', router) serves which URL?", { joined: "/api/users", inner: "/users", both: "Both /api/users and /users" }, "joined", "The prefix and the router path concatenate."),
    reviewQuestion("r-url", "mount", "Inside a router mounted at /api, what is req.url for a request to /api/users?", { full: "/api/users", stripped: "/users", empty: "/" }, "stripped", "The mount moves to req.baseUrl; the router matches only its own paths."),
    reviewQuestion("r-order", "order-shadow", "Two routers mounted at /api both define GET /users. Which answers?", { first: "The one mounted first", last: "The one mounted last", both: "Both, merged" }, "first", "First match wins; the chain stops at the first response."),
    reviewQuestion("r-thin", "thin-routes", "What belongs in a route handler?", { all: "All business logic inline", thin: "Validation, a service call, and the response", none: "Only middleware" }, "thin", "Thin routes stay testable; logic lives in services."),
  ],

  summary: [
    "express.Router() is a mini middleware chain for one resource",
    "app.use('/api', router) joins prefix and paths; req.url loses the prefix, req.baseUrl keeps it",
    "One router per resource gives files, tests and owners",
    "Keep routes thin: validate, delegate to a service, respond",
    "Mount order matters — the first matching route wins and can shadow others",
  ],

  sources: [
    { label: "Express — Router API", url: "https://expressjs.com/en/4x/api.html#router" },
    { label: "Express — Routing", url: "https://expressjs.com/en/guide/routing.html" },
    { label: "Express — Using middleware", url: "https://expressjs.com/en/guide/using-middleware.html" },
  ],
};
