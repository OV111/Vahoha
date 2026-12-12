// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model the browser's origin
// check and a CORS middleware in plain JS.
export default {
  topicId: "cors",
  title: "CORS: cross-origin requests",
  mystery: "The API works in Postman and with curl. From the React app on localhost:5173, the same request fails with a red CORS error. Is the API broken?",
  minutes: 30,
  lang: "js",
  requires: ["http-basics"],

  shortAnswer:
    "Browsers stop a page from reading responses from another origin (scheme, host and port) unless that server says it's allowed. CORS is how the server says so, with Access-Control-Allow-Origin and related headers. For JSON bodies, custom headers or methods like PUT, the browser first sends an OPTIONS preflight. Cookies cross origins only with Allow-Credentials and an exact origin. CORS is enforced by browsers only; it doesn't protect the server from curl, scripts or CSRF.",

  ideas: [
    { id: "same-origin", text: "Browsers stop pages from reading responses from another origin: scheme, host and port must all match" },
    { id: "allow-origin", text: "The server allows an origin with Access-Control-Allow-Origin; the browser enforces it, not the server" },
    { id: "preflight", text: "JSON bodies, custom headers and methods like PUT trigger an OPTIONS preflight before the real request" },
    { id: "credentials", text: "Cookies cross origins only with credentials: \"include\", Allow-Credentials: true and an exact origin, never *" },
    { id: "not-auth", text: "CORS protects users' browsers, not your server: use an allowlist, and still authenticate every request" },
  ],

  misconceptions: [
    {
      id: "cors-server-side",
      belief: "CORS blocks requests at the server",
      correction: "The server answers normally; the browser hides the response from the page. curl and Postman ignore CORS completely, which is why they work.",
    },
    {
      id: "cors-security",
      belief: "A strict CORS setting secures my API",
      correction: "Anyone can call the API outside a browser. CORS only decides which websites may read responses in their visitors' browsers. Authentication still does the real work.",
    },
    {
      id: "frontend-fix",
      belief: "A CORS error is fixed in the frontend",
      correction: "The permission comes from the server's response headers. The frontend can only avoid the cross-origin call, for example through a dev proxy.",
    },
  ],

  sections: [
    {
      id: "origin",
      title: "The same-origin rule",
      simpler:
        "Your browser is a careful assistant. Pages can ask it to fetch letters from anywhere, but it only hands over replies from other offices if those offices wrote \"OK to share with this page\" on them.",
      blocks: [
        {
          id: "origin-1",
          type: "text",
          body: `An **origin** is scheme + host + port. \`http://localhost:5173\` (the Vite app) and \`http://localhost:5000\` (the API) are **different origins**: the port differs.

Browsers run a **same-origin policy**: a page's JavaScript may send requests anywhere, but it may only **read** responses from its own origin, unless the other server allows it. Without that, any site you visit could fetch your webmail or your bank in the background, with your cookies, and read the results.

That's the mystery. Postman and curl aren't browsers, so they don't apply the rule. The API isn't broken; it just hasn't told browsers that pages from \`localhost:5173\` may read its responses.`,
        },
        {
          id: "origin-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Which URLs share an origin with https://shop.example?",
          source: `const base = "https://shop.example";
const urls = [
  "https://shop.example/cart",
  "http://shop.example",
  "https://api.shop.example",
  "https://shop.example:8443",
];
for (const u of urls) {
  console.log(u, "->", new URL(u).origin === base ? "same origin" : "cross-origin");
}`,
          output: [
            "https://shop.example/cart -> same origin",
            "http://shop.example -> cross-origin",
            "https://api.shop.example -> cross-origin",
            "https://shop.example:8443 -> cross-origin",
          ],
        },
        {
          id: "q-origin",
          type: "question",
          ideaId: "same-origin",
          kind: "choice",
          prompt: "A React app on http://localhost:5173 calls an API on http://localhost:5000. Same origin?",
          options: [
            { id: "cross", text: "No: the ports differ, so it's cross-origin" },
            { id: "same", text: "Yes: both are localhost" },
            { id: "depends", text: "Only in production" },
          ],
          answerId: "cross",
          why: "Scheme, host and port must all match. A different port is a different origin.",
          difficulty: 1,
        },
        {
          id: "q-postman",
          type: "question",
          ideaId: "same-origin",
          kind: "choice",
          prompt: "Why does the request work in Postman but fail with a CORS error in the browser?",
          options: [
            { id: "browser", text: "Only browsers apply the same-origin policy; Postman reads any response" },
            { id: "server", text: "The server blocks browsers but not Postman", misconceptionId: "cors-server-side" },
            { id: "broken", text: "The API is broken and Postman hides it" },
          ],
          answerId: "browser",
          why: "The server answered both. The browser refused to show the page a response it wasn't allowed to read.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "headers",
      title: "The server says who may read",
      simpler:
        "The office stamps \"OK to share with shop.example\" on its reply. The assistant checks the stamp against the page that asked.",
      blocks: [
        {
          id: "headers-1",
          type: "text",
          body: `The browser adds an \`Origin\` header to cross-origin requests. The server answers with permission headers:

\`\`\`
Origin: http://localhost:5173                                  (request)
Access-Control-Allow-Origin: http://localhost:5173             (response)
\`\`\`

If the response's \`Access-Control-Allow-Origin\` matches the page's origin (or is \`*\` for public, cookie-free data), the page can read it. Otherwise the browser throws a CORS error, even though the server sent a full response.

In Express, the \`cors\` package sets these headers:

\`\`\`js
app.use(cors({ origin: ["https://shop.example", "http://localhost:5173"], credentials: true }));
\`\`\`

Use an **allowlist** of your own frontends. Reflecting whatever \`Origin\` arrives is the same as allowing every site.

In development, another option is to avoid cross-origin calls entirely: Vite's \`server.proxy\` sends \`/api\` from the dev server to the API, so the browser sees one origin.`,
        },
        {
          id: "headers-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "What an allowlist CORS middleware answers",
          source: `const allowed = ["https://shop.example", "http://localhost:5173"];

function corsHeaders(origin) {
  if (!allowed.includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    Vary: "Origin",
  };
}

console.log(corsHeaders("http://localhost:5173")["Access-Control-Allow-Origin"]);
console.log(corsHeaders("https://evil.example")["Access-Control-Allow-Origin"] ?? "no header: the browser hides the response");`,
          output: ["http://localhost:5173", "no header: the browser hides the response"],
        },
        {
          id: "q-fix",
          type: "question",
          ideaId: "allow-origin",
          kind: "choice",
          prompt: "Where do you fix \"blocked by CORS policy: No 'Access-Control-Allow-Origin' header\"?",
          options: [
            { id: "server", text: "On the API: send Access-Control-Allow-Origin for your frontend's origin" },
            { id: "fetch", text: "In fetch, with mode: \"no-cors\"", misconceptionId: "frontend-fix" },
            { id: "header", text: "Add Access-Control-Allow-Origin to the request" },
          ],
          answerId: "server",
          why: "The permission must come from the server's response. mode: \"no-cors\" just gives you an unreadable response.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "preflight",
      title: "Preflight requests",
      simpler:
        "For unusual letters, the assistant first phones the office: \"A page from shop.example wants to send a PUT with JSON. OK?\" Only after a yes does the real letter go out.",
      blocks: [
        {
          id: "preflight-1",
          type: "text",
          body: `Some requests could do things an old HTML form never could, so the browser asks first. A **preflight** is an automatic \`OPTIONS\` request sent before:

- methods other than GET, HEAD and POST (PUT, PATCH, DELETE),
- \`Content-Type: application/json\` (forms only send a few plain types),
- custom headers like \`Authorization\` or \`X-CSRF-Token\`.

\`\`\`
OPTIONS /api/orders/7
Origin: https://shop.example
Access-Control-Request-Method: PATCH
Access-Control-Request-Headers: content-type, authorization
\`\`\`

The server must answer with matching \`Access-Control-Allow-Methods\` and \`Access-Control-Allow-Headers\` (and the origin). Only then is the real PATCH sent. \`Access-Control-Max-Age\` lets the browser cache the answer.

Common bugs: auth middleware that rejects the OPTIONS request with 401 (preflights carry no credentials), or a router with no OPTIONS handler. Mount \`cors()\` **before** auth.`,
        },
        { id: "preflight-pic", type: "picture", diagram: "cors-preflight", alt: "The browser sends OPTIONS first. If the server allows the origin, method and headers, the real request follows." },
        {
          id: "preflight-case",
          type: "realCase",
          title: "Every write failed, every read worked",
          situation: "A team moved their frontend to app.shop.example and the API to api.shop.example, and added cors() to the API after the auth middleware.",
          problem: "GET requests worked. Every POST with JSON and every DELETE failed with a CORS error, and the server logs showed a stream of 401s on OPTIONS.",
          cause: "JSON bodies and DELETE trigger a preflight. The auth middleware ran first and rejected the credential-less OPTIONS request, so the browser never sent the real one.",
          fix: "cors() moved to the top of the middleware chain, so preflights are answered before auth, and the allowlist is read from an environment variable per deploy.",
        },
        {
          id: "q-preflight",
          type: "question",
          ideaId: "preflight",
          kind: "choice",
          prompt: "Which cross-origin request is sent without a preflight?",
          options: [
            { id: "get", text: "A plain GET with no custom headers" },
            { id: "json", text: "A POST with Content-Type: application/json" },
            { id: "auth", text: "A GET with an Authorization header" },
          ],
          answerId: "get",
          why: "JSON bodies and custom headers like Authorization each trigger an OPTIONS preflight first.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "credentials",
      title: "Cookies across origins",
      simpler:
        "Letters that carry your ID card need a stricter stamp: the office must name the exact page, not write \"anyone\".",
      blocks: [
        {
          id: "credentials-1",
          type: "text",
          body: `By default, cross-origin \`fetch\` doesn't send cookies. To send them, both sides opt in:

\`\`\`js
fetch("https://api.shop.example/me", { credentials: "include" });
\`\`\`

\`\`\`
Access-Control-Allow-Origin: https://app.shop.example   (exact, not *)
Access-Control-Allow-Credentials: true
\`\`\`

Browsers refuse \`*\` together with credentials. And the cookie must also be allowed to go: across **sites** it needs \`SameSite=None; Secure\`; between subdomains of one site, Lax is enough.

Allowing credentials for an origin means **that site can act as your users and read the results**. Allow only your own frontends, never a reflected or wildcard origin.`,
        },
        {
          id: "q-credentials",
          type: "question",
          ideaId: "credentials",
          kind: "find-bug",
          prompt: "What's dangerous about this CORS setup?",
          code: `app.use(cors({
  origin: (origin, cb) => cb(null, origin), // allow whoever asks
  credentials: true,
}));`,
          options: [
            { id: "any", text: "Any website can read your API's responses with your users' cookies" },
            { id: "slow", text: "A function for origin is slow" },
            { id: "fine", text: "Nothing: credentials need an exact origin, and this gives one" },
          ],
          answerId: "any",
          why: "Reflecting the origin passes the browser's exact-origin rule for every site. Check the origin against an allowlist.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "limits",
      title: "What CORS doesn't do",
      simpler:
        "The assistant only works for browsers. Someone writing letters by hand, or with their own machine, never meets the assistant at all.",
      blocks: [
        {
          id: "limits-1",
          type: "text",
          body: `CORS is a **browser** rule that protects **users**: it stops other websites from reading data from your API with your users' credentials. It doesn't protect the server:

- curl, scripts and other servers ignore it entirely.
- It doesn't stop a form POST from another site (that's CSRF, a separate defence).
- It doesn't replace authentication or authorization on each route.

So: allowlist your own frontends, put \`cors()\` before auth so preflights work, and keep every other check in place as if CORS didn't exist.`,
        },
        {
          id: "limits-case",
          type: "realCase",
          title: "\"Only our app can call it\"",
          situation: "A startup's internal admin API had no authentication. The team reasoned that CORS allowed only their admin site's origin.",
          problem: "Someone found the API URL in the admin site's JavaScript and exported the whole customer list with a curl loop.",
          cause: "CORS is enforced by browsers. A script outside a browser reads any response the server sends.",
          fix: "The admin API now requires an admin session on every route, answering 404 to anyone else. CORS stays, as a second layer for browsers only.",
        },
        {
          id: "q-security",
          type: "question",
          ideaId: "not-auth",
          kind: "choice",
          prompt: "CORS allows only https://admin.shop.example. Is the admin API safe without authentication?",
          options: [
            { id: "no", text: "No: anyone can call it from curl or a script, which ignore CORS" },
            { id: "yes", text: "Yes: other origins are blocked", misconceptionId: "cors-security" },
            { id: "mostly", text: "Yes, except for GET requests" },
          ],
          answerId: "no",
          why: "CORS limits what web pages in browsers can read. Authentication is what limits who can use the API.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "An allowlist of your own frontend origins",
      "cors() mounted before auth, so preflights get answers",
      "A dev proxy to avoid cross-origin calls during development",
    ],
    avoid: [
      "Reflecting any Origin with credentials: true",
      "mode: \"no-cors\" to make errors go away",
      "Treating CORS as authentication",
    ],
  },

  explain: {
    prompt: "An API works in Postman but the React app on localhost:5173 gets a CORS error. Explain what CORS is, why this happens and how to fix it safely.",
    modelAnswer:
      "Browsers apply the same-origin policy: a page can only read responses from its own scheme, host and port unless the other server allows it. localhost:5173 and the API's port are different origins, and Postman isn't a browser, so it ignores the rule. The fix is on the API: send Access-Control-Allow-Origin for an allowlist of my frontends, for example with the cors package, mounted before auth so OPTIONS preflights, which JSON bodies and Authorization headers trigger, get an answer. For cookies, the fetch needs credentials: \"include\" and the server Allow-Credentials with an exact origin, never * or a reflected one. CORS only protects users' browsers, so the API still authenticates every request and needs separate CSRF defences.",
  },

  reviewQuestions: [
    {
      id: "r-star",
      ideaId: "credentials",
      kind: "choice",
      prompt: "Can you use Access-Control-Allow-Origin: * with cookies?",
      options: [
        { id: "no", text: "No: browsers require an exact origin when credentials are included" },
        { id: "yes", text: "Yes, * covers everything" },
        { id: "get", text: "Only for GET" },
      ],
      answerId: "no",
      why: "* is meant for public, cookie-free data.",
      difficulty: 1,
    },
    {
      id: "r-options",
      ideaId: "preflight",
      kind: "choice",
      prompt: "Your logs show many OPTIONS requests answered with 401. What's likely wrong?",
      options: [
        { id: "order", text: "Auth middleware runs before the CORS middleware and rejects preflights" },
        { id: "attack", text: "Someone is attacking the API" },
        { id: "browser", text: "The browser is broken" },
      ],
      answerId: "order",
      why: "Preflights don't carry credentials. Answer them in cors() before auth.",
      difficulty: 2,
    },
    {
      id: "r-who",
      ideaId: "allow-origin",
      kind: "choice",
      prompt: "Who enforces Access-Control-Allow-Origin?",
      options: [
        { id: "browser", text: "The browser, when deciding whether the page may read the response" },
        { id: "server", text: "The server, by refusing requests", misconceptionId: "cors-server-side" },
        { id: "dns", text: "DNS" },
      ],
      answerId: "browser",
      why: "The server only states the permission.",
      difficulty: 1,
    },
  ],

  summary: [
    "Origin = scheme + host + port; browsers guard cross-origin reads",
    "The server allows origins; the browser enforces it",
    "JSON, custom headers and PUT/DELETE trigger an OPTIONS preflight",
    "Cookies need credentials: include, Allow-Credentials and an exact origin",
    "CORS isn't authentication, and doesn't stop CSRF",
  ],

  sources: [
    { label: "MDN: Cross-Origin Resource Sharing (CORS)", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS" },
    { label: "MDN: Same-origin policy", url: "https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy" },
    { label: "cors on npm", url: "https://www.npmjs.com/package/cors" },
    { label: "Vite: server.proxy", url: "https://vite.dev/config/server-options#server-proxy" },
  ],
};
