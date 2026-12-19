// Same shape as express-middleware.js (learn_topics). The Bearer-token
// middleware pattern for Express; JWT internals live in the jwt topic.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "auth-middleware",
  title: "Auth middleware: the Bearer token check",
  mystery: "Half the routes checked the token and half forgot. A user with a valid login got 401s only on /api/admin — because that router mounted the auth check in the wrong order.",
  minutes: 30,
  lang: "js",
  requires: ["jwt", "rest-design"],

  shortAnswer:
    "Auth middleware reads the Authorization: Bearer <token> header, verifies the JWT signature and expiry, attaches the decoded user to req.user, and calls next() — or answers 401 and stops the chain. Mount it once on a router (router.use(requireAuth)) so every route under it is protected, and never trust a user id sent in the body or query — only what the verified token says.",

  ideas: [
    { id: "bearer-header", text: "The token arrives as 'Authorization: Bearer <jwt>'; parse it carefully and reject anything else" },
    { id: "verify-not-decode", text: "jwt.verify checks signature + expiry; jwt.decode only reads — using decode lets forged tokens through" },
    { id: "req-user", text: "A verified middleware attaches req.user (sub, role); downstream code trusts only that, never client-sent ids" },
    { id: "401-vs-403", text: "401 = not authenticated (no/invalid token); 403 = authenticated but not allowed" },
    { id: "mount-order", text: "router.use(auth) protects everything after it in that router — mount order decides what's public" },
    { id: "alg-confusion", text: "Pass a fixed algorithms list to verify — accepting 'none' or letting the token choose the algorithm is a classic forgery" },
  ],

  misconceptions: [
    {
      id: "decode-ok",
      belief: "jwt.decode is fine for reading who the user is",
      correction: "decode never checks the signature — a client can write any payload. Always jwt.verify with your secret and a fixed algorithm list.",
    },
    {
      id: "trust-body",
      belief: "If the client sends userId in the body, you can use it after checking the token once",
      correction: "Never trust client-sent ids. Take the user id from the verified token's sub claim — body/query ids are attacker-controlled.",
    },
    {
      id: "401-forbidden",
      belief: "403 is the right answer for a missing or expired token",
      correction: "401 means 'authenticate first' (missing/bad/expired token). 403 means 'I know who you are, and you can't do this'.",
    },
    {
      id: "per-route",
      belief: "You must copy the auth check into every route handler",
      correction: "Mount it once with router.use(requireAuth) — the middleware chain protects every route registered after it on that router.",
    },
  ],

  sections: [
    {
      id: "middleware",
      title: "Writing the middleware",
      simpler:
        "The bouncer checks your ticket once at the door and hands the guard a stamped pass (req.user) — every room inside trusts the pass, not what you claim.",
      blocks: [
        text(
          "middleware-1",
          `An auth middleware is an ordinary Express middleware that either attaches the user or stops the request:

\`\`\`js
import jwt from "jsonwebtoken";

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Missing bearer token." });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"], // never let the token pick the algorithm
    });
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
}
\`\`\`

Three details carry the security:

- **\`jwt.verify\`, not \`jwt.decode\`** — verify checks the signature and \`exp\`; decode trusts whatever the client wrote.
- **Fixed \`algorithms\`** — without it, an attacker can sign with \`alg: "none"\` or confuse HMAC/RSA.
- **\`req.user\` comes only from the verified payload** — never merge in \`req.body.userId\`.`,
        ),
        {
          id: "middleware-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The check in plain JS: verify, then attach, then next",
          source: `// Toy version of the middleware logic — real jwt.verify is async-safe
// but the branching is identical.
function gate(header, verify) {
  const [scheme, token] = (header || "").split(" ");
  if (scheme !== "Bearer" || !token) return "401 missing";
  try {
    const user = verify(token); // throws on bad signature/expiry
    return "next as " + user.id;
  } catch {
    return "401 invalid";
  }
}

const verify = (t) => (t === "good" ? { id: "u_123" } : null) || (() => { throw new Error("bad"); })();
console.log(gate("Bearer good", verify));
console.log(gate("Bearer forged", verify));
console.log(gate("Token good", verify));
console.log(gate(undefined, verify));`,
          output: [
            "next as u_123",
            "401 invalid",
            "401 missing",
            "401 missing",
          ],
        },
        question(
          "q-verify",
          "verify-not-decode",
          "Why must the middleware use jwt.verify instead of jwt.decode?",
          {
            sig: "verify checks the signature and expiry; decode trusts the payload blindly",
            speed: "verify is faster than decode",
            format: "decode returns a different shape",
          },
          "sig",
          "decode only base64-decodes — anyone can forge a payload. verify proves the server (or its secret) signed it.",
        ),
        question(
          "q-scheme",
          "bearer-header",
          "A request sends 'Authorization: Token abc123' (not Bearer). What should the middleware do?",
          {
            accept: "Try to verify 'abc123' anyway",
            reject: "401 — the scheme isn't Bearer",
            ignore: "Skip auth for this request",
          },
          "reject",
          "Check the scheme explicitly; accepting other schemes invites confused-deputy bugs.",
        ),
        question(
          "q-alg",
          "alg-confusion",
          "Why pass { algorithms: ['HS256'] } to jwt.verify?",
          {
            pin: "It pins the algorithm — the token can't downgrade to 'none' or switch to RSA",
            speed: "It's faster than letting the token choose",
            format: "The library requires it for HS256 only",
          },
          "pin",
          "Without a fixed list, an attacker can set alg:'none' (unsigned token accepted) or exploit RS256/HS256 confusion.",
          { difficulty: 3 },
        ),
      ],
    },
    {
      id: "mounting",
      title: "Mounting it so nothing is missed",
      simpler:
        "Put the bouncer at the entrance of the protected wing, not inside each room — and keep the lobby (login, health checks) outside.",
      blocks: [
        text(
          "mounting-1",
          `The common bug is protecting routes one by one and missing one. Mount the middleware on the router instead:

\`\`\`js
const router = express.Router();

router.post("/login", login);          // public
router.get("/health", health);         // public

router.use(requireAuth);               // everything below needs a token
router.get("/me", me);
router.post("/posts", createPost);
router.delete("/posts/:id", deletePost);
\`\`\`

Express runs middleware in registration order — \`router.use(requireAuth)\` guards every route defined **after** it, and nothing before it. Two patterns extend it:

\`\`\`js
// role check on top of auth
function requireRole(...roles) {
  return (req, res, next) =>
    roles.includes(req.user?.role) ? next() : res.sendStatus(403);
}
router.delete("/admin/users/:id", requireAuth, requireRole("admin"), handler);
\`\`\`

Keep \`/login\`, \`/register\`, \`/health\` and password-reset **above** the \`use\` line — they must work without a token.`,
        ),
        question(
          "q-order",
          "mount-order",
          "router.use(requireAuth) is registered, then router.get('/me') after it. Is /me protected?",
          {
            yes: "Yes — middleware applies to routes registered after it",
            no: "No — order doesn't matter",
            onlypost: "Only for POST routes",
          },
          "yes",
          "Express matches in registration order: the use() line guards everything defined below it on that router.",
          { difficulty: 2 },
        ),
        question(
          "q-public",
          "mount-order",
          "Which routes must stay ABOVE router.use(requireAuth)?",
          {
            all: "Every route, for consistency",
            public: "Login, register, health checks — anything callable without a token",
            none: "None — put it at the very top",
          },
          "public",
          "Auth endpoints and health checks must be reachable without a token, so they register before the guard.",
        ),
      ],
    },
    {
      id: "errors",
      title: "401 vs 403, and what goes wrong downstream",
      simpler:
        "401 is the bouncer saying 'show me a ticket'; 403 is the manager saying 'even with a ticket, this room isn't yours'. Downstream, only the verified identity counts.",
      blocks: [
        text(
          "errors-1",
          `Get the status codes right — clients and monitoring treat them differently:

| Situation | Status | Why |
| --- | --- | --- |
| No Authorization header | 401 | Not authenticated |
| Bad signature / expired token | 401 | Credentials invalid |
| Valid token, role too low | 403 | Authenticated, not authorized |

And the rule that prevents IDOR (insecure direct object reference): **the user id in the URL or body is a request, not a fact.** After auth, compare it against \`req.user.id\` — or better, scope the query itself:

\`\`\`js
// BAD: trusts the client's id
const post = await Post.findById(req.params.id);

// GOOD: the token decides who you are; the query enforces ownership
const post = await Post.findOne({ _id: req.params.id, author: req.user.id });
if (!post) return res.sendStatus(404); // don't leak that it exists
\`\`\``,
        ),
        realCase(
          "errors-case",
          "The admin panel open to everyone",
          "A team added requireAuth to /api/admin/users but left GET /api/admin/users/:id unguarded 'because it was read-only'.",
          "Anyone could enumerate user ids and pull emails, password hashes and roles — no token needed.",
          "Auth was applied per-route and one route was missed; 'read-only' data was still sensitive.",
          "Moved requireAuth to router.use() for the whole admin router and added a role check; audited every route with a script that lists unguarded paths.",
        ),
        question(
          "q-401-403",
          "401-vs-403",
          "A valid token for role 'user' hits an admin-only route. Correct response?",
          {
            c403: "403 Forbidden — authenticated but not allowed",
            c401: "401 Unauthorized — log in again",
            c404: "404 Not Found",
          },
          "c403",
          "The token is valid (401 would be wrong); the role check fails, which is 403.",
        ),
        question(
          "q-idor",
          "req-user",
          "req.params.id is 'u_999' but req.user.id is 'u_123'. What's the safe pattern?",
          {
            scope: "Query with both the id AND req.user.id, or compare them and 403/404",
            trust: "Use req.params.id — the client asked for it",
            merge: "Overwrite req.user.id with req.params.id",
          },
          "scope",
          "Client-supplied ids are requests. Enforce ownership in the query or an explicit check.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "One requireAuth middleware mounted with router.use() on protected routers",
      "jwt.verify with a fixed algorithms list; attach only verified claims to req.user",
      "Keeping login/register/health routes above the auth mount",
      "Scoping queries by req.user.id to prevent IDOR",
    ],
    avoid: [
      "jwt.decode for authentication decisions",
      "Trusting user ids from body, query, or params",
      "Copy-pasting auth checks per handler and missing one",
      "Returning 403 for missing/expired tokens (that's 401)",
    ],
  },

  explain: {
    prompt: "How do you protect Express routes with a Bearer-token auth middleware?",
    modelAnswer:
      "Write a middleware that reads the Authorization header, requires the 'Bearer' scheme, and runs jwt.verify with your secret and a fixed algorithms list — never jwt.decode, which skips signature checks. On success attach the verified claims to req.user and call next(); on any failure answer 401 and stop the chain. Mount it once with router.use(requireAuth) so every route registered after it is protected, keeping login/register/health endpoints above the mount. Return 401 for missing or invalid tokens and 403 for valid tokens lacking permission. Downstream, never trust client-sent user ids — take identity from req.user and scope queries by it ({ _id: params.id, author: req.user.id }) so users can't read or change other people's resources.",
  },

  reviewQuestions: [
    reviewQuestion("r-verify", "verify-not-decode", "Which function actually authenticates a JWT?", { verify: "jwt.verify", decode: "jwt.decode", parse: "JSON.parse" }, "verify", "verify checks signature + expiry; decode only reads."),
    reviewQuestion("r-mount", "mount-order", "How do you protect a whole router at once?", { use: "router.use(requireAuth) before the routes", each: "Copy the check into each handler", after: "app.use after routes" }, "use", "Middleware applies to routes registered after it."),
    reviewQuestion("r-401", "401-vs-403", "Expired token on a protected route → ?", { c401: "401", c403: "403", c500: "500" }, "c401", "Invalid/expired credentials are 401."),
    reviewQuestion("r-id", "req-user", "Where should the acting user's id come from?", { token: "The verified token's sub claim (req.user)", params: "req.params", body: "req.body.userId" }, "token", "Client-sent ids are attacker-controlled."),
    reviewQuestion("r-alg", "alg-confusion", "Why pass algorithms: ['HS256'] to verify?", { pin: "Stops alg-confusion/none-algorithm forgery", speed: "It's faster", required: "The lib requires it" }, "pin", "Never let the token choose its own algorithm."),
    reviewQuestion("r-scheme", "bearer-header", "The scheme must be…", { bearer: "Bearer", token: "Token", basic: "Basic" }, "bearer", "Check 'Bearer' explicitly before verifying."),
  ],

  summary: [
    "Parse 'Authorization: Bearer <token>'; reject other schemes with 401",
    "jwt.verify (fixed algorithms) — never jwt.decode — then attach req.user",
    "Mount once with router.use(requireAuth); public routes register before it",
    "401 = unauthenticated, 403 = authenticated but forbidden",
    "Identity comes from the token only; scope queries by req.user.id (anti-IDOR)",
  ],

  sources: [
    { label: "Express — Middleware", url: "https://expressjs.com/en/guide/using-middleware.html" },
    { label: "jsonwebtoken — verify", url: "https://github.com/auth0/node-jsonwebtoken" },
    { label: "OWASP — Authentication Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html" },
    { label: "OWASP — IDOR", url: "https://owasp.org/www-community/attacks/Insecure_Direct_Object_Reference" },
  ],
};
