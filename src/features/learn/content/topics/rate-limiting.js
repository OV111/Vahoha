// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Runnable examples simulate limiters with a
// fake clock, so their output is fixed.
export default {
  topicId: "rate-limiting",
  title: "Rate limiting",
  mystery: "The login route allowed 5 tries per minute per IP. An attacker still tried 200,000 passwords on one account in a day. How?",
  minutes: 30,
  lang: "js",
  requires: ["http-status-codes"],

  shortAnswer:
    "A rate limit caps how many requests a caller may make in a time window, to stop password guessing, scraping and runaway costs. The key decides who the \"caller\" is: per IP alone is beaten by many IPs, so sensitive routes also limit per account. Counters must live in a shared store like Redis when there are several server instances. Token buckets allow short bursts while holding a steady rate. Over the limit, answer 429 with Retry-After.",

  ideas: [
    { id: "why", text: "Rate limits stop password guessing, scraping, abuse and runaway costs; tighter on login and expensive routes" },
    { id: "key", text: "The key decides who is limited: per IP alone is beaten by many IPs, so also limit per account or API key" },
    { id: "shared", text: "With several server instances, counters must live in a shared store like Redis, not in each process's memory" },
    { id: "algorithms", text: "Fixed windows allow double bursts at the edges; sliding windows and token buckets smooth them out" },
    { id: "response", text: "Over the limit, answer 429 with Retry-After, and clients back off instead of retrying at once" },
  ],

  misconceptions: [
    {
      id: "ip-enough",
      belief: "Limiting by IP address stops brute force",
      correction: "Attackers rent thousands of IPs. Per-IP limits slow one machine; per-account limits protect the account, whoever is asking.",
    },
    {
      id: "memory-store",
      belief: "The default in-memory limiter works in production",
      correction: "Each instance counts on its own. With 4 instances behind a load balancer, the real limit is 4 times what you set, and it resets on every deploy.",
    },
    {
      id: "limit-is-security",
      belief: "With a rate limit, weak passwords are fine",
      correction: "A limit slows guessing; it doesn't stop a determined attacker over weeks. Password rules, breach checks and MFA still matter.",
    },
  ],

  sections: [
    {
      id: "why",
      title: "Why limit at all",
      simpler:
        "A shop lets each customer try on five outfits at a time. Without the rule, one person could fill every changing room all day and nobody else gets a turn.",
      blocks: [
        {
          id: "why-1",
          type: "text",
          body: `Without limits, one caller can:

- **guess passwords** or one-time codes as fast as the server answers,
- **scrape** every product, profile or price,
- **run up costs**: SMS codes, emails and AI calls cost money per request,
- **hog capacity** so everyone else gets slow responses.

Limits differ by route. A product listing might allow 300 requests per minute. Login might allow 5 failed tries per account per 15 minutes. Sending an SMS code might allow 3 per hour per phone number. The more a request costs you or the more an attacker gains from it, the tighter the limit.`,
        },
        {
          id: "q-why",
          type: "question",
          ideaId: "why",
          kind: "choice",
          prompt: "Which route needs the tightest limit?",
          options: [
            { id: "sms", text: "POST /auth/send-sms-code" },
            { id: "list", text: "GET /api/products" },
            { id: "health", text: "GET /health from the load balancer" },
          ],
          answerId: "sms",
          why: "Each call costs money and can be used to spam a phone number or guess codes.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "key",
      title: "Limit whom?",
      simpler:
        "If the rule is \"five outfits per person at the door\", someone can come back in a different hat. If the rule is \"five tries per outfit\", hats don't help.",
      blocks: [
        {
          id: "key-1",
          type: "text",
          body: `A limiter counts requests per **key**. The key is a decision:

| Key | Good for | Weakness |
| --- | --- | --- |
| IP address | Anonymous traffic, scraping | Botnets use thousands of IPs; many users can share one IP (offices, mobile networks) |
| User or account | Logged-in actions, login attempts **per target account** | Needs to know the account |
| API key | Public APIs | One per customer plan |

That's the mystery: the attacker spread the guesses over thousands of IPs, each staying under 5 per minute. A second limit keyed by **the account being logged into** (say 10 failures per 15 minutes, then a delay or a CAPTCHA) stops it whatever the IP.

Behind a proxy or load balancer, \`req.ip\` is the proxy's address unless Express is told to trust it: \`app.set("trust proxy", 1)\`. Trust only as many hops as you really have, or callers can fake their IP with an \`X-Forwarded-For\` header.`,
        },
        {
          id: "key-case",
          type: "realCase",
          title: "Credential stuffing from 40,000 IPs",
          situation: "A streaming service limited login to 10 attempts per minute per IP.",
          problem: "Attackers tried leaked email and password pairs from other sites, a few per IP, from 40,000 home routers. Thousands of accounts were taken over in a weekend.",
          cause: "The only key was the IP, and each IP stayed far below the limit.",
          fix: "Login now also limits failures per account and adds a check against known breached passwords; unusual logins require an email code. The per-IP limit stays for scraping.",
        },
        {
          id: "q-key",
          type: "question",
          ideaId: "key",
          kind: "choice",
          prompt: "Guesses on one account come from thousands of IPs, one each. Which limit stops them?",
          options: [
            { id: "account", text: "A limit on failed logins per target account" },
            { id: "ip", text: "A stricter per-IP limit", misconceptionId: "ip-enough" },
            { id: "global", text: "A limit on total requests to the whole API" },
          ],
          answerId: "account",
          why: "Each IP is under any per-IP limit. Keyed by account, every guess counts against the same counter.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "shared",
      title: "One counter for all servers",
      simpler:
        "If each of four doors keeps its own tally, a customer can try five outfits at each door. The tally has to be on one shared board.",
      blocks: [
        {
          id: "shared-1",
          type: "text",
          body: `\`express-rate-limit\` keeps counts in the process's memory by default. That's fine on your laptop and wrong in production:

- With **4 instances** behind a load balancer, each counts separately, so the real limit is 4 times higher.
- Every **deploy or restart** wipes the counts.
- Serverless functions may start fresh on many requests.

Use a **shared store**, usually Redis, which every instance reads and updates atomically (\`INCR\` with an expiry, or a Lua script). \`express-rate-limit\` has a Redis store; so do most frameworks.

If Redis is down, decide on purpose: fail open (allow, log loudly) for normal routes, fail closed for login and money.`,
        },
        {
          id: "q-shared",
          type: "question",
          ideaId: "shared",
          kind: "predict",
          prompt: "The login limit is 5 per minute, kept in memory. The API runs on 3 instances behind a round-robin load balancer. How many tries per minute does an attacker really get?",
          options: [
            { id: "15", text: "About 15: each instance counts its own 5" },
            { id: "5", text: "5", misconceptionId: "memory-store" },
            { id: "1", text: "1 per instance" },
          ],
          answerId: "15",
          why: "Requests spread across instances, and none of them sees the others' counts. A shared store fixes it.",
          difficulty: 2,
        },
        {
          id: "q-redis-down",
          type: "question",
          ideaId: "shared",
          kind: "choice",
          prompt: "The Redis store behind your login limiter goes down. What's a sensible choice?",
          options: [
            { id: "closed", text: "Fail closed on login (refuse or slow down), fail open with loud alerts on normal routes" },
            { id: "open", text: "Silently allow everything everywhere" },
            { id: "memory", text: "Switch every instance to its own memory counter and carry on" },
          ],
          answerId: "closed",
          why: "Decide per route on purpose. Login is what attackers wait for; a product list can stay open for a while.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "algorithms",
      title: "Windows and buckets",
      simpler:
        "\"Five per clock minute\" lets someone use five at 11:59:59 and five more at 12:00:00. A jar that refills one coin a second can't be emptied twice in a row.",
      blocks: [
        {
          id: "algorithms-1",
          type: "text",
          body: `- **Fixed window**: count per clock minute, reset at :00. Simple, but a caller can send the full limit at the end of one window and again at the start of the next: twice the limit in two seconds.
- **Sliding window**: count the requests in the **last** 60 seconds, from now. Smooth; costs a bit more to track.
- **Token bucket**: a bucket holds up to N tokens and refills at a steady rate; each request takes one. It allows short **bursts** up to N, then a steady pace. Most API gateways use it.

For login, a simple counter per account with a 15-minute expiry is usually enough. For APIs with bursty clients, use a token bucket.`,
        },
        { id: "algorithms-pic", type: "picture", diagram: "token-bucket", alt: "A bucket holds up to 5 tokens and refills one per second. Each request takes a token; with none left, the answer is 429." },
        {
          id: "algorithms-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A fixed window lets through a double burst at the edge",
          source: `const limit = 5;
const counts = new Map();
const allow = (second) => {
  const window = Math.floor(second / 60);
  const n = (counts.get(window) ?? 0) + 1;
  counts.set(window, n);
  return n <= limit;
};

const times = [59, 59, 59, 59, 59, 60, 60, 60, 60, 60];
const allowed = times.filter(allow).length;
console.log(allowed, "requests allowed in 2 seconds, with a limit of", limit, "per minute");`,
          output: ["10 requests allowed in 2 seconds, with a limit of 5 per minute"],
        },
        {
          id: "bucket-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A token bucket: bursts up to 5, then 1 per second",
          source: `function bucket(capacity, perSecond) {
  let tokens = capacity, last = 0;
  return (now) => {
    tokens = Math.min(capacity, tokens + (now - last) * perSecond);
    last = now;
    if (tokens < 1) return false;
    tokens -= 1;
    return true;
  };
}

const allow = bucket(5, 1);
const burst = Array.from({ length: 8 }, () => allow(0));
console.log("t=0:", burst.filter(Boolean).length, "allowed,", burst.filter((x) => !x).length, "refused");
const later = Array.from({ length: 5 }, () => allow(3));
console.log("t=3:", later.filter(Boolean).length, "allowed");`,
          output: ["t=0: 5 allowed, 3 refused", "t=3: 3 allowed"],
        },
        {
          id: "q-window",
          type: "question",
          ideaId: "algorithms",
          kind: "choice",
          prompt: "Why can a fixed-window limit of 100 per minute let 200 requests through in a few seconds?",
          options: [
            { id: "edge", text: "100 at the end of one window and 100 at the start of the next both fit" },
            { id: "bug", text: "Only if the limiter has a bug" },
            { id: "never", text: "It can't" },
          ],
          answerId: "edge",
          why: "Counts reset on the clock. A sliding window or token bucket looks at the recent past instead.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "response",
      title: "Saying \"slow down\"",
      simpler:
        "The shop doesn't just slam the door. It says \"come back in ten minutes\", and polite customers do.",
      blocks: [
        {
          id: "response-1",
          type: "text",
          body: `Over the limit, answer **429 Too Many Requests** with a \`Retry-After\` header (seconds), and a short message. Many APIs also send \`RateLimit-Limit\`, \`RateLimit-Remaining\` and \`RateLimit-Reset\` so clients can pace themselves.

\`\`\`js
app.use("/auth/login", rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: true, store: redisStore }));
\`\`\`

On the client: on 429, wait for \`Retry-After\`, then retry with **exponential backoff** and some randomness, never in a tight loop.

For login, the user-facing message stays vague ("Too many attempts, try again in 15 minutes"), and a rate limit is one layer, next to good passwords and MFA.`,
        },
        {
          id: "response-case",
          type: "realCase",
          title: "The retry storm",
          situation: "A mobile app retried any failed request immediately, up to 10 times. The API added a rate limit of 60 requests per minute per user.",
          problem: "During a busy evening, users hit the limit, the app retried at once, hit it again, and traffic to the API tripled while every user saw errors.",
          cause: "The app treated 429 like any network error and ignored Retry-After, so the limit fed the overload.",
          fix: "The app now waits for Retry-After, then backs off exponentially with jitter, and shows \"try again in a moment\". The API sends standard RateLimit headers.",
        },
        {
          id: "q-429",
          type: "question",
          ideaId: "response",
          kind: "choice",
          prompt: "What should the API answer when a caller is over the limit?",
          options: [
            { id: "429", text: "429 with a Retry-After header" },
            { id: "500", text: "500, since the server is overloaded" },
            { id: "403", text: "403 Forbidden, permanently" },
          ],
          answerId: "429",
          why: "429 says exactly what happened, and Retry-After says when to come back.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Per-account limits on login, reset and verification codes",
      "A Redis store when more than one instance runs",
      "429 with Retry-After, and backoff in clients",
    ],
    avoid: [
      "Per-IP limits as the only login defence",
      "In-memory counters across several instances",
      "Clients that retry a 429 immediately",
    ],
  },

  explain: {
    prompt: "A login route limited to 5 tries per minute per IP still let an attacker try 200,000 passwords on one account. Explain how rate limiting should work here.",
    modelAnswer:
      "The limit was keyed only by IP, so spreading guesses over thousands of IPs kept each one under it. Login needs a second limit keyed by the target account, like 10 failures per 15 minutes, plus slower responses or a CAPTCHA after that. The counters must live in a shared store like Redis, because in-memory counts are per instance and reset on deploy, which multiplies the real limit. Token buckets or sliding windows avoid the double burst of fixed windows. Over the limit, the API answers 429 with Retry-After and clients back off. And a rate limit only slows guessing, so password rules and MFA still matter.",
  },

  reviewQuestions: [
    {
      id: "r-proxy",
      ideaId: "key",
      kind: "choice",
      prompt: "Behind a load balancer, every request seems to come from the same IP. What's missing?",
      options: [
        { id: "trust", text: "Express's trust proxy setting, so req.ip comes from X-Forwarded-For" },
        { id: "redis", text: "A Redis store" },
        { id: "nothing", text: "Nothing: that's the real IP" },
      ],
      answerId: "trust",
      why: "Without it, one limit is shared by all users. Trust only the hops you really have.",
      difficulty: 2,
    },
    {
      id: "r-bucket",
      ideaId: "algorithms",
      kind: "choice",
      prompt: "What does a token bucket allow that a strict per-second limit doesn't?",
      options: [
        { id: "burst", text: "Short bursts up to the bucket size, then a steady rate" },
        { id: "unlimited", text: "Unlimited requests" },
        { id: "none", text: "Nothing different" },
      ],
      answerId: "burst",
      why: "A page load can fire 5 requests at once without being refused.",
      difficulty: 1,
    },
    {
      id: "r-mfa",
      ideaId: "why",
      kind: "choice",
      prompt: "With a good login rate limit, do you still need MFA and password checks?",
      options: [
        { id: "yes", text: "Yes: limits slow guessing, they don't stop leaked passwords" },
        { id: "no", text: "No: the limit stops all guessing", misconceptionId: "limit-is-security" },
        { id: "admin", text: "Only for admins" },
      ],
      answerId: "yes",
      why: "A correct password from another site's leak needs one try, which any limit allows.",
      difficulty: 1,
    },
  ],

  summary: [
    "Limits stop guessing, scraping and runaway costs",
    "Choose the key: per IP and per account for login",
    "Shared store (Redis) across instances",
    "Token buckets and sliding windows avoid edge bursts",
    "429 with Retry-After; clients back off",
  ],

  sources: [
    { label: "OWASP: Blocking Brute Force Attacks", url: "https://owasp.org/www-community/controls/Blocking_Brute_Force_Attacks" },
    { label: "express-rate-limit on npm", url: "https://www.npmjs.com/package/express-rate-limit" },
    { label: "MDN: 429 Too Many Requests", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429" },
    { label: "Express: Behind proxies", url: "https://expressjs.com/en/guide/behind-proxies.html" },
  ],
};
