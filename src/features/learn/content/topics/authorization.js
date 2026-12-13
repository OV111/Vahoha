// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track: authorization, IDOR and roles. Runnable
// examples model routes and a data store in plain JS.
export default {
  topicId: "authorization",
  title: "Authorization: who may do what",
  mystery: "A user changed /api/invoices/1041 to /api/invoices/1040 in the browser and downloaded a stranger's invoice. They were logged in. What was missing?",
  minutes: 30,
  lang: "js",
  requires: ["http-status-codes"],

  shortAnswer:
    "Authentication says who you are; authorization decides what you may do. The server must check both on every request, because anyone can call the API directly. Check ownership, not just login: load records with the owner in the query, or ids become a door into other people's data (IDOR). Roles and permissions go in one middleware or policy, deny by default, and come from the server, not the request. Hiding buttons in the frontend is only for looks.",

  ideas: [
    { id: "authn-authz", text: "Authentication says who you are; authorization decides what you may do, on every request" },
    { id: "ownership", text: "Check ownership, not just login: put the owner in the query, or any id opens someone else's data (IDOR)" },
    { id: "server-only", text: "Only server checks count; hiding buttons or guarding routes in the frontend is for looks" },
    { id: "roles", text: "Roles and permissions go in one middleware or policy, checked from server data, never from the request" },
    { id: "deny-default", text: "Deny by default: a new route is closed until a rule opens it, and failures don't reveal what exists" },
  ],

  misconceptions: [
    {
      id: "logged-in-enough",
      belief: "If the user is logged in, they can access the record they asked for",
      correction: "Being logged in proves who they are, not that this invoice is theirs. Each request must check that the record belongs to them or that their role allows it.",
    },
    {
      id: "hidden-ui",
      belief: "If the admin button isn't shown, normal users can't do admin things",
      correction: "Anyone can send the request directly with curl or the browser's dev tools. The server route must check the role.",
    },
    {
      id: "uuid-fixes",
      belief: "Random UUIDs instead of numbers fix IDOR",
      correction: "They make ids harder to guess, but ids leak through links, logs and shared URLs. The ownership check is the fix; random ids are only an extra layer.",
    },
  ],

  sections: [
    {
      id: "authz",
      title: "Two different questions",
      simpler:
        "Your hotel key card proves you're a guest. It still opens only your room. The lock checks both: a real card, and this door.",
      blocks: [
        {
          id: "authz-1",
          type: "text",
          body: `- **Authentication** (authn): who is this? Checked with a session or token. Fails with **401**.
- **Authorization** (authz): may this user do **this** to **this** record? Fails with **403**, or **404** when even admitting the record exists would leak something.

Most APIs get authentication right in one middleware, then forget the second question. That's the mystery: the route checked that **someone** was logged in, then loaded invoice 1040 by id and sent it, whoever owned it.

Authorization is per request and per record. It belongs on the server, because the server is the only part an attacker can't edit.`,
        },
        {
          id: "q-authn",
          type: "question",
          ideaId: "authn-authz",
          kind: "choice",
          prompt: "A logged-in user asks for an order that belongs to someone else. Which check fails?",
          options: [
            { id: "authz", text: "Authorization: they are who they say, but the order isn't theirs" },
            { id: "authn", text: "Authentication: they aren't logged in" },
            { id: "none", text: "Neither: they're logged in, so it's allowed", misconceptionId: "logged-in-enough" },
          ],
          answerId: "authz",
          why: "Login answers who. Whether this record is theirs is a separate check.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "ownership",
      title: "Check ownership in the query",
      simpler:
        "Instead of asking the clerk for \"box 1040\", you ask for \"box 1040, if it's mine\". The clerk never hands over a box that isn't.",
      blocks: [
        {
          id: "ownership-1",
          type: "text",
          body: `**IDOR** (insecure direct object reference) is the bug where an id from the request is used to load a record without checking whose it is. It's one of the most common API bugs, and it's in the OWASP API Top 10 as "broken object level authorization".

The fix is simple: put the owner **in the query**.

\`\`\`js
// wrong: any id works for any logged-in user
const invoice = await db.invoices.findOne({ _id: id });

// right: only the caller's invoice can match
const invoice = await db.invoices.findOne({ _id: id, userId: req.user.id });
if (!invoice) throw new NotFoundError("Invoice not found");
\`\`\`

Do the same for updates and deletes (\`updateOne({ _id, userId })\`), for nested resources (\`/projects/:pid/tasks/:tid\`: is the task in that project, and is the project yours?), and for ids **inside the body**, like \`{ "addressId": 88 }\` on checkout.

Answering **404** for "not yours" doesn't tell the caller the record exists.`,
        },
        { id: "ownership-pic", type: "picture", diagram: "idor-check", alt: "The request asks for invoice 1040. The query looks for id 1040 and owner equal to the caller. Another user's invoice doesn't match, so the answer is 404." },
        {
          id: "ownership-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The same request, with and without the owner in the query",
          source: `const invoices = [
  { id: 1040, userId: "bo", total: 920 },
  { id: 1041, userId: "ada", total: 45 },
];
const caller = { id: "ada" };

const byIdOnly = (id) => invoices.find((i) => i.id === id);
const byIdAndOwner = (id, userId) => invoices.find((i) => i.id === id && i.userId === userId);

console.log("by id only:", byIdOnly(1040)?.total);
console.log("with owner:", byIdAndOwner(1040, caller.id)?.total ?? "404");
console.log("own invoice:", byIdAndOwner(1041, caller.id)?.total);`,
          output: ["by id only: 920", "with owner: 404", "own invoice: 45"],
        },
        {
          id: "ownership-case",
          type: "realCase",
          title: "Every customer's documents, one id at a time",
          situation: "A lender's portal served documents at /api/documents/:id with numeric ids and checked only that the caller was logged in.",
          problem: "A customer counted the ids up and down and downloaded thousands of other customers' tax papers and bank statements.",
          cause: "The route loaded documents by id alone. Being logged in was treated as permission to see any document.",
          fix: "Every document query includes the owner, routes answer 404 for others' records, and a test signs in as user A and asks for user B's records on every route that takes an id.",
        },
        {
          id: "q-idor",
          type: "question",
          ideaId: "ownership",
          kind: "find-bug",
          prompt: "What's wrong with this route?",
          code: `app.delete("/api/comments/:id", requireAuth, async (req, res) => {
  await Comment.deleteOne({ _id: req.params.id });
  res.sendStatus(204);
});`,
          options: [
            { id: "idor", text: "Any logged-in user can delete anyone's comment: the query doesn't include the author" },
            { id: "status", text: "DELETE should answer 200" },
            { id: "auth", text: "requireAuth should come after the handler" },
          ],
          answerId: "idor",
          why: "Use deleteOne({ _id: req.params.id, authorId: req.user.id }) and answer 404 when nothing matched.",
          difficulty: 1,
        },
        {
          id: "q-uuid",
          type: "question",
          ideaId: "ownership",
          kind: "choice",
          prompt: "A team switches invoice ids from numbers to UUIDs to stop IDOR. Is that enough?",
          options: [
            { id: "no", text: "No: ids leak through shared links and logs; the ownership check is still required" },
            { id: "yes", text: "Yes: nobody can guess a UUID", misconceptionId: "uuid-fixes" },
            { id: "worse", text: "It makes IDOR worse" },
          ],
          answerId: "no",
          why: "Hard-to-guess ids are a nice extra layer. Authorization must hold even when someone knows the id.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "server",
      title: "The frontend can't protect anything",
      simpler:
        "Hiding the staff door behind a curtain doesn't lock it. Anyone who knows it's there walks right in.",
      blocks: [
        {
          id: "server-1",
          type: "text",
          body: `Route guards in React or Angular, hidden buttons and disabled fields are **user experience**: they keep normal users from seeing things they can't use. They protect nothing, because:

- the API can be called directly with curl, Postman or the dev tools,
- the JavaScript bundle can be edited in the browser,
- any request field (\`role\`, \`userId\`, \`price\`) can be changed before sending.

So every rule the UI applies, the API applies again. Take the user's identity from the **session or verified token**, never from the body: \`{ "userId": 7 }\` in a request is a wish, not a fact.`,
        },
        {
          id: "q-ui",
          type: "question",
          ideaId: "server-only",
          kind: "choice",
          prompt: "The React app only shows the \"Delete user\" button to admins. What must the API route do?",
          options: [
            { id: "check", text: "Check that the caller is an admin, from the session, on every request" },
            { id: "nothing", text: "Nothing more: normal users never see the button", misconceptionId: "hidden-ui" },
            { id: "body", text: "Check an isAdmin flag sent in the request body" },
          ],
          answerId: "check",
          why: "Anyone can send the request without the button. A flag in the body is set by the caller.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "roles",
      title: "Roles and permissions",
      simpler:
        "Staff badges come in colours. Instead of every door having its own list of names, each door checks a colour, and one office decides who gets which badge.",
      blocks: [
        {
          id: "roles-1",
          type: "text",
          body: `**Role-based access control** (RBAC) gives users roles (\`user\`, \`editor\`, \`admin\`) and gives roles permissions (\`posts:delete\`). Routes check permissions in **one** place:

\`\`\`js
const can = (permission) => (req, res, next) =>
  PERMISSIONS[req.user.role]?.includes(permission) ? next() : res.status(403).json({ error: "Not allowed" });

app.delete("/api/posts/:id", requireAuth, can("posts:delete"), deletePost);
\`\`\`

Things to get right:

- Read the role from the **database** for sensitive actions. A role inside a long-lived token stays after it's taken away.
- Combine with ownership: "editors may edit **any** post, authors only **their own**" is one policy function, not scattered \`if\`s.
- Never let a request **set** a role or owner: \`User.create(req.body)\` with \`{ "role": "admin" }\` in the body is a classic hole (mass assignment). Pick fields explicitly.`,
        },
        {
          id: "roles-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "One policy for roles and ownership",
          source: `const PERMISSIONS = {
  user: ["posts:create"],
  editor: ["posts:create", "posts:edit-any"],
};

function canEdit(user, post) {
  if (PERMISSIONS[user.role]?.includes("posts:edit-any")) return true;
  return post.authorId === user.id;
}

const post = { id: 9, authorId: "ada" };
console.log("ada (author):", canEdit({ id: "ada", role: "user" }, post));
console.log("bo (user):", canEdit({ id: "bo", role: "user" }, post));
console.log("cy (editor):", canEdit({ id: "cy", role: "editor" }, post));
console.log("unknown role:", canEdit({ id: "dee", role: "intern" }, post));`,
          output: ["ada (author): true", "bo (user): false", "cy (editor): true", "unknown role: false"],
        },
        {
          id: "q-mass",
          type: "question",
          ideaId: "roles",
          kind: "find-bug",
          prompt: "What's the security hole in this sign-up route?",
          code: `app.post("/api/signup", async (req, res) => {
  const user = await User.create(req.body);
  res.status(201).json({ id: user.id });
});`,
          options: [
            { id: "mass", text: "A caller can send \"role\": \"admin\" and the model saves it" },
            { id: "status", text: "Sign-up should answer 200" },
            { id: "hash", text: "Nothing, as long as the schema has a role field" },
          ],
          answerId: "mass",
          why: "Pick the fields you accept (email, password, name) and set the role on the server.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "deny",
      title: "Deny by default",
      simpler:
        "A new door in the building starts locked. Someone has to decide who gets a key; nobody gets in by accident.",
      blocks: [
        {
          id: "deny-1",
          type: "text",
          body: `Rules that list what's **forbidden** miss whatever nobody thought of. Rules that list what's **allowed** fail closed:

- Mount auth on the whole router and opt routes **out** (login, public pages), rather than remembering to add it to each new route.
- Unknown roles, missing permissions and errors in the policy mean **no**.
- Admin areas can answer **404** instead of 403, so their existence isn't advertised.
- Test it: sign in as a normal user and call every admin route; sign in as user A and request user B's ids.`,
        },
        {
          id: "deny-case",
          type: "realCase",
          title: "The export route nobody protected",
          situation: "An app added requireAdmin to each admin route by hand. A developer added /api/admin/export-users late on a Friday.",
          problem: "The new route had no check. A curious user found it in the JavaScript bundle and downloaded every user's email and phone number.",
          cause: "Protection was opt-in, route by route, so a forgotten line meant an open route.",
          fix: "requireAdmin is now mounted on the whole /api/admin router, and a test lists every registered admin route and calls it as a normal user, expecting 404.",
        },
        {
          id: "q-default",
          type: "question",
          ideaId: "deny-default",
          kind: "choice",
          prompt: "What's the safer way to protect admin routes?",
          options: [
            { id: "router", text: "Mount the admin check once on the whole admin router" },
            { id: "each", text: "Remember to add the check to each new route" },
            { id: "hide", text: "Give admin routes hard-to-guess paths" },
          ],
          answerId: "router",
          why: "A new route under the router is protected automatically. Forgetting can't open it.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "The owner in every query that loads by id",
      "One permission middleware or policy, deny by default",
      "Identity and role from the session or the database",
    ],
    avoid: [
      "Loading a record by id alone",
      "Trusting userId, role or isAdmin from the request",
      "Relying on hidden buttons or frontend route guards",
    ],
  },

  explain: {
    prompt: "A logged-in user changed an invoice id in the URL and downloaded a stranger's invoice. Explain what went wrong and how authorization should work.",
    modelAnswer:
      "The route authenticated the user but didn't authorize the request: it loaded the invoice by id alone, which is IDOR. Authentication says who you are; authorization says whether you may do this to this record, on every request, on the server. The fix is to put the owner in the query, findOne({ _id, userId: req.user.id }), and answer 404 when it doesn't match, for reads, updates, deletes and ids in the body. Roles and permissions go in one middleware or policy, read from the session or the database, never from request fields, and new routes are closed by default. Frontend guards and hidden buttons are only for looks, and random ids are just an extra layer.",
  },

  reviewQuestions: [
    {
      id: "r-401-403",
      ideaId: "authn-authz",
      kind: "choice",
      prompt: "A logged-in user tries an action their role doesn't allow. Which status fits?",
      options: [
        { id: "403", text: "403, or 404 if the resource's existence should stay hidden" },
        { id: "401", text: "401" },
        { id: "500", text: "500" },
      ],
      answerId: "403",
      why: "401 means \"we don't know who you are\". 403 means \"we know, and no\".",
      difficulty: 1,
    },
    {
      id: "r-body",
      ideaId: "server-only",
      kind: "choice",
      prompt: "A request body contains { \"userId\": 7, \"text\": \"hi\" }. Whose comment should be created?",
      options: [
        { id: "session", text: "The user from the session or verified token, ignoring userId in the body" },
        { id: "body", text: "User 7" },
        { id: "both", text: "Both" },
      ],
      answerId: "session",
      why: "Anything in the body is chosen by the caller.",
      difficulty: 1,
    },
    {
      id: "r-nested",
      ideaId: "ownership",
      kind: "choice",
      prompt: "PATCH /projects/5/tasks/88. You checked that project 5 is the caller's. What else?",
      options: [
        { id: "task", text: "That task 88 belongs to project 5" },
        { id: "nothing", text: "Nothing: the project is theirs" },
        { id: "role", text: "That the caller is an admin" },
      ],
      answerId: "task",
      why: "Otherwise task 88 from someone else's project can be edited through your own project's URL.",
      difficulty: 2,
    },
  ],

  summary: [
    "Authentication: who. Authorization: may they, on this record",
    "Put the owner in the query; answer 404 for others' records",
    "Only server checks count",
    "One permission policy; roles from the server, never the request",
    "Deny by default, and test as the wrong user",
  ],

  sources: [
    { label: "OWASP API Security Top 10: Broken Object Level Authorization", url: "https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/" },
    { label: "OWASP: Authorization Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html" },
    { label: "OWASP: Mass Assignment Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html" },
  ],
};
