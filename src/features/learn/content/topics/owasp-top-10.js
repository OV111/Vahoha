// Same shape as api-errors.js (learn_topics). Security essentials mapped to
// the OWASP Top 10 for backend/full-stack learners.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "owasp-top-10",
  title: "OWASP Top 10 essentials for MERN apps",
  mystery: "The 'secure' app leaked every user's email in one request: /api/users?role[$ne]=x returned the whole table, because the filter took the client's object verbatim.",
  minutes: 35,
  lang: "js",
  requires: ["api-validation", "auth-sessions"],

  shortAnswer:
    "The OWASP Top 10 lists the most common web-app risks. For MERN: injection (NoSQL operator injection — never pass req.body into queries), broken auth (jwt.verify, safe token storage), broken access control/IDOR (scope queries to the caller), data exposure (no secrets in VITE_* or bundles), misconfiguration (debug on, wide CORS), XSS (escape output). Validate input at the edge and keep secrets server-side.",

  ideas: [
    { id: "injection", text: "Injection = untrusted data becoming code/query — in MongoDB that means operator injection through object-shaped input" },
    { id: "broken-auth", text: "Broken authentication = forgeable or stealable sessions/tokens — fixed by verify-not-decode, httpOnly cookies, short expiry" },
    { id: "access-control", text: "Broken access control/IDOR = authenticated users reaching other users' objects — enforce ownership in every query" },
    { id: "data-exposure", text: "Sensitive data exposure = secrets/PII in client bundles, logs, or over plain HTTP" },
    { id: "misconfig", text: "Security misconfiguration = debug mode, wide-open CORS, default creds, verbose errors in production" },
    { id: "xss", text: "XSS = attacker script running in a victim's browser — escape output, avoid dangerouslySetInnerHTML" },
  ],

  misconceptions: [
    {
      id: "https-enough",
      belief: "HTTPS alone makes the app secure",
      correction: "HTTPS encrypts the wire but does nothing for injection, IDOR, XSS or auth flaws — most Top 10 items happen above the transport layer.",
    },
    {
      id: "nosql-safe",
      belief: "MongoDB is immune to injection because it isn't SQL",
      correction: "NoSQL has its own injection: objects with $-operators in place of expected strings change query meaning. Same fix — validate types, never pass raw input.",
    },
    {
      id: "auth-covers-idor",
      belief: "If a user is logged in, they can access any object they ask for",
      correction: "Authentication answers 'who are you'; authorization answers 'may you touch THIS object'. Every by-id lookup must check ownership.",
    },
    {
      id: "client-validation",
      belief: "Validating input in the frontend is enough",
      correction: "Client validation is UX, not security — anyone can bypass it with curl. Server-side validation is the boundary that counts.",
    },
  ],

  sections: [
    {
      id: "injection",
      title: "Injection: the one that still ships",
      simpler:
        "Injection is when your data jumps the fence and becomes instructions — like a customer writing 'and also give me everyone's files' on a return form.",
      blocks: [
        text(
          "injection-1",
          `**Injection** tops the list because it keeps working. In a MERN app the dangerous form is **NoSQL operator injection**:

\`\`\`js
// VULNERABLE: req.query.role can be { $ne: null } — returns EVERY user
const users = await db.collection("users").find({ role: req.query.role });

// SAFE: the value must be a string from an allowlist
const role = String(req.query.role);
if (!["user", "admin"].includes(role)) return res.sendStatus(400);
const users = await db.collection("users").find({ role });
\`\`\`

The same class covers command injection (\`child_process\` with unsanitized input) and template-literal dangers. The defense pattern is always: **validate type and shape at the edge, use parameterized APIs, never concatenate input into queries or commands.**

Related existing topics: \`sql-injection\` for SQL, \`mongodb-queries\` for the operator details.`,
        ),
        {
          id: "injection-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Coercion strips operator objects",
          source: `// What String() does to attacker input
const attempts = [
  "admin",
  { $ne: null },
  { $regex: ".*" },
  ["admin", "root"],
];
for (const a of attempts) {
  console.log(typeof a, "->", JSON.stringify(String(a)));
}`,
          output: [
            'string -> "admin"',
            'object -> "[object Object]"',
            'object -> "[object Object]"',
            'object -> "admin,root"',
          ],
        },
        question(
          "q-nosql",
          "injection",
          "Why is { role: req.query.role } dangerous when role arrives as an object?",
          {
            ops: "The object can carry $-operators that rewrite the query's meaning",
            crash: "MongoDB throws a type error",
            slow: "It only slows the query down",
          },
          "ops",
          "{$ne: null} or {$regex: '.*'} in place of a string turns 'find admins' into 'find everyone'.",
        ),
        question(
          "q-fix",
          "injection",
          "What's the strongest first-line fix for untrusted filter values?",
          {
            escape: "Escape the input string",
            validate: "Validate type/shape at the edge — allowlist or coerce to the expected primitive",
            waf: "Put a WAF in front and move on",
          },
          "validate",
          "Type-checking and allowlists stop objects from ever reaching the query. Escaping doesn't apply to structured operators.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "auth-access",
      title: "Broken authentication and broken access control",
      simpler:
        "Authentication is the ID check at the door; access control is the 'this room is members-only' sign on each door. Both fail independently — a valid ID doesn't open every room.",
      blocks: [
        text(
          "auth-access-1",
          `Two Top 10 categories live in the same middleware:

**Broken authentication** — tokens or sessions that can be forged or stolen:
- \`jwt.decode\` instead of \`jwt.verify\` (see auth-middleware)
- Tokens in localStorage readable by any XSS payload (see auth-sessions)
- No expiry, or secrets in the repo / client bundle

**Broken access control / IDOR** — logged-in users touching objects they shouldn't:

\`\`\`js
// VULNERABLE: any logged-in user reads anyone's invoice
const invoice = await Invoice.findById(req.params.id);

// SAFE: ownership is part of the query — absence and 'not yours' look identical
const invoice = await Invoice.findOne({ _id: req.params.id, ownerId: req.user.id });
if (!invoice) return res.sendStatus(404);
\`\`\`

Return **404, not 403**, when the object isn't yours — a 403 confirms it exists. Apply the same scoping to update and delete, not just reads.`,
        ),
        question(
          "q-idor",
          "access-control",
          "User A requests /api/invoices/<id of user B's invoice>. Best response pattern?",
          {
            scope404: "Scope the query by ownerId; return 404 whether missing or not theirs",
            scope403: "Scope the query; return 403 if it exists but isn't theirs",
            trust: "Serve it — they're authenticated",
          },
          "scope404",
          "404 doesn't confirm the object exists. 403 leaks that someone else's invoice is there.",
          { difficulty: 2 },
        ),
        question(
          "q-auth",
          "broken-auth",
          "Which is a broken-authentication bug, not an access-control bug?",
          {
            decode: "Using jwt.decode so forged tokens pass",
            idor: "Any user can fetch any invoice by id",
            role: "A 'user' role reaching an admin route",
          },
          "decode",
          "decode skips signature verification — anyone can mint a token. The others are authorization failures after a valid login.",
        ),
      ],
    },
    {
      id: "exposure-config",
      title: "Data exposure, misconfiguration, and XSS",
      simpler:
        "Three quieter risks: secrets left lying around (exposure), the front door left unlocked (misconfiguration), and notes written in invisible ink that turn out to be instructions (XSS).",
      blocks: [
        text(
          "exposure-config-1",
          `**Sensitive data exposure** — the boring leaks that hurt most:
- API keys and JWT secrets in the git repo, in \`VITE_*\` vars (they ship to every browser), or in logs
- Password hashes, tokens or PII returned by an API 'for convenience'
- Stack traces and Mongoose errors sent to the client in production

**Security misconfiguration** — defaults nobody changed:
- \`NODE_ENV !== "production"\` behavior leaking (verbose errors, debug routes)
- CORS wide open (\`origin: "*"\` with credentials) — see cors topic
- MongoDB Atlas IP allowlist 0.0.0.0/0, default credentials, unneeded ports exposed

**XSS** — stored or reflected script execution. In React, JSX escapes by default; the dangers are \`dangerouslySetInnerHTML\`, \`href={userInput}\` with \`javascript:\` URLs, and unescaped template output. The xss topic covers the mechanics.`,
        ),
        realCase(
          "exposure-case",
          "The .env that shipped to browsers",
          "A developer put MONGO_URI and JWT_SECRET in a .env file prefixed VITE_, 'because the frontend needed config too'. Vite inlined them into the public bundle.",
          "Anyone viewing page source got the database credentials and the token-signing secret — full account takeover.",
          "VITE_* vars are public by design; secrets must never carry that prefix.",
          "Moved secrets to backend-only env vars, rotated the exposed credentials, and added a CI check that fails on VITE_* names matching SECRET/KEY/TOKEN/MONGO.",
        ),
        question(
          "q-vite",
          "data-exposure",
          "Why is VITE_JWT_SECRET dangerous even though it's 'just config'?",
          {
            public: "Vite_* vars are inlined into the public JS bundle — anyone can read them",
            slow: "It makes builds slower",
            tree: "It gets tree-shaken out anyway",
          },
          "public",
          "Every VITE_* value ships to the browser. Secrets belong in backend-only env vars.",
          { difficulty: 2 },
        ),
        question(
          "q-xss",
          "xss",
          "In React, the main XSS risks are…",
          {
            escape: "dangerouslySetInnerHTML, javascript: URLs, and any unescaped HTML injection",
            jsx: "JSX itself — it never escapes",
            fetch: "fetch() responses auto-execute scripts",
          },
          "escape",
          "React escapes JSX output by default; the risk is the escape hatches and URL schemes.",
        ),
        question(
          "q-misconfig",
          "misconfig",
          "Which is a security misconfiguration rather than a code bug?",
          {
            cors: "CORS set to origin '*' with credentials enabled",
            idor: "A route missing an ownership check",
            regex: "An unescaped $regex in a search filter",
          },
          "cors",
          "Misconfiguration is about how the app is deployed/set up — permissive CORS, debug mode, default creds — not a flaw in a code path.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "practice",
      title: "A practical checklist",
      simpler:
        "You can't memorize 100+ risks — you can memorize the five questions that catch most of them on every endpoint you ship.",
      blocks: [
        text(
          "practice-1",
          `For every endpoint you write, ask:

1. **Input**: is every field type-checked and allowlisted before it touches a query, command, or HTML?
2. **Auth**: does this route require a verified token (router-level middleware)?
3. **Ownership**: does every by-id read/update/delete scope to \`req.user.id\`?
4. **Output**: does the response contain only what the caller should see — no hashes, tokens, or other users' fields?
5. **Config**: are secrets backend-only, errors generic in production, and CORS an allowlist?

\`\`\`js
// A hardened handler in one glance
router.get("/invoices/:id", requireAuth, async (req, res) => {
  if (!isValidObjectId(req.params.id)) return res.sendStatus(400);
  const invoice = await Invoice.findOne({
    _id: req.params.id,
    ownerId: req.user.id,           // ownership in the query
  }).select("-internalNotes");      // don't leak fields
  if (!invoice) return res.sendStatus(404);
  res.json(invoice);
});
\`\`\``,
        ),
        question(
          "q-checklist",
          "access-control",
          "Which checklist item prevents IDOR specifically?",
          {
            own: "Scoping every by-id query to the caller's identity",
            input: "Type-checking input fields",
            https: "Using HTTPS",
          },
          "own",
          "IDOR is an authorization failure — ownership checks in the query are the fix.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Threat-modeling a new endpoint against the Top 10 checklist",
      "Auditing filters/queries for operator injection",
      "Reviewing auth middleware, token storage, and ownership scoping",
      "Pre-deploy checks for secrets in the bundle and permissive config",
    ],
    avoid: [
      "Treating HTTPS or a framework as 'secure by default'",
      "Assuming authentication implies authorization",
      "Trusting client-side validation as a security boundary",
    ],
  },

  explain: {
    prompt: "What are the OWASP Top 10 risks that matter most for a MERN app, and how do you prevent them?",
    modelAnswer:
      "For a MERN app the daily-relevant Top 10 items are injection, broken authentication, sensitive data exposure, broken access control/IDOR, security misconfiguration, and XSS. Injection in MongoDB means operator injection — objects with $-operators reaching find() — prevented by type-checking and allowlisting every client value before it touches a query. Broken authentication is prevented by jwt.verify (not decode), httpOnly cookie or short-lived token storage, and fixed algorithm lists. IDOR is prevented by scoping every by-id query to req.user.id and returning 404 rather than 403 for others' objects. Data exposure means keeping secrets out of VITE_* vars and bundles, out of logs, and returning only needed fields. Misconfiguration means generic production errors, allowlisted CORS, and no default credentials. XSS is mostly prevented by React's default escaping — the risks are dangerouslySetInnerHTML and javascript: URLs. A five-question checklist per endpoint (input validated, auth required, ownership scoped, output minimal, config tight) catches most of it.",
  },

  reviewQuestions: [
    reviewQuestion("r-inject", "injection", "NoSQL injection happens when…", { obj: "Client objects with $-operators reach a filter unvalidated", sql: "You concatenate SQL strings", xss: "You render user HTML" }, "obj", "Unvalidated object input can carry query operators."),
    reviewQuestion("r-idor", "access-control", "The fix for IDOR is…", { scope: "Scope queries by the caller's identity; 404 not 403", auth: "Require login only", rate: "Rate limiting" }, "scope", "Authentication ≠ authorization; check ownership per object."),
    reviewQuestion("r-secret", "data-exposure", "Where must secrets NEVER go?", { vite: "VITE_* env vars / client bundle / git", backend: "Backend env vars", logs: "Server logs only" }, "vite", "VITE_* values ship to every browser."),
    reviewQuestion("r-auth", "broken-auth", "jwt.decode instead of jwt.verify causes…", { forge: "Forged tokens accepted — no signature check", slow: "Slower requests", crash: "Server crashes" }, "forge", "decode never verifies the signature."),
    reviewQuestion("r-xss", "xss", "React's default XSS protection is…", { escape: "JSX escapes output automatically", none: "None — use a library", sanitize: "Automatic HTML sanitization" }, "escape", "Danger is in escape hatches like dangerouslySetInnerHTML."),
    reviewQuestion("r-config", "misconfig", "Which is a misconfiguration risk?", { cors: "CORS origin '*' with credentials", jwt: "Using JWTs", rest: "REST endpoints" }, "cors", "Permissive CORS + credentials exposes authenticated cross-site calls."),
  ],

  summary: [
    "Injection: validate types/allowlists before input reaches queries — NoSQL operator injection is real",
    "Broken auth: jwt.verify not decode, safe token storage, short expiry",
    "IDOR: scope every by-id query to req.user.id; return 404 not 403",
    "Exposure: no secrets in VITE_*/bundles/logs; return minimal fields",
    "Misconfiguration: generic prod errors, CORS allowlist, no default creds",
    "XSS: React escapes by default — watch dangerouslySetInnerHTML and javascript: URLs",
  ],

  sources: [
    { label: "OWASP Top 10", url: "https://owasp.org/Top10/" },
    { label: "OWASP — NoSQL Injection", url: "https://owasp.org/www-community/attacks/NoSQL_injection" },
    { label: "OWASP — Authorization Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html" },
    { label: "OWASP — Secrets Management", url: "https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html" },
  ],
};
