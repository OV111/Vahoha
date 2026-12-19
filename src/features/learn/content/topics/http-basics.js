// Same shape as js-fetch.js (learn_topics). A concept topic: every backend and
// full-stack track shares it, so examples stay framework-free plain JS.
export default {
  topicId: "http-basics",
  title: "HTTP requests and responses",
  mystery: "The client sent a request body. The server says it got nothing. Where did it go?",
  minutes: 30,
  lang: "js",
  requires: [],

  shortAnswer:
    "HTTP is text with rules. A request has a method, a path, headers and maybe a body. A response has a status, headers and maybe a body. Headers such as Content-Type tell the other side how to read the body. If they are wrong, the body arrives, but nobody reads it.",

  ideas: [
    { id: "message-shape", text: "A request is a method, a path, headers and an optional body; a response is a status, headers and an optional body" },
    { id: "headers-describe", text: "Headers describe the message: Content-Type says what the body is, and the server picks its parser by it" },
    { id: "stateless", text: "Every request stands alone: the server remembers nothing between two requests unless something like a cookie is sent again" },
    { id: "layers", text: "Before HTTP, DNS finds the address, TCP connects and TLS encrypts; HTTP rides on top" },
    { id: "inspect", text: "You debug HTTP by looking at the real message, in the Network panel or with curl -v" },
  ],

  misconceptions: [
    {
      id: "body-is-json",
      belief: "If I send a JavaScript object, the server receives JSON",
      correction: "The body is only bytes. You turn the object into text with JSON.stringify, and the Content-Type header tells the server that the text is JSON.",
    },
    {
      id: "server-remembers",
      belief: "After I log in, the server remembers who I am",
      correction: "Every request stands alone. The browser sends a cookie or a token again with every request, and that is how the server knows.",
    },
    {
      id: "https-hides-all",
      belief: "With HTTPS, nobody on the network can see which site I visit",
      correction: "TLS hides the path, the headers and the body. The name of the site you connect to is usually still visible on the network.",
    },
  ],

  sections: [
    {
      id: "message",
      title: "What travels over the wire",
      simpler:
        "A request is a letter with an envelope. On the envelope: what you want and where to. Inside: the content. The answer comes back the same way, with a short note on top that says how it went.",
      blocks: [
        {
          id: "message-1",
          type: "text",
          body: `Every time a browser or an app talks to a server, it sends an HTTP **request** and gets an HTTP **response**. Both are plain, structured messages.

A request has:

1. A **request line**: the method and the path, like \`POST /api/orders\`.
2. **Headers**: one per line, \`Name: value\`. They describe the request.
3. An empty line.
4. An optional **body**: the data, for example JSON.

A response has the same shape, but it starts with a **status line**, like \`201 Created\`. The status says how it went, the headers describe the answer, and the body carries it.

That's all HTTP is. Express, Django, Spring and every other framework read these parts and give them to you as \`req.method\`, \`req.headers\` and \`req.body\`.`,
        },
        { id: "message-pic", type: "picture", diagram: "http-message", alt: "A request with a method line, headers and a body, and a response with a status line, headers and a body" },
        {
          id: "message-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A raw request, taken apart the way a server does it",
          source: `const raw = [
  "POST /api/orders HTTP/1.1",
  "Host: shop.example",
  "Content-Type: application/json",
  "Content-Length: 26",
  "",
  '{"item":"book","amount":2}',
].join("\\r\\n");

const [head, body] = raw.split("\\r\\n\\r\\n");
const [requestLine, ...headerLines] = head.split("\\r\\n");
const [method, path] = requestLine.split(" ");

console.log(method, path);
console.log(headerLines.length, "headers");
console.log(JSON.parse(body).item);`,
          output: ["POST /api/orders", "3 headers", "book"],
        },
        {
          id: "q-shape",
          type: "question",
          ideaId: "message-shape",
          kind: "choice",
          prompt: "Which part of a response tells a program whether the request worked, before it reads anything else?",
          options: [
            { id: "status", text: "The status code in the first line" },
            { id: "body", text: "The body" },
            { id: "type", text: "The Content-Type header" },
          ],
          answerId: "status",
          why: "The status line comes first, so a client can decide what to do before it reads the body.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "headers",
      title: "Headers tell the other side how to read",
      simpler:
        "A parcel says \"fragile\" or \"keep cold\" on the outside. Headers are those labels. If the label says \"letter\" but the box holds soup, the person who opens it does the wrong thing.",
      blocks: [
        {
          id: "headers-1",
          type: "text",
          body: `The body is only bytes. The server can't guess what they mean, so it looks at the headers. These come up all the time:

| Header | Says |
| --- | --- |
| \`Content-Type\` | What the body is: \`application/json\`, \`text/html\`, a form |
| \`Content-Length\` | How many bytes the body has |
| \`Accept\` | Which formats the client can read back |
| \`Authorization\` | Who is asking, for example \`Bearer <token>\` |
| \`Cookie\` / \`Set-Cookie\` | Small values the browser keeps and sends back |

A server reads the body **by its Content-Type**. Express's \`express.json()\` parses only bodies marked \`application/json\`. Anything else, it leaves alone.

Here is the answer to the mystery. When you pass a string as the body, \`fetch\` marks it \`text/plain;charset=UTF-8\` unless you set the header yourself. The JSON arrives, but the JSON parser skips it, and \`req.body\` stays empty.`,
        },
        {
          id: "headers-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "How a server picks a parser",
          source: `function parseBody(headers, text) {
  const type = headers["content-type"] ?? "";
  if (type.startsWith("application/json")) return JSON.parse(text);
  if (type.startsWith("application/x-www-form-urlencoded"))
    return Object.fromEntries(new URLSearchParams(text));
  return undefined; // an unknown type: the server doesn't guess
}

const text = '{"email":"ada@example.com"}';
console.log(parseBody({ "content-type": "application/json" }, text)?.email);
console.log(parseBody({ "content-type": "text/plain;charset=UTF-8" }, text)?.email);
console.log(parseBody({ "content-type": "application/x-www-form-urlencoded" }, "email=ada%40example.com").email);`,
          output: ["ada@example.com", "undefined", "ada@example.com"],
        },
        {
          id: "headers-case",
          type: "realCase",
          title: "The signup that always said \"email is required\"",
          situation: "A new signup form posts its data with fetch. The API uses express.json() and checks req.body.email.",
          problem: "Every signup failed with \"email is required\", although the Network panel showed the email in the request.",
          cause: "The form sent JSON.stringify(data) without a Content-Type header, so fetch marked it text/plain. express.json() skipped the body, and req.body had no email.",
          fix: "Send the header Content-Type: application/json with every JSON body, in one shared request function. The server answers 415 Unsupported Media Type for a type it doesn't accept, so the next mistake is obvious.",
        },
        {
          id: "q-type",
          type: "question",
          ideaId: "headers-describe",
          kind: "find-bug",
          prompt: "The server uses express.json(). What does it find in req.body?",
          code: `await fetch("/api/signup", {
  method: "POST",
  body: JSON.stringify({ email: "ada@example.com" }),
});`,
          options: [
            { id: "object", text: "{ email: \"ada@example.com\" }", misconceptionId: "body-is-json" },
            { id: "nothing", text: "No parsed data: the body was marked text/plain, so the JSON parser skipped it" },
            { id: "string", text: "The JSON text as a string" },
          ],
          answerId: "nothing",
          why: "Without a Content-Type header, fetch marks a string body as text/plain. The JSON parser only reads application/json.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "stateless",
      title: "Every request stands alone",
      simpler:
        "Imagine a shop where the cashier forgets you the moment you turn around. To get your discount, you show your card every single time. The cookie is that card.",
      blocks: [
        {
          id: "stateless-1",
          type: "text",
          body: `HTTP is **stateless**: the server treats each request on its own. Nothing in the protocol links your second request to your first.

So how does a site know you're logged in? After login, the server gives the browser something to keep: a **cookie** with a session id, or a **token**. The browser sends it again with **every** request, and the server looks it up each time.

This matters as soon as you run more than one server. A load balancer may send your first request to server A and the next to server B. If A kept your session in its own memory, B has never heard of you. That's why sessions live in a shared store, such as Redis or a database, or inside a signed token that any server can check.`,
        },
        {
          id: "stateless-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Two servers, each with sessions in its own memory, behind a load balancer",
          source: `const servers = [new Map(), new Map()];
let next = 0;

function handle(request) {
  const sessions = servers[next];
  next = (next + 1) % servers.length; // the load balancer takes turns

  if (request.path === "/login") {
    sessions.set("abc", "ada");
    return "logged in";
  }
  return sessions.get(request.cookie) ?? "who are you?";
}

console.log(handle({ path: "/login" }));
console.log(handle({ path: "/me", cookie: "abc" }));
console.log(handle({ path: "/me", cookie: "abc" }));`,
          output: ["logged in", "who are you?", "ada"],
        },
        {
          id: "stateless-case",
          type: "realCase",
          title: "Logged out at random",
          situation: "An app kept login sessions in a variable on the server. Traffic grew, so the team started a second server behind a load balancer.",
          problem: "Users were logged out at random, about every second click.",
          cause: "Each server only knew the sessions it had created itself. The load balancer sent requests to both.",
          fix: "Sessions moved to Redis, which both servers read. Sticky sessions would have hidden the problem until a server restarts.",
        },
        {
          id: "q-stateless",
          type: "question",
          ideaId: "stateless",
          kind: "choice",
          prompt: "Why does the browser send the session cookie with every request, not only the first one?",
          options: [
            { id: "forgets", text: "Because each request stands alone, and the server needs it every time" },
            { id: "first", text: "It only needs the first one; the rest is for safety", misconceptionId: "server-remembers" },
            { id: "speed", text: "To make the request faster" },
          ],
          answerId: "forgets",
          why: "Nothing links two requests. The cookie is the only way the server knows it's you again.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "below",
      title: "What happens before the first byte",
      simpler:
        "Before you can talk on the phone, you look up the number, dial, and wait until someone picks up. HTTP is the talking. DNS, TCP and TLS are the looking up, the dialling and making sure nobody listens in.",
      blocks: [
        {
          id: "below-1",
          type: "text",
          body: `When you open \`https://shop.example/orders\`, four things happen in order:

1. **DNS** turns \`shop.example\` into an IP address.
2. **TCP** opens a connection to that address, on port 443 for HTTPS.
3. **TLS** checks the server's certificate and agrees on keys, so the rest is encrypted.
4. **HTTP**: now the request is sent and the response comes back.

The first three steps cost time, often more than the request itself. That's why browsers keep connections open and reuse them, and why HTTP/2 sends many requests over one connection.

With HTTPS, the path, the headers (including cookies and tokens) and the body are encrypted. The **name** of the site is usually still visible to the network, for example in the DNS lookup. HTTPS protects what you say, not that you went there.`,
        },
        {
          id: "q-order",
          type: "question",
          ideaId: "layers",
          kind: "choice",
          prompt: "In which order do these happen when you open an https:// address for the first time?",
          options: [
            { id: "right", text: "DNS, TCP, TLS, HTTP" },
            { id: "tls-first", text: "TLS, DNS, TCP, HTTP" },
            { id: "http-first", text: "HTTP, then DNS, TCP and TLS in the background" },
          ],
          answerId: "right",
          why: "You need the address before you can connect, a connection before you can encrypt, and encryption before you send the request.",
          difficulty: 1,
        },
        {
          id: "q-https",
          type: "question",
          ideaId: "layers",
          kind: "choice",
          prompt: "You log in on café Wi-Fi over HTTPS. What can someone else on that network usually still see?",
          options: [
            { id: "password", text: "The path and your password" },
            { id: "site", text: "Which site you connect to, but not the path, headers or body" },
            { id: "nothing", text: "Nothing at all", misconceptionId: "https-hides-all" },
          ],
          answerId: "site",
          why: "TLS encrypts the HTTP message. The site name still shows up in DNS and in the connection setup.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "debug",
      title: "Look at the real message",
      simpler:
        "When a letter doesn't arrive, don't argue about what you think you wrote. Look at the copy. The Network panel is the copy of every letter.",
      blocks: [
        {
          id: "debug-1",
          type: "text",
          body: `Most HTTP bugs are a difference between what you **think** was sent and what **was** sent. So look first, guess second.

- **Browser:** the Network panel lists every request. Click one to see the method, the status, all headers and the body, both ways.
- **Terminal:** \`curl -v https://api.example/orders\` prints the request and the response with their headers.
- **Copy as cURL:** right-click a request in the Network panel. You can now repeat it in the terminal and change one thing at a time.

Check in this order: the address and the method, the status, the request headers (Content-Type, Authorization), and then the bodies.`,
        },
        {
          id: "debug-compare",
          type: "compare",
          wrong: `// "The token is definitely sent", so the bug must be on the server.
// An hour later, the server code has changed twice.`,
          right: `// 1. Open the Network panel and click the failing request.
// 2. Request headers: is there an Authorization header at all?
// 3. If not, the bug is in the client. If yes, compare it with a working one.`,
          why: "Looking at the real request takes a minute and tells you which side the bug is on.",
        },
        {
          id: "q-inspect",
          type: "question",
          ideaId: "inspect",
          kind: "choice",
          prompt: "Your app should send a login token, but the API answers 401. What is the best first step?",
          options: [
            { id: "rewrite", text: "Rewrite the login code" },
            { id: "look", text: "Look at the request in the Network panel: is the Authorization header there?" },
            { id: "restart", text: "Restart the server" },
          ],
          answerId: "look",
          why: "Seeing the real request tells you which side the bug is on before you change anything.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Set Content-Type for every body you send",
      "Keep sessions in a shared store, or in a signed token, once you run more than one server",
      "Check the Network panel or curl -v before changing code",
    ],
    avoid: [
      "Assuming the server remembers anything between requests",
      "Assuming an object you pass is sent as JSON",
      "Putting secrets in URLs, which end up in logs and browser history",
    ],
  },

  explain: {
    prompt: "A frontend posts JSON with fetch, and the Express server sees an empty req.body. Explain what an HTTP request is made of, why this happens, and how you would find it.",
    modelAnswer:
      "A request is a method and a path, then headers, then an optional body. The body is just bytes, and the server decides how to read it from the Content-Type header. express.json() only parses application/json, and fetch marks a string body as text/plain unless the header is set, so the JSON is never parsed. I would open the Network panel, look at the request headers, see the wrong Content-Type and add the header. Also, every request stands alone, so things like the login cookie or token have to be in each request, which is another thing to check there.",
  },

  reviewQuestions: [
    {
      id: "r-ct",
      ideaId: "headers-describe",
      kind: "choice",
      prompt: "What does the Content-Type header of a request tell the server?",
      options: [
        { id: "format", text: "What format the body is in, so it can pick the right parser" },
        { id: "accept", text: "What format the client wants back" },
        { id: "length", text: "How long the body is" },
      ],
      answerId: "format",
      why: "Content-Type describes the body that is sent. Accept is the header for what the client wants back.",
      difficulty: 1,
    },
    {
      id: "r-stateless",
      ideaId: "stateless",
      kind: "choice",
      prompt: "An app runs on three servers. Where should login sessions live?",
      options: [
        { id: "memory", text: "In the memory of the server that created them", misconceptionId: "server-remembers" },
        { id: "shared", text: "In a store all servers can read, or in a signed token" },
        { id: "url", text: "In the URL of every page" },
      ],
      answerId: "shared",
      why: "Requests stand alone and may reach any server, so every server must be able to check the session.",
      difficulty: 2,
    },
    {
      id: "r-body",
      ideaId: "message-shape",
      kind: "choice",
      prompt: "Which of these requests usually has no body?",
      options: [
        { id: "get", text: "GET /api/orders" },
        { id: "post", text: "POST /api/orders" },
        { id: "patch", text: "PATCH /api/orders/7" },
      ],
      answerId: "get",
      why: "A GET asks for something. What it asks for is in the path and the query string, not in a body.",
      difficulty: 1,
    },
  ],

  summary: [
    "A request: method, path, headers, body. A response: status, headers, body",
    "Content-Type decides how the body is read: set it for every body",
    "Every request stands alone; cookies or tokens are sent each time",
    "DNS, TCP and TLS happen before HTTP, and HTTPS hides the message, not the site name",
    "Debug by looking at the real request in the Network panel or with curl -v",
  ],

  sources: [
    { label: "MDN: An overview of HTTP", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview" },
    { label: "MDN: HTTP messages", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Messages" },
    { label: "MDN: Content-Type", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Type" },
    { label: "Express: express.json()", url: "https://expressjs.com/en/api.html#express.json" },
    { label: "RFC 9110: HTTP Semantics", url: "https://www.rfc-editor.org/rfc/rfc9110" },
  ],
};
