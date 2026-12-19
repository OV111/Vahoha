// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track; examples are framework-free plain JS.
export default {
  topicId: "rest-design",
  title: "Designing REST resources",
  mystery: "The API has /getUsers, /createUser, /deleteUserById — 40 endpoints for 5 resources. What went wrong?",
  minutes: 35,
  lang: "js",
  requires: ["http-methods", "http-status-codes"],

  shortAnswer:
    "In REST, URLs name things (resources) and the method says what to do with them. A collection like /orders and its items like /orders/42 cover most needs with five routes. Lists are filtered, sorted and paged through the query string, always with a limit. And the API is a contract: renaming or removing something breaks every client that uses it.",

  ideas: [
    { id: "nouns", text: "URLs name resources (nouns), and the method says the action" },
    { id: "collections", text: "A collection (/orders) and its items (/orders/42) cover most needs with five routes" },
    { id: "nesting", text: "Nest only for real ownership, and only one level: /users/7/orders" },
    { id: "query", text: "Filters, sorting and paging go in the query string, and every list has a limit" },
    { id: "contract", text: "The API is a contract: adding is safe, renaming or removing breaks clients" },
  ],

  misconceptions: [
    {
      id: "verbs-in-urls",
      belief: "Every action needs its own URL, like /approveOrder",
      correction: "Most actions change state: PATCH /orders/42 with { \"status\": \"approved\" }. A real process that isn't a simple change can be a sub-resource, like POST /orders/42/refunds.",
    },
    {
      id: "return-everything",
      belief: "Returning the whole list is fine, the client can page it",
      correction: "Lists grow. The list of 50 at launch is 500,000 a year later, and one request then loads all of it into memory, both on the server and in the browser.",
    },
    {
      id: "rename-is-small",
      belief: "Renaming a field in the response is a small fix",
      correction: "Every client that reads the old name breaks at once, including mobile apps that users haven't updated. Add the new field, keep the old one, and remove it only in a new version.",
    },
  ],

  sections: [
    {
      id: "resources",
      title: "Things in the URL, actions in the method",
      simpler:
        "A library doesn't have a door for \"borrow a book\", one for \"return a book\" and one for \"look at a book\". It has shelves of books, and you do different things with them.",
      blocks: [
        {
          id: "resources-1",
          type: "text",
          body: `An API built from actions grows one endpoint per idea: \`/getOrders\`, \`/getOrderById\`, \`/createOrder\`, \`/updateOrderStatus\`, \`/removeOrder\`... Nobody can guess the next name, and every team spells them differently.

REST turns it around. The URL names a **resource**, a thing, and the HTTP method says what to do with it. One resource usually needs five routes:

| Request | Does |
| --- | --- |
| \`GET /orders\` | List orders |
| \`POST /orders\` | Create an order |
| \`GET /orders/42\` | Read order 42 |
| \`PATCH /orders/42\` | Change order 42 |
| \`DELETE /orders/42\` | Delete order 42 |

The rules that keep it easy to guess:

- **Plural nouns**: \`/orders\`, not \`/order\` or \`/getOrders\`.
- **Ids in the path** for one item: \`/orders/42\`.
- **The same patterns everywhere**: once you know \`/orders\`, you can guess \`/products\`.

A known path with the wrong method gets **405 Method Not Allowed**. An unknown path gets **404**.`,
        },
        { id: "resources-pic", type: "picture", diagram: "rest-resources", alt: "The collection /orders takes GET and POST; the item /orders/42 takes GET, PATCH and DELETE" },
        {
          id: "resources-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A tiny router: five routes for one resource",
          source: `const routes = [
  ["GET", /^\\/orders$/, "list orders"],
  ["POST", /^\\/orders$/, "create an order"],
  ["GET", /^\\/orders\\/(\\d+)$/, "read order"],
  ["PATCH", /^\\/orders\\/(\\d+)$/, "change order"],
  ["DELETE", /^\\/orders\\/(\\d+)$/, "delete order"],
];

function route(method, path) {
  let pathKnown = false;
  for (const [m, pattern, name] of routes) {
    const match = path.match(pattern);
    if (!match) continue;
    pathKnown = true;
    if (m === method) return match[1] ? name + " " + match[1] : name;
  }
  return pathKnown ? "405" : "404";
}

console.log(route("GET", "/orders"));
console.log(route("PATCH", "/orders/42"));
console.log(route("PUT", "/orders/42"));
console.log(route("GET", "/getOrders"));`,
          output: ["list orders", "change order 42", "405", "404"],
        },
        {
          id: "q-nouns",
          type: "question",
          ideaId: "collections",
          kind: "choice",
          prompt: "Which request reads product 15?",
          options: [
            { id: "rest", text: "GET /products/15" },
            { id: "verb", text: "GET /getProduct?id=15" },
            { id: "post", text: "POST /products/read with { \"id\": 15 }" },
          ],
          answerId: "rest",
          why: "The URL names the item, the method says \"read\". Anyone who knows /products can guess it.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "actions",
      title: "When it doesn't look like a noun",
      simpler:
        "\"Approve the order\" sounds like an action. But after it, the order simply has a different status. You're changing the order, so change the order.",
      blocks: [
        {
          id: "actions-1",
          type: "text",
          body: `Not everything sounds like create, read, change or delete. Ask what is true **after** the action:

- **Approve an order**: afterwards, its status is "approved". That's a change: \`PATCH /orders/42\` with \`{ "status": "approved" }\`.
- **Refund an order**: afterwards, a refund exists, with its own amount and date. Create it: \`POST /orders/42/refunds\`.
- **Send a password reset email**: afterwards, a reset request exists. \`POST /password-resets\`.

When the action really is a process with no natural thing behind it, a POST on a clearly named sub-resource is fine, for example \`POST /reports/7/exports\`. The goal isn't purity. It's an API people can guess.`,
        },
        {
          id: "q-approve",
          type: "question",
          ideaId: "nouns",
          kind: "choice",
          prompt: "An admin approves comment 31. Which design fits REST best?",
          options: [
            { id: "verb", text: "POST /approveComment?id=31", misconceptionId: "verbs-in-urls" },
            { id: "patch", text: "PATCH /comments/31 with { \"status\": \"approved\" }" },
            { id: "get", text: "GET /comments/31/approve" },
          ],
          answerId: "patch",
          why: "After approval, the comment has a different status. That's a change to the comment. The GET version would also break the rule that GET changes nothing.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "nesting",
      title: "Nesting: one level, for real ownership",
      simpler:
        "\"Ada's orders\" is a clear address. \"Ada's orders' items' reviews' replies\" is a maze. Give deep things their own short address.",
      blocks: [
        {
          id: "nesting-1",
          type: "text",
          body: `Nesting shows that one thing belongs to another: \`GET /users/7/orders\` lists the orders of user 7.

Keep it to **one level**. \`/users/7/orders/42/items/3/reviews\` is long, and it forces the client to know the user and the order just to read one review. Once an item has its own id, give it its own top-level address: \`/reviews/88\`.

Two common choices for "orders of user 7":

- \`GET /users/7/orders\`: the nesting says who owns them.
- \`GET /orders?userId=7\`: a filter on the collection.

Both are fine. The filter form scales better when you need several filters at once.

Whatever the URL, the server still checks that the caller **may** see user 7's orders. A URL is not permission.`,
        },
        {
          id: "q-nest",
          type: "question",
          ideaId: "nesting",
          kind: "choice",
          prompt: "Which URL design is best for reading review 88, which belongs to a product?",
          options: [
            { id: "deep", text: "GET /shops/3/products/15/reviews/88" },
            { id: "flat", text: "GET /reviews/88, and GET /products/15/reviews for the list" },
            { id: "verb", text: "GET /getReview?id=88" },
          ],
          answerId: "flat",
          why: "The review has its own id, so it gets its own short address. One level of nesting is enough for the list.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "lists",
      title: "Lists: filter, sort, page",
      simpler:
        "A librarian never brings you every book in the building. You say which kind, in which order, and \"the first 20, please\".",
      blocks: [
        {
          id: "lists-1",
          type: "text",
          body: `Everything about **which** items and **in what order** goes in the query string. The path stays the same:

- Filter: \`GET /orders?status=paid&userId=7\`
- Sort: \`GET /orders?sort=-createdAt\` (the minus means newest first)
- Page: \`GET /orders?page=2&limit=20\`

**Every list has a limit**, with a default and a maximum, even if the list is small today. A client that asks for \`limit=1000000\` gets the maximum.

Return what the client needs to page, for example \`{ items, page, limit, total }\`.

Two ways to page:

- **Offset** (\`page\`, \`limit\`): simple, and you can jump to page 9. It gets slow on huge tables, and rows can be skipped or shown twice when new ones arrive while someone is paging.
- **Cursor** (\`?after=<id of the last item>\`): stable and fast for feeds and infinite scroll, but you can't jump to a page number.`,
        },
        {
          id: "lists-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Paging with a default and a maximum",
          source: `const orders = Array.from({ length: 95 }, (_, i) => ({ id: i + 1 }));

function list(query) {
  const limit = Math.min(Number(query.limit) || 20, 50);
  const page = Math.max(Number(query.page) || 1, 1);
  const items = orders.slice((page - 1) * limit, page * limit);
  return { items, page, limit, total: orders.length };
}

const first = list({});
console.log(first.items.length, first.items[0].id);

const greedy = list({ limit: "1000000" });
console.log(greedy.limit);

const last = list({ page: "5" });
console.log(last.items.length, last.items[0].id);`,
          output: ["20 1", "50", "15 81"],
        },
        {
          id: "lists-case",
          type: "realCase",
          title: "The order page that got slower every week",
          situation: "GET /orders returned every order of the shop. At launch there were 200, and the page loaded fast.",
          problem: "A year later there were 400,000 orders. The request took 40 seconds, the server ran out of memory twice, and the browser tab froze.",
          cause: "The list had no limit. The cost grew with the data, not with what the user looked at.",
          fix: "The endpoint takes page and limit, with 20 by default and at most 100, and the page shows 20 orders with a \"Next\" button. A database index on the sort field keeps each page fast.",
        },
        {
          id: "q-limit",
          type: "question",
          ideaId: "query",
          kind: "choice",
          prompt: "A shop has 30 products today. Does `GET /products` need paging?",
          options: [
            { id: "no", text: "No: 30 is small, the client can page it", misconceptionId: "return-everything" },
            { id: "yes", text: "Yes: give it a default limit and a maximum now, because lists grow" },
            { id: "later", text: "Only when someone complains" },
          ],
          answerId: "yes",
          why: "Adding paging later changes the contract for every client. A limit from day one costs nothing.",
          difficulty: 1,
        },
        {
          id: "q-filter",
          type: "question",
          ideaId: "query",
          kind: "choice",
          prompt: "Where does \"only paid orders, newest first\" belong?",
          options: [
            { id: "query", text: "In the query string: GET /orders?status=paid&sort=-createdAt" },
            { id: "path", text: "In the path: GET /orders/paid/newest" },
            { id: "body", text: "In a JSON body of the GET request" },
          ],
          answerId: "query",
          why: "It's the same collection, just filtered and sorted. The path names the resource, the query string narrows it down.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "contract",
      title: "The API is a contract",
      simpler:
        "Once people have your phone number, changing it means they can't reach you. Adding a second number is fine. Taking the old one away needs warning.",
      blocks: [
        {
          id: "contract-1",
          type: "text",
          body: `Every client is built against what your API sends today. That makes it a **contract**.

**Safe changes** (old clients keep working):
- Adding a new endpoint.
- Adding a new field to a response.
- Adding an optional field to a request.

**Breaking changes** (old clients fail):
- Renaming or removing a field.
- Changing a field's type, for example a number to a string.
- Making an optional input required.
- Changing what a status code means.

You can't update every client at once. Mobile apps stay old for months. So: add the new thing, keep the old one, tell clients, and remove it only in a **new version**, for example \`/v2/orders\`.

Consistency is part of the contract too: the same casing everywhere (\`createdAt\` or \`created_at\`, not both), dates in one format (ISO 8601, like \`2026-12-12T10:00:00Z\`), and the same error shape for every endpoint.`,
        },
        {
          id: "contract-case",
          type: "realCase",
          title: "One renamed field, 20,000 broken apps",
          situation: "A team renamed userName to username in the profile response, \"to be consistent\". The web app was updated the same day.",
          problem: "The mobile app crashed on the profile screen for everyone who hadn't updated, about 20,000 users, for two weeks until the app store approved a fix.",
          cause: "The old app read userName, which no longer existed. A small cleanup was a breaking change to a contract.",
          fix: "The API sent both fields again. The old one was removed months later, in a new API version, after the app stopped using it.",
        },
        {
          id: "q-break",
          type: "question",
          ideaId: "contract",
          kind: "choice",
          prompt: "Which change is safe for existing clients?",
          options: [
            { id: "add", text: "Adding a new field, avatarUrl, to the user response" },
            { id: "rename", text: "Renaming name to fullName", misconceptionId: "rename-is-small" },
            { id: "type", text: "Changing price from a number to a string" },
          ],
          answerId: "add",
          why: "Old clients ignore a field they don't know. Renaming a field or changing its type breaks code that reads it.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Plural nouns in the URL, ids for single items, the method for the action",
      "The query string for filters, sorting and paging, with a default and maximum limit",
      "A new version only for breaking changes, and additive changes otherwise",
    ],
    avoid: [
      "Verbs in URLs, like /getOrders or /deleteUser",
      "Nesting deeper than one level",
      "Lists without a limit",
    ],
  },

  explain: {
    prompt: "A teammate's API has /getUsers, /createUser, /updateUserEmail and /deleteUserById, and /getUsers returns every user. Explain how you would redesign it and why.",
    modelAnswer:
      "In REST the URL names the resource and the method says the action, so the four endpoints become GET /users, POST /users, PATCH /users/:id and DELETE /users/:id, plus GET /users/:id. The same pattern then works for every resource, so clients can guess routes. Updating the email is just a PATCH on the user. Nesting is only for real ownership and one level deep, like /users/7/orders. The list must be paged through the query string, with a default and a maximum limit, because lists grow and an unlimited list will eventually be too slow. Since clients depend on the API as a contract, I'd add the new routes beside the old ones and remove the old ones only in a new version.",
  },

  reviewQuestions: [
    {
      id: "r-405",
      ideaId: "collections",
      kind: "choice",
      prompt: "`/orders/42` exists, but the API has no PUT route for it. What should `PUT /orders/42` get?",
      options: [
        { id: "405", text: "405 Method Not Allowed" },
        { id: "404", text: "404 Not Found" },
        { id: "500", text: "500 Internal Server Error" },
      ],
      answerId: "405",
      why: "The resource exists; only this method isn't supported on it.",
      difficulty: 2,
    },
    {
      id: "r-refund",
      ideaId: "nouns",
      kind: "choice",
      prompt: "A refund has its own amount, date and status. How should a client start a refund for order 42?",
      options: [
        { id: "sub", text: "POST /orders/42/refunds" },
        { id: "verb", text: "POST /refundOrder?id=42", misconceptionId: "verbs-in-urls" },
        { id: "get", text: "GET /orders/42/refund" },
      ],
      answerId: "sub",
      why: "After the action, a refund exists. Creating it as a sub-resource of the order names it as a thing.",
      difficulty: 2,
    },
    {
      id: "r-cursor",
      ideaId: "query",
      kind: "choice",
      prompt: "A social feed has new posts arriving all the time, and users scroll endlessly. Which paging fits best?",
      options: [
        { id: "cursor", text: "A cursor: \"give me the posts after this one\"" },
        { id: "offset", text: "page and limit" },
        { id: "all", text: "Send all posts once" },
      ],
      answerId: "cursor",
      why: "With offsets, new posts shift every page, so items repeat or get skipped. A cursor continues exactly where the user stopped.",
      difficulty: 3,
    },
  ],

  summary: [
    "URLs name resources, methods say the action",
    "Five routes per resource: list, create, read, change, delete",
    "Ask what exists after an action: a changed status, or a new thing",
    "Nest one level for ownership; give deeper things their own address",
    "Filter, sort and page in the query string, with a limit on every list",
    "Adding is safe; renaming or removing needs a new version",
  ],

  sources: [
    { label: "MDN: HTTP request methods", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods" },
    { label: "Microsoft: Web API design best practices", url: "https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design" },
    { label: "Google: API design guide, resource-oriented design", url: "https://cloud.google.com/apis/design/resources" },
    { label: "Zalando RESTful API guidelines", url: "https://opensource.zalando.com/restful-api-guidelines/" },
  ],
};
