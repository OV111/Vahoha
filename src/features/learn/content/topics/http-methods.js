// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track; examples are framework-free plain JS.
export default {
  topicId: "http-methods",
  title: "HTTP methods: safe and idempotent",
  mystery: "A user double-clicked \"Pay\" and was charged twice. What in the request let that happen?",
  minutes: 30,
  lang: "js",
  requires: ["http-basics"],

  shortAnswer:
    "The method says what a request intends. GET only reads, so it is safe. PUT and DELETE are idempotent: sending them twice leaves the same state as sending them once. POST is neither. Requests do get sent twice, by double clicks, retries and timeouts, so anything that must not happen twice needs a safe method or an idempotency key.",

  ideas: [
    { id: "meaning", text: "The method states the intent: GET reads, POST creates or starts something, PUT replaces, PATCH changes part, DELETE removes" },
    { id: "safe", text: "Safe methods such as GET must not change anything, because browsers, crawlers and caches send them freely" },
    { id: "idempotent", text: "Idempotent means sending it twice leaves the same state as once: PUT and DELETE are, POST is not" },
    { id: "repeats-happen", text: "Requests get repeated: double clicks, automatic retries, and timeouts where the work did happen" },
    { id: "idempotency-key", text: "An idempotency key lets the server recognise a repeated POST and return the first result instead of doing it again" },
  ],

  misconceptions: [
    {
      id: "get-can-change",
      belief: "A GET link that deletes something is fine if only logged-in users can see it",
      correction: "Link previews, prefetching and browser extensions follow GET links on their own. Anything that changes data needs POST, PUT, PATCH or DELETE.",
    },
    {
      id: "idempotent-same-response",
      belief: "Idempotent means the server gives the same response every time",
      correction: "It is about the state on the server. DELETE may answer 204 the first time and 404 the second, and it is still idempotent: the thing is gone either way.",
    },
    {
      id: "put-patch-same",
      belief: "PUT and PATCH do the same thing",
      correction: "PUT replaces the whole resource with what you send, so a field you leave out is gone. PATCH changes only the fields you send.",
    },
    {
      id: "timeout-failed",
      belief: "A request that timed out did nothing",
      correction: "The server may have finished the work, and only the answer was lost on the way back. You can't tell from the client.",
    },
  ],

  sections: [
    {
      id: "intent",
      title: "The method is the intent",
      simpler:
        "The path is the thing, the method is what you want to do with it. \"Order 7\" plus \"read\", \"change\" or \"remove\".",
      blocks: [
        {
          id: "intent-1",
          type: "text",
          body: `The same path can mean different things, depending on the method:

| Method | Intent | Example |
| --- | --- | --- |
| **GET** | Read, change nothing | \`GET /orders/7\` |
| **POST** | Create something new, or start a process | \`POST /orders\` |
| **PUT** | Replace the whole thing with what I send | \`PUT /users/7\` |
| **PATCH** | Change only these fields | \`PATCH /users/7\` with \`{ "name": "Ada" }\` |
| **DELETE** | Remove it | \`DELETE /orders/7\` |

The method is not decoration. Browsers, caches, proxies and retry code all decide what they may do with a request **by its method**. A cache may store the answer to a GET. A retry library may repeat a PUT. They trust you to use the method that matches what happens.

PUT and PATCH are mixed up most often. PUT means "here is the whole new version". A field you leave out is not kept, it is gone.`,
        },
        {
          id: "intent-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "PATCH merges, PUT replaces",
          source: `const users = { 7: { name: "Ada", email: "ada@example.com", role: "admin" } };

function put(id, body) {
  users[id] = body;
}
function patch(id, body) {
  users[id] = { ...users[id], ...body };
}

patch(7, { name: "Ada L." });
console.log(users[7].name, users[7].role);

put(7, { name: "Ada" });
console.log(users[7].name, users[7].role);`,
          output: ["Ada L. admin", "Ada undefined"],
        },
        {
          id: "q-putpatch",
          type: "question",
          ideaId: "meaning",
          kind: "predict",
          prompt: "A user record has name, email and role. The client sends `PUT /users/7` with only `{ \"name\": \"Ada\" }`, and the server follows PUT's meaning. What is stored?",
          options: [
            { id: "merged", text: "The old email and role, with the new name", misconceptionId: "put-patch-same" },
            { id: "replaced", text: "Only the name: email and role are gone" },
            { id: "error", text: "Nothing: PUT can't change a name" },
          ],
          answerId: "replaced",
          why: "PUT replaces the resource with the body. To change one field, use PATCH.",
          difficulty: 2,
        },
        {
          id: "q-method",
          type: "question",
          ideaId: "meaning",
          kind: "choice",
          prompt: "Which request fits \"mark notification 12 as read\"?",
          options: [
            { id: "get", text: "GET /notifications/12/read", misconceptionId: "get-can-change" },
            { id: "patch", text: "PATCH /notifications/12 with { \"read\": true }" },
            { id: "post", text: "POST /markNotificationAsRead?id=12" },
          ],
          answerId: "patch",
          why: "It changes one field of an existing resource. A GET must never change data.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "safe",
      title: "GET must change nothing",
      simpler:
        "Looking at a shop window can't buy anything. If it could, every passer-by would buy things by accident. GET is looking.",
      blocks: [
        {
          id: "safe-1",
          type: "text",
          body: `GET, HEAD and OPTIONS are **safe**: they only read. That promise is what lets other software send them without asking you:

- Browsers prefetch links they think you'll click.
- Chat apps and email clients open links to build a preview.
- Search engines and security scanners follow every link they find.
- Caches and CDNs store GET answers and may send the request again.

So if \`GET /posts/5/delete\` deletes a post, sooner or later something deletes it without a human clicking. Being logged in doesn't protect you: the preview may run in the user's own browser, with their cookies.

Use GET for reading only. Everything that changes data uses POST, PUT, PATCH or DELETE.`,
        },
        {
          id: "safe-case",
          type: "realCase",
          title: "The admin page that emptied itself",
          situation: "An admin page listed comments, each with a \"Delete\" link: <a href=\"/comments/5/delete\">. The route was a GET.",
          problem: "Comments started to disappear overnight. Nobody had clicked anything.",
          cause: "A browser extension used by one admin prefetched every link on the page, with the admin's cookies. Each prefetch was a GET, and each GET deleted a comment.",
          fix: "Delete became a button that sends DELETE /comments/5. GET routes were checked so that none of them change data.",
        },
        {
          id: "q-safe",
          type: "question",
          ideaId: "safe",
          kind: "choice",
          prompt: "Why is `GET /account/close` dangerous even if only the logged-in user sees the link?",
          options: [
            { id: "followed", text: "Prefetching, previews and extensions may follow it without a click" },
            { id: "slow", text: "GET requests are slower" },
            { id: "fine", text: "It isn't dangerous: only the user can see the link", misconceptionId: "get-can-change" },
          ],
          answerId: "followed",
          why: "Software follows GET links because GET is promised to be safe. A GET that changes data breaks that promise.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "idempotent",
      title: "Twice is the same as once",
      simpler:
        "Pressing a lift button twice doesn't bring two lifts. Putting a coin in a machine twice does buy two drinks. The first is idempotent, the second isn't.",
      blocks: [
        {
          id: "idempotent-1",
          type: "text",
          body: `A method is **idempotent** if sending the same request twice leaves the server in the same state as sending it once.

- **PUT** is idempotent: "set the cart to [book]" twice still gives a cart with one book.
- **DELETE** is idempotent: after the first one the item is gone, and the second can't make it more gone.
- **GET** is idempotent, because it changes nothing.
- **POST** is not: "add a book" twice gives two books, two orders, two payments.
- **PATCH** depends on what it does. \`{ "name": "Ada" }\` is idempotent. "Add 1 to the count" is not.

Idempotent is about **state**, not about the answer. The second DELETE may answer 404, and that's fine.

This is why retry code repeats a timed-out GET, PUT or DELETE without worry, but should never repeat a POST on its own.`,
        },
        {
          id: "idempotent-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The same request twice, for three methods",
          source: `let cart = [];
const post = (item) => { cart.push(item); };
const put = (items) => { cart = [...items]; };
const del = () => { cart = []; };

post("book"); post("book");
console.log("POST twice:", cart.length);

put(["book"]); put(["book"]);
console.log("PUT twice:", cart.length);

del(); del();
console.log("DELETE twice:", cart.length);`,
          output: ["POST twice: 2", "PUT twice: 1", "DELETE twice: 0"],
        },
        {
          id: "q-idem",
          type: "question",
          ideaId: "idempotent",
          kind: "choice",
          prompt: "`DELETE /orders/5` answers 204 the first time and 404 the second time. Is DELETE still idempotent here?",
          options: [
            { id: "yes", text: "Yes: after both requests, order 5 is gone, the same as after one" },
            { id: "no", text: "No: the answers are different", misconceptionId: "idempotent-same-response" },
            { id: "bug", text: "No, and the second answer is a bug" },
          ],
          answerId: "yes",
          why: "Idempotent is about the state on the server. Different status codes are allowed.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "repeats",
      title: "Requests get sent twice",
      simpler:
        "You send a parcel, and the tracking page breaks. Did it arrive? You can't know, so you might send another. An idempotency key is a number on the parcel, so the receiver says \"I already have this one\".",
      blocks: [
        {
          id: "repeats-1",
          type: "text",
          body: `In real systems, the same request often arrives twice:

- A user double-clicks, or taps again because nothing seemed to happen.
- A retry library repeats a request that timed out.
- A mobile network drops the answer, and the app sends the request again.

The hard case is the **timeout**. The client waited, gave up and saw an error, but the server may have finished the work. Only the answer was lost. If the client now repeats a POST, the work happens twice.

The fix is an **idempotency key**. The client makes one random id per user action and sends it in a header, for example \`Idempotency-Key: 4f1c...\`. The server stores each key with its result. When a key comes back, it returns the stored result and does nothing new. Payment APIs like Stripe work this way.

Store keys with a unique index, so two copies arriving at the same moment can't both pass, and let them expire after a day or so. Disabling the button helps too, but it can't stop retries from code or the network.`,
        },
        { id: "repeats-pic", type: "picture", diagram: "idempotency-key", alt: "The first request with key a1b2 charges once and stores the result; the repeated request with the same key gets the stored result" },
        {
          id: "repeats-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A payment endpoint that remembers keys",
          source: `const done = new Map();
let charges = 0;

function pay(key, amount) {
  if (done.has(key)) return done.get(key);
  charges++;
  const result = { id: charges, amount };
  done.set(key, result);
  return result;
}

const key = "a1b2"; // made once per click on "Pay"
console.log(pay(key, 20).id);
console.log(pay(key, 20).id); // the retry
console.log("charges:", charges);`,
          output: ["1", "1", "charges: 1"],
        },
        {
          id: "repeats-case",
          type: "realCase",
          title: "Charged twice on a slow train",
          situation: "A shop's app sent POST /payments when the user tapped \"Pay\". If no answer came within 10 seconds, it tried again.",
          problem: "Customers on slow mobile connections were sometimes charged two or three times.",
          cause: "The payment went through, but the answer took longer than 10 seconds. The app saw a timeout and sent a new POST, which the server treated as a new payment.",
          fix: "The app creates an idempotency key when the user taps \"Pay\" and sends the same key with every retry. The server stores keys in a table with a unique index and returns the first result for a repeated key.",
        },
        {
          id: "q-timeout",
          type: "question",
          ideaId: "repeats-happen",
          kind: "choice",
          prompt: "`POST /orders` timed out on the client. What do you know about the order?",
          options: [
            { id: "none", text: "It wasn't created", misconceptionId: "timeout-failed" },
            { id: "unknown", text: "Nothing for sure: it may have been created, and only the answer was lost" },
            { id: "created", text: "It was created, because the server got the request" },
          ],
          answerId: "unknown",
          why: "A timeout only says that no answer arrived in time. The work may or may not have happened.",
          difficulty: 2,
        },
        {
          id: "q-key",
          type: "question",
          ideaId: "idempotency-key",
          kind: "choice",
          prompt: "When should the client create a new idempotency key?",
          options: [
            { id: "per-request", text: "For every HTTP request, including retries" },
            { id: "per-action", text: "Once per user action, and send the same key with each retry" },
            { id: "per-user", text: "Once per user, forever" },
          ],
          answerId: "per-action",
          why: "The key says \"this is the same action\". A new key on retry would make the server do the work again; one key per user would block their next real payment.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "mistakes",
      title: "Common mistakes",
      simpler:
        "Read with GET, change with the others. Expect every request to arrive twice. Make the ones that must not happen twice recognisable.",
      blocks: [
        {
          id: "mistakes-1",
          type: "text",
          body: `**Changing data in a GET.** Links get followed by software. Use the method that matches the change.

**Using POST for everything.** It works, but retries, caches and the people reading your API lose the information the method gives them.

**Retrying POST automatically.** Only retry what is idempotent, or what carries an idempotency key.

**Trusting the disabled button.** It stops the double click, not the retry library, the proxy or the user who opens a second tab.

**Counting with PATCH.** \`{ "views": 11 }\` is safe to repeat. \`{ "increment": 1 }\` is not: treat it like POST.`,
        },
        {
          id: "mistakes-compare",
          type: "compare",
          wrong: `// Retries every failed request, whatever it is.
POST /payments            { amount: 20 }
// timeout... POST /payments { amount: 20 } again`,
          right: `// One key per click on "Pay", the same key on every retry.
POST /payments
Idempotency-Key: 4f1c9e2a
{ amount: 20 }`,
          why: "With the key, the server can tell a retry from a new payment and charges only once.",
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "GET for reading, and nothing else",
      "PATCH to change some fields, PUT to replace the whole resource",
      "An idempotency key on POSTs that create payments, orders or messages",
    ],
    avoid: [
      "GET routes that create, change or delete data",
      "Automatic retries of POST without an idempotency key",
      "Relying on a disabled button to stop duplicates",
    ],
  },

  explain: {
    prompt: "A user tapped \"Pay\" once on a slow connection and was charged twice. Explain how that can happen and how to design the request so it can't.",
    modelAnswer:
      "POST is not idempotent: each POST /payments is a new payment. The first request worked, but the answer was slow, the client timed out and retried, and a timeout doesn't mean the work didn't happen. Requests get repeated all the time, by retries, double clicks and networks. The fix is an idempotency key made once per tap and sent with every retry; the server stores each key with its result and returns the stored result for a repeat. Idempotent methods like PUT and DELETE are safe to repeat because twice leaves the same state as once, and GET must never change data at all, because software follows GET links freely.",
  },

  reviewQuestions: [
    {
      id: "r-idempotent",
      ideaId: "idempotent",
      kind: "choice",
      prompt: "Which of these is NOT idempotent?",
      options: [
        { id: "put", text: "PUT /users/7 with a full user" },
        { id: "delete", text: "DELETE /users/7" },
        { id: "post", text: "POST /users with a new user" },
      ],
      answerId: "post",
      why: "Each POST creates another user. PUT and DELETE leave the same state when repeated.",
      difficulty: 1,
    },
    {
      id: "r-safe",
      ideaId: "safe",
      kind: "choice",
      prompt: "What does it mean that GET is \"safe\"?",
      options: [
        { id: "encrypted", text: "It is encrypted" },
        { id: "readonly", text: "It must not change anything on the server" },
        { id: "auth", text: "It needs a login" },
      ],
      answerId: "readonly",
      why: "Safe means read-only. That's why browsers and caches may send GET requests on their own.",
      difficulty: 1,
    },
    {
      id: "r-key",
      ideaId: "idempotency-key",
      kind: "choice",
      prompt: "Two copies of a payment with the same idempotency key arrive at the same moment. What stops both from charging?",
      options: [
        { id: "unique", text: "Storing keys with a unique index, so only one insert can succeed" },
        { id: "button", text: "The disabled button" },
        { id: "nothing", text: "Nothing can stop it" },
      ],
      answerId: "unique",
      why: "Checking first and saving later leaves a gap. A unique index makes the database refuse the second key.",
      difficulty: 3,
    },
  ],

  summary: [
    "The method states the intent, and other software acts on it",
    "GET must never change data",
    "PUT replaces, PATCH changes only what you send",
    "Idempotent: twice leaves the same state as once (PUT, DELETE), POST is not",
    "Requests get repeated, so use an idempotency key where twice would hurt",
  ],

  sources: [
    { label: "MDN: HTTP request methods", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods" },
    { label: "MDN: Idempotent", url: "https://developer.mozilla.org/en-US/docs/Glossary/Idempotent" },
    { label: "MDN: Safe (HTTP methods)", url: "https://developer.mozilla.org/en-US/docs/Glossary/Safe/HTTP" },
    { label: "Stripe: Idempotent requests", url: "https://docs.stripe.com/api/idempotent_requests" },
    { label: "RFC 9110: Method definitions", url: "https://www.rfc-editor.org/rfc/rfc9110#name-methods" },
  ],
};
