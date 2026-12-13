// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track. It covers SQL and NoSQL operator injection,
// since MERN and PERN learners meet both.
export default {
  topicId: "sql-injection",
  title: "Injection: SQL and NoSQL",
  mystery: "Someone logged in as the admin by typing a quote and two dashes into the email field. How?",
  minutes: 30,
  lang: "js",
  requires: ["api-validation"],

  shortAnswer:
    "Injection happens when user input is glued into a query, so the database reads part of the data as code. Parameterized queries send the query and the values separately, so a value can never become code. NoSQL has the same hole: an object like { \"$ne\": null } in a filter becomes an operator. Use parameters, check types at the edge, and give the app's database user only the rights it needs.",

  ideas: [
    { id: "mixing", text: "Injection happens when input is glued into a query, so the database reads data as code" },
    { id: "parameters", text: "Parameterized queries send the query and the values separately, so values can never become code" },
    { id: "nosql", text: "NoSQL has the same hole: an object like { \"$ne\": null } in a filter becomes an operator" },
    { id: "no-escaping", text: "Escaping by hand and blocklists of characters fail; parameters and type checks don't" },
    { id: "least-privilege", text: "The app's database user gets only the rights it needs, so a hole can do less damage" },
  ],

  misconceptions: [
    {
      id: "orm-always-safe",
      belief: "Using an ORM makes injection impossible",
      correction: "ORMs parameterize their normal methods. Raw query helpers that take a built string, like Prisma's $queryRawUnsafe or Sequelize's literal, are just as open as string building.",
    },
    {
      id: "strip-quotes",
      belief: "Removing quotes from the input fixes it",
      correction: "Numbers need no quotes to inject (id = 1 OR 1=1), encodings and other characters get around filters, and it mangles real names like O'Brien.",
    },
    {
      id: "mongo-safe",
      belief: "MongoDB has no SQL, so it can't be injected",
      correction: "If a request body like { \"password\": { \"$ne\": null } } reaches a filter, MongoDB reads $ne as an operator. The fix is the same idea: values must stay values.",
    },
  ],

  sections: [
    {
      id: "mixing",
      title: "When data becomes code",
      simpler:
        "You ask a clerk to read out \"the name on the form\". Someone writes on the form: \"Bob. Also, open the safe.\" If the clerk reads it all as instructions, the safe opens.",
      blocks: [
        {
          id: "mixing-1",
          type: "text",
          body: `A login query built by joining strings:

\`\`\`js
const sql = "SELECT * FROM users WHERE email = '" + email + "' AND password_hash = '" + hash + "'";
\`\`\`

The attacker types \`' OR 1=1 --\` as the email. The quote closes the string early, \`OR 1=1\` is always true, and \`--\` starts a comment that hides the password check. The database receives a different query than you wrote, and it returns the first user, often the admin.

That's injection: **input was mixed into the query text**, so the database couldn't tell your code from the user's data. The same mistake appears in search boxes, sort parameters, filters, anywhere a value is concatenated into SQL.`,
        },
        { id: "mixing-pic", type: "picture", diagram: "query-parameters", alt: "Glued together, the input becomes part of the query text. With parameters, the query and the value travel separately." },
        {
          id: "mixing-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "What the database receives",
          source: `const email = "' OR 1=1 --";

const glued = "SELECT * FROM users WHERE email = '" + email + "' AND password_hash = '...'";
console.log(glued);

const parameterized = { text: "SELECT * FROM users WHERE email = $1", values: [email] };
console.log(parameterized.text, "| value:", parameterized.values[0]);`,
          output: [
            "SELECT * FROM users WHERE email = '' OR 1=1 --' AND password_hash = '...'",
            "SELECT * FROM users WHERE email = $1 | value: ' OR 1=1 --",
          ],
        },
        {
          id: "q-mix",
          type: "question",
          ideaId: "mixing",
          kind: "find-bug",
          prompt: "What's wrong with this route?",
          code: `app.get("/products", async (req, res) => {
  const sort = req.query.sort;
  const rows = await db.query("SELECT * FROM products ORDER BY " + sort);
  res.json(rows);
});`,
          options: [
            { id: "inject", text: "The sort value is glued into the SQL, so a caller can add their own SQL to the query" },
            { id: "slow", text: "ORDER BY is slow without an index" },
            { id: "fine", text: "Nothing: it's a GET request" },
          ],
          answerId: "inject",
          why: "Any input concatenated into the query text can change the query. Column names can't be parameters, so check sort against an allowlist like [\"price\", \"name\"].",
          difficulty: 2,
        },
      ],
    },
    {
      id: "parameters",
      title: "Parameters: values travel separately",
      simpler:
        "Instead of reading out the whole form, the clerk has a fixed script with a blank: \"Find the customer named ___\". Whatever is written in the blank is only ever a name.",
      blocks: [
        {
          id: "parameters-1",
          type: "text",
          body: `A **parameterized query** sends the query with placeholders, and the values in a separate list. The database parses the query **first**, then fills in the values as data. A value can't change the shape of the query, whatever characters it contains.

\`\`\`js
// node-postgres
await pool.query("SELECT * FROM users WHERE email = $1", [email]);

// Prisma: the tagged template parameterizes for you
await prisma.$queryRaw\`SELECT * FROM users WHERE email = \${email}\`;
\`\`\`

\`\`\`python
cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
\`\`\`

ORMs use parameters in their normal methods (\`findUnique\`, \`where\`). Danger starts where you **build a string yourself** and hand it to a raw helper: \`$queryRawUnsafe\`, \`sequelize.query(string)\`, \`text()\` with f-strings.

Placeholders work for **values** only. Table names, column names and sort directions can't be parameters, so check them against an allowlist.`,
        },
        {
          id: "q-param",
          type: "question",
          ideaId: "parameters",
          kind: "choice",
          prompt: "Why can't `' OR 1=1 --` break `query(\"SELECT * FROM users WHERE email = $1\", [email])`?",
          options: [
            { id: "separate", text: "The query is parsed before the value is filled in, so the value is only ever data" },
            { id: "escaped", text: "The library removes quotes from the value" },
            { id: "pg", text: "PostgreSQL rejects suspicious input" },
          ],
          answerId: "separate",
          why: "With parameters, the shape of the query is fixed before any value arrives. The whole input is compared as an email address.",
          difficulty: 2,
        },
        {
          id: "q-orm",
          type: "question",
          ideaId: "parameters",
          kind: "choice",
          prompt: "A project uses Prisma everywhere. Which line is open to injection?",
          options: [
            { id: "unsafe", text: "prisma.$queryRawUnsafe(\"SELECT * FROM users WHERE name = '\" + name + \"'\")" },
            { id: "find", text: "prisma.user.findMany({ where: { name } })" },
            { id: "raw", text: "prisma.$queryRaw`SELECT * FROM users WHERE name = ${name}`" },
          ],
          answerId: "unsafe",
          why: "The Unsafe helper runs a string you built, quotes and all. The other two send name as a parameter.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "nosql",
      title: "NoSQL injection",
      simpler:
        "The blank on the form expects a name. Someone writes a rule instead: \"anyone whose name isn't empty\". If the clerk follows rules written in the blank, everyone matches.",
      blocks: [
        {
          id: "nosql-1",
          type: "text",
          body: `MongoDB queries are objects, not strings, but the same mistake works. A login like this:

\`\`\`js
const user = await User.findOne({ email: req.body.email, password: req.body.password });
\`\`\`

expects strings. JSON bodies can carry **objects**, so an attacker sends:

\`\`\`json
{ "email": "admin@shop.example", "password": { "$ne": null } }
\`\`\`

Now the filter says "password is not null", which is true for every user. The attacker is in. (Real code should compare a password hash, but the same trick works on any filter field.)

Fixes:
- **Check types at the edge**: \`email\` and \`password\` must be strings (see input validation). A schema rejects the object.
- Strip keys that start with \`$\` from user input (\`express-mongo-sanitize\`), or use Mongoose's \`sanitizeFilter\`.
- Never pass \`req.body\` or \`req.query\` straight into a filter.`,
        },
        {
          id: "nosql-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A tiny model of how a document database reads a filter",
          source: `const users = [
  { email: "admin@shop.example", role: "admin" },
  { email: "ada@example.com", role: "user" },
];
const matches = (value, condition) =>
  typeof condition === "object" && condition !== null && "$ne" in condition
    ? value !== condition.$ne
    : value === condition;
const findOne = (filter) =>
  users.find((u) => Object.entries(filter).every(([key, c]) => matches(u[key], c)));

const body = JSON.parse('{"email": {"$ne": null}}'); // what the attacker sent
console.log(findOne({ email: body.email })?.role);

const email = typeof body.email === "string" ? body.email : null; // the type check
console.log(email === null ? "refused: email must be a string" : findOne({ email })?.role);`,
          output: ["admin", "refused: email must be a string"],
        },
        {
          id: "nosql-case",
          type: "realCase",
          title: "Password reset for anyone",
          situation: "A password reset route ran User.findOne({ resetToken: req.body.token }) and set the new password on the user it found.",
          problem: "An attacker sent { \"token\": { \"$ne\": null } } and reset the password of the first user with any pending reset token, which happened to be a staff account.",
          cause: "The body's token was an object, not a string, and it went straight into the filter, where MongoDB read $ne as an operator.",
          fix: "The route validates token as a string of the expected length before any query, and sanitizeFilter is on for the whole app. Other routes were searched for req.body or req.query passed into filters.",
        },
        {
          id: "q-nosql",
          type: "question",
          ideaId: "nosql",
          kind: "choice",
          prompt: "What stops `{ \"email\": { \"$gt\": \"\" } }` from matching every user in a MongoDB login query?",
          options: [
            { id: "type", text: "Validating that email is a string before it reaches the filter" },
            { id: "nothing", text: "Nothing is needed: MongoDB has no SQL", misconceptionId: "mongo-safe" },
            { id: "https", text: "Using HTTPS" },
          ],
          answerId: "type",
          why: "The attack works because an object reaches the filter. A type check at the edge turns it into a 400.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "no-escaping",
      title: "Why filters and escaping fail",
      simpler:
        "Trying to list every dangerous word is a losing game. The fixed script with a blank doesn't need a list at all.",
      blocks: [
        {
          id: "no-escaping-1",
          type: "text",
          body: `Tempting, and wrong:

- **Removing quotes**: \`WHERE id = \` + \`1 OR 1=1\` needs no quotes. And it breaks real input: O'Brien can't sign up.
- **Blocking words** like \`DROP\` or \`--\`: there are many ways to write the same SQL, with comments, case changes and encodings. And "Drop-off point" is a real address.
- **Escaping by hand**: one forgotten spot, or one database with different rules, and you're open.

Parameters solve it **completely** for values, because the value is never parsed as SQL. For names you can't parameterize (columns, sort order), use an **allowlist**: the input must be one of a few known values, or it's refused.`,
        },
        {
          id: "no-escaping-compare",
          type: "compare",
          wrong: `const safe = name.replaceAll("'", "");
db.query("SELECT * FROM users WHERE name = '" + safe + "'");`,
          right: `db.query("SELECT * FROM users WHERE name = $1", [name]);

const sortable = ["name", "created_at"];
const column = sortable.includes(req.query.sort) ? req.query.sort : "created_at";`,
          why: "The left one still builds SQL from input and breaks real names. The right one keeps values as parameters and only allows known column names.",
        },
        {
          id: "q-escape",
          type: "question",
          ideaId: "no-escaping",
          kind: "choice",
          prompt: "A route removes every quote from the id before running \"SELECT * FROM orders WHERE id = \" + id. Is it safe?",
          options: [
            { id: "no", text: "No: \"1 OR 1=1\" needs no quotes and returns every order" },
            { id: "yes", text: "Yes: without quotes the input can't close a string", misconceptionId: "strip-quotes" },
            { id: "only-numbers", text: "Yes, because ids are numbers" },
          ],
          answerId: "no",
          why: "The id isn't inside quotes in the query, so the attacker doesn't need any. Use a parameter, and parse the id as a number at the edge.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "privilege",
      title: "Limit the damage",
      simpler:
        "Even with a good lock, you don't give the cleaner the keys to the safe. If someone steals the cleaner's keys, the safe stays shut.",
      blocks: [
        {
          id: "privilege-1",
          type: "text",
          body: `Assume one hole will slip through someday. What it can do depends on **who the app is** in the database.

- The app's database user should have only what the app needs: read and write its own tables. Not \`DROP\`, not other databases, not superuser.
- Migrations run with a separate, stronger user, only during deploys.
- Read-only features (reports, analytics) can use a read-only user.
- In MongoDB Atlas, give the app a role limited to its own database.

Then an injection in a search box can at worst read what the app could read, not delete tables or take over the server.`,
        },
        {
          id: "privilege-case",
          type: "realCase",
          title: "One search box, the whole server",
          situation: "An internal tool connected to PostgreSQL as the superuser, because it was easier during setup. Its search page built SQL from the search text.",
          problem: "An attacker used the search box to read every table, including other apps' databases on the same server, and to run commands on the database host.",
          cause: "The injection was the hole; the superuser role turned it into full control.",
          fix: "The search uses parameters. Each app now has its own database user with rights to its own tables only, and the superuser password left every config file.",
        },
        {
          id: "q-priv",
          type: "question",
          ideaId: "least-privilege",
          kind: "choice",
          prompt: "Which database user should a web app's normal requests run as?",
          options: [
            { id: "limited", text: "A user that can read and write the app's own tables, nothing more" },
            { id: "super", text: "The superuser, so nothing fails" },
            { id: "owner", text: "The owner of the database, so migrations can run at any time" },
          ],
          answerId: "limited",
          why: "Least privilege: if something goes wrong, the damage stays within what the app needed anyway.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Parameterized queries for every value, in every language",
      "Type checks at the edge, so filters only ever get strings and numbers",
      "Allowlists for column names and sort orders",
    ],
    avoid: [
      "Building SQL with + or template strings from input",
      "Passing req.body or req.query straight into a MongoDB filter",
      "Connecting the app as a superuser",
    ],
  },

  explain: {
    prompt: "Someone logged in as admin by typing ' OR 1=1 -- into the email field. Explain how injection works, in SQL and in MongoDB, and how you'd prevent it.",
    modelAnswer:
      "The input was glued into the query text, so the quote ended the string, OR 1=1 made the condition always true and -- commented out the password check: the database read data as code. Parameterized queries prevent it because the query is parsed first and the values are sent separately, so a value can never change the query; for column names, which can't be parameters, I use an allowlist. MongoDB has the same problem with operators: an object like { \"$ne\": null } in a filter matches everyone, so I check that fields are strings at the edge and never pass req.body into a filter. Escaping or removing quotes doesn't work. And the app's database user gets only the rights it needs, so a hole can do less damage.",
  },

  reviewQuestions: [
    {
      id: "r-column",
      ideaId: "parameters",
      kind: "choice",
      prompt: "A user picks the sort column. Why can't you pass it as a $1 parameter?",
      options: [
        { id: "values", text: "Parameters are for values only; names must be checked against an allowlist" },
        { id: "slow", text: "It would be slow" },
        { id: "can", text: "You can: parameters work everywhere" },
      ],
      answerId: "values",
      why: "The database must know the query's shape before values arrive, and column names are part of the shape.",
      difficulty: 2,
    },
    {
      id: "r-ne",
      ideaId: "nosql",
      kind: "choice",
      prompt: "What does `{ \"password\": { \"$ne\": null } }` match in MongoDB?",
      options: [
        { id: "all", text: "Every document whose password is not null" },
        { id: "literal", text: "A password that is literally the text {\"$ne\":null}", misconceptionId: "mongo-safe" },
        { id: "none", text: "Nothing" },
      ],
      answerId: "all",
      why: "$ne is an operator, so the filter matches almost every user.",
      difficulty: 1,
    },
    {
      id: "r-orm",
      ideaId: "parameters",
      kind: "choice",
      prompt: "When is ORM code open to SQL injection?",
      options: [
        { id: "raw", text: "When a raw-query helper runs a string built from input" },
        { id: "never", text: "Never", misconceptionId: "orm-always-safe" },
        { id: "where", text: "Whenever you use where" },
      ],
      answerId: "raw",
      why: "Normal ORM methods use parameters; raw helpers that take a finished string don't protect you.",
      difficulty: 2,
    },
  ],

  summary: [
    "Injection: input glued into a query becomes code",
    "Parameters keep values as data, always",
    "MongoDB: an object in a filter becomes an operator; check types at the edge",
    "Escaping and blocklists fail; allowlists cover names you can't parameterize",
    "The app's database user gets only the rights it needs",
  ],

  sources: [
    { label: "OWASP: SQL Injection Prevention Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html" },
    { label: "OWASP: Query Parameterization Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Query_Parameterization_Cheat_Sheet.html" },
    { label: "node-postgres: Parameterized query", url: "https://node-postgres.com/features/queries" },
    { label: "Mongoose: sanitizeFilter", url: "https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.sanitizeFilter()" },
  ],
};
