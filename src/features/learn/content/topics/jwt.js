// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track, whatever the library. The signature in the
// runnable example is a toy, because real HMAC is async in the browser.
export default {
  topicId: "jwt",
  title: "JSON Web Tokens",
  mystery: "A user opened their token in a JWT viewer, changed \"role\": \"user\" to \"admin\", and the API let them in. What did the server do wrong?",
  minutes: 30,
  lang: "js",
  requires: ["http-basics"],

  shortAnswer:
    "A JWT is header.payload.signature, each part base64url-encoded. Anyone can read the payload; only the signature, made with the server's secret or private key, proves nobody changed it. So the server must verify the signature, with a fixed algorithm, and check the expiry, on every request. Decoding without verifying trusts whatever the client wrote. Keep the payload small and free of secrets, and keep tokens short-lived, because a JWT can't be taken back before it expires.",

  ideas: [
    { id: "readable", text: "A JWT is header.payload.signature in base64url: anyone can read the payload, it isn't encrypted" },
    { id: "signed", text: "The signature, made with the server's secret or private key, proves the token wasn't changed" },
    { id: "verify", text: "The server verifies the signature with a fixed algorithm and checks exp on every request; decoding is not verifying" },
    { id: "claims", text: "Put little in the payload: who (sub), maybe a role, and when it expires; never secrets" },
    { id: "short-lived", text: "A JWT can't be revoked before it expires, so keep its lifetime short" },
  ],

  misconceptions: [
    {
      id: "jwt-encrypted",
      belief: "A JWT is encrypted, so the payload is private",
      correction: "It's only encoded. Paste any JWT into a decoder and the payload is right there. Signed means tamper-proof, not secret.",
    },
    {
      id: "decode-is-verify",
      belief: "If jwt.decode returns the payload, the token is valid",
      correction: "decode just reads the base64. Only verify checks the signature and the expiry. A token anyone typed by hand decodes fine.",
    },
    {
      id: "logout-kills-jwt",
      belief: "Deleting the token on logout makes it unusable",
      correction: "It removes the browser's copy. Any other copy (stolen, logged, cached) keeps working on the server until it expires, unless the server keeps a denylist.",
    },
  ],

  sections: [
    {
      id: "parts",
      title: "Three parts, all readable",
      simpler:
        "A JWT is like a concert wristband with your name printed on it. Anyone can read the name. What makes it real is the hologram that only the venue can make.",
      blocks: [
        {
          id: "parts-1",
          type: "text",
          body: `After login, the server hands the client a token. On each request the client sends it back:

\`\`\`
Authorization: Bearer eyJhbGciOiJIUzI1NiIs... .eyJzdWIiOiI0MiIsInJvbGUi... .9cb9e0cc...
\`\`\`

A JWT has three parts, separated by dots:

1. **Header**: which algorithm signed it, like \`{"alg":"HS256","typ":"JWT"}\`.
2. **Payload**: the claims, like \`{"sub":"42","role":"user","exp":1767225600}\`.
3. **Signature**: a check value over the first two parts.

The first two are just JSON in **base64url**, an encoding, not encryption. Anyone holding the token can read them. That's fine, as long as nobody can **change** them, and the payload holds nothing secret.`,
        },
        { id: "parts-pic", type: "picture", diagram: "jwt-parts", alt: "Header and payload are readable base64url. The signature is computed from them with the server's secret." },
        {
          id: "parts-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Building the first two parts, and reading them without any key",
          source: `const b64url = (obj) =>
  btoa(JSON.stringify(obj)).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");

const header = b64url({ alg: "HS256", typ: "JWT" });
const payload = b64url({ sub: "42", role: "user", exp: 1767225600 });
console.log(header);
console.log(payload);

const read = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
console.log("anyone can read:", read.role);`,
          output: [
            "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9",
            "eyJzdWIiOiI0MiIsInJvbGUiOiJ1c2VyIiwiZXhwIjoxNzY3MjI1NjAwfQ",
            "anyone can read: user",
          ],
        },
        {
          id: "q-read",
          type: "question",
          ideaId: "readable",
          kind: "choice",
          prompt: "A team puts the user's home address in the JWT payload. Who can read it?",
          options: [
            { id: "anyone", text: "Anyone who gets hold of the token, without any key" },
            { id: "server", text: "Only the server, because JWTs are encrypted", misconceptionId: "jwt-encrypted" },
            { id: "nobody", text: "Nobody: it's hashed" },
          ],
          answerId: "anyone",
          why: "The payload is base64url-encoded JSON. Decoding it needs no secret.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "signature",
      title: "The signature makes it tamper-proof",
      simpler:
        "You can print a new name on a wristband, but you can't make the hologram. The guard checks the hologram, not the name.",
      blocks: [
        {
          id: "signature-1",
          type: "text",
          body: `The signature is computed from \`header.payload\` with a key only the server has:

- **HS256**: an HMAC with one **secret**. The same secret signs and verifies. Fine when one backend issues and checks tokens. The secret must be long and random, never "secret" or the app name.
- **RS256 / ES256**: a **private key** signs, a public key verifies. Use it when other services must check tokens without being able to make them.

Change one character in the payload and the signature no longer matches. Without the key, nobody can compute the right one. That's the mystery: the user changed \`"role"\` and the server should have seen the mismatch. It didn't, because it never checked.`,
        },
        {
          id: "signature-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A changed payload fails verification (a toy signature, for show only)",
          source: `const toySign = (data, secret) => {
  let h = 2166136261;
  for (const c of secret + "." + data) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(16);
};
const SECRET = "server-only-secret";
const verify = (token) => {
  const [h, p, sig] = token.split(".");
  if (toySign(h + "." + p, SECRET) !== sig) return "rejected: signature doesn't match";
  return "valid: " + JSON.parse(atob(p)).role;
};

const h = btoa(JSON.stringify({ alg: "HS256" }));
const p = btoa(JSON.stringify({ sub: "42", role: "user" }));
const token = h + "." + p + "." + toySign(h + "." + p, SECRET);
console.log(verify(token));

const forged = btoa(JSON.stringify({ sub: "42", role: "admin" }));
console.log(verify(h + "." + forged + "." + token.split(".")[2]));`,
          output: ["valid: user", "rejected: signature doesn't match"],
        },
        {
          id: "q-sign",
          type: "question",
          ideaId: "signed",
          kind: "choice",
          prompt: "Why can't a user make a valid token with \"role\": \"admin\" in it?",
          options: [
            { id: "key", text: "They can't compute the signature without the server's secret or private key" },
            { id: "encoded", text: "They can't decode base64url" },
            { id: "https", text: "HTTPS stops them from editing the token" },
          ],
          answerId: "key",
          why: "Editing is easy. Making a signature that matches the edit is what needs the key.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "verify",
      title: "Verify, every time",
      simpler:
        "The guard must check the hologram on every wristband, every night, and also the date printed on it. Reading the name and waving people through is how fakes get in.",
      blocks: [
        {
          id: "verify-1",
          type: "text",
          body: `\`\`\`js
// wrong: reads the payload, trusts whatever it says
const user = jwt.decode(token);

// right: checks the signature, the algorithm and exp, then returns the payload
const user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
\`\`\`

\`verify\` throws if the signature is wrong or the token expired; answer **401** then.

Pin the **algorithms** you accept. The header says which algorithm was used, but the header is written by whoever made the token. Old libraries accepted \`"alg": "none"\` (no signature at all), or could be tricked into checking an RS256 token as HS256 with the public key as the secret. Telling \`verify\` the one algorithm you use closes both.

Do it in one middleware that every protected route goes through, so no route forgets.`,
        },
        {
          id: "verify-compare",
          type: "compare",
          wrong: `function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  req.user = jwt.decode(token);
  next();
}`,
          right: `function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    next();
  } catch {
    res.status(401).json({ error: "Please sign in again" });
  }
}`,
          why: "decode trusts any token anyone typed. verify checks the signature, the algorithm and the expiry.",
        },
        {
          id: "verify-case",
          type: "realCase",
          title: "Admin for anyone with a JWT viewer",
          situation: "An API's auth middleware called jwt.decode, because jwt.verify had thrown errors during testing with an old secret.",
          problem: "A user edited their token's payload to \"role\": \"admin\" in an online decoder, sent it back, and could delete other users' data.",
          cause: "decode only reads the base64. Nothing checked the signature, so any edited token was accepted.",
          fix: "The middleware uses jwt.verify with algorithms: [\"HS256\"] and a fresh secret, and a test sends a token with a wrong signature and expects 401.",
        },
        {
          id: "q-verify",
          type: "question",
          ideaId: "verify",
          kind: "find-bug",
          prompt: "What's wrong with this middleware?",
          code: `const payload = jwt.decode(req.cookies.token);
if (!payload) return res.sendStatus(401);
req.user = payload;
next();`,
          options: [
            { id: "decode", text: "decode doesn't check the signature or expiry, so any hand-made token gets through" },
            { id: "cookie", text: "JWTs can't be sent in cookies" },
            { id: "status", text: "It should answer 403" },
          ],
          answerId: "decode",
          why: "Use jwt.verify with a fixed algorithm list; it throws on a bad signature or an expired token.",
          difficulty: 1,
        },
        {
          id: "q-alg",
          type: "question",
          ideaId: "verify",
          kind: "choice",
          prompt: "Why pass { algorithms: [\"HS256\"] } to jwt.verify?",
          options: [
            { id: "attacker", text: "The token's header is written by whoever made it, so the server must decide the algorithm" },
            { id: "speed", text: "It makes verification faster" },
            { id: "required", text: "Only to avoid a deprecation warning" },
          ],
          answerId: "attacker",
          why: "Letting the token pick its own algorithm allowed \"alg\": \"none\" and key-confusion tricks.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "claims",
      title: "What goes in the payload",
      simpler:
        "The wristband says who you are and until when it's valid. It doesn't carry your bank PIN, and it doesn't list every seat you'll ever sit in.",
      blocks: [
        {
          id: "claims-1",
          type: "text",
          body: `Common claims:

| Claim | Meaning |
| --- | --- |
| \`sub\` | Subject: the user's id |
| \`exp\` | Expiry, in seconds since 1970. \`jwt.sign(payload, secret, { expiresIn: "15m" })\` sets it |
| \`iat\` | When it was issued |
| \`iss\`, \`aud\` | Who issued it and who it's for, checked when several services share keys |

Keep it **small**: the token travels with every request. And keep it **free of secrets**: no passwords, no API keys, no personal data you wouldn't show in a URL.

A role in the token saves a database read, but it's a **snapshot**: if you remove someone's admin rights, their token still says admin until it expires. For important checks, read the current role from the database.`,
        },
        {
          id: "q-claims",
          type: "question",
          ideaId: "claims",
          kind: "choice",
          prompt: "Which payload is best?",
          options: [
            { id: "small", text: "{ sub: \"42\", role: \"user\", exp: ... }" },
            { id: "big", text: "{ sub: \"42\", email, passwordHash, address, exp: ... }" },
            { id: "none", text: "{ email } with no expiry" },
          ],
          answerId: "small",
          why: "Who, maybe a role, and an expiry. The rest belongs in the database, where it's private and current.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "lifetime",
      title: "You can't take it back",
      simpler:
        "Once the wristband is on someone's wrist, the venue can't recall it. If one gets stolen, it works until the date printed on it. So you print a short date.",
      blocks: [
        {
          id: "lifetime-1",
          type: "text",
          body: `The server doesn't keep a list of the JWTs it issued; it only checks signatures. That's what makes JWTs cheap to verify, and it's their main weakness: a stolen token keeps working until \`exp\`, and logging out only deletes the client's copy.

So:

- Keep **access tokens short-lived**: 5-15 minutes is common.
- Use a **refresh token** (kept and revocable on the server) to get new access tokens without logging in again.
- If you must cut a token off early, keep a small server-side check: a denylist of token ids (\`jti\`), or a \`tokenVersion\` on the user that you bump on logout or password change.

At that point you're keeping server state again, which is fine. Sessions and refresh tokens cover it in their own lesson.`,
        },
        {
          id: "lifetime-case",
          type: "realCase",
          title: "Fired, but still logged in",
          situation: "An internal tool issued JWTs that lasted 30 days, with the user's role inside, and kept no list of tokens.",
          problem: "A contractor's account was disabled, but their laptop kept working with the tool for weeks, admin rights included.",
          cause: "Disabling the account changed the database, not the token. The server only checked the signature and exp.",
          fix: "Access tokens now last 15 minutes, and refresh tokens are stored and checked on the server, so disabling an account ends access within 15 minutes. Admin routes read the role from the database.",
        },
        {
          id: "q-logout",
          type: "question",
          ideaId: "short-lived",
          kind: "choice",
          prompt: "A user logs out and the app deletes the JWT from the browser. An attacker had copied the token an hour ago. What happens?",
          options: [
            { id: "works", text: "The copy keeps working until it expires, unless the server checks a denylist or version" },
            { id: "dead", text: "It stops working: logging out invalidates it", misconceptionId: "logout-kills-jwt" },
            { id: "half", text: "It works only for read requests" },
          ],
          answerId: "works",
          why: "The server checks only the signature and exp. Short lifetimes limit the damage.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "jwt.verify with a fixed algorithm in one auth middleware",
      "Short-lived access tokens with sub and exp",
      "A long random secret from the environment, or a key pair",
    ],
    avoid: [
      "jwt.decode to authenticate",
      "Secrets or personal data in the payload",
      "Tokens that last weeks with no way to cut them off",
    ],
  },

  explain: {
    prompt: "A user edited their JWT's role to admin and the API accepted it. Explain what a JWT is, what went wrong and how to do it right.",
    modelAnswer:
      "A JWT is header.payload.signature, the first two base64url-encoded JSON, so anyone can read and edit them; it isn't encrypted. The signature is computed with the server's secret or private key, so an edited payload no longer matches it, and nobody without the key can make a new one. The server must have decoded the token without verifying it. Every protected route should go through middleware that calls verify with a fixed algorithm list, which checks the signature and exp and answers 401 otherwise. The payload should be small: sub, maybe a role, exp, no secrets. And because a JWT can't be revoked before exp, access tokens should be short-lived, with refresh tokens or a denylist for cutting access off.",
  },

  reviewQuestions: [
    {
      id: "r-decode",
      ideaId: "verify",
      kind: "choice",
      prompt: "jwt.decode returned a payload. What do you know?",
      options: [
        { id: "nothing", text: "Only that the token is well-formed base64; not that it's genuine or current" },
        { id: "valid", text: "The token is genuine and not expired", misconceptionId: "decode-is-verify" },
        { id: "signed", text: "The token was signed with your secret" },
      ],
      answerId: "nothing",
      why: "decode is reading. verify is checking.",
      difficulty: 1,
    },
    {
      id: "r-encrypted",
      ideaId: "readable",
      kind: "choice",
      prompt: "What does \"signed\" give a JWT?",
      options: [
        { id: "tamper", text: "Proof it wasn't changed, not privacy" },
        { id: "private", text: "A private payload", misconceptionId: "jwt-encrypted" },
        { id: "both", text: "Both privacy and proof" },
      ],
      answerId: "tamper",
      why: "Signed tokens are readable by anyone. Encrypted JWTs (JWE) exist, but the usual ones aren't.",
      difficulty: 1,
    },
    {
      id: "r-exp",
      ideaId: "short-lived",
      kind: "choice",
      prompt: "Why keep access tokens to around 15 minutes?",
      options: [
        { id: "stolen", text: "A stolen or stale token stops working soon, since the server can't revoke it" },
        { id: "size", text: "Short tokens are smaller" },
        { id: "speed", text: "Verification is faster" },
      ],
      answerId: "stolen",
      why: "The lifetime is the only built-in limit on a JWT.",
      difficulty: 1,
    },
  ],

  summary: [
    "header.payload.signature: readable, not encrypted",
    "The signature proves nobody changed it",
    "verify with a fixed algorithm and exp, on every request",
    "Payload: sub, maybe a role, exp; no secrets",
    "No revocation: keep access tokens short",
  ],

  sources: [
    { label: "RFC 7519: JSON Web Token", url: "https://www.rfc-editor.org/rfc/rfc7519" },
    { label: "OWASP: JSON Web Token Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html" },
    { label: "jsonwebtoken on npm", url: "https://www.npmjs.com/package/jsonwebtoken" },
  ],
};
