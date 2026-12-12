// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track: sessions vs tokens, where the browser keeps
// them, and refresh tokens. Runnable examples model the server's store in JS.
export default {
  topicId: "auth-sessions",
  title: "Sessions, tokens and where to keep them",
  mystery: "One injected script on a product page, and 2,000 users' accounts were taken over in an hour. The passwords were never leaked. How?",
  minutes: 35,
  lang: "js",
  requires: ["jwt"],

  shortAnswer:
    "After login the server must recognise the user on every request. A session keeps the state on the server and gives the browser only a random id in a cookie, so logging someone out is one delete. A JWT carries the state itself, so it's cheap to check but hard to revoke. Where the browser keeps it matters: any script on the page can read localStorage, but not an HttpOnly cookie. A common setup is a short access token in memory and a refresh token in an HttpOnly cookie, rotated on every use.",

  ideas: [
    { id: "session", text: "A session keeps login state on the server; the browser holds only a random id in a cookie" },
    { id: "stateless", text: "A JWT carries the state itself: no lookup to check it, but hard to revoke early" },
    { id: "storage", text: "Any script on the page can read localStorage; an HttpOnly cookie can't be read by JavaScript" },
    { id: "refresh", text: "Short access tokens plus a long refresh token, rotated on every use, give quick expiry without constant logins" },
    { id: "revoke", text: "Logout and password changes must end access on the server, not just delete the browser's copy" },
  ],

  misconceptions: [
    {
      id: "jwt-always-better",
      belief: "JWTs are the modern way, sessions are outdated",
      correction: "Both are fine. Sessions are simpler and easy to revoke; JWTs help when many services must check logins without a shared store. Most single-backend apps do well with sessions.",
    },
    {
      id: "localstorage-safe",
      belief: "localStorage is safe because other sites can't read it",
      correction: "Other sites can't, but every script running on your page can, including one injected through XSS or a compromised npm package.",
    },
    {
      id: "httponly-solves-all",
      belief: "An HttpOnly cookie makes the session impossible to abuse",
      correction: "A script can't read it, but the browser still sends it with requests, so XSS can act as the user while they're on the page, and CSRF needs its own defence.",
    },
  ],

  sections: [
    {
      id: "session",
      title: "Sessions: state on the server",
      simpler:
        "A cloakroom ticket. The ticket is just a number; your coat stays with the cloakroom. If the ticket is reported stolen, they just void that number.",
      blocks: [
        {
          id: "session-1",
          type: "text",
          body: `HTTP doesn't remember anything between requests, so after login the server needs a way to recognise the user. With a **session**:

1. On login the server creates a record \`{ userId, createdAt, ... }\` in a store (Redis, the database) under a long **random id**.
2. It sends the id in a cookie: \`Set-Cookie: sid=8f3a...; HttpOnly; Secure; SameSite=Lax\`.
3. The browser sends the cookie with every request; the server looks the id up.
4. Logout deletes the record. The id is now worthless, wherever it's been copied.

The cost is one lookup per request and a store every server can reach. In Express, \`express-session\` with a Redis store does all of this.`,
        },
        { id: "session-pic", type: "picture", diagram: "session-vs-token", alt: "With a session, the browser holds an id and the server looks up the state. With a JWT, the browser holds the signed state and the server checks the signature." },
        {
          id: "session-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A session store, and what logout does",
          source: `const sessions = new Map();
let next = 1;
const login = (userId) => { const sid = "s" + next++; sessions.set(sid, { userId }); return sid; };
const request = (sid) => sessions.get(sid)?.userId ?? "401: session not found";

const sid = login("ada");
console.log(request(sid));

const stolenCopy = sid;
sessions.delete(sid); // logout
console.log(request(stolenCopy));`,
          output: ["ada", "401: session not found"],
        },
        {
          id: "q-session",
          type: "question",
          ideaId: "session",
          kind: "choice",
          prompt: "With sessions, what does the browser's cookie hold?",
          options: [
            { id: "id", text: "A long random id; the user's data stays on the server" },
            { id: "user", text: "The user's id and role, signed" },
            { id: "password", text: "The password hash, to re-check each request" },
          ],
          answerId: "id",
          why: "The id means nothing by itself. The server looks it up, so deleting the record ends the session.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "stateless",
      title: "Tokens: state in the token",
      simpler:
        "A signed day pass. The guard checks the stamp and lets you in, without phoning anyone. Fast, but if the pass is stolen, the guard has no list to cross it off.",
      blocks: [
        {
          id: "stateless-1",
          type: "text",
          body: `With a **JWT**, the server signs \`{ sub, exp }\` and hands it over. Checking it needs only the key, no lookup.

| | Session | JWT |
| --- | --- | --- |
| Check per request | A store lookup | A signature check |
| Revoke now | Delete the record | Hard: wait for \`exp\`, or keep a denylist |
| Many services | All need the store | Each needs only the key |
| Size | A short id | Grows with the claims |

JWTs pay off when several services or third parties must verify logins on their own. For one backend and its web app, sessions are simpler and safer by default. Many teams mix them: a stored, revocable refresh token and short-lived JWT access tokens.`,
        },
        {
          id: "q-choose",
          type: "question",
          ideaId: "stateless",
          kind: "choice",
          prompt: "A single Express API serves one React app. The team needs to be able to log users out of every device at once. Which fits best?",
          options: [
            { id: "session", text: "Sessions in a shared store, or refresh tokens stored on the server" },
            { id: "jwt", text: "30-day JWTs, because they're modern", misconceptionId: "jwt-always-better" },
            { id: "none", text: "Basic auth on every request" },
          ],
          answerId: "session",
          why: "\"Log out everywhere\" needs server state to delete. Plain long-lived JWTs can't do it.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "storage",
      title: "Where the browser keeps it",
      simpler:
        "Leaving your key under the doormat is convenient, and anyone who walks up to the door finds it. A key the door itself keeps, and only uses when you knock, can't be picked up and carried away.",
      blocks: [
        {
          id: "storage-1",
          type: "text",
          body: `That's the mystery. The app kept its JWT in \`localStorage\`. An attacker got one script onto a product page (a review field rendered as HTML, see XSS). The script ran \`localStorage.getItem("token")\` for every visitor and sent the tokens away. The attacker used them from their own machine.

| Where | Readable by page scripts | Sent automatically | Survives reload |
| --- | --- | --- | --- |
| \`localStorage\` | **Yes** | No | Yes |
| Memory (a JS variable) | Only while the page runs | No | No |
| **HttpOnly** cookie | **No** | Yes | Yes |

An **HttpOnly** cookie can't be read by JavaScript, so XSS can't carry it away. It isn't a cure: an injected script can still send requests **as the user** while they're on the page, and because the browser sends cookies by itself, you must defend against CSRF (see cookies and CSRF).

A common setup: the **refresh token** lives in an HttpOnly cookie; the short **access token** lives in memory and is fetched again on reload.`,
        },
        {
          id: "storage-case",
          type: "realCase",
          title: "One review field, two thousand accounts",
          situation: "A shop stored its JWT in localStorage. Product reviews were rendered as HTML so people could use bold text.",
          problem: "One review contained a script. In an hour it sent the tokens of everyone who opened that product page to the attacker, who used them to change shipping addresses.",
          cause: "The XSS let a script run on the page, and localStorage gave that script every visitor's token, which kept working from anywhere until it expired.",
          fix: "Reviews are rendered as text, a Content-Security-Policy blocks inline scripts, the refresh token moved to an HttpOnly cookie and access tokens live in memory for 10 minutes. All existing tokens were revoked.",
        },
        {
          id: "q-storage",
          type: "question",
          ideaId: "storage",
          kind: "choice",
          prompt: "An XSS bug lets an attacker run a script on your page. Which token can the script copy and use from the attacker's own computer?",
          options: [
            { id: "ls", text: "A token in localStorage" },
            { id: "httponly", text: "A token in an HttpOnly cookie" },
            { id: "neither", text: "Neither: other origins can't read localStorage", misconceptionId: "localstorage-safe" },
          ],
          answerId: "ls",
          why: "The script runs on your origin, so localStorage is open to it. HttpOnly cookies are hidden from JavaScript.",
          difficulty: 2,
        },
        {
          id: "q-httponly",
          type: "question",
          ideaId: "storage",
          kind: "choice",
          prompt: "The session is in an HttpOnly cookie. What can an injected script still do?",
          options: [
            { id: "act", text: "Send requests as the user while the page is open, since the browser attaches the cookie" },
            { id: "nothing", text: "Nothing: HttpOnly stops every attack", misconceptionId: "httponly-solves-all" },
            { id: "read", text: "Read the cookie with document.cookie" },
          ],
          answerId: "act",
          why: "HttpOnly stops theft, not use. Preventing XSS in the first place still matters.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "refresh",
      title: "Refresh tokens and rotation",
      simpler:
        "A day pass that expires every hour, and a membership card you show at the desk to get a new pass. Each time you use the card, the desk gives you a new card and shreds the old one. If someone ever shows an old card, the desk knows a copy exists.",
      blocks: [
        {
          id: "refresh-1",
          type: "text",
          body: `Short access tokens limit damage, but nobody wants to log in every 15 minutes. So login gives two tokens:

- an **access token** (JWT, 5-15 minutes) sent with API calls,
- a **refresh token** (random, days or weeks), stored on the server and kept in an HttpOnly cookie scoped to \`/auth/refresh\`.

When the access token expires, the app calls \`/auth/refresh\` and gets a new pair.

**Rotation**: every refresh returns a **new** refresh token and retires the old one. If a retired token is ever used again, someone has a copy, so the server **revokes the whole family** and the user logs in again. That turns a silent theft into a visible one.`,
        },
        {
          id: "refresh-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Rotation with reuse detection",
          source: `const active = new Map();  // refresh token -> family (one login on one device)
const retired = new Map(); // tokens already exchanged
let n = 0;
const issue = (family) => { const t = "r" + ++n; active.set(t, family); return t; };

function refresh(token) {
  if (retired.has(token)) {
    const family = retired.get(token);
    for (const [t, f] of active) if (f === family) active.delete(t);
    return "reuse detected: family revoked";
  }
  const family = active.get(token);
  if (!family) return "401: unknown token";
  active.delete(token);
  retired.set(token, family);
  return issue(family);
}

const first = issue("ada-laptop");
const second = refresh(first);
console.log("new token:", second);
console.log("attacker uses a copy of the first:", refresh(first));
console.log("ada's current token:", refresh(second));`,
          output: [
            "new token: r2",
            "attacker uses a copy of the first: reuse detected: family revoked",
            "ada's current token: 401: unknown token",
          ],
        },
        {
          id: "q-rotate",
          type: "question",
          ideaId: "refresh",
          kind: "choice",
          prompt: "With rotation, an old refresh token shows up again after it was already exchanged. What should the server do?",
          options: [
            { id: "revoke", text: "Treat it as theft: revoke every token in that family and make the user log in" },
            { id: "accept", text: "Accept it; the user probably has two tabs open" },
            { id: "ignore", text: "Return 404 and keep the rest active" },
          ],
          answerId: "revoke",
          why: "Someone holds a copy. Revoking the family cuts off whoever it is, at the cost of one extra login.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "revoke",
      title: "Ending access for real",
      simpler:
        "Throwing away your own ticket doesn't void the copy someone made. The cloakroom has to cross the number off.",
      blocks: [
        {
          id: "revoke-1",
          type: "text",
          body: `Deleting the token in the browser only removes **that** copy. Real logout happens on the server:

- **Logout**: delete the session, or revoke the refresh token, and clear the cookie.
- **Password change or reset**: revoke **all** sessions and refresh tokens of that user, except maybe the current one. Otherwise an attacker who got in stays in.
- **Disable an account**: same, and check the account state when refreshing.
- **"Log out everywhere"**: one delete across the user's sessions, or a \`tokenVersion\` bump that every check compares.

Access tokens still live until they expire, which is why they're short.`,
        },
        {
          id: "revoke-case",
          type: "realCase",
          title: "The password change that changed nothing",
          situation: "A user saw a login from another country and changed their password right away.",
          problem: "The attacker stayed logged in and kept reading the user's messages for two more weeks.",
          cause: "Changing the password updated the hash, but the attacker's 30-day refresh token was never revoked.",
          fix: "A password change now revokes every refresh token and session of the user except the current one, and the account page lists active sessions with a \"log out everywhere\" button.",
        },
        {
          id: "q-reset",
          type: "question",
          ideaId: "revoke",
          kind: "choice",
          prompt: "A user resets their password after a suspected break-in. What must the server also do?",
          options: [
            { id: "revoke", text: "Revoke all the user's sessions and refresh tokens" },
            { id: "nothing", text: "Nothing: the old password no longer works" },
            { id: "cookie", text: "Clear the cookie in the user's current browser" },
          ],
          answerId: "revoke",
          why: "The attacker doesn't need the password while they still hold a valid session or refresh token.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Sessions in Redis or the database for a single backend",
      "HttpOnly, Secure cookies for the session or refresh token",
      "Rotation with reuse detection; revoke everything on password change",
    ],
    avoid: [
      "Tokens in localStorage",
      "Long-lived JWTs with no way to revoke them",
      "Logout that only deletes the browser's copy",
    ],
  },

  explain: {
    prompt: "An XSS bug led to thousands of account takeovers without any password leak. Explain sessions versus tokens, where tokens should live, and how you'd set this up.",
    modelAnswer:
      "The app kept its token in localStorage, which any script on the page can read, so the injected script copied every visitor's token and the attacker used them elsewhere. A session keeps the login state on the server and gives the browser a random id in an HttpOnly cookie, so scripts can't read it and logout is one delete. A JWT carries its own state, cheap to check but not revocable before exp. I'd use sessions for a single backend, or short access tokens in memory plus a refresh token in an HttpOnly, Secure cookie, stored on the server and rotated on every use, revoking the family if an old one is reused. Logout and password changes revoke on the server. HttpOnly stops theft but not a script acting on the page, so preventing XSS and handling CSRF still matter.",
  },

  reviewQuestions: [
    {
      id: "r-revoke",
      ideaId: "session",
      kind: "choice",
      prompt: "Why is revoking access easy with sessions?",
      options: [
        { id: "delete", text: "Deleting the server's record makes the id worthless everywhere" },
        { id: "cookie", text: "The browser deletes the cookie" },
        { id: "exp", text: "Sessions expire every minute" },
      ],
      answerId: "delete",
      why: "The state lives on the server, so the server decides.",
      difficulty: 1,
    },
    {
      id: "r-memory",
      ideaId: "refresh",
      kind: "choice",
      prompt: "The access token lives in a JS variable. What happens when the user reloads the page?",
      options: [
        { id: "refresh", text: "It's gone; the app calls the refresh endpoint, and the HttpOnly cookie gets a new one" },
        { id: "login", text: "The user must log in again" },
        { id: "stays", text: "It survives in memory" },
      ],
      answerId: "refresh",
      why: "Memory clears on reload. The refresh cookie restores the session without a login.",
      difficulty: 2,
    },
    {
      id: "r-stateless",
      ideaId: "stateless",
      kind: "choice",
      prompt: "What's the main cost of stateless JWTs?",
      options: [
        { id: "revoke", text: "They can't be revoked before they expire without adding server state" },
        { id: "slow", text: "Each check needs a database query" },
        { id: "browser", text: "Browsers can't store them" },
      ],
      answerId: "revoke",
      why: "No lookup is both their strength and their weakness.",
      difficulty: 1,
    },
  ],

  summary: [
    "Sessions: state on the server, a random id in a cookie",
    "JWTs: state in the token, cheap to check, hard to revoke",
    "localStorage is open to any script on the page; HttpOnly cookies aren't",
    "Short access tokens, rotated refresh tokens with reuse detection",
    "Logout and password changes revoke on the server",
  ],

  sources: [
    { label: "OWASP: Session Management Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html" },
    { label: "OAuth 2.0 Security Best Current Practice: refresh token rotation", url: "https://www.rfc-editor.org/rfc/rfc9700" },
    { label: "express-session on npm", url: "https://www.npmjs.com/package/express-session" },
    { label: "MDN: Using HTTP cookies", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies" },
  ],
};
