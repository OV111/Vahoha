// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. Express's error middleware is shown once,
// because most of the tracks that link here use it; the idea is the same in
// NestJS exception filters, FastAPI exception handlers and Go middleware.
export default {
  topicId: "api-errors",
  title: "Error responses clients can act on",
  mystery: "The API returned the database's raw error message to users. What did that tell an attacker?",
  minutes: 35,
  lang: "js",
  requires: ["http-status-codes", "api-validation"],

  shortAnswer:
    "Errors have two audiences. The client needs a true status, a stable code and a message it can show, always in the same shape. You need the full story: the stack trace and the cause, in your logs. Expected errors, like bad input or a missing order, get a clear 4xx. Bugs get a plain 500 with an id that links to the log. All of it happens in one place, not in every route.",

  ideas: [
    { id: "one-shape", text: "Every error has the same shape, so clients handle all of them with one piece of code" },
    { id: "expected-vs-bug", text: "Expected errors (bad input, not found) get a clear 4xx message; bugs get a plain 500" },
    { id: "no-leaks", text: "Never send stack traces, SQL or internal messages: log them, and send an id that links the two" },
    { id: "one-place", text: "Errors are turned into responses in one place, not in every route" },
    { id: "actionable", text: "A good error says what happened and what to do, with a stable code the client can check" },
  ],

  misconceptions: [
    {
      id: "show-real-message",
      belief: "Sending the real exception message helps the user",
      correction: "The user can't act on \"relation orders_v2 does not exist\". An attacker can: it reveals your database, tables and code. Log it and send a plain message.",
    },
    {
      id: "try-catch-every",
      belief: "Every route needs its own try/catch that builds the error response",
      correction: "Routes throw, and one error handler turns errors into responses. Copies of the same try/catch drift apart and forget cases.",
    },
    {
      id: "check-message-text",
      belief: "Clients can decide what to do by reading the error message",
      correction: "Messages are for people, and they change: wording, typos, translations. Clients check a stable code, like \"email_taken\".",
    },
  ],

  sections: [
    {
      id: "shape",
      title: "One shape for every error",
      simpler:
        "If every shop put the price in a different place, you'd search every label. Put it in the same place always, and people find it without thinking.",
      blocks: [
        {
          id: "shape-1",
          type: "text",
          body: `When each route invents its own error format, the client needs special code for each one: \`{ error: "..." }\` here, \`{ message: "..." }\` there, a plain string somewhere else. Something always gets missed, and the user sees \`Error: undefined\`.

Pick **one shape** and use it for every error, everywhere:

\`\`\`json
{
  "code": "order_not_found",
  "message": "This order doesn't exist.",
  "requestId": "req_8f2c1a"
}
\`\`\`

- \`code\`: stable and machine-readable. Clients check this.
- \`message\`: for people. Safe to show on screen.
- \`requestId\`: links this answer to your logs.
- For bad input, add \`fields\` with one message per field.

There is also a standard for this, **Problem Details** (RFC 9457), with the content type \`application/problem+json\` and the fields \`type\`, \`title\`, \`status\` and \`detail\`. Using it is a good choice; being consistent matters more than which shape you pick.`,
        },
        { id: "shape-pic", type: "picture", diagram: "error-shape", alt: "An error is split: code, message and request id go to the client; the stack trace and cause go to the logs under the same request id" },
        {
          id: "q-shape",
          type: "question",
          ideaId: "one-shape",
          kind: "choice",
          prompt: "Three routes send errors as `{ error }`, `{ message }` and a plain string. What is the main cost?",
          options: [
            { id: "client", text: "The client needs special handling for each, and some errors show up as \"undefined\"" },
            { id: "speed", text: "Errors are slower to send" },
            { id: "none", text: "None, as long as each route documents its format" },
          ],
          answerId: "client",
          why: "One shape lets one piece of client code handle every error. Several shapes mean several code paths, and one gets missed.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "kinds",
      title: "Expected errors and bugs",
      simpler:
        "\"We're out of that dish\" is normal and you tell the guest clearly. \"The oven exploded\" is not normal: the guest hears \"sorry, a problem in the kitchen\", and the manager hears everything.",
      blocks: [
        {
          id: "kinds-1",
          type: "text",
          body: `There are two very different kinds of error.

**Expected errors** are part of normal life: bad input, a missing order, no permission, an email that's taken. You know they will happen, so you throw them on purpose, with a status, a code and a message written for the user. They become a **4xx**.

**Bugs** are everything else: \`undefined\` is not a function, a lost database connection, a typo in a query. You didn't plan them, so you can't write a good message for them. They become a **500** with a plain message, and all the details go to the logs.

A common way to tell them apart is an error class. Expected errors are thrown as \`HttpError\` with a status. Anything that is not an \`HttpError\` is a bug.`,
        },
        {
          id: "kinds-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "One function turns any error into a response",
          source: `class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function toResponse(err, requestId) {
  if (err instanceof HttpError) {
    return { status: err.status, body: { code: err.code, message: err.message, requestId } };
  }
  console.log("LOG", requestId, err.message); // the details stay on the server
  return { status: 500, body: { code: "internal", message: "Something went wrong on our side.", requestId } };
}

const a = toResponse(new HttpError(404, "order_not_found", "This order doesn't exist."), "r1");
console.log(a.status, a.body.code);

const b = toResponse(new Error('relation "orderz" does not exist'), "r2");
console.log(b.status, b.body.message);`,
          output: ["404 order_not_found", "LOG r2 relation \"orderz\" does not exist", "500 Something went wrong on our side."],
        },
        {
          id: "q-kind",
          type: "question",
          ideaId: "expected-vs-bug",
          kind: "choice",
          prompt: "A request body isn't valid JSON, so parsing it fails. Which answer is right?",
          options: [
            { id: "400", text: "400 with a message like \"The body is not valid JSON\"" },
            { id: "500", text: "500, because an exception was thrown" },
            { id: "200", text: "200 with an empty result" },
          ],
          answerId: "400",
          why: "Broken input is an expected error: the client must fix it. That an exception was involved inside the server doesn't make it a bug.",
          difficulty: 2,
        },
        {
          id: "q-bug",
          type: "question",
          ideaId: "expected-vs-bug",
          kind: "choice",
          prompt: "A route crashes with \"Cannot read properties of undefined (reading 'total')\". What should the client get?",
          options: [
            { id: "plain", text: "500 with a plain message and the request id" },
            { id: "real", text: "500 with the real message, so the user can report it exactly", misconceptionId: "show-real-message" },
            { id: "404", text: "404, because something was undefined" },
          ],
          answerId: "plain",
          why: "It's a bug, so the status is 500. The real message helps you, not the user, and it belongs in the logs, found by the request id.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "leaks",
      title: "Leak nothing, log everything",
      simpler:
        "A bank tells you \"the transfer failed, reference 4417\". It doesn't read you the internal error from its computers. But it can look up 4417 and see everything.",
      blocks: [
        {
          id: "leaks-1",
          type: "text",
          body: `A raw error message is a gift to an attacker. A database error can reveal which database you use, its version, table and column names, and sometimes part of the query. A stack trace shows file paths, libraries and their versions. Each detail makes the next attack easier.

So the rule is: **the client gets little, the logs get everything**.

1. Give every request an id when it arrives (or take one from a header your load balancer sets).
2. Put that id in every log line for the request, and in the error response.
3. When a user reports "it failed, request id req_8f2c1a", you search the logs for it and see the full story.

Many frameworks print stack traces in development mode. Make sure production never does: Express, for example, includes the stack only when \`NODE_ENV\` is not \`production\`.`,
        },
        {
          id: "leaks-case",
          type: "realCase",
          title: "The helpful error message",
          situation: "A search endpoint caught every error and sent err.message back to the client, to make debugging easier.",
          problem: "Someone typed a quote into the search box. The answer showed the SQL error, with the table name and the part of the query around the quote. Within a day, the table was being dumped through SQL injection.",
          cause: "The query was built by joining strings, and the error message showed exactly how. The leak turned a hidden hole into an easy one.",
          fix: "Queries use parameters, so the injection is gone. Errors that aren't HttpErrors now become a plain 500 with a request id, and the details go only to the logs.",
        },
        {
          id: "q-leak",
          type: "question",
          ideaId: "no-leaks",
          kind: "choice",
          prompt: "A user reports \"the page says error, request id req_51\". How do you find out what happened?",
          options: [
            { id: "logs", text: "Search the server logs for req_51, where the full error was written" },
            { id: "ask", text: "Ask the user to send the stack trace from the page" },
            { id: "reproduce", text: "Nothing can be found without reproducing it" },
          ],
          answerId: "logs",
          why: "The request id links the short answer the user saw to the full details you logged.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "one-place",
      title: "Handle errors in one place",
      simpler:
        "A building has one fire alarm system, not a different plan in every room. Every room just raises the alarm; the system knows what to do.",
      blocks: [
        {
          id: "one-place-1",
          type: "text",
          body: `If every route has its own \`try/catch\` that builds the response, you get dozens of slightly different copies. One forgets the request id, another sends the raw message, a third answers 200.

Instead, routes **throw**, and **one error handler** turns any error into a response, with the \`toResponse\` logic from above. Every framework has a place for it:

- **Express**: middleware with four arguments, \`(err, req, res, next)\`, registered **after** all routes.
- **NestJS**: exception filters.
- **FastAPI**: exception handlers.
- **Go**: a middleware that wraps your handlers.

In Express 5, an error thrown in an \`async\` route reaches this handler on its own. In Express 4 it didn't, and a forgotten \`catch\` left the request hanging, which is why older code wraps every async route.

\`\`\`js
app.use("/api/orders", ordersRouter);

// After every route: Express knows it's for errors because it takes four arguments.
app.use((err, req, res, next) => {
  const { status, body } = toResponse(err, req.id);
  res.status(status).json(body);
});
\`\`\``,
        },
        {
          id: "one-place-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Routes throw, one wrapper answers",
          source: `class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const toResponse = (err) =>
  err instanceof HttpError
    ? { status: err.status, message: err.message }
    : { status: 500, message: "Something went wrong" };

const handle = (route) => (req) => {
  try {
    return { status: 200, message: route(req) };
  } catch (err) {
    return toResponse(err);
  }
};

const getOrder = handle((req) => {
  if (req.id !== 1) throw new HttpError(404, "No such order");
  return "order 1";
});

for (const id of [1, 2]) {
  const res = getOrder({ id });
  console.log(res.status, res.message);
}

const broken = handle(() => null.total);
console.log(broken({}).status);`,
          output: ["200 order 1", "404 No such order", "500"],
        },
        {
          id: "one-place-compare",
          type: "compare",
          wrong: `router.get("/:id", async (req, res) => {
  try {
    const order = await findOrder(req.params.id);
    if (!order) return res.status(200).json({ error: "not found" });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});`,
          right: `router.get("/:id", async (req, res) => {
  const order = await findOrder(req.params.id);
  if (!order) throw new HttpError(404, "order_not_found", "This order doesn't exist.");
  res.json(order);
});
// The one error handler answers for every route.`,
          why: "The left one answers 200 for a missing order and leaks the raw message. The right one only says what went wrong; the handler decides how to answer.",
        },
        {
          id: "q-central",
          type: "question",
          ideaId: "one-place",
          kind: "choice",
          prompt: "An Express app has 40 routes. Where should errors become responses?",
          options: [
            { id: "each", text: "In a try/catch inside each route", misconceptionId: "try-catch-every" },
            { id: "one", text: "In one error middleware with four arguments, registered after all routes" },
            { id: "client", text: "In the client, which can read the raw error" },
          ],
          answerId: "one",
          why: "One handler means one shape, one place for logging and the request id, and no route that forgets.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "actionable",
      title: "Errors the client can act on",
      simpler:
        "\"Something went wrong\" leaves you stuck. \"This email already has an account. Log in instead?\" tells you exactly what to do next.",
      blocks: [
        {
          id: "actionable-1",
          type: "text",
          body: `A useful error answers two questions: **what happened**, and **what can I do now**?

| Weak | Useful |
| --- | --- |
| "Error" | "This email already has an account." with a link to log in |
| "Forbidden" | "Only the team owner can delete the team." |
| "Too many requests" | "Too many attempts. Try again in 5 minutes." with \`Retry-After\` |

Clients should decide by the **code**, never by the message. Messages are for people: someone will fix a typo, reword them or translate them, and every client that compared the text breaks. Codes like \`email_taken\` stay the same for the life of the API.

Keep a list of your codes in the API documentation, so client developers know what each one means and what to do.`,
        },
        {
          id: "actionable-case",
          type: "realCase",
          title: "The friendlier message that broke signup",
          situation: "The web app checked if (error.message === \"Email already exists\") to show a \"Log in instead\" button on the signup form.",
          problem: "A writer changed the message to \"This email is already registered.\" From that day, people with an account saw a generic error and gave up instead of logging in.",
          cause: "The client made a decision from text that was meant for people. Nobody knew the wording was part of the contract.",
          fix: "The API sends code: \"email_taken\" with every message. The client checks the code, and writers may change the message freely.",
        },
        {
          id: "q-code",
          type: "question",
          ideaId: "actionable",
          kind: "choice",
          prompt: "The client must show a \"Log in instead\" button when the email is taken. What should it check?",
          options: [
            { id: "code", text: "A stable code in the error, like \"email_taken\"" },
            { id: "message", text: "Whether the message says \"Email already exists\"", misconceptionId: "check-message-text" },
            { id: "status", text: "Only the status 409" },
          ],
          answerId: "code",
          why: "Messages change for people. A 409 can mean other conflicts too. The code names exactly this case and stays stable.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "One error shape for the whole API, with a code, a message and a request id",
      "HttpError (or similar) for expected errors, and a plain 500 for everything else",
      "One error handler that logs the details and answers the client",
    ],
    avoid: [
      "Sending err.message, stack traces or SQL errors to the client",
      "A try/catch that builds responses in every route",
      "Clients that compare message text",
    ],
  },

  explain: {
    prompt: "Your API sometimes sends raw database errors to users, and every route formats errors differently. Explain how you'd design error handling instead.",
    modelAnswer:
      "First, raw errors leak how the system is built, like table names and query shapes, which helps attackers, and users can't act on them anyway. I'd split errors in two: expected ones, like bad input or a missing order, are thrown on purpose as an HttpError with a status, a stable code and a message for people, and become a 4xx. Anything else is a bug and becomes a plain 500. Every error goes out in one shape, with code, message and a request id, and the full details go to the logs under the same id. All of this happens in one error handler, like Express's four-argument middleware after all routes, so no route can forget. Clients decide by the code, not the message text, because messages change.",
  },

  reviewQuestions: [
    {
      id: "r-requestid",
      ideaId: "no-leaks",
      kind: "choice",
      prompt: "Why include a request id in error responses?",
      options: [
        { id: "link", text: "It links what the user saw to the full details in the server logs" },
        { id: "auth", text: "It proves who the user is" },
        { id: "cache", text: "It lets the browser cache the error" },
      ],
      answerId: "link",
      why: "The client sees little on purpose. The id is how you find the rest.",
      difficulty: 1,
    },
    {
      id: "r-order",
      ideaId: "one-place",
      kind: "choice",
      prompt: "Express error middleware is registered before the routes. What happens?",
      options: [
        { id: "never", text: "Errors from the routes never reach it, because it comes first in the chain" },
        { id: "fine", text: "Nothing: the order doesn't matter" },
        { id: "twice", text: "Every error is handled twice" },
      ],
      answerId: "never",
      why: "Express passes errors forward through the chain. A handler placed before the routes is already behind them when they fail.",
      difficulty: 2,
    },
    {
      id: "r-stable",
      ideaId: "actionable",
      kind: "choice",
      prompt: "Which part of an error response should never change once clients use it?",
      options: [
        { id: "code", text: "The code, like \"order_not_found\"" },
        { id: "message", text: "The message text", misconceptionId: "check-message-text" },
        { id: "request-id", text: "The request id" },
      ],
      answerId: "code",
      why: "Clients build logic on the code. Messages may be reworded or translated; request ids are new for every request.",
      difficulty: 1,
    },
  ],

  summary: [
    "One error shape everywhere: code, message, request id",
    "Expected errors are thrown on purpose and become a 4xx; bugs become a plain 500",
    "Never send stack traces or database errors; log them under the request id",
    "Routes throw, and one error handler answers",
    "Clients check the stable code, never the message text",
  ],

  sources: [
    { label: "RFC 9457: Problem Details for HTTP APIs", url: "https://www.rfc-editor.org/rfc/rfc9457" },
    { label: "Express: Error handling", url: "https://expressjs.com/en/guide/error-handling.html" },
    { label: "OWASP: Error Handling Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html" },
    { label: "MDN: HTTP response status codes", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status" },
  ],
};
