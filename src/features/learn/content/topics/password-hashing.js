// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track, whatever the library. Runnable examples use a
// toy hash, because real bcrypt doesn't run in the lesson console.
export default {
  topicId: "password-hashing",
  title: "Storing passwords",
  mystery: "A site's database leaked. Its passwords were hashed, yet half of them were readable by the next morning. How?",
  minutes: 30,
  lang: "js",
  requires: [],

  shortAnswer:
    "Never store a password, store a slow, salted hash of it. Fast hashes like SHA-256 let attackers test billions of guesses a second, so a leaked table is cracked quickly. A salt, random per user, makes equal passwords hash differently and kills precomputed tables. bcrypt, scrypt and Argon2 add both, plus a work factor you can raise as computers get faster. To log in, hash the attempt with the stored salt and compare.",

  ideas: [
    { id: "never-plain", text: "Store a one-way hash of the password, never the password or an encrypted copy" },
    { id: "slow", text: "Password hashes must be slow on purpose: bcrypt, scrypt or Argon2, not SHA-256 or MD5" },
    { id: "salt", text: "A random salt per user makes equal passwords hash differently and defeats precomputed tables" },
    { id: "compare", text: "To log in, hash the attempt with the stored salt and compare, and give the same error for any failure" },
    { id: "work-factor", text: "The work factor sets how slow the hash is; raise it over time and rehash on the next login" },
  ],

  misconceptions: [
    {
      id: "sha-enough",
      belief: "SHA-256 is a secure hash, so it's fine for passwords",
      correction: "It's secure for checking files, and that's the problem: it's built to be fast. A GPU tests billions of SHA-256 guesses a second against a leaked table.",
    },
    {
      id: "encrypt-passwords",
      belief: "Encrypting passwords is safer than hashing them",
      correction: "Encryption can be undone with the key, and the key lives on the same servers. A one-way hash can't be turned back into the password by anyone, you included.",
    },
    {
      id: "salt-secret",
      belief: "The salt must be kept secret",
      correction: "The salt is stored next to the hash, and bcrypt puts it inside the hash string. It doesn't need to be secret, only unique and random.",
    },
  ],

  sections: [
    {
      id: "one-way",
      title: "Store something you can't reverse",
      simpler:
        "Instead of keeping a copy of everyone's key, you keep a wax print of it. A key either fits the print or it doesn't, but nobody can rebuild the key from the print.",
      blocks: [
        {
          id: "one-way-1",
          type: "text",
          body: `If your \`users\` table holds passwords, one leak (a backup on the wrong server, a SQL injection, an insider) exposes every account, and all the other sites where people reused that password.

So you store a **hash**: a one-way function of the password. At sign-up you hash the password and store the hash. At login you hash what was typed and compare. Same input, same hash; and nobody can turn the hash back into the password.

Encrypting passwords is not the same. Encryption is two-way: whoever has the key can decrypt every password, and the key sits on the same servers as the data.

The mystery is about the next step: what if the attacker just **guesses**? They can't reverse a hash, but they can hash "123456", "password", "summer2024" and see which hashes match.`,
        },
        { id: "one-way-pic", type: "picture", diagram: "password-salt", alt: "The password and a random salt go into a slow hash. The salt and hash are stored; the password never is." },
        {
          id: "q-encrypt",
          type: "question",
          ideaId: "never-plain",
          kind: "choice",
          prompt: "Why do we hash passwords instead of encrypting them?",
          options: [
            { id: "one-way", text: "A hash can't be reversed, while encrypted passwords can be decrypted by anyone with the key" },
            { id: "faster", text: "Hashing is faster than encryption" },
            { id: "same", text: "Encrypting is safer, hashing is just simpler", misconceptionId: "encrypt-passwords" },
          ],
          answerId: "one-way",
          why: "The server never needs the password back, only to check it. A one-way hash gives exactly that and nothing more.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "slow",
      title: "Fast hashes get cracked",
      simpler:
        "If checking one key against the print takes a millisecond, a thief can try a whole hardware store of keys in an afternoon. If each check takes a second, they can't.",
      blocks: [
        {
          id: "slow-1",
          type: "text",
          body: `That's the mystery. The site used SHA-256. It's a good hash for checking files, and it's **fast**: a gaming GPU computes billions per second. Attackers run lists of leaked passwords and common patterns through it, and every weak password in the table falls overnight.

Password hashes are **slow on purpose**:

| Algorithm | Notes |
| --- | --- |
| **bcrypt** | Common default in Node (\`bcrypt\`, \`bcryptjs\`). Work factor 10-12 |
| **Argon2id** | The modern recommendation; also uses lots of memory, which slows GPUs |
| **scrypt** | Memory-hard too, built into Node's \`crypto\` |

A login that takes 100 ms is fine for a user and terrible for an attacker who needs billions of tries. Never MD5, SHA-1 or SHA-256 alone for passwords.`,
        },
        {
          id: "slow-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "How long to try every 8-letter lowercase password",
          source: `const guesses = 26 ** 8;
const days = (perSecond) => Math.round(guesses / perSecond / 86400);

console.log("fast hash:", Math.round(guesses / 10e9), "seconds");
console.log("bcrypt, cost 12:", days(20000), "days");
console.log("bcrypt, cost 13:", days(10000), "days");`,
          output: ["fast hash: 21 seconds", "bcrypt, cost 12: 121 days", "bcrypt, cost 13: 242 days"],
        },
        {
          id: "slow-case",
          type: "realCase",
          title: "Hashed, and cracked overnight",
          situation: "A forum stored passwords as unsalted SHA-1 hashes. A backup of the database was left on a public file server.",
          problem: "Within a day, researchers had recovered most of the passwords, and attackers used them on email and bank accounts where people had reused them.",
          cause: "SHA-1 is fast and the hashes had no salt, so one pass of a common-password list over the table matched thousands of accounts at once.",
          fix: "Passwords moved to bcrypt: each user's old SHA-1 hash was wrapped in bcrypt right away, and replaced by a plain bcrypt hash at their next login. Every user was asked to change their password.",
        },
        {
          id: "q-slow",
          type: "question",
          ideaId: "slow",
          kind: "choice",
          prompt: "Which is right for storing passwords?",
          options: [
            { id: "argon", text: "Argon2id or bcrypt" },
            { id: "sha", text: "SHA-256, because it's secure", misconceptionId: "sha-enough" },
            { id: "md5", text: "MD5 with a long salt" },
          ],
          answerId: "argon",
          why: "Password hashes must be slow. General hashes like SHA-256 and MD5 are built for speed, which helps the attacker.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "salt",
      title: "A salt for every user",
      simpler:
        "If everyone's wax print is made the same way, a thief can prepare prints of common keys at home and match them in seconds. Add a random pinch of something different to each print, and the home-made ones are useless.",
      blocks: [
        {
          id: "salt-1",
          type: "text",
          body: `Without a salt, the same password always gives the same hash. That lets attackers:

- spot every user with "123456" at once (same hash),
- use **precomputed tables** of hashes for millions of common passwords.

A **salt** is a random value, different for every user, mixed into the hash. Equal passwords now get different hashes, and an attacker must attack each user separately.

The salt isn't secret. It's stored next to the hash. bcrypt even puts it **inside** its output:

\`\`\`
$2b$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW
 alg cost  salt (22 chars)      hash
\`\`\`

Libraries create the salt for you. \`bcrypt.hash(password, 12)\` makes a fresh salt each time, so hashing the same password twice gives two different strings, and both verify.`,
        },
        {
          id: "salt-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Equal passwords with and without a salt (a toy hash, for show only)",
          source: `const toyHash = (text) => {
  let h = 2166136261;
  for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(16).padStart(8, "0");
};

console.log("ada:", toyHash("123456"), "bo:", toyHash("123456"));

const users = [{ name: "ada", salt: "k3x9" }, { name: "bo", salt: "p0q7" }];
for (const u of users) console.log(u.name, u.salt, toyHash(u.salt + "123456"));`,
          output: ["ada: 9995b6aa bo: 9995b6aa", "ada k3x9 6e821c77", "bo p0q7 6d0b2cb6"],
        },
        {
          id: "q-salt",
          type: "question",
          ideaId: "salt",
          kind: "choice",
          prompt: "Where does bcrypt keep the salt?",
          options: [
            { id: "inside", text: "Inside the hash string it returns, stored with it" },
            { id: "env", text: "In an environment variable, because it must stay secret", misconceptionId: "salt-secret" },
            { id: "none", text: "bcrypt doesn't use a salt" },
          ],
          answerId: "inside",
          why: "The salt only has to be unique and random. bcrypt stores it in its output so compare can reuse it.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "login",
      title: "Checking a login",
      simpler:
        "To check a key, you make a new print with the same pinch the old print used, and see if they match. You never need the key itself on file.",
      blocks: [
        {
          id: "login-1",
          type: "text",
          body: `\`\`\`js
// sign-up
const passwordHash = await bcrypt.hash(password, 12);
await db.users.insertOne({ email, passwordHash });

// login
const user = await db.users.findOne({ email });
const ok = user && (await bcrypt.compare(password, user.passwordHash));
if (!ok) throw new UnauthorizedError("Email or password is wrong");
\`\`\`

\`compare\` reads the salt and cost from the stored hash, hashes the attempt the same way and compares the results in constant time.

Details that matter:

- **One error message** for "no such email" and "wrong password". Different messages tell an attacker which emails have accounts.
- Use the **async** API: a hash takes ~100 ms of CPU, and the sync version blocks every other request in Node.
- bcrypt reads only the first **72 bytes**; set a maximum length, or use Argon2.
- Rate-limit the login route, or slow hashing turns into easy denial of service.`,
        },
        {
          id: "q-message",
          type: "question",
          ideaId: "compare",
          kind: "find-bug",
          prompt: "What's the problem with this login code?",
          code: `const user = await User.findOne({ email });
if (!user) return res.status(401).json({ error: "No account with that email" });
if (!(await bcrypt.compare(password, user.passwordHash)))
  return res.status(401).json({ error: "Wrong password" });`,
          options: [
            { id: "enum", text: "Different messages let anyone find out which emails have accounts" },
            { id: "status", text: "It should answer 403, not 401" },
            { id: "compare", text: "bcrypt.compare can't check a hash it didn't make in this request" },
          ],
          answerId: "enum",
          why: "Use one message, like \"Email or password is wrong\", for both cases.",
          difficulty: 2,
        },
        {
          id: "q-compare",
          type: "question",
          ideaId: "compare",
          kind: "choice",
          prompt: "At login, how does the server check the typed password against a stored bcrypt hash?",
          options: [
            { id: "rehash", text: "bcrypt.compare hashes the attempt with the salt and cost stored in the hash, and compares" },
            { id: "decrypt", text: "It decrypts the stored hash and compares the text" },
            { id: "new-salt", text: "It hashes the attempt with a new salt and compares the strings" },
          ],
          answerId: "rehash",
          why: "A hash can't be decrypted. A new salt would give a different string every time; compare reuses the stored one.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "upgrade",
      title: "Raising the cost over time",
      simpler:
        "Thieves get faster tools every year. So every few years you make the prints a bit harder to fake, and redo each one when its owner next shows up with their key.",
      blocks: [
        {
          id: "upgrade-1",
          type: "text",
          body: `The **work factor** (bcrypt's cost, Argon2's time and memory settings) controls how slow one hash is. For bcrypt, cost 12 is twice as slow as 11. Pick the highest value that keeps a login around 100-250 ms on your servers.

Computers get faster, so raise it over time. Old hashes keep working, because each one stores its own cost. At the next successful login, you have the real password in hand, so you can **rehash** with the new settings:

\`\`\`js
if (ok && bcrypt.getRounds(user.passwordHash) < 12) {
  await db.users.updateOne({ _id: user._id }, { $set: { passwordHash: await bcrypt.hash(password, 12) } });
}
\`\`\`

The same trick moves a site from an old algorithm to a new one without a big reset.`,
        },
        {
          id: "upgrade-case",
          type: "realCase",
          title: "Logins that took the API down",
          situation: "A team raised bcrypt's cost from 10 to 15 \"for extra safety\" and used hashSync in the login route.",
          problem: "Each login now took about 2 seconds of CPU. During a morning rush, logins blocked Node's event loop and every other request timed out.",
          cause: "Each step of cost doubles the work, so 15 was 32 times slower than 10, and the sync call held the only thread while it ran.",
          fix: "The cost went to 12 after timing it on the production servers, the code uses the async hash and compare, and the login route has a rate limit.",
        },
        {
          id: "q-rehash",
          type: "question",
          ideaId: "work-factor",
          kind: "choice",
          prompt: "You raised bcrypt's cost from 10 to 12. What happens to the old hashes?",
          options: [
            { id: "work", text: "They still verify, since each stores its cost; rehash them at the next successful login" },
            { id: "break", text: "They all stop working, so every user must reset" },
            { id: "auto", text: "bcrypt upgrades them automatically in the database" },
          ],
          answerId: "work",
          why: "The cost is part of the stored hash. Only at login do you have the password to make a new hash.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "bcrypt or Argon2id with the async API",
      "One error message for any failed login",
      "Rehashing at login when the cost or algorithm changes",
    ],
    avoid: [
      "Storing passwords, or encrypting them",
      "MD5, SHA-1 or SHA-256 for passwords",
      "Sync hashing in a request handler",
    ],
  },

  explain: {
    prompt: "A database with hashed passwords leaked, and many passwords were cracked by morning. Explain how passwords should be stored and checked.",
    modelAnswer:
      "Passwords are stored as one-way hashes, never as text or encrypted, because encryption can be undone with a key on the same servers. The leaked hashes were fast ones like SHA-256, so attackers tested billions of guesses a second. Password hashes must be slow on purpose: bcrypt or Argon2id with a work factor I can raise over time, rehashing at the next login. Each user gets a random salt, stored with the hash, so equal passwords hash differently and precomputed tables don't work. At login I hash the attempt with the stored salt and cost using compare, use the async API so Node isn't blocked, give the same error for an unknown email and a wrong password, and rate-limit the route.",
  },

  reviewQuestions: [
    {
      id: "r-twice",
      ideaId: "salt",
      kind: "predict",
      prompt: "You call bcrypt.hash(\"hunter2\", 12) twice. What do you get?",
      options: [
        { id: "different", text: "Two different strings, and both pass compare(\"hunter2\", ...)" },
        { id: "same", text: "The same string twice" },
        { id: "error", text: "An error the second time" },
      ],
      answerId: "different",
      why: "Each call makes a new random salt, which is stored inside the result.",
      difficulty: 2,
    },
    {
      id: "r-sync",
      ideaId: "compare",
      kind: "choice",
      prompt: "Why use bcrypt.compare and not bcrypt.compareSync in an Express route?",
      options: [
        { id: "block", text: "The sync version blocks Node's event loop for every other request while it hashes" },
        { id: "wrong", text: "compareSync gives wrong answers" },
        { id: "salt", text: "compareSync ignores the salt" },
      ],
      answerId: "block",
      why: "A slow hash on the main thread stops the whole server. The async one runs on a worker thread.",
      difficulty: 2,
    },
    {
      id: "r-leak",
      ideaId: "slow",
      kind: "choice",
      prompt: "What does a slow password hash protect against?",
      options: [
        { id: "guessing", text: "Attackers guessing passwords against a leaked table of hashes" },
        { id: "sniffing", text: "Passwords being read on the network" },
        { id: "xss", text: "Scripts stealing tokens in the browser" },
      ],
      answerId: "guessing",
      why: "It makes each guess expensive. The network needs HTTPS, which is a different protection.",
      difficulty: 1,
    },
  ],

  summary: [
    "Store a one-way hash, never the password",
    "Password hashes are slow on purpose: bcrypt or Argon2id",
    "A random salt per user, stored with the hash",
    "compare at login, one error message, async API",
    "Raise the work factor over time; rehash at login",
  ],

  sources: [
    { label: "OWASP: Password Storage Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html" },
    { label: "bcrypt on npm", url: "https://www.npmjs.com/package/bcrypt" },
    { label: "Node.js: crypto.scrypt", url: "https://nodejs.org/api/crypto.html#cryptoscryptpassword-salt-keylen-options-callback" },
  ],
};
