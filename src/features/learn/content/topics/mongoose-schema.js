// Same shape as express-middleware.js (learn_topics). Schema + middleware
// cover the two unlinked mern-6 lessons.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "mongoose-schema",
  title: "Mongoose schemas, validators, and middleware",
  mystery: "A 'free' user upgraded to Pro, and two hours later the database held a user with plan: 'enterprise' — a value the enum should have rejected. The update skipped validation entirely.",
  minutes: 40,
  lang: "js",
  requires: ["document-modeling", "db-indexes"],

  shortAnswer:
    "A Mongoose schema declares each field's type plus validators (required, enum, min/max, match, custom validate) and defaults; Mongoose runs them on save() and create(), but NOT on updateOne/findByIdAndUpdate unless you pass runValidators: true. pre/post hooks (pre('save'), pre('validate'), post('save')) run logic around those operations — timestamps, password hashing, cleanup — without repeating it in every route.",

  ideas: [
    { id: "field-rules", text: "Schema paths carry type + validators + defaults; they are the app's last line of defense before the database" },
    { id: "run-validators", text: "Validators run on create/save by default, but updates skip them unless runValidators: true" },
    { id: "custom-validate", text: "A custom validate function gets the value and can return false or throw — use it for cross-field and format rules" },
    { id: "hooks", text: "pre/post middleware runs around named operations (save, validate, findOneAndUpdate) so cross-cutting logic lives in one place" },
    { id: "hook-context", text: "In document hooks, `this` is the document; in query hooks it is the Query — pick the right one for the job" },
  ],

  misconceptions: [
    {
      id: "always-validated",
      belief: "Mongoose validation runs on every write, including updates",
      correction: "Only save() and create() validate by default. findByIdAndUpdate and updateOne skip validators unless you pass { runValidators: true } — and even then, some rules (required on new docs) still don't apply.",
    },
    {
      id: "schema-is-db",
      belief: "The schema is enforced by MongoDB itself",
      correction: "Mongoose validation runs in your Node process before the write reaches MongoDB. Anyone with direct driver access bypasses it — enforce critical rules server-side too.",
    },
    {
      id: "hook-everything",
      belief: "pre('save') fires for every kind of write",
      correction: "Hooks are named per operation: 'save' covers save/create, but updateOne and findByIdAndUpdate fire different hooks (or none). Match the hook to the operation your code actually uses.",
    },
    {
      id: "validate-async",
      belief: "A validate function can be async and return a promise of true/false",
      correction: "Custom validators can be async (Mongoose awaits them), but the contract is still 'true = pass'. Return false or throw a ValidationError to fail.",
    },
  ],

  sections: [
    {
      id: "schema",
      title: "Schema paths: type, validators, defaults",
      simpler:
        "A schema is the bouncer at the door: it checks each guest's ID (type), that required fields aren't empty, and hands out default outfits when someone shows up without one.",
      blocks: [
        text(
          "schema-1",
          `A Mongoose schema maps each field to a type plus rules:

\`\`\`js
const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/,
  },
  age: { type: Number, min: 13, max: 120, default: 18 },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  bio: { type: String, maxlength: 500 },
});
\`\`\`

The built-in validators cover most needs: \`required\`, \`min\`/\`max\` (numbers), \`minlength\`/\`maxlength\` (strings), \`enum\`, \`match\`, \`unique\` (an index, not a validator — see db-indexes). \`default\` fills the field when the input omits it.

For rules the built-ins can't express, write a custom validator:

\`\`\`js
password: {
  type: String,
  validate: {
    validator: (v) => /[A-Z]/.test(v) && /[0-9]/.test(v),
    message: "Password needs an uppercase letter and a digit",
  },
}
\`\`\`

Validators can be async — Mongoose awaits them — so you can check uniqueness against the database inside one.`,
        ),
        {
          id: "schema-code",
          type: "code",
          lang: "js",
          runnable: false,
          caption: "Validation runs on save and create",
          source: `const bad = new User({ email: "not-an-email", age: 5 });
await bad.save(); // ValidationError: email + age both fail

const good = await User.create({ email: "Sam@Example.com", age: 30 });
// saved with email lowercased, role defaulted to "user"`,
        },
        question(
          "q-validators",
          "field-rules",
          "Which writes run schema validators by default?",
          {
            save: "save() and create() — document writes",
            all: "Every write including updateOne and findByIdAndUpdate",
            none: "Only direct collection.insertOne",
          },
          "save",
          "Validators run on document save paths. Update helpers skip them unless runValidators: true.",
          { difficulty: 2 },
        ),
        question(
          "q-enum",
          "field-rules",
          "role: { enum: ['user','admin'] } — what happens on save() with role: 'superadmin'?",
          {
            strip: "The field is silently removed",
            fail: "A ValidationError rejects the save",
            store: "MongoDB stores it anyway",
          },
          "fail",
          "enum is a validator: a value outside the list fails validation before the write reaches MongoDB.",
        ),
      ],
    },
    {
      id: "updates",
      title: "Updates skip validation — runValidators: true",
      simpler:
        "The bouncer checks guests at the front door, but the side door (bulk updates) has no bouncer unless you hire one for that door too.",
      blocks: [
        text(
          "updates-1",
          `This is the trap that creates the mystery above. **Update helpers do not run validators by default**:

\`\`\`js
// DANGEROUS: skips validation entirely
await User.findByIdAndUpdate(id, { role: "superadmin" });
await User.updateOne({ email: "x" }, { $set: { age: -5 } });

// SAFE: run the schema's validators on the update
await User.findByIdAndUpdate(id, { role: "admin" }, { runValidators: true });
\`\`\`

Two caveats even with \`runValidators: true\`:

- \`required\` only applies to fields being set — you can't 'require' a field that isn't in the update.
- Validators see the **update document**, so a custom validator must handle whatever shape it receives.

If a field must never take a bad value regardless of path, enforce it in the route/controller too — schema validation is one layer, not the whole wall.`,
        ),
        question(
          "q-runvalidators",
          "run-validators",
          "How do you make findByIdAndUpdate enforce the schema's validators?",
          {
            opt: "Pass { runValidators: true } in the options argument",
            always: "Nothing — it always validates",
            hook: "Add a pre hook instead",
          },
          "opt",
          "Update helpers skip validation by default; runValidators: true opts back in.",
          { difficulty: 2 },
        ),
        realCase(
          "updates-case",
          "The privilege escalation via update",
          "An admin endpoint let staff change a user's role with findByIdAndUpdate. Months later an audit found roles like 'superadmin' and 'root' in production — values the enum forbids.",
          "Someone typed a role name that wasn't in the enum and it saved fine.",
          "findByIdAndUpdate does not run validators by default, so enum never saw the value.",
          "Added { runValidators: true } to every update path, and a one-off script cleaned the invalid roles.",
        ),
      ],
    },
    {
      id: "hooks",
      title: "pre/post middleware for cross-cutting logic",
      simpler:
        "Hooks are the assembly line stations around every save: stamp the timestamp, hash the password, log the change — once, for every path that writes.",
      blocks: [
        text(
          "hooks-1",
          `Mongoose middleware (hooks) run around named operations. The two you'll use constantly:

\`\`\`js
userSchema.pre("save", function () {
  // runs before every .save() / .create()
  if (this.isModified("password")) {
    this.password = bcrypt.hashSync(this.password, 10);
  }
});

userSchema.pre("validate", function () {
  this.updatedAt = new Date();
});

userSchema.post("save", function (doc) {
  console.log("saved", doc._id);
});
\`\`\`

Rules that matter:

- Use \`function\`, not arrow functions — \`this\` must be the document (document hooks) or the Query (query hooks).
- Document hooks: \`pre('save')\`, \`pre('validate')\`, \`post('save')\`, \`post('validate')\`.
- Query hooks: \`pre('findOneAndUpdate')\`, \`pre('deleteOne')\` — here \`this\` is the Query, so use \`this.getUpdate()\` to see what's changing.
- \`timestamps: true\` in the schema options is the built-in version of the updatedAt hook — prefer it when it fits.`,
        ),
        {
          id: "hooks-code",
          type: "code",
          lang: "js",
          runnable: false,
          caption: "Query hooks see the update, not a document",
          source: `orderSchema.pre("findOneAndUpdate", function () {
  const update = this.getUpdate();
  update.$set = { ...update.$set, updatedAt: new Date() };
});
// now every findByIdAndUpdate stamps updatedAt —
// a document 'save' hook would never see these writes`,
        },
        question(
          "q-this",
          "hook-context",
          "In a pre('save') hook you need the document being saved. What is `this`?",
          {
            doc: "The Mongoose document",
            query: "The Query object",
            schema: "The schema definition",
          },
          "doc",
          "Document hooks bind `this` to the document; query hooks bind it to the Query. Arrow functions lose `this` — use function().",
          { difficulty: 2 },
        ),
        question(
          "q-timestamps",
          "hooks",
          "You want createdAt/updatedAt on every document. The simplest option is:",
          {
            hooks: "Write pre('save') and pre('validate') hooks",
            opt: "Set timestamps: true in the schema options",
            manual: "Set them in every route by hand",
          },
          "opt",
          "timestamps: true is built in and covers create + update paths that Mongoose manages.",
        ),
      ],
    },
    {
      id: "practice",
      title: "Putting it together",
      simpler:
        "Validators guard the door, hooks guard the hallway — together they make bad data hard to write no matter which code path tries.",
      blocks: [
        text(
          "practice-1",
          `A hardened schema looks like this:

\`\`\`js
const postSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    views: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

postSchema.pre("save", function () {
  if (this.isModified("title") && !this.isModified("slug")) {
    this.slug = slugify(this.title);
  }
});
\`\`\`

Then every write path stays safe:

\`\`\`js
await Post.create(data);                                  // validated
await Post.findByIdAndUpdate(id, data, { runValidators: true }); // still validated
\`\`\``,
        ),
        realCase(
          "practice-case",
          "The slug that rewrote history",
          "A bulk import updated 40,000 posts with updateMany to fix a typo. The pre('save') hook that generated slugs never ran — updateMany is a query, not a document save.",
          "Posts kept their old slugs; SEO broke silently for weeks.",
          "Hooks are named per operation. 'save' hooks do not fire for updateMany/updateOne/findByIdAndUpdate.",
          "Switched the import to per-document saves for the slug-affected subset, and added a query hook for future bulk updates.",
        ),
        question(
          "q-bulk-hooks",
          "hook-context",
          "A pre('save') hook does NOT run for which operation?",
          {
            save: "doc.save()",
            create: "Model.create()",
            bulk: "Model.updateMany() and other query updates",
          },
          "bulk",
          "Query updates fire query hooks (pre('updateMany') etc.), not document 'save' hooks.",
          { difficulty: 3 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Declaring field types, required, enum, min/max, match and defaults in the schema",
      "Custom validate functions for rules built-ins can't express",
      "pre/post hooks for hashing, timestamps, slugging, logging",
      "Passing runValidators: true on every update path",
    ],
    avoid: [
      "Trusting validators on updateOne/findByIdAndUpdate without runValidators",
      "Arrow functions in hooks — `this` must bind to the document or Query",
      "Expecting 'save' hooks to fire for bulk update queries",
    ],
  },

  explain: {
    prompt: "How do Mongoose schemas, validators, and middleware work together to protect data?",
    modelAnswer:
      "A Mongoose schema declares each field's type plus validators (required, enum, min/max, match, custom validate) and defaults — the data-integrity layer above raw MongoDB. Validators run automatically on save() and create(), but update helpers like findByIdAndUpdate and updateOne skip them unless you pass { runValidators: true }, which is why invalid values slip in through update paths. Middleware (pre/post hooks) runs around named operations: document hooks like pre('save') bind `this` to the document (use function, not arrows) for things like hashing passwords or generating slugs, while query hooks like pre('findOneAndUpdate') bind `this` to the Query and cover bulk updates that document hooks never see. timestamps: true replaces the common updatedAt hook. Together they mean bad data is hard to write no matter which code path tries.",
  },

  reviewQuestions: [
    reviewQuestion("r-validate", "field-rules", "When do schema validators run by default?", { save: "On save() and create()", all: "On every write including updates", never: "Never — only in routes" }, "save", "Update helpers skip validators unless runValidators: true."),
    reviewQuestion("r-runval", "run-validators", "How do you validate a findByIdAndUpdate write?", { opt: "{ runValidators: true } in options", always: "It always validates", hook: "pre('save') hook" }, "opt", "Update helpers skip validation by default."),
    reviewQuestion("r-this", "hook-context", "In pre('save'), what is `this`?", { doc: "The document", query: "The Query", schema: "The schema" }, "doc", "Document hooks bind this to the document; use function not arrow."),
    reviewQuestion("r-bulk", "hook-context", "Does pre('save') run for updateMany?", { yes: "Yes, always", no: "No — that's a query hook (pre('updateMany'))", sometimes: "Only with runValidators" }, "no", "Hooks are named per operation; document and query hooks are separate."),
    reviewQuestion("r-enum", "field-rules", "What does enum do on an invalid value?", { strip: "Removes the field", fail: "ValidationError on save", store: "Stores it anyway" }, "fail", "enum is a validator that rejects out-of-list values."),
    reviewQuestion("r-custom", "custom-validate", "Can a custom validate function be async?", { yes: "Yes — Mongoose awaits it", no: "No, validators must be sync", maybe: "Only for required" }, "yes", "Async validators are awaited; return true/false or throw."),
  ],

  summary: [
    "Schema paths carry type + validators (required, enum, min/max, match) + defaults",
    "Validators run on save/create — updates need { runValidators: true }",
    "Custom validate functions handle rules built-ins can't express; they can be async",
    "pre/post hooks run around named operations; document hooks bind `this` to the doc, query hooks to the Query",
    "Use function() not arrows in hooks so `this` binds correctly",
    "timestamps: true replaces the manual createdAt/updatedAt hooks",
    "updateMany/updateOne never fire 'save' hooks — use query hooks for bulk writes",
  ],

  sources: [
    { label: "Mongoose — Schemas", url: "https://mongoosejs.com/docs/guide.html" },
    { label: "Mongoose — Validation", url: "https://mongoosejs.com/docs/validation.html" },
    { label: "Mongoose — Middleware", url: "https://mongoosejs.com/docs/middleware.html" },
    { label: "Mongoose — Timestamps", url: "https://mongoosejs.com/docs/timestamps.html" },
  ],
};
