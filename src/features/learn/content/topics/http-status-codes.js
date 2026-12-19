// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track; examples are framework-free plain JS.
export default {
  topicId: "http-status-codes",
  title: "Status codes",
  mystery: "Every error comes back as 200 with an error message inside. Why does monitoring report everything is fine?",
  minutes: 30,
  lang: "js",
  requires: ["http-basics"],

  shortAnswer:
    "The status code is the part of the answer that machines read. Clients, caches, retry code and monitoring decide by it without opening the body. 2xx means it worked, 4xx means the client must change something, 5xx means the server failed. Send 200 for an error and every one of them believes it worked.",

  ideas: [
    { id: "classes", text: "The first digit is the class: 2xx worked, 3xx look elsewhere, 4xx the client must change something, 5xx the server failed" },
    { id: "machines-read", text: "Status codes are for machines: clients, caches, retries and monitoring act on them without reading the body" },
    { id: "client-codes", text: "400 bad input, 401 not logged in, 403 not allowed, 404 not found, 409 conflicts with the current state, 429 too many requests" },
    { id: "success-codes", text: "200 with a body, 201 created (with a Location header), 204 done with nothing to send back" },
    { id: "server-codes", text: "5xx means the server failed: say little to the client, log enough to fix it" },
  ],

  misconceptions: [
    {
      id: "200-with-error",
      belief: "Answering 200 with { error: ... } is fine, because the body says what happened",
      correction: "Most software never reads the body. Clients, caches, retry code and monitoring see 200 and treat the request as a success.",
    },
    {
      id: "401-403",
      belief: "401 and 403 mean the same thing",
      correction: "401 means \"I don't know who you are\": log in. 403 means \"I know who you are, and you may not do this\": logging in again won't help.",
    },
    {
      id: "errors-are-500",
      belief: "Any error is a 500",
      correction: "If the client's request is wrong, it's a 4xx, and the client must change it. 5xx says the server failed, which makes clients retry and wakes up whoever is on call.",
    },
  ],

  sections: [
    {
      id: "classes",
      title: "Five classes, one digit",
      simpler:
        "The first digit is like a traffic light. 2 is green, 4 is \"you did something wrong\", 5 is \"we did something wrong\". You can react before you read the details.",
      blocks: [
        {
          id: "classes-1",
          type: "text",
          body: `Every response starts with a three-digit status. The **first digit** tells you the class, and code that doesn't know a specific number can still act on the class.

| Class | Meaning | Who must act |
| --- | --- | --- |
| **2xx** | It worked | Nobody |
| **3xx** | Look somewhere else (redirect, or "not modified") | The client follows it |
| **4xx** | The request is wrong | The **client** must change something |
| **5xx** | The server failed | The **server** team must fix something |

(1xx exists too, but you'll rarely handle it yourself.)

The split between 4xx and 5xx is the most important one. A 4xx says: sending the same request again won't help. A 5xx says: the request may be fine, try later.`,
        },
        { id: "classes-pic", type: "picture", diagram: "status-classes", alt: "2xx worked, 3xx look elsewhere, 4xx the client must change the request, 5xx the server failed" },
        {
          id: "classes-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: `const kind = (status) =>
  status < 300 ? "worked" :
  status < 400 ? "look elsewhere" :
  status < 500 ? "client must change something" :
  "server failed";

for (const s of [201, 304, 422, 503]) console.log(s, kind(s));`,
          output: ["201 worked", "304 look elsewhere", "422 client must change something", "503 server failed"],
        },
        {
          id: "q-class",
          type: "question",
          ideaId: "classes",
          kind: "choice",
          prompt: "A client gets a status it has never seen: 418. What does it know for sure?",
          options: [
            { id: "client", text: "Something about the request is wrong; repeating it unchanged won't help" },
            { id: "server", text: "The server crashed" },
            { id: "nothing", text: "Nothing, because it doesn't know this code" },
          ],
          answerId: "client",
          why: "Any 4xx belongs to the client-error class, even when the exact number is unknown.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "machines",
      title: "Status codes are for machines",
      simpler:
        "A postman doesn't open your letters. He only reads the envelope. If the envelope says \"all good\", he never learns that the letter inside says \"help\".",
      blocks: [
        {
          id: "machines-1",
          type: "text",
          body: `People read the body. Software reads the status. And a lot of software sits between your API and the user:

- \`fetch\` sets \`response.ok\` from the status, and most client code checks only that.
- **Retry** code repeats 503 and 429, and gives up on 400.
- **Caches and CDNs** may store a 200 and serve it to others.
- **Monitoring** counts 5xx answers to measure how healthy the service is.
- **Load balancers** take a server out of rotation when it keeps answering 5xx.

If you answer an error with \`200 { "error": "..." }\`, all of them believe it worked. The client shows "Saved", the cache keeps the error page, and the dashboard stays green while users suffer.

Send the status that is true. The body is for the details.`,
        },
        {
          id: "machines-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "What monitoring and retry code see",
          source: `const shouldRetry = (status) => [429, 502, 503, 504].includes(status);
const errorRate = (statuses) => statuses.filter((s) => s >= 500).length / statuses.length;

const honest = [200, 200, 500, 200, 500];
const hidden = [200, 200, 200, 200, 200]; // the same failures, sent as 200

console.log(errorRate(honest));
console.log(errorRate(hidden));
console.log(shouldRetry(503), shouldRetry(400));`,
          output: ["0.4", "0", "true false"],
        },
        {
          id: "machines-case",
          type: "realCase",
          title: "The green dashboard",
          situation: "An API wrapped every answer as 200 { success, data, error }, so that \"the frontend always gets JSON\".",
          problem: "A database outage broke checkout for two hours. The error-rate dashboard stayed at 0%, and nobody was alerted. Customers reported it on social media.",
          cause: "Monitoring counted 5xx responses. Every failure was sent as 200, so to the monitoring the service looked perfect.",
          fix: "The API now sends real status codes and keeps the JSON body for the details. An alert fires when 5xx answers go above 1%.",
        },
        {
          id: "q-200",
          type: "question",
          ideaId: "machines-read",
          kind: "choice",
          prompt: "An API answers a failed payment with `200 { \"error\": \"card declined\" }`. What goes wrong?",
          options: [
            { id: "nothing", text: "Nothing: the body explains it", misconceptionId: "200-with-error" },
            { id: "success", text: "Clients, caches and monitoring that only read the status treat it as a success" },
            { id: "browser", text: "The browser refuses to show the body" },
          ],
          answerId: "success",
          why: "Most software decides by the status code alone. A 200 says \"it worked\".",
          difficulty: 1,
        },
      ],
    },
    {
      id: "client",
      title: "4xx: which client error?",
      simpler:
        "\"I can't read your form\", \"who are you?\", \"you may not\", \"there is no such thing\", \"that clashes with what's there\" and \"slow down\" are different answers. Each tells the client what to fix.",
      blocks: [
        {
          id: "client-1",
          type: "text",
          body: `These cover most client errors:

| Code | Means | The client should |
| --- | --- | --- |
| **400** Bad Request | The request can't be read or is invalid | Fix the input |
| **401** Unauthorized | No valid login | Log in, or refresh the token |
| **403** Forbidden | Logged in, but not allowed | Stop: logging in again won't help |
| **404** Not Found | No such resource | Tell the user it doesn't exist |
| **409** Conflict | It clashes with the current state | Reload and decide again |
| **422** Unprocessable Content | Readable, but the values are invalid | Fix the fields |
| **429** Too Many Requests | Rate limit reached | Wait (see \`Retry-After\`), then retry |

**400 or 422 for invalid input?** Both are used. Many APIs send 400 for every bad input; others keep 400 for "I can't parse this" and use 422 for "parsed, but the email is invalid". Pick one rule and use it everywhere.

**401 vs 403** is the classic mix-up. 401 is about **who** you are, 403 about **what** you may do.

**409** fits "this email is already taken" or "someone else changed this order since you loaded it".

Sometimes you answer **404 instead of 403** on purpose: if a user may not even know that a resource exists, "not found" hides it. Admin areas often do this.`,
        },
        {
          id: "q-auth",
          type: "question",
          ideaId: "client-codes",
          kind: "choice",
          prompt: "A logged-in user who isn't an admin calls `DELETE /users/9`, which only admins may do. Which status fits best?",
          options: [
            { id: "401", text: "401 Unauthorized", misconceptionId: "401-403" },
            { id: "403", text: "403 Forbidden" },
            { id: "500", text: "500 Internal Server Error", misconceptionId: "errors-are-500" },
          ],
          answerId: "403",
          why: "The server knows who the user is; they just may not do this. 401 would make the client try to log in again, which can't help.",
          difficulty: 1,
        },
        {
          id: "q-conflict",
          type: "question",
          ideaId: "client-codes",
          kind: "choice",
          prompt: "A user signs up with an email that already has an account. Which status fits best?",
          options: [
            { id: "409", text: "409 Conflict" },
            { id: "404", text: "404 Not Found" },
            { id: "500", text: "500, because the database refused the insert", misconceptionId: "errors-are-500" },
          ],
          answerId: "409",
          why: "The request is fine on its own, but it clashes with what already exists. That's a conflict, caused by the client's input.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "success",
      title: "2xx: which success?",
      simpler:
        "\"Here you go\", \"I made it, it's over there\" and \"done, nothing to give back\" are all good news, but they help in different ways.",
      blocks: [
        {
          id: "success-1",
          type: "text",
          body: `Success has a few shapes too:

| Code | Use it for |
| --- | --- |
| **200** OK | A normal answer with a body, for example a GET |
| **201** Created | A POST created something. Send it back, and its address in the \`Location\` header |
| **202** Accepted | The work was queued and will happen later, for example an export |
| **204** No Content | It worked, and there is nothing to send back, for example a DELETE |

A 204 must not have a body. Client code that always calls \`response.json()\` fails on a 204, so check the status first.

A 201 with a \`Location: /orders/42\` header lets the client go straight to the new resource without guessing its address.`,
        },
        {
          id: "q-created",
          type: "question",
          ideaId: "success-codes",
          kind: "choice",
          prompt: "`POST /orders` created order 42. What is the most helpful answer?",
          options: [
            { id: "201", text: "201 Created, with Location: /orders/42 and the new order in the body" },
            { id: "200", text: "200 OK with { \"success\": true }" },
            { id: "204", text: "204 No Content" },
          ],
          answerId: "201",
          why: "201 says something new exists, and Location says where. The client doesn't need a second request to find it.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "server",
      title: "5xx: the server failed",
      simpler:
        "When the kitchen burns the food, the waiter says \"sorry, there's a problem in the kitchen\". He doesn't bring the cook's notes to the table. The notes go to the manager.",
      blocks: [
        {
          id: "server-1",
          type: "text",
          body: `A 5xx says the request may be fine, but the server couldn't answer it.

| Code | Usually means |
| --- | --- |
| **500** | A bug, or an error nobody planned for |
| **502** Bad Gateway | A proxy got a bad answer from the server behind it |
| **503** Service Unavailable | Overloaded or in maintenance; \`Retry-After\` says when to come back |
| **504** Gateway Timeout | A proxy gave up waiting for the server behind it |

Two rules:

1. **Send the client almost nothing**: a short message and an id. Stack traces and database errors show attackers how your system is built.
2. **Log everything** with the same id, so a user's report leads you to the right log line.

And never use 5xx for the client's mistakes. A 500 for a missing field makes clients retry something that will never work, and it pages whoever is on call for nothing.`,
        },
        {
          id: "server-case",
          type: "realCase",
          title: "Paged at 3 a.m. for a typo",
          situation: "When a request body had a missing field, the API's code threw, and the error became a 500.",
          problem: "One partner's integration sent a broken body every minute. The 5xx alert woke the on-call engineer three nights in a row, and the partner's code kept retrying.",
          cause: "Bad input was reported as a server failure. Monitoring and the partner's retry logic both believed the server was broken.",
          fix: "Input is checked first and refused with 400 and a clear message. 5xx now only means the server is broken, and the alerts became trustworthy again.",
        },
        {
          id: "q-5xx",
          type: "question",
          ideaId: "server-codes",
          kind: "choice",
          prompt: "The database is down. What should the API send to the client?",
          options: [
            { id: "full", text: "500 with the database's full error message, so the client knows what broke" },
            { id: "short", text: "503 or 500 with a short message and a request id; the details go to the logs" },
            { id: "200", text: "200 with an empty list", misconceptionId: "200-with-error" },
          ],
          answerId: "short",
          why: "The client can't fix the database. It needs to know it failed and an id for support; the details belong in your logs.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "A status that is true, so software can act on it",
      "4xx when the client must change the request, 5xx only when the server failed",
      "201 with Location after creating, 204 when there is nothing to return",
    ],
    avoid: [
      "200 with an error inside the body",
      "500 for bad input",
      "Stack traces or database errors in the response",
    ],
  },

  explain: {
    prompt: "Your API answers every error with 200 and an error field. A teammate says that's fine because the frontend reads the body. Explain why status codes matter and which ones you would use.",
    modelAnswer:
      "Status codes are for machines. fetch, retry code, caches, load balancers and monitoring decide by the status without reading the body, so a 200 error looks like success: monitoring stays green and a cache may store it. The first digit gives the class: 2xx worked, 4xx means the client must change the request, 5xx means the server failed. For client errors I'd use 400 for bad input, 401 for not logged in, 403 for not allowed, 404 for missing, 409 for conflicts and 429 for rate limits. For success, 201 with Location after a create and 204 when nothing comes back. For 5xx I'd send a short message and a request id, and keep the details in the logs.",
  },

  reviewQuestions: [
    {
      id: "r-401",
      ideaId: "client-codes",
      kind: "choice",
      prompt: "A request has no login token at all. Which status fits?",
      options: [
        { id: "401", text: "401" },
        { id: "403", text: "403", misconceptionId: "401-403" },
        { id: "400", text: "400" },
      ],
      answerId: "401",
      why: "The server doesn't know who is asking. 401 tells the client to log in.",
      difficulty: 1,
    },
    {
      id: "r-retry",
      ideaId: "classes",
      kind: "choice",
      prompt: "Which answer is worth retrying later without changing the request?",
      options: [
        { id: "503", text: "503 Service Unavailable" },
        { id: "422", text: "422 Unprocessable Content" },
        { id: "404", text: "404 Not Found" },
      ],
      answerId: "503",
      why: "503 is the server's temporary problem. The 4xx answers need a changed request.",
      difficulty: 1,
    },
    {
      id: "r-204",
      ideaId: "success-codes",
      kind: "choice",
      prompt: "Client code calls `await response.json()` after every request. Which success status makes it fail?",
      options: [
        { id: "204", text: "204 No Content" },
        { id: "201", text: "201 Created" },
        { id: "200", text: "200 OK" },
      ],
      answerId: "204",
      why: "A 204 has no body, so there is no JSON to read. Check the status first.",
      difficulty: 2,
    },
  ],

  summary: [
    "The first digit is the class: 2xx worked, 4xx client must change, 5xx server failed",
    "Software acts on the status alone, so never send 200 for an error",
    "401 is who you are, 403 is what you may do",
    "201 with Location after a create, 204 when there's nothing to return",
    "5xx: little to the client, everything to the logs, with one id to link them",
  ],

  sources: [
    { label: "MDN: HTTP response status codes", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status" },
    { label: "MDN: 422 Unprocessable Content", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/422" },
    { label: "MDN: Retry-After", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After" },
    { label: "RFC 9110: Status codes", url: "https://www.rfc-editor.org/rfc/rfc9110#name-status-codes" },
  ],
};
