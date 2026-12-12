// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples model the browser's cookie
// rules in plain JS.
export default {
  topicId: "cookies-csrf",
  title: "Cookies and CSRF",
  mystery: "A user opened a funny cat page. A minute later, their bank account had sent $500 to a stranger. They never clicked anything on the bank's site. How?",
  minutes: 30,
  lang: "js",
  requires: ["http-basics"],

  shortAnswer:
    "The browser attaches a site's cookies to requests to that site, even when another site starts the request. CSRF abuses that: a page you visit submits a form to your bank, and your session cookie goes along. Defences: SameSite=Lax or Strict on session cookies, never changing state with GET, a CSRF token or Origin check for cookie-authenticated writes. Session cookies should also be HttpOnly and Secure.",

  ideas: [
    { id: "attributes", text: "Cookie attributes decide who can read a cookie and when it's sent: HttpOnly, Secure, SameSite, Path, Max-Age" },
    { id: "auto-sent", text: "The browser attaches a site's cookies to requests to that site, even when another site starts the request" },
    { id: "csrf", text: "CSRF: another site makes the user's browser send a request that the user's cookies authenticate" },
    { id: "samesite", text: "SameSite=Lax or Strict stops cookies on cross-site POSTs; None sends them everywhere and needs Secure" },
    { id: "defences", text: "Never change state with GET, and check a CSRF token or the Origin header on cookie-authenticated writes" },
  ],

  misconceptions: [
    {
      id: "cors-stops-csrf",
      belief: "CORS stops other sites from sending requests to my API",
      correction: "CORS controls whether a page may read the response. A plain form POST is sent either way, cookies included, and the damage is done before any response.",
    },
    {
      id: "post-is-safe",
      belief: "Using POST instead of GET protects against CSRF",
      correction: "Another site can submit a hidden form with method=\"post\" in one line of HTML. POST helps only together with SameSite or a token.",
    },
    {
      id: "bearer-csrf",
      belief: "Every API needs CSRF tokens",
      correction: "CSRF needs credentials the browser adds by itself, which means cookies. An API that only reads an Authorization header set by your own JS isn't open to CSRF.",
    },
  ],

  sections: [
    {
      id: "attributes",
      title: "What a cookie is",
      simpler:
        "A cookie is a sticker the website puts on your browser. Rules printed on the sticker say who may look at it and which doors it gets shown at.",
      blocks: [
        {
          id: "attributes-1",
          type: "text",
          body: `A server sets a cookie with a response header, and the browser sends it back on later requests to that site:

\`\`\`
Set-Cookie: sid=8f3a91c2; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800
\`\`\`

| Attribute | Effect |
| --- | --- |
| \`HttpOnly\` | JavaScript can't read it (\`document.cookie\` won't show it) |
| \`Secure\` | Sent only over HTTPS |
| \`SameSite\` | Whether it's sent on requests started by **other** sites: \`Strict\`, \`Lax\`, \`None\` |
| \`Path\` | Sent only for URLs under this path |
| \`Max-Age\` / \`Expires\` | How long it lives; without them it's gone when the browser closes |
| \`Domain\` | Leave it out to keep the cookie to this exact host |

For a session or refresh cookie: **HttpOnly, Secure, SameSite=Lax** (or Strict), and the narrowest Path that works.

In Express: \`res.cookie("sid", id, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 7 * 864e5 })\`.`,
        },
        {
          id: "q-attrs",
          type: "question",
          ideaId: "attributes",
          kind: "choice",
          prompt: "Which cookie settings fit a session id?",
          options: [
            { id: "good", text: "HttpOnly; Secure; SameSite=Lax" },
            { id: "none", text: "SameSite=None, without Secure" },
            { id: "js", text: "No flags, so the frontend can read it" },
          ],
          answerId: "good",
          why: "Scripts can't read it, it never travels over plain HTTP, and other sites' forms don't carry it.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "csrf",
      title: "Cross-site request forgery",
      simpler:
        "Someone hands you a sealed envelope addressed to your bank and asks you to drop it in the bank's slot. The bank sees your handwriting on the outside and does what the letter inside says.",
      blocks: [
        {
          id: "csrf-1",
          type: "text",
          body: `The bank's session cookie is sent with **every** request to the bank, no matter which page started it. That's the mystery. The cat page contained:

\`\`\`html
<form action="https://bank.example/transfer" method="post" id="f">
  <input type="hidden" name="to" value="attacker" />
  <input type="hidden" name="amount" value="500" />
</form>
<script>document.getElementById("f").submit();</script>
\`\`\`

The browser posted the form to the bank **with the user's bank cookie**. The bank saw a logged-in user asking for a transfer. The attacker never saw the cookie or the response; they didn't need to.

That's **CSRF** (cross-site request forgery): the attacker can't read anything, but can make your browser **act**. It needs three things: cookie-based auth, a request that changes something, and no check that the request came from your own site.

CORS doesn't help here: it decides whether the cat page may **read** the response, not whether the request is sent.`,
        },
        { id: "csrf-pic", type: "picture", diagram: "csrf-flow", alt: "A page on another site submits a form to the bank. The browser attaches the bank's cookie, and the bank runs the transfer." },
        {
          id: "csrf-case",
          type: "realCase",
          title: "Router settings changed from a forum post",
          situation: "A home router's admin page used a cookie login and changed settings with GET links like /set?dns=1.2.3.4.",
          problem: "Attackers posted images on forums with src pointing at that URL. Visitors who were logged into their router had their DNS changed to the attacker's server.",
          cause: "An img tag sends a GET with cookies, the router changed state on GET, and nothing checked where the request came from.",
          fix: "The firmware moved changes to POST, added a CSRF token to every form, and set SameSite=Strict on the admin cookie.",
        },
        {
          id: "q-csrf",
          type: "question",
          ideaId: "csrf",
          kind: "choice",
          prompt: "In a CSRF attack, what does the attacker get?",
          options: [
            { id: "act", text: "The user's browser sends a request as the user; the attacker doesn't see the cookie or the response" },
            { id: "cookie", text: "A copy of the user's session cookie" },
            { id: "password", text: "The user's password" },
          ],
          answerId: "act",
          why: "CSRF borrows the browser's habit of attaching cookies. It's about acting, not reading.",
          difficulty: 2,
        },
        {
          id: "q-cors",
          type: "question",
          ideaId: "auto-sent",
          kind: "choice",
          prompt: "Your API has strict CORS: only your own origin may call it. Can another site's hidden form still POST to it with the user's cookie?",
          options: [
            { id: "yes", text: "Yes: CORS only stops that site from reading the response" },
            { id: "no", text: "No: CORS blocks the request", misconceptionId: "cors-stops-csrf" },
            { id: "only-get", text: "Only GET requests get through" },
          ],
          answerId: "yes",
          why: "Simple form submissions aren't blocked by CORS. SameSite and CSRF checks are what stop them.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "samesite",
      title: "SameSite: the browser's defence",
      simpler:
        "A new rule on the sticker: \"only show me at doors you walked to yourself\". Envelopes handed to you by strangers go in without it.",
      blocks: [
        {
          id: "samesite-1",
          type: "text",
          body: `\`SameSite\` tells the browser when to attach a cookie to a request that **another site** started:

| Value | Cross-site requests |
| --- | --- |
| \`Strict\` | Never. Even following a link from another site arrives without the cookie |
| \`Lax\` | Only top-level GET navigations (clicking a link). Cross-site POSTs, fetches and images go without it |
| \`None\` | Always. Requires \`Secure\`. Needed for cookies used inside third-party iframes |

Modern browsers treat cookies without the attribute as \`Lax\`, but set it yourself: older browsers don't, and the default has exceptions.

\`Lax\` blocks the cat page's form. It does **not** protect GET routes that change state, which is one more reason GET must only read. "Site" means the registrable domain: \`app.shop.example\` and \`api.shop.example\` are the same site, so a hole on one subdomain isn't stopped by SameSite.`,
        },
        {
          id: "samesite-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Does the browser attach the cookie? (a simplified model)",
          source: `function sendsCookie(sameSite, { crossSite, method, topLevel }) {
  if (!crossSite) return true;
  if (sameSite === "None") return true;
  if (sameSite === "Lax") return method === "GET" && topLevel;
  return false; // Strict
}

const requests = [
  ["your own page, POST", { crossSite: false, method: "POST", topLevel: false }],
  ["cat page form, POST", { crossSite: true, method: "POST", topLevel: true }],
  ["link from cat page, GET", { crossSite: true, method: "GET", topLevel: true }],
];
for (const [label, req] of requests) {
  console.log(label, "| Lax:", sendsCookie("Lax", req), "| Strict:", sendsCookie("Strict", req), "| None:", sendsCookie("None", req));
}`,
          output: [
            "your own page, POST | Lax: true | Strict: true | None: true",
            "cat page form, POST | Lax: false | Strict: false | None: true",
            "link from cat page, GET | Lax: true | Strict: false | None: true",
          ],
        },
        {
          id: "q-samesite",
          type: "question",
          ideaId: "samesite",
          kind: "predict",
          prompt: "The session cookie has SameSite=Lax. A page on another site submits a hidden POST form to your /transfer route. Is the cookie sent?",
          options: [
            { id: "no", text: "No: Lax only allows top-level GET navigations from other sites" },
            { id: "yes", text: "Yes: cookies always go with requests to their site" },
            { id: "post", text: "Yes, because POST is always allowed", misconceptionId: "post-is-safe" },
          ],
          answerId: "no",
          why: "Lax drops the cookie on cross-site POSTs, so the request arrives logged out.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "defences",
      title: "Defences that don't depend on the browser",
      simpler:
        "The bank also asks for a secret word that's printed only on its own forms. A letter written somewhere else doesn't have it.",
      blocks: [
        {
          id: "defences-1",
          type: "text",
          body: `SameSite is strong, but add a server-side check for cookie-authenticated writes:

1. **GET never changes state.** Links, images and prefetches all send GETs.
2. **A CSRF token**: a random value tied to the session, included in your own forms or sent by your frontend in a header like \`X-CSRF-Token\`. Another site can't read it, so its forged request lacks it.
3. **Check \`Origin\`** (or \`Referer\`) on writes: reject if it isn't your site.
4. A **custom header** requirement: plain forms can't set headers, and a cross-site \`fetch\` with one triggers a CORS preflight that your server refuses.

When auth is an \`Authorization: Bearer\` header that your own JS sets, the browser never adds it on its own, so CSRF doesn't apply. That's the XSS trade-off from the sessions lesson: cookies are safe from theft but need CSRF defences; headers need no CSRF defence but the token must live somewhere scripts can reach.`,
        },
        {
          id: "defences-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A CSRF token check",
          source: `const sessions = { s1: { userId: "ada", csrf: "c-77f2" } };

function transfer(req) {
  const session = sessions[req.cookies.sid];
  if (!session) return "401";
  if (req.headers["x-csrf-token"] !== session.csrf) return "403: missing or wrong CSRF token";
  return "200: transfer by " + session.userId;
}

console.log(transfer({ cookies: { sid: "s1" }, headers: { "x-csrf-token": "c-77f2" } }));
console.log(transfer({ cookies: { sid: "s1" }, headers: {} })); // the cat page's form`,
          output: ["200: transfer by ada", "403: missing or wrong CSRF token"],
        },
        {
          id: "defences-case",
          type: "realCase",
          title: "The email change that took over accounts",
          situation: "An app's settings page changed the account email with POST /settings/email, authenticated by a session cookie with SameSite=None, because the app was also embedded in a partner's iframe.",
          problem: "A malicious page posted a new email for every logged-in visitor, then used \"forgot password\" to take over the accounts.",
          cause: "SameSite=None sent the cookie on cross-site POSTs, and the route had no CSRF token or Origin check.",
          fix: "The route checks the Origin header and a CSRF token, sensitive changes like email ask for the password again, and the embedded view uses a separate, read-only cookie.",
        },
        {
          id: "q-get",
          type: "question",
          ideaId: "defences",
          kind: "find-bug",
          prompt: "Why is this route open to CSRF even with SameSite=Lax?",
          code: `app.get("/account/delete", requireSession, async (req, res) => {
  await deleteAccount(req.user.id);
  res.redirect("/goodbye");
});`,
          options: [
            { id: "get", text: "It changes state on GET, and Lax still sends cookies on top-level GET navigations from other sites" },
            { id: "redirect", text: "Redirects leak the cookie" },
            { id: "fine", text: "It isn't: Lax blocks every cross-site request" },
          ],
          answerId: "get",
          why: "A link on another site deletes the account. State changes belong in POST/DELETE, with a CSRF check.",
          difficulty: 2,
        },
        {
          id: "q-bearer",
          type: "question",
          ideaId: "defences",
          kind: "choice",
          prompt: "An API authenticates only with an Authorization: Bearer header that the frontend's JS sets. Does it need CSRF tokens?",
          options: [
            { id: "no", text: "No: browsers never add that header by themselves, so another site can't make it" },
            { id: "yes", text: "Yes: every API needs CSRF tokens", misconceptionId: "bearer-csrf" },
            { id: "only-get", text: "Only for GET requests" },
          ],
          answerId: "no",
          why: "CSRF rides on credentials the browser attaches automatically: cookies (and HTTP basic auth).",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "HttpOnly, Secure, SameSite=Lax or Strict on session cookies",
      "A CSRF token or Origin check on cookie-authenticated writes",
      "POST, PUT, PATCH, DELETE for anything that changes state",
    ],
    avoid: [
      "State changes on GET",
      "SameSite=None on a session cookie unless you must, and then with CSRF tokens",
      "Counting on CORS to stop forged requests",
    ],
  },

  explain: {
    prompt: "A user visited a cat page and their bank sent money without them clicking anything on the bank's site. Explain what happened and how the bank should defend itself.",
    modelAnswer:
      "The cat page had a hidden form that posted to the bank's transfer route, and the browser attached the bank's session cookie, as it does for any request to that site, so the bank saw a logged-in user. That's CSRF: the attacker can't read the cookie or the response, but makes the browser act. CORS doesn't help because it only controls reading responses. The bank should set its session cookie with SameSite=Lax or Strict, plus HttpOnly and Secure, so cross-site POSTs arrive without it; never change state on GET; and check a CSRF token or the Origin header on every cookie-authenticated write. APIs authenticated only by a header the frontend sets don't have this problem.",
  },

  reviewQuestions: [
    {
      id: "r-lax",
      ideaId: "samesite",
      kind: "choice",
      prompt: "What does SameSite=Lax allow from other sites?",
      options: [
        { id: "nav", text: "Top-level GET navigations, like clicking a link" },
        { id: "all", text: "All requests" },
        { id: "none", text: "Nothing at all" },
      ],
      answerId: "nav",
      why: "Users arriving from a link stay logged in, while cross-site POSTs, fetches and images go without the cookie.",
      difficulty: 1,
    },
    {
      id: "r-httponly",
      ideaId: "attributes",
      kind: "choice",
      prompt: "What does HttpOnly do?",
      options: [
        { id: "js", text: "Hides the cookie from JavaScript on the page" },
        { id: "https", text: "Sends the cookie only over HTTPS" },
        { id: "csrf", text: "Stops CSRF" },
      ],
      answerId: "js",
      why: "Secure is the HTTPS one. HttpOnly doesn't stop CSRF, because the browser still sends the cookie.",
      difficulty: 1,
    },
    {
      id: "r-auto",
      ideaId: "auto-sent",
      kind: "choice",
      prompt: "Why does CSRF work at all?",
      options: [
        { id: "auto", text: "Browsers attach a site's cookies to requests to it, whichever page started them" },
        { id: "leak", text: "Cookies leak to other sites" },
        { id: "js", text: "Other sites can read your cookies" },
      ],
      answerId: "auto",
      why: "The browser adds the credentials; the attacker only needs to start the request.",
      difficulty: 1,
    },
  ],

  summary: [
    "Session cookies: HttpOnly, Secure, SameSite=Lax or Strict",
    "Browsers attach cookies whichever site starts the request",
    "CSRF makes the user's browser act; CORS doesn't stop it",
    "SameSite blocks cross-site POSTs; GET must never change state",
    "CSRF token or Origin check on cookie-authenticated writes",
  ],

  sources: [
    { label: "OWASP: Cross-Site Request Forgery Prevention Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html" },
    { label: "MDN: Set-Cookie", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie" },
    { label: "web.dev: SameSite cookies explained", url: "https://web.dev/articles/samesite-cookies-explained" },
  ],
};
