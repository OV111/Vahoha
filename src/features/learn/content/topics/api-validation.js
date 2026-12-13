// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track; the same idea is Zod, Joi, express-validator,
// Pydantic or a validator in Go, so the examples stay plain JS.
export default {
  topicId: "api-validation",
  title: "Validating input at the API edge",
  mystery: "A user made themselves an admin by adding one field to the signup request. How?",
  minutes: 35,
  lang: "js",
  requires: ["http-status-codes"],

  shortAnswer:
    "Anyone can send anything to your API, whatever your form allows. So the server checks every request once, at the edge, before any logic runs: it accepts only the fields it expects, turns them into the right types and refuses the rest with a 400 or 422 that says what is wrong. After that, the code works only with the checked value, never with the raw body.",

  ideas: [
    { id: "never-trust", text: "Everything in a request can be changed by the sender, so checks in the frontend protect nobody" },
    { id: "edge", text: "Validate once at the edge, before any logic, and let the rest of the code trust the checked value" },
    { id: "allowlist", text: "Accept only the fields you expect, and never copy the whole body into the database" },
    { id: "parse", text: "Parse, don't just check: turn text into the right types, trim it, apply defaults, and use the result" },
    { id: "answer", text: "Refuse bad input with 400 or 422, and say which field is wrong and why" },
  ],

  misconceptions: [
    {
      id: "frontend-enough",
      belief: "The form already checks the input, so the API doesn't have to",
      correction: "Frontend checks are for a pleasant form. Anyone can send a request with curl or the browser console and skip them. The server is the only place that decides.",
    },
    {
      id: "blocklist",
      belief: "It's enough to remove the dangerous fields, like role",
      correction: "A blocklist misses every dangerous field you didn't think of, including the ones someone adds to the database next year. Pick the fields you want instead.",
    },
    {
      id: "query-typed",
      belief: "A query parameter like ?limit=10 arrives as a number",
      correction: "Everything in the URL and the headers is text. \"10\" is a string, and \"false\" is a non-empty string, which is truthy.",
    },
  ],

  sections: [
    {
      id: "trust",
      title: "The sender controls everything",
      simpler:
        "A form is a polite suggestion. Anyone can write the letter themselves and post it to your address. Your door has to check every letter, not trust that it came from your form.",
      blocks: [
        {
          id: "trust-1",
          type: "text",
          body: `Your frontend is not the only thing that talks to your API. Anyone can:

- open the browser console and call \`fetch\` with any body,
- copy a request from the Network panel and change it,
- write a script with curl.

So every part of a request is input from a stranger: the body, the query string, the path, the headers and the cookies. Frontend checks still matter, because they make forms pleasant. But they **protect nothing**.

The classic hole is **mass assignment**: the server saves the request body as it is. The signup form sends name, email and password, but nothing stops a sender from adding \`"role": "admin"\` or \`"credits": 1000000\`. If the code writes \`req.body\` straight into the database, those fields are saved too.`,
        },
        {
          id: "trust-case",
          type: "realCase",
          title: "Admin by signup",
          situation: "A signup route ran: const user = await db.users.insertOne({ ...req.body, createdAt: new Date() }). The form only had name, email and password fields.",
          problem: "A user added \"role\": \"admin\" to the request in the browser console and got full access to the admin panel.",
          cause: "The server copied every field of the body into the user. The form was the only thing that limited the fields, and the form can be skipped.",
          fix: "The route now builds the user from three named, checked fields. role is always set by the server to \"user\". Other create and update routes were checked for the same pattern.",
        },
        {
          id: "q-trust",
          type: "question",
          ideaId: "never-trust",
          kind: "choice",
          prompt: "The React form only allows quantities from 1 to 10. Must the API check the quantity too?",
          options: [
            { id: "no", text: "No, the form already does it", misconceptionId: "frontend-enough" },
            { id: "yes", text: "Yes: anyone can send any quantity without using the form" },
            { id: "maybe", text: "Only if the user is not logged in" },
          ],
          answerId: "yes",
          why: "A request can be sent without the form. Logged-in users can do it too, with their own cookie.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "edge",
      title: "One check, at the edge",
      simpler:
        "Airports check you once, at security. After that, everyone inside can assume you were checked. They don't check again at every shop, and nobody skips security.",
      blocks: [
        {
          id: "edge-1",
          type: "text",
          body: `Validate each request **once, at the edge**: right after it arrives, before any business logic or database call. The check returns either a clean value or a list of errors.

After that point, the rest of your code works only with the **clean value**. It doesn't look at \`req.body\` again, and it doesn't re-check every field "just in case".

This gives you three things:

1. **One place** to see what a route accepts.
2. **No half-done work**: a bad request is refused before anything was written.
3. **Simpler logic**: code past the edge can trust its input.

Libraries do this for you: **Zod**, **Joi** and **express-validator** in Node, **Pydantic** in Python, \`go-playground/validator\` in Go, Bean Validation in Java. They all follow the same idea. The example below does it by hand, so you can see what they do.`,
        },
        { id: "edge-pic", type: "picture", diagram: "validation-edge", alt: "A request reaches the validation step first. Bad input goes back as 400 with field errors; only the clean value reaches the handler and the database." },
        {
          id: "edge-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A hand-written check: pick, parse, refuse",
          source: `function parseSignup(body) {
  const errors = {};
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) errors.email = "Enter a valid email";
  const password = typeof body.password === "string" ? body.password : "";
  if (password.length < 12) errors.password = "Use at least 12 characters";

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { email, password } };
}

const sent = { email: "  Ada@Example.com ", password: "correct horse battery", role: "admin" };
const result = parseSignup(sent);
console.log(result.ok, result.value.email, result.value.role);

const bad = parseSignup({ email: "ada", password: "123" });
console.log(bad.ok, Object.keys(bad.errors).join(", "));`,
          output: ["true ada@example.com undefined", "false email, password"],
        },
        {
          id: "q-edge",
          type: "question",
          ideaId: "edge",
          kind: "choice",
          prompt: "Where should a route check its input?",
          options: [
            { id: "first", text: "First, before any logic or database call, and then use only the checked value" },
            { id: "db", text: "In the database, by catching its errors" },
            { id: "everywhere", text: "In every function that touches the data, each time" },
          ],
          answerId: "first",
          why: "Checking first means nothing is half done when input is bad, and everything after it can trust one clean value.",
          difficulty: 1,
        },
        {
          id: "q-clean",
          type: "question",
          ideaId: "edge",
          kind: "find-bug",
          prompt: "The input was checked and parsed. What is wrong with this route?",
          code: `const input = parseOrder(req.body);
if (!input.ok) return res.status(400).json(input.errors);

await db.orders.insertOne({
  item: req.body.item,
  amount: req.body.amount,
});`,
          options: [
            { id: "raw", text: "It saves values from req.body instead of the parsed input.value" },
            { id: "status", text: "It should answer 500 for bad input" },
            { id: "nothing", text: "Nothing: the input was checked" },
          ],
          answerId: "raw",
          why: "The parsed value may be trimmed, converted or defaulted. Going back to the raw body throws that away, and \"amount\" may still be the string \"2\".",
          difficulty: 2,
        },
      ],
    },
    {
      id: "allowlist",
      title: "Pick fields, don't remove them",
      simpler:
        "A guest list names who may come in. A list of who may not come in always forgets someone.",
      blocks: [
        {
          id: "allowlist-1",
          type: "text",
          body: `There are two ways to stop \`role: "admin"\`:

- **Blocklist**: take the whole body and delete the dangerous fields.
- **Allowlist**: build a new object from only the fields you expect.

The blocklist fails quietly. Next year someone adds \`isVerified\` or \`balance\` to the user, nobody remembers the delete list, and the hole is back.

The allowlist fails safely. A new field is ignored until someone decides it may be sent.

Most validation libraries do this when you define a schema: Zod's \`z.object\` drops keys it doesn't know (or refuses them with \`.strict()\`). For updates, decide explicitly which fields a user may change. A user may change their name, but not their role or their account balance.`,
        },
        {
          id: "allowlist-compare",
          type: "compare",
          wrong: `// Copies whatever the sender put in the body.
await db.users.updateOne(
  { _id: userId },
  { $set: req.body },
);`,
          right: `// Only the fields a user may change, after checking them.
const { name, bio } = parseProfileUpdate(req.body);
await db.users.updateOne(
  { _id: userId },
  { $set: { name, bio } },
);`,
          why: "The first version lets the sender change any field, including role and balance. The second can only ever change name and bio.",
        },
        {
          id: "q-allow",
          type: "question",
          ideaId: "allowlist",
          kind: "choice",
          prompt: "Which approach to an update route stays safe when someone adds a new sensitive field to users next year?",
          options: [
            { id: "block", text: "Delete role and password from req.body, then save the rest", misconceptionId: "blocklist" },
            { id: "allow", text: "Build the update from the named fields users may change" },
            { id: "trust", text: "Save req.body, because only the frontend calls this route", misconceptionId: "frontend-enough" },
          ],
          answerId: "allow",
          why: "An allowlist ignores fields it doesn't name, so a new sensitive field is protected by default.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "parse",
      title: "Parse, don't just check",
      simpler:
        "Checking says \"this looks like a number\". Parsing gives you the number. Do the second, and then use what you got.",
      blocks: [
        {
          id: "parse-1",
          type: "text",
          body: `Input arrives as text far more often than you'd think. Everything in the **query string, path and headers is a string**. Only a JSON body has numbers and booleans, and even there the sender picks the types.

So a good check doesn't only say yes or no. It **parses**: it turns the input into the value your code needs.

- \`"10"\` becomes the number 10, and \`"abc"\` is refused instead of becoming \`NaN\`.
- \`"false"\` becomes \`false\`. As a string, it's truthy.
- \`"  Ada@Example.com "\` becomes \`ada@example.com\`.
- A missing \`limit\` becomes the default, 20.

Then the code uses the **parsed** value. If it goes back to \`req.query.limit\`, all of that was for nothing.

With Zod, one schema does both the check and the parse:

\`\`\`js
const listQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  archived: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
});
const { limit, archived } = listQuery.parse(req.query);
\`\`\``,
        },
        {
          id: "parse-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Everything in a URL is text",
          source: `const query = new URLSearchParams("limit=10&archived=false&page=abc");

console.log(typeof query.get("limit"));
console.log(Boolean(query.get("archived")));
console.log(Number(query.get("page")));

const archived = query.get("archived") === "true";
console.log(archived);`,
          output: ["string", "true", "NaN", "false"],
        },
        {
          id: "q-parse",
          type: "question",
          ideaId: "parse",
          kind: "find-bug",
          prompt: "The request is `GET /orders?archived=false`. Which orders does this code return?",
          code: `const archived = req.query.archived;
const orders = archived ? await findArchived() : await findActive();`,
          options: [
            { id: "active", text: "Active orders", misconceptionId: "query-typed" },
            { id: "archived", text: "Archived orders, because \"false\" is a non-empty string and so truthy" },
            { id: "error", text: "It throws an error" },
          ],
          answerId: "archived",
          why: "The value is the string \"false\". Parse it into a boolean at the edge and use that.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "answer",
      title: "Say what's wrong",
      simpler:
        "\"Your form is wrong\" makes people guess. \"The postcode needs 5 digits\" lets them fix it in a second.",
      blocks: [
        {
          id: "answer-1",
          type: "text",
          body: `When input is bad, refuse it with a **4xx**, never a 500: the client must change the request. Use **400** or **422**, and pick one rule for the whole API.

Say **which field** is wrong and **why**, in a shape the client can use to show the message next to the field:

\`\`\`json
{
  "code": "invalid_input",
  "message": "Some fields are invalid.",
  "fields": {
    "email": "Enter a valid email",
    "password": "Use at least 12 characters"
  }
}
\`\`\`

Report **all** wrong fields at once, so the user doesn't fix them one by one.

Two more limits belong at the edge:

- **Size**: cap the body size (\`express.json({ limit: "100kb" })\`) and the length of every string and list. Otherwise one request with a 50 MB body or a list of a million items can hurt your server.
- **Unknown fields**: drop or refuse them, as above.`,
        },
        {
          id: "answer-case",
          type: "realCase",
          title: "\"Invalid request\"",
          situation: "A signup API refused bad input with 400 and the body { \"error\": \"Invalid request\" }. The form showed that text.",
          problem: "Support got dozens of messages a week: \"I can't sign up\". Users didn't know that their password needed a number.",
          cause: "The server knew exactly which rule failed, but it threw the details away and sent one generic message.",
          fix: "Errors now list each field with a message. The form shows them under the fields, and signup support messages dropped to almost none.",
        },
        {
          id: "q-answer",
          type: "question",
          ideaId: "answer",
          kind: "choice",
          prompt: "A request has an invalid email and a password that's too short. What is the best answer?",
          options: [
            { id: "all", text: "400 or 422 with both fields and a message for each" },
            { id: "first", text: "400 with only the first error found" },
            { id: "500", text: "500, because the data couldn't be saved" },
          ],
          answerId: "all",
          why: "The client must change the request, so it's a 4xx. Listing every field lets the user fix everything at once.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "One schema per route, checked before any logic runs",
      "Building records from named fields only",
      "Field-level messages in a 400 or 422",
    ],
    avoid: [
      "Saving req.body as it is",
      "Relying on frontend checks for safety",
      "Using raw query strings after validating them",
    ],
  },

  explain: {
    prompt: "A user got admin rights by adding \"role\": \"admin\" to a signup request. Explain how that was possible and how you would validate input so it can't happen.",
    modelAnswer:
      "The sender controls every part of a request, and frontend checks can be skipped with curl or the console. The server saved the whole body, so the extra role field went into the database. I would validate once at the edge, before any logic: build the user from an allowlist of named fields, never from req.body, so unknown fields are ignored and role is set by the server. The check should parse, not just check: trim and lowercase the email, turn query strings into numbers and booleans, apply defaults, and then the code uses only that parsed value. Bad input is refused with 400 or 422 listing each wrong field, and body size and string lengths are limited.",
  },

  reviewQuestions: [
    {
      id: "r-mass",
      ideaId: "allowlist",
      kind: "choice",
      prompt: "What is \"mass assignment\"?",
      options: [
        { id: "copy", text: "Saving the fields of a request body as they are, including ones the form never had" },
        { id: "bulk", text: "Updating many records with one query" },
        { id: "spam", text: "Sending many requests at once" },
      ],
      answerId: "copy",
      why: "If the body is copied as it is, the sender decides which fields are written.",
      difficulty: 1,
    },
    {
      id: "r-header",
      ideaId: "parse",
      kind: "choice",
      prompt: "Which part of a request can carry a real number, as a number?",
      options: [
        { id: "json", text: "A JSON body" },
        { id: "query", text: "The query string", misconceptionId: "query-typed" },
        { id: "header", text: "A header" },
      ],
      answerId: "json",
      why: "The URL and headers are always text. Only a JSON body has number types, and even then the sender chooses them.",
      difficulty: 2,
    },
    {
      id: "r-status",
      ideaId: "answer",
      kind: "choice",
      prompt: "Why is a 500 wrong for a missing required field?",
      options: [
        { id: "client", text: "The client must change the request, which a 4xx says; a 500 says the server failed" },
        { id: "slow", text: "500 responses are slower" },
        { id: "browser", text: "Browsers can't show 500 responses" },
      ],
      answerId: "client",
      why: "A 500 makes clients retry and monitoring alert, though only the request needs fixing.",
      difficulty: 1,
    },
  ],

  summary: [
    "The sender controls every part of a request; the server decides",
    "Validate once at the edge, then use only the checked value",
    "Pick the fields you accept; never save req.body as it is",
    "Parse: URLs and headers are text, so turn them into real types",
    "Refuse with 400 or 422 and list every wrong field",
  ],

  sources: [
    { label: "OWASP: Input Validation Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html" },
    { label: "OWASP: Mass Assignment Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html" },
    { label: "Zod documentation", url: "https://zod.dev/" },
    { label: "Express: express.json() options", url: "https://expressjs.com/en/api.html#express.json" },
  ],
};
